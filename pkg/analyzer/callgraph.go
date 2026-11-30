package analyzer

import (
	"go/ast"
	"go/types"
	"strings"

	"github.com/prasunparijat/go-cache-lint/pkg/annotation"
	"golang.org/x/tools/go/analysis"
)

// FuncInfo holds parsed metadata, annotations, and call edges for a function/method.
type FuncInfo struct {
	Key         string
	Name        string
	Decl        *ast.FuncDecl
	Obj         types.Object
	Annotations []annotation.Annotation
	Calls       []string
	IsWrite     bool
	HasTx       bool
	File        string
	Line        int
}

var writePrefixes = []string{
	"Create", "Update", "Save", "Upsert", "Delete", "Remove", "Patch", "Insert", "Modify",
}

var dbWriteMethods = map[string]bool{
	"Exec": true, "ExecContext": true, "Save": true, "Updates": true,
	"Update": true, "Delete": true, "Create": true, "Insert": true,
}

// BuildFuncIndex inspects all files in pass and extracts functions, annotations, and call edges.
func BuildFuncIndex(pass *analysis.Pass) (map[string]*FuncInfo, []*FuncInfo) {
	index := make(map[string]*FuncInfo)
	var ordered []*FuncInfo

	for _, file := range pass.Files {
		for _, decl := range file.Decls {
			fn, ok := decl.(*ast.FuncDecl)
			if !ok || fn.Name == nil {
				continue
			}

			obj := pass.TypesInfo.Defs[fn.Name]
			key := funcKey(obj, fn)
			pos := pass.Fset.Position(fn.Pos())

			anns, _ := annotation.ParseCommentGroup(pass.Fset, fn.Doc)
			info := &FuncInfo{
				Key:         key,
				Name:        fn.Name.Name,
				Decl:        fn,
				Obj:         obj,
				Annotations: anns,
				IsWrite:     isWriteFuncName(fn.Name.Name),
				File:        pos.Filename,
				Line:        pos.Line,
			}

			if fn.Body != nil {
				ast.Inspect(fn.Body, func(n ast.Node) bool {
					call, ok := n.(*ast.CallExpr)
					if !ok {
						return true
					}
					switch fun := call.Fun.(type) {
					case *ast.Ident:
						if targetObj := pass.TypesInfo.Uses[fun]; targetObj != nil {
							info.Calls = append(info.Calls, targetObj.Id())
						}
					case *ast.SelectorExpr:
						selName := fun.Sel.Name
						if dbWriteMethods[selName] {
							info.IsWrite = true
						}
						if selName == "Begin" || selName == "BeginTx" || selName == "Transaction" || selName == "Rollback" {
							info.HasTx = true
						}
						if targetObj := pass.TypesInfo.Uses[fun.Sel]; targetObj != nil {
							info.Calls = append(info.Calls, targetObj.Id())
						}
					}
					return true
				})
			}

			index[key] = info
			ordered = append(ordered, info)
		}
	}
	return index, ordered
}

func funcKey(obj types.Object, fn *ast.FuncDecl) string {
	if obj != nil {
		return obj.Id()
	}
	return fn.Name.Name
}

func isWriteFuncName(name string) bool {
	for _, p := range writePrefixes {
		if strings.HasPrefix(name, p) {
			return true
		}
	}
	return false
}
