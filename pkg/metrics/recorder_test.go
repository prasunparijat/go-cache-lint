package metrics

import (
	"context"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/prasunparijat/go-cache-lint/pkg/cache"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestInstrumentedConnector(t *testing.T) {
	mem := cache.NewMemoryConnector()
	cfg := MetricsConfig{
		Enabled:   true,
		Provider:  ProviderPrometheus,
		Namespace: "go_cache_lint",
	}
	ic := NewInstrumentedConnector(mem, cfg)
	ctx := context.Background()

	// 1st Get -> Miss
	_, hit, err := ic.Get(ctx, "users:u-1")
	require.NoError(t, err)
	assert.False(t, hit)

	// Set + 2nd Get -> Hit
	require.NoError(t, ic.Set(ctx, "users:u-1", []byte(`{"id":"u-1"}`), time.Minute))
	val, hit, err := ic.Get(ctx, "users:u-1")
	require.NoError(t, err)
	assert.True(t, hit)
	assert.Equal(t, `{"id":"u-1"}`, string(val))

	snap := ic.Snapshot()
	assert.Equal(t, uint64(1), snap.Hits)
	assert.Equal(t, uint64(1), snap.Misses)
	assert.InDelta(t, 0.5, snap.HitRatio, 0.001)

	rec := httptest.NewRecorder()
	ic.PrometheusHandler().ServeHTTP(rec, httptest.NewRequest("GET", "/metrics", nil))
	body := rec.Body.String()
	assert.Contains(t, body, "go_cache_lint_hits_total 1")
	assert.Contains(t, body, "go_cache_lint_misses_total 1")
	assert.Contains(t, body, "go_cache_lint_hit_ratio 0.5000")
}
