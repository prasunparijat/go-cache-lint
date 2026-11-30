<p align="center">
  <img src="ui/public/go-cache-lint-logo.svg" alt="go-cache-lint" width="320" />
</p>

<p align="center">
  <a href="https://go.dev/"><img src="https://img.shields.io/badge/Go-1.26+-00ADD8?style=flat-square&logo=go" alt="Go Version"></a>
  <a href="https://pkg.go.dev/github.com/prasunparijat/go-cache-lint"><img src="https://img.shields.io/badge/pkg.go.dev-reference-007d9c?style=flat-square&logo=go" alt="Go Reference"></a>
  <a href="https://prasunparijat.github.io/go-cache-lint/"><img src="https://img.shields.io/badge/Playground-Live%20Demo-0ea5e9?style=flat-square" alt="Live Playground"></a>
  <a href="https://prometheus.io/"><img src="https://img.shields.io/badge/Metrics-Prometheus%20%7C%20Grafana-E6522C?style=flat-square&logo=prometheus" alt="Prometheus & Grafana"></a>
  <a href="https://github.com/prasunparijat/go-cache-lint/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-10b981?style=flat-square" alt="License"></a>
</p>

# go-cache-lint

Declarative cache annotations (`@Cacheable`, `@CachePut`, `@CacheEvict`, `@Caching`), compile-time static analysis (`go/analysis`), zero-reflection code generation, TAT/hit-miss metrics, and an interactive Cache Flow Explorer for Go backends.

## Features

- **Declarative Doc-Comment Annotations** (`pkg/annotation`): Zero runtime reflection; validated against `go/types`.
- **Static Analyzer (`GCL001`–`GCL005`)** (`pkg/analyzer`):
  - `GCL001`: Unprotected mutation (write path missing `@CacheEvict` / `@CachePut`) with `SuggestedFixes`.
  - `GCL002`: Key expression type mismatch across a cache namespace.
  - `GCL003`: Premature eviction (`beforeInvocation=true`) without transaction handling.
  - `GCL004`: Orphaned cache namespace (no `@Cacheable` reader).
  - `GCL005`: Invalid `#param` or `#param.Field` reference.
- **Compile-Time & `go vet` Integration**:
  ```bash
  go vet -vettool=$(which go-cache-lint) ./...
  ```
- **Zero-Reflection Codegen**:
  ```bash
  go-cache-lint generate --pkg cachegen -o cache_gen.go ./examples/ecommerce-api/...
  ```
- **Config-Based TAT & Hit/Miss Metrics** (`pkg/metrics`): Prometheus `/metrics` exposition and [Grafana Dashboard](docs/grafana-dashboard.json) via `cache-lint.yaml`.
- **Interactive Playground & Flow Explorer** (`ui/`): Built with React, `@xyflow/react`, `dagre`, and `motion`.

## Quick Start

```bash
# Install CLI
go install github.com/prasunparijat/go-cache-lint/cmd/go-cache-lint@latest

# Lint the example e-commerce API
go-cache-lint lint ./examples/ecommerce-api/...

# Launch the interactive UI
go-cache-lint serve ./examples/ecommerce-api/...
```

Open `http://localhost:8080` (or visit the [Live GitHub Pages Playground](https://prasunparijat.github.io/go-cache-lint/)).

## Architecture & ADRs

- [Architecture & Sequence Diagrams](docs/architecture.md)
- [ADR-001: Doc-Comment Annotations](docs/adr/001-doc-comment-annotations.md)
- [ADR-002: Compile-Time Static Analysis](docs/adr/002-compile-time-static-analysis.md)
- [ADR-003: Zero-Reflection Codegen & Connectors](docs/adr/003-zero-reflection-codegen-and-connectors.md)
