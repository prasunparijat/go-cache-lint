# ADR-003: Zero-Reflection Codegen & Multi-Connector Architecture

- **Status:** Accepted
- **Context:** Generating cache keys with `reflect` or string-template parsing on every request hurts latency and allocations.
- **Decision:** Provide `go-cache-lint generate` (invokable via `//go:generate`) to emit strongly-typed, zero-reflection key builders, backed by a minimal `cache.Connector` interface supporting **Redis**, **Memcached**, and **In-Memory** adapters.
- **Consequences:** Near-zero allocation overhead in hot paths and seamless backend swapping.
