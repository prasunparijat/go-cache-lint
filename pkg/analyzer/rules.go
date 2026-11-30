package analyzer

import (
	"fmt"
	"go/ast"
	"go/types"
	"strings"

	"github.com/prasunparijat/go-cache-lint/pkg/annotation"
	"golang.org/x/tools/go/analysis"
)

// RunRules executes GCL001 through GCL005 on the indexed functions.
func RunRules(pass *analysis.Pass, index map[string]*FuncInfo, ordered []*FuncInfo) {
	// Collect all cache namespaces and their readers/writers/evictors.
	readers := make(map[string][]annotation.Cacheable)
	keyPatterns := make(map[string][]keyUsage)

	for _, fn := range ordered {
		for _, ann := range fn.Annotations {
			switch a := ann.(type) {
			case annotation.Cacheable:
				readers[a.Cache] = append(readers[a.Cache], a)
				keyPatterns[a.Cache] = append(keyPatterns[a.Cache], keyUsage{
					fn: fn, key: a.Key, kind: "Cacheable", line: a.Line,
				})
			case annotation.CachePut:
				keyPatterns[a.Cache] = append(keyPatterns[a.Cache], keyUsage{
					fn: fn, key: a.Key, kind: "CachePut", line: a.Line,
				})
			case annotation.CacheEvict:
				if !a.AllEntries {
					keyPatterns[a.Cache] = append(keyPatterns[a.Cache], keyUsage{
						fn: fn, key: a.Key, kind: "CacheEvict", line: a.Line,
					})
				}
			case annotation.Caching:
				for _, p := range a.Puts {
					keyPatterns[p.Cache] = append(keyPatterns[p.Cache], keyUsage{
						fn: fn, key: p.Key, kind: "CachePut", line: p.Line,
					})
				}
				for _, ev := range a.Evicts {
					if !ev.AllEntries {
						keyPatterns[ev.Cache] = append(keyPatterns[ev.Cache], keyUsage{
							fn: fn, key: ev.Key, kind: "CacheEvict", line: ev.Line,
						})
					}
				}
			}
		}
	}

	// Build reverse call graph to check if a write function has an ancestor with @CacheEvict/@CachePut.
	callers := make(map[string][]*FuncInfo)
	for _, fn := range ordered {
		for _, callee := range fn.Calls {
			callers[callee] = append(callers[callee], fn)
		}
	}

	// GCL001: Unprotected Mutation
	if len(readers) > 0 {
		for _, fn := range ordered {
			if !fn.IsWrite {
				continue
			}
			if hasCacheMutationInChain(fn, callers, make(map[string]bool)) {
				continue
			}
			// Suggest adding @CacheEvict for the first known cache namespace matching the function name, or generic.
			targetCache := inferCacheName(fn.Name, readers)
			pass.Report(analysis.Diagnostic{
				Pos:     fn.Decl.Pos(),
				Message: fmt.Sprintf("GCL001: write function %q has no @CacheEvict, @CachePut, or @CacheNoEvict(reason=...) in its call chain (potential stale cache for %q)", fn.Name, targetCache),
				SuggestedFixes: []analysis.SuggestedFix{
					{
						Message: fmt.Sprintf("Add @CacheEvict(cache=%q, allEntries=true)", targetCache),
						TextEdits: []analysis.TextEdit{
							{
								Pos:     fn.Decl.Pos(),
								End:     fn.Decl.Pos(),
								NewText: []byte(fmt.Sprintf("// @CacheEvict(cache=%q, allEntries=true)\n", targetCache)),
							},
						},
					},
				},
			})
		}
	}

	// GCL002: Key Expression Type or Format Mismatch
	for cacheName, usages := range keyPatterns {
		if len(usages) < 2 {
			continue
		}
		base := usages[0]
		baseType := resolveKeyExprType(pass, base.fn, base.key)
		for _, u := range usages[1:] {
			uType := resolveKeyExprType(pass, u.fn, u.key)
			if baseType != "" && uType != "" && baseType != uType {
				pass.Reportf(u.fn.Decl.Pos(),
					"GCL002: key expression %q (%s) in cache %q mismatches %q (%s) on %s",
					u.key, uType, cacheName, base.key, baseType, base.fn.Name)
			}
		}
	}

	// GCL003: Premature Eviction (beforeInvocation=true on fallible write without Tx)
	for _, fn := range ordered {
		for _, ann := range fn.Annotations {
			ev, ok := ann.(annotation.CacheEvict)
			if ok && ev.BeforeInvocation && fn.IsWrite && !fn.HasTx {
				pass.Reportf(fn.Decl.Pos(),
					"GCL003: @CacheEvict(beforeInvocation=true) on %q performs a write without transaction handling; a failed write may leave stale data",
					fn.Name)
			}
		}
	}

	// GCL004: Orphaned Cache Namespace
	for _, fn := range ordered {
		for _, ann := range fn.Annotations {
			switch a := ann.(type) {
			case annotation.CacheEvict:
				if len(readers[a.Cache]) == 0 {
					pass.Reportf(fn.Decl.Pos(),
						"GCL004: @CacheEvict references orphaned cache %q with no @Cacheable reader", a.Cache)
				}
			case annotation.CachePut:
				if len(readers[a.Cache]) == 0 {
					pass.Reportf(fn.Decl.Pos(),
						"GCL004: @CachePut references orphaned cache %q with no @Cacheable reader", a.Cache)
				}
			}
		}
	}

	// GCL005: Invalid Key Parameter Reference
	for _, fn := range ordered {
		for _, ann := range fn.Annotations {
			var exprs []string
			switch a := ann.(type) {
			case annotation.Cacheable:
				exprs = append(exprs, a.Key, a.Unless)
			case annotation.CachePut:
				exprs = append(exprs, a.Key)
			case annotation.CacheEvict:
				exprs = append(exprs, a.Key)
			case annotation.Caching:
				for _, p := range a.Puts {
					exprs = append(exprs, p.Key)
				}
				for _, ev := range a.Evicts {
					exprs = append(exprs, ev.Key)
				}
			}
			for _, expr := range exprs {
				for _, ref := range annotation.ExtractKeyRefs(expr) {
					if ref.Param == "result" {
						continue
					}
					if !validateParamRef(pass, fn.Decl, ref) {
						pass.Reportf(fn.Decl.Pos(),
							"GCL005: key/condition reference %q does not match any parameter or field on %q",
							ref.Raw, fn.Name)
					}
				}
			}
		}
	}
}

type keyUsage struct {
	fn   *FuncInfo
	key  string
	kind string
	line int
}

func hasCacheMutationInChain(fn *FuncInfo, callers map[string][]*FuncInfo, visited map[string]bool) bool {
	if visited[fn.Key] {
		return false
	}
	visited[fn.Key] = true
	for _, ann := range fn.Annotations {
		switch a := ann.(type) {
		case annotation.CacheEvict, annotation.CachePut, annotation.Caching:
			return true
		case annotation.CacheNoEvict:
			if strings.TrimSpace(a.Reason) != "" {
				return true
			}
		}
	}
	for _, caller := range callers[fn.Key] {
		if hasCacheMutationInChain(caller, callers, visited) {
			return true
		}
	}
	return false
}

func inferCacheName(funcName string, readers map[string][]annotation.Cacheable) string {
	lower := strings.ToLower(funcName)
	for cache := range readers {
		singular := strings.TrimSuffix(strings.ToLower(cache), "s")
		if strings.Contains(lower, singular) {
			return cache
		}
	}
	for cache := range readers {
		return cache
	}
	return "default"
}

func resolveKeyExprType(pass *analysis.Pass, fn *FuncInfo, keyExpr string) string {
	refs := annotation.ExtractKeyRefs(keyExpr)
	if len(refs) == 0 {
		return ""
	}
	t := lookupParamFieldType(pass, fn.Decl, refs[0])
	if t == nil {
		return ""
	}
	return t.String()
}

func validateParamRef(pass *analysis.Pass, fn *ast.FuncDecl, ref annotation.KeyRef) bool {
	return lookupParamFieldType(pass, fn, ref) != nil
}

func lookupParamFieldType(pass *analysis.Pass, fn *ast.FuncDecl, ref annotation.KeyRef) types.Type {
	if fn.Type == nil || fn.Type.Params == nil {
		return nil
	}
	for _, field := range fn.Type.Params.List {
		for _, name := range field.Names {
			if name.Name != ref.Param {
				continue
			}
			t := pass.TypesInfo.TypeOf(field.Type)
			if t == nil {
				return nil
			}
			if ref.Field == "" {
				return t
			}
			// Dereference pointer if needed.
			if ptr, ok := t.Underlying().(*types.Pointer); ok {
				t = ptr.Elem()
			}
			st, ok := t.Underlying().(*types.Struct)
			if !ok {
				return nil
			}
			for i := 0; i < st.NumFields(); i++ {
				if st.Field(i).Name() == ref.Field {
					return st.Field(i).Type()
				}
			}
			return nil
		}
	}
	return nil
}
