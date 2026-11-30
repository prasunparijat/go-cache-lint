package metrics

import (
	"os"
	"strings"
)

// Provider identifies the configured observability backend.
type Provider string

const (
	ProviderNone       Provider = "none"
	ProviderPrometheus Provider = "prometheus"
	ProviderGrafana    Provider = "grafana"
)

// MetricsConfig controls config-based TAT and hit/miss ratio logging.
type MetricsConfig struct {
	Enabled    bool
	Provider   Provider
	ListenAddr string
	Namespace  string
}

// DefaultConfig returns a sensible default configuration.
func DefaultConfig() MetricsConfig {
	return MetricsConfig{
		Enabled:    false,
		Provider:   ProviderNone,
		ListenAddr: ":9090",
		Namespace:  "go_cache_lint",
	}
}

// LoadConfigFromFile parses a simple key-value / YAML-like cache-lint.yaml config
// without requiring external YAML dependencies in the lightweight runtime package.
func LoadConfigFromFile(path string) (MetricsConfig, error) {
	cfg := DefaultConfig()
	data, err := os.ReadFile(path)
	if err != nil {
		return cfg, err
	}
	for _, raw := range strings.Split(string(data), "\n") {
		line := strings.TrimSpace(raw)
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		idx := strings.IndexByte(line, ':')
		if idx < 0 {
			continue
		}
		k := strings.TrimSpace(line[:idx])
		v := strings.Trim(strings.TrimSpace(line[idx+1:]), `"'`)
		switch k {
		case "enabled":
			cfg.Enabled = v == "true"
		case "provider":
			cfg.Provider = Provider(strings.ToLower(v))
		case "listen_addr":
			if v != "" {
				cfg.ListenAddr = v
			}
		case "namespace":
			if v != "" {
				cfg.Namespace = v
			}
		}
	}
	return cfg, nil
}
