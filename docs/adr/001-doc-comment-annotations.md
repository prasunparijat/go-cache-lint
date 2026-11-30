# ADR-001: Doc-Comment Annotations vs. Struct Tags / Runtime Reflection

- **Status:** Accepted
- **Context:** Go does not support method/function-level attributes natively. Runtime reflection wrappers add allocation overhead and cannot be statically verified at compile time.
- **Decision:** Use structured Go doc-comment annotations (`// @Cacheable`, `// @CachePut`, `// @CacheEvict`, `// @Caching`) parsed directly from `*ast.CommentGroup`.
- **Consequences:** Zero runtime reflection overhead, full `go/types` parameter/field validation at lint time, and clean compatibility with `go vet` and `golangci-lint`.
