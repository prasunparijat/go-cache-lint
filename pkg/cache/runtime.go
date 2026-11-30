package cache

import (
	"context"
	"sync"
	"time"
)

// Connector defines the minimal, zero-reflection backend interface
// implemented by Redis, Memcached, and In-Memory adapters.
type Connector interface {
	Get(ctx context.Context, key string) ([]byte, bool, error)
	Set(ctx context.Context, key string, val []byte, ttl time.Duration) error
	Delete(ctx context.Context, key string) error
	FlushNamespace(ctx context.Context, namespace string) error
}

// MemoryConnector is a thread-safe in-memory cache connector for local dev and tests.
type MemoryConnector struct {
	mu    sync.RWMutex
	items map[string]memEntry
}

type memEntry struct {
	val       []byte
	expiresAt time.Time
}

func NewMemoryConnector() *MemoryConnector {
	return &MemoryConnector{items: make(map[string]memEntry)}
}

func (m *MemoryConnector) Get(_ context.Context, key string) ([]byte, bool, error) {
	m.mu.RLock()
	e, ok := m.items[key]
	m.mu.RUnlock()
	if !ok || (!e.expiresAt.IsZero() && time.Now().After(e.expiresAt)) {
		return nil, false, nil
	}
	return e.val, true, nil
}

func (m *MemoryConnector) Set(_ context.Context, key string, val []byte, ttl time.Duration) error {
	var exp time.Time
	if ttl > 0 {
		exp = time.Now().Add(ttl)
	}
	m.mu.Lock()
	m.items[key] = memEntry{val: val, expiresAt: exp}
	m.mu.Unlock()
	return nil
}

func (m *MemoryConnector) Delete(_ context.Context, key string) error {
	m.mu.Lock()
	delete(m.items, key)
	m.mu.Unlock()
	return nil
}

func (m *MemoryConnector) FlushNamespace(_ context.Context, _ string) error {
	m.mu.Lock()
	m.items = make(map[string]memEntry)
	m.mu.Unlock()
	return nil
}
