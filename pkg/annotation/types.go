package annotation

import "time"

// Kind identifies the type of cache annotation.
type Kind string

const (
	KindCacheable    Kind = "Cacheable"
	KindCachePut     Kind = "CachePut"
	KindCacheEvict   Kind = "CacheEvict"
	KindCacheNoEvict Kind = "CacheNoEvict"
	KindCaching      Kind = "Caching"
)

// Annotation is the common interface implemented by all parsed cache annotations.
type Annotation interface {
	GetKind() Kind
	GetLine() int
}

// Cacheable represents @Cacheable(cache="...", key="...", ttl="...", unless="...").
type Cacheable struct {
	Cache  string
	Key    string
	TTL    time.Duration
	RawTTL string
	Unless string
	Line   int
}

func (c Cacheable) GetKind() Kind { return KindCacheable }
func (c Cacheable) GetLine() int  { return c.Line }

// CachePut represents @CachePut(cache="...", key="...", ttl="...").
type CachePut struct {
	Cache  string
	Key    string
	TTL    time.Duration
	RawTTL string
	Line   int
}

func (c CachePut) GetKind() Kind { return KindCachePut }
func (c CachePut) GetLine() int  { return c.Line }

// CacheEvict represents @CacheEvict(cache="...", key="...", allEntries=..., beforeInvocation=...).
type CacheEvict struct {
	Cache            string
	Key              string
	AllEntries       bool
	BeforeInvocation bool
	Line             int
}

func (c CacheEvict) GetKind() Kind { return KindCacheEvict }
func (c CacheEvict) GetLine() int  { return c.Line }

// CacheNoEvict represents @CacheNoEvict(reason="...", cache="...").
// It explicitly documents that a write function does not require cache invalidation.
type CacheNoEvict struct {
	Reason string
	Cache  string
	Line   int
}

func (c CacheNoEvict) GetKind() Kind { return KindCacheNoEvict }
func (c CacheNoEvict) GetLine() int  { return c.Line }

// Caching represents @Caching(evict={...}, put={...}).
type Caching struct {
	Evicts []CacheEvict
	Puts   []CachePut
	Line   int
}

func (c Caching) GetKind() Kind { return KindCaching }
func (c Caching) GetLine() int  { return c.Line }

// KeyRef represents a #param or #param.Field reference extracted from a key or unless expression.
type KeyRef struct {
	Param string
	Field string
	Raw   string
}
