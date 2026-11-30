package metrics

import (
	"context"
	"fmt"
	"net/http"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"github.com/prasunparijat/go-cache-lint/pkg/cache"
)

// StatsSnapshot holds aggregated TAT and hit/miss metrics for a cache namespace.
type StatsSnapshot struct {
	Hits        uint64
	Misses      uint64
	HitRatio    float64
	AvgTAT      time.Duration
	TotalOps    uint64
}

// InstrumentedConnector wraps any cache.Connector to record TAT, hits, misses, and hit/miss ratio.
type InstrumentedConnector struct {
	inner  cache.Connector
	cfg    MetricsConfig
	hits   atomic.Uint64
	misses atomic.Uint64
	ops    atomic.Uint64
	tatNs  atomic.Int64
	mu     sync.RWMutex
	perNs  map[string]*nsCounters
}

type nsCounters struct {
	hits   atomic.Uint64
	misses atomic.Uint64
	tatNs  atomic.Int64
	ops    atomic.Uint64
}

// NewInstrumentedConnector wraps inner with config-driven metrics collection.
func NewInstrumentedConnector(inner cache.Connector, cfg MetricsConfig) *InstrumentedConnector {
	return &InstrumentedConnector{
		inner: inner,
		cfg:   cfg,
		perNs: make(map[string]*nsCounters),
	}
}

func (ic *InstrumentedConnector) namespaceOf(key string) string {
	if idx := strings.IndexByte(key, ':'); idx > 0 {
		return key[:idx]
	}
	return "default"
}

func (ic *InstrumentedConnector) getNs(ns string) *nsCounters {
	ic.mu.RLock()
	c, ok := ic.perNs[ns]
	ic.mu.RUnlock()
	if ok {
		return c
	}
	ic.mu.Lock()
	defer ic.mu.Unlock()
	if c, ok = ic.perNs[ns]; ok {
		return c
	}
	c = &nsCounters{}
	ic.perNs[ns] = c
	return c
}

func (ic *InstrumentedConnector) Get(ctx context.Context, key string) ([]byte, bool, error) {
	start := time.Now()
	val, hit, err := ic.inner.Get(ctx, key)
	elapsed := time.Since(start)

	if ic.cfg.Enabled {
		ic.ops.Add(1)
		ic.tatNs.Add(elapsed.Nanoseconds())
		ns := ic.getNs(ic.namespaceOf(key))
		ns.ops.Add(1)
		ns.tatNs.Add(elapsed.Nanoseconds())
		if hit {
			ic.hits.Add(1)
			ns.hits.Add(1)
		} else {
			ic.misses.Add(1)
			ns.misses.Add(1)
		}
	}
	return val, hit, err
}

func (ic *InstrumentedConnector) Set(ctx context.Context, key string, val []byte, ttl time.Duration) error {
	start := time.Now()
	err := ic.inner.Set(ctx, key, val, ttl)
	if ic.cfg.Enabled {
		elapsed := time.Since(start)
		ic.ops.Add(1)
		ic.tatNs.Add(elapsed.Nanoseconds())
	}
	return err
}

func (ic *InstrumentedConnector) Delete(ctx context.Context, key string) error {
	start := time.Now()
	err := ic.inner.Delete(ctx, key)
	if ic.cfg.Enabled {
		elapsed := time.Since(start)
		ic.ops.Add(1)
		ic.tatNs.Add(elapsed.Nanoseconds())
	}
	return err
}

func (ic *InstrumentedConnector) FlushNamespace(ctx context.Context, namespace string) error {
	return ic.inner.FlushNamespace(ctx, namespace)
}

// Snapshot returns overall hit/miss ratio and average TAT.
func (ic *InstrumentedConnector) Snapshot() StatsSnapshot {
	h := ic.hits.Load()
	m := ic.misses.Load()
	totalGets := h + m
	ratio := 0.0
	if totalGets > 0 {
		ratio = float64(h) / float64(totalGets)
	}
	ops := ic.ops.Load()
	var avg time.Duration
	if ops > 0 {
		avg = time.Duration(ic.tatNs.Load() / int64(ops))
	}
	return StatsSnapshot{
		Hits:     h,
		Misses:   m,
		HitRatio: ratio,
		AvgTAT:   avg,
		TotalOps: ops,
	}
}

// PrometheusHandler exposes /metrics in Prometheus text exposition format.
func (ic *InstrumentedConnector) PrometheusHandler() http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/plain; version=0.0.4")
		prefix := ic.cfg.Namespace
		if prefix == "" {
			prefix = "go_cache_lint"
		}
		snap := ic.Snapshot()
		fmt.Fprintf(w, "# HELP %s_hits_total Total cache hits\n# TYPE %s_hits_total counter\n%s_hits_total %d\n", prefix, prefix, prefix, snap.Hits)
		fmt.Fprintf(w, "# HELP %s_misses_total Total cache misses\n# TYPE %s_misses_total counter\n%s_misses_total %d\n", prefix, prefix, prefix, snap.Misses)
		fmt.Fprintf(w, "# HELP %s_hit_ratio Cache hit ratio (0-1)\n# TYPE %s_hit_ratio gauge\n%s_hit_ratio %.4f\n", prefix, prefix, prefix, snap.HitRatio)
		fmt.Fprintf(w, "# HELP %s_avg_tat_seconds Average turnaround time in seconds\n# TYPE %s_avg_tat_seconds gauge\n%s_avg_tat_seconds %.9f\n", prefix, prefix, prefix, snap.AvgTAT.Seconds())
	})
}
