package analyzer

import (
	"golang.org/x/tools/go/analysis"
)

// Analyzer is the main go/analysis.Analyzer for go-cache-lint.
var Analyzer = &analysis.Analyzer{
	Name: "gocachelint",
	Doc:  "static analysis for declarative cache annotations (@Cacheable, @CachePut, @CacheEvict, @Caching)",
	Run:  run,
}

// New provides golangci-lint module plugin compatibility.
func New(_ any) ([]*analysis.Analyzer, error) {
	return []*analysis.Analyzer{Analyzer}, nil
}

func run(pass *analysis.Pass) (any, error) {
	index, ordered := BuildFuncIndex(pass)
	RunRules(pass, index, ordered)
	return nil, nil
}
