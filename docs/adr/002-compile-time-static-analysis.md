# ADR-002: Compile-Time Static Analysis (`go/analysis`) & `go vet` Integration

- **Status:** Accepted
- **Context:** Stale-cache bugs occur when a new write path is added without invalidating affected cache namespaces.
- **Decision:** Implement `golang.org/x/tools/go/analysis.Analyzer` with `singlechecker` and `golangci-lint` plugin support (`New(conf any)`), enabling `go vet -vettool=$(which go-cache-lint)` during `go build` / CI.
- **Consequences:** Cache invalidation hazards (`GCL001`–`GCL005`) fail fast at compile/lint time with `SuggestedFixes`.
