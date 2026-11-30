# Architecture & Cache Flow Diagrams

## Cache Read-Through, Write-Through & Eviction Sequence

```mermaid
sequenceDiagram
    autonumber
    participant Client
    participant Handler as HTTP/gRPC Handler
    participant Service as Service (@Cacheable/@CacheEvict)
    participant Connector as cache.Connector (Redis / Memcached / Memory)
    participant DB as Repository / Database

    Client->>Handler: GET /users/{id}
    Handler->>Service: GetUserByID(ctx, id)
    Service->>Connector: Get("users:" + id)
    alt Cache Hit
        Connector-->>Service: []byte (cached User)
        Service-->>Handler: *User
    else Cache Miss
        Service->>DB: SELECT * FROM users WHERE id = ?
        DB-->>Service: *User
        Service->>Connector: Set("users:" + id, bytes, 15m)
        Service-->>Handler: *User
    end
    Handler-->>Client: 200 OK

    Client->>Handler: DELETE /users/{id}
    Handler->>Service: DeleteUser(ctx, id)
    Service->>DB: DELETE FROM users WHERE id = ?
    DB-->>Service: nil
    Service->>Connector: Delete("users:" + id)
    Service-->>Handler: nil
    Handler-->>Client: 204 No Content
```

## Supported Cache Connectors

```mermaid
flowchart LR
    App["Go Service + Generated Key Builders"] --> Iface["cache.Connector Interface"]
    Iface --> Redis["Redis Adapter (go-redis / rueidis)"]
    Iface --> Memcached["Memcached Adapter (gomemcache)"]
    Iface --> Memory["In-Memory Adapter (pkg/cache.MemoryConnector)"]
```
