package graph

// CacheGraph is the top-level JSON schema consumed by the UI visualizer.
type CacheGraph struct {
	Endpoints   []EndpointNode `json:"endpoints"`
	Caches      []CacheBucket  `json:"caches"`
	Diagnostics []Diagnostic   `json:"diagnostics"`
}

// EndpointNode represents an HTTP or gRPC API entrypoint and its call chain.
type EndpointNode struct {
	ID      string    `json:"id"`
	Method  string    `json:"method"`
	Path    string    `json:"path"`
	Tag     string    `json:"tag"`
	Handler string    `json:"handler"`
	File    string    `json:"file"`
	Line    int       `json:"line"`
	Status  string    `json:"status"` // "healthy" | "warning" | "error"
	Hops    []FlowHop `json:"hops"`
}

// CacheOpInfo describes a single cache operation on a function.
type CacheOpInfo struct {
	Op        string `json:"op"` // "SET" | "PUT" | "EVICT"
	CacheName string `json:"cacheName"`
	KeyExpr   string `json:"keyExpr"`
	TTL       string `json:"ttl,omitempty"`
}

// FlowHop represents a single step in the execution call chain.
type FlowHop struct {
	StepIndex  int           `json:"stepIndex"`
	FuncName   string        `json:"funcName"`
	Role       string        `json:"role"`      // "handler" | "service" | "repository"
	CacheOp    string        `json:"cacheOp"`   // "SET" | "PUT" | "EVICT" | "UNPROTECTED_WRITE" | ""
	CacheName  string        `json:"cacheName"`
	KeyExpr    string        `json:"keyExpr"`
	TTL        string        `json:"ttl"`
	CacheOps   []CacheOpInfo `json:"cacheOps,omitempty"`
	File       string        `json:"file"`
	Line       int           `json:"line"`
	Snippet    string        `json:"snippet"`
}

// CacheBucket summarizes all readers, updaters, evictors, and unprotected writers for a cache namespace.
type CacheBucket struct {
	Name               string   `json:"name"`
	TTL                string   `json:"ttl"`
	KeyPattern         string   `json:"keyPattern"`
	Setters            []string `json:"setters"`
	Updaters           []string `json:"updaters"`
	Evictors           []string `json:"evictors"`
	UnprotectedWriters []string `json:"unprotectedWriters"`
}

// Diagnostic represents a lint finding linked to an endpoint or cache namespace.
type Diagnostic struct {
	RuleID     string `json:"ruleId"`
	Severity   string `json:"severity"` // "warning" | "error"
	Message    string `json:"message"`
	File       string `json:"file"`
	Line       int    `json:"line"`
	EndpointID string `json:"endpointId,omitempty"`
	CacheName  string `json:"cacheName,omitempty"`
	Suggestion string `json:"suggestion,omitempty"`
}
