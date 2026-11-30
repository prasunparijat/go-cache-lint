# go-cache-lint

Declarative cache annotations (`@Cacheable`, `@CachePut`, `@CacheEvict`, `@Caching`), compile-time static analysis (`go/analysis`), zero-reflection code generation, and an interactive Swagger-style 2D/3D Cache Flow Explorer for Go backends.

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
- **Interactive 2D Flow & 3D Topology UI** (`ui/`): Built with React, `@xyflow/react`, `dagre`, `motion`, and `@react-three/fiber`.

## Quick Start

```bash
# 1. Build the embedded UI
cd ui && npm install && npm run build && cd ..

# 2. Run unit tests
go test ./...

# 3. Lint the example e-commerce API
go run ./cmd/go-cache-lint lint ./examples/ecommerce-api/...

# 4. Launch the interactive UI
go run ./cmd/go-cache-lint serve ./examples/ecommerce-api/...
```

Open `http://localhost:8080` to explore API flows, cache blast-radius graphs, and 3D cache topology.

## Architecture & ADRs

- [Architecture & Sequence Diagrams](docs/architecture.md)
- [ADR-001: Doc-Comment Annotations](docs/adr/001-doc-comment-annotations.md)
- [ADR-002: Compile-Time Static Analysis](docs/adr/002-compile-time-static-analysis.md)
- [ADR-003: Zero-Reflection Codegen & Connectors](docs/adr/003-zero-reflection-codegen-and-connectors.md)
