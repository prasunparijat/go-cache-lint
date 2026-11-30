package graph

import (
	"fmt"
	"go/ast"
	"go/token"
	"os"
	"strings"

	"github.com/prasunparijat/go-cache-lint/pkg/analyzer"
	"github.com/prasunparijat/go-cache-lint/pkg/annotation"
	"golang.org/x/tools/go/packages"
)

var httpMethods = map[string]string{
	"GET": "GET", "Get": "GET",
	"POST": "POST", "Post": "POST",
	"PUT": "PUT", "Put": "PUT",
	"DELETE": "DELETE", "Delete": "DELETE",
	"PATCH": "PATCH", "Patch": "PATCH",
	"HandleFunc": "ANY", "Handle": "ANY",
}

// BuildGraph loads packages matching patterns, extracts HTTP routes, call chains,
// cache operations, and lint diagnostics into a CacheGraph.
func BuildGraph(patterns ...string) (*CacheGraph, error) {
	cfg := &packages.Config{
		Mode: packages.NeedName | packages.NeedFiles | packages.NeedSyntax | packages.NeedTypes | packages.NeedTypesInfo,
	}
	pkgs, err := packages.Load(cfg, patterns...)
	if err != nil {
		return nil, fmt.Errorf("load packages: %w", err)
	}

	g := &CacheGraph{
		Endpoints:   []EndpointNode{},
		Caches:      []CacheBucket{},
		Diagnostics: []Diagnostic{},
	}

	cacheMap := make(map[string]*CacheBucket)
	ensureCache := func(name string) *CacheBucket {
		if b, ok := cacheMap[name]; ok {
			return b
		}
		b := &CacheBucket{
			Name:               name,
			Setters:            []string{},
			Updaters:           []string{},
			Evictors:           []string{},
			UnprotectedWriters: []string{},
		}
		cacheMap[name] = b
		return b
	}

	type funcEntry struct {
		name        string
		file        string
		line        int
		annotations []annotation.Annotation
		calls       []string
		isWrite     bool
		decl        *ast.FuncDecl
	}
	funcs := make(map[string]*funcEntry)

	// First pass: index all functions and annotations across loaded packages.
	for _, pkg := range pkgs {
		for _, file := range pkg.Syntax {
			for _, decl := range file.Decls {
				fn, ok := decl.(*ast.FuncDecl)
				if !ok || fn.Name == nil {
					continue
				}
				pos := pkg.Fset.Position(fn.Pos())
				anns, _ := annotation.ParseCommentGroup(pkg.Fset, fn.Doc)
				fe := &funcEntry{
					name:        fn.Name.Name,
					file:        pos.Filename,
					line:        pos.Line,
					annotations: anns,
					decl:        fn,
				}
				for _, p := range []string{"Create", "Update", "Save", "Upsert", "Delete", "Remove", "Patch"} {
					if strings.HasPrefix(fn.Name.Name, p) {
						fe.isWrite = true
					}
				}
				if fn.Body != nil {
					ast.Inspect(fn.Body, func(n ast.Node) bool {
						call, ok := n.(*ast.CallExpr)
						if !ok {
							return true
						}
						switch fun := call.Fun.(type) {
						case *ast.Ident:
							fe.calls = append(fe.calls, fun.Name)
						case *ast.SelectorExpr:
							fe.calls = append(fe.calls, fun.Sel.Name)
						}
						return true
					})
				}
				funcs[fn.Name.Name] = fe

				for _, ann := range anns {
					switch a := ann.(type) {
					case annotation.Cacheable:
						b := ensureCache(a.Cache)
						if b.TTL == "" && a.RawTTL != "" {
							b.TTL = a.RawTTL
						}
						if b.KeyPattern == "" {
							b.KeyPattern = a.Key
						}
						b.Setters = append(b.Setters, fn.Name.Name)
					case annotation.CachePut:
						b := ensureCache(a.Cache)
						b.Updaters = append(b.Updaters, fn.Name.Name)
					case annotation.CacheEvict:
						b := ensureCache(a.Cache)
						b.Evictors = append(b.Evictors, fn.Name.Name)
					case annotation.Caching:
						for _, p := range a.Puts {
							b := ensureCache(p.Cache)
							b.Updaters = append(b.Updaters, fn.Name.Name)
						}
						for _, ev := range a.Evicts {
							b := ensureCache(ev.Cache)
							b.Evictors = append(b.Evictors, fn.Name.Name)
						}
					}
				}
			}
		}
	}

	// Second pass: discover HTTP routes (Echo, Chi, Gin, net/http) and trace hops.
	epIdx := 0
	for _, pkg := range pkgs {
		for _, file := range pkg.Syntax {
			ast.Inspect(file, func(n ast.Node) bool {
				call, ok := n.(*ast.CallExpr)
				if !ok || len(call.Args) < 2 {
					return true
				}
				sel, ok := call.Fun.(*ast.SelectorExpr)
				if !ok {
					return true
				}
				method, ok := httpMethods[sel.Sel.Name]
				if !ok {
					return true
				}
				lit, ok := call.Args[0].(*ast.BasicLit)
				if !ok || lit.Kind != token.STRING {
					return true
				}
				routePath := strings.Trim(lit.Value, `"`)
				handlerName := exprName(call.Args[1])
				if handlerName == "" {
					return true
				}

				epIdx++
				epID := fmt.Sprintf("ep-%d", epIdx)
				pos := pkg.Fset.Position(call.Pos())
				tag := inferTag(routePath)

				hops := []FlowHop{}
				visited := make(map[string]bool)
				step := 0
				hasHazard := false

				var trace func(fname string, role string)
				trace = func(fname string, role string) {
					if visited[fname] {
						return
					}
					visited[fname] = true
					fe, exists := funcs[fname]
					if !exists {
						return
					}
					step++
					hop := FlowHop{
						StepIndex: step,
						FuncName:  fe.name,
						Role:      role,
						File:      fe.file,
						Line:      fe.line,
						Snippet:   readSnippet(fe.file, fe.line),
					}
					hasCacheOp := false
					addOp := func(op, cacheName, keyExpr, ttl string) {
						hop.CacheOps = append(hop.CacheOps, CacheOpInfo{
							Op: op, CacheName: cacheName, KeyExpr: keyExpr, TTL: ttl,
						})
						if hop.CacheOp == "" {
							hop.CacheOp = op
							hop.CacheName = cacheName
							hop.KeyExpr = keyExpr
							hop.TTL = ttl
						} else if !strings.Contains(hop.CacheName, cacheName) {
							hop.CacheName += ", " + cacheName
						}
						hasCacheOp = true
					}
					for _, ann := range fe.annotations {
						switch a := ann.(type) {
						case annotation.Cacheable:
							addOp("SET", a.Cache, a.Key, a.RawTTL)
						case annotation.CachePut:
							addOp("PUT", a.Cache, a.Key, a.RawTTL)
						case annotation.CacheEvict:
							addOp("EVICT", a.Cache, a.Key, "")
						case annotation.CacheNoEvict:
							cacheLabel := a.Cache
							if cacheLabel == "" {
								cacheLabel = "exempt"
							}
							addOp("NO_EVICT", cacheLabel, a.Reason, "")
						case annotation.Caching:
							for _, ev := range a.Evicts {
								addOp("EVICT", ev.Cache, ev.Key, "")
							}
							for _, p := range a.Puts {
								addOp("PUT", p.Cache, p.Key, p.RawTTL)
							}
						}
					}
					if fe.isWrite && !hasCacheOp && role != "handler" {
						hop.CacheOp = "UNPROTECTED_WRITE"
						hasHazard = true
						for cName := range cacheMap {
							cacheMap[cName].UnprotectedWriters = append(cacheMap[cName].UnprotectedWriters, fe.name)
							g.Diagnostics = append(g.Diagnostics, Diagnostic{
								RuleID:     "GCL001",
								Severity:   "warning",
								Message:    fmt.Sprintf("Write method %s has no @CacheEvict or @CachePut in call chain", fe.name),
								File:       fe.file,
								Line:       fe.line,
								EndpointID: epID,
								CacheName:  cName,
								Suggestion: fmt.Sprintf("// @CacheEvict(cache=%q, allEntries=true)", cName),
							})
							break
						}
					}
					hops = append(hops, hop)
					for _, callee := range fe.calls {
						nextRole := "service"
						if role == "service" {
							nextRole = "repository"
						}
						trace(callee, nextRole)
					}
				}

				trace(handlerName, "handler")

				status := "healthy"
				if hasHazard {
					status = "warning"
				}
				g.Endpoints = append(g.Endpoints, EndpointNode{
					ID:      epID,
					Method:  method,
					Path:    routePath,
					Tag:     tag,
					Handler: handlerName,
					File:    pos.Filename,
					Line:    pos.Line,
					Status:  status,
					Hops:    hops,
				})
				return true
			})
		}
	}

	// Keep analyzer referenced for package linkage.
	_ = analyzer.Analyzer

	for _, b := range cacheMap {
		g.Caches = append(g.Caches, *b)
	}
	return g, nil
}

func exprName(e ast.Expr) string {
	switch v := e.(type) {
	case *ast.Ident:
		return v.Name
	case *ast.SelectorExpr:
		return v.Sel.Name
	default:
		return ""
	}
}

func inferTag(path string) string {
	trimmed := strings.TrimPrefix(path, "/")
	parts := strings.Split(trimmed, "/")
	for _, p := range parts {
		if p != "" && p != "api" && !strings.HasPrefix(p, "v1") && !strings.HasPrefix(p, ":") && !strings.HasPrefix(p, "{") {
			return strings.Title(p)
		}
	}
	return "General"
}

func readSnippet(file string, line int) string {
	data, err := os.ReadFile(file)
	if err != nil {
		return ""
	}
	lines := strings.Split(string(data), "\n")
	start := line - 3
	if start < 0 {
		start = 0
	}
	end := line + 4
	if end > len(lines) {
		end = len(lines)
	}
	return strings.Join(lines[start:end], "\n")
}
