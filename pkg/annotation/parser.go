package annotation

import (
	"fmt"
	"go/ast"
	"go/token"
	"regexp"
	"strconv"
	"strings"
	"time"
)

var keyRefRegex = regexp.MustCompile(`#([a-zA-Z_][a-zA-Z0-9_]*)(?:\.([a-zA-Z_][a-zA-Z0-9_]*))?`)

// ExtractKeyRefs returns all #param and #param.Field references in an expression.
func ExtractKeyRefs(expr string) []KeyRef {
	matches := keyRefRegex.FindAllStringSubmatch(expr, -1)
	refs := make([]KeyRef, 0, len(matches))
	for _, m := range matches {
		refs = append(refs, KeyRef{
			Param: m[1],
			Field: m[2],
			Raw:   m[0],
		})
	}
	return refs
}

// ParseCommentGroup parses all cache annotations from an *ast.CommentGroup.
func ParseCommentGroup(fset *token.FileSet, cg *ast.CommentGroup) ([]Annotation, error) {
	if cg == nil {
		return nil, nil
	}

	var rawLines []string
	var lineNums []int
	for _, c := range cg.List {
		text := c.Text
		line := 0
		if fset != nil {
			line = fset.Position(c.Pos()).Line
		}
		if strings.HasPrefix(text, "//") {
			rawLines = append(rawLines, strings.TrimSpace(strings.TrimPrefix(text, "//")))
			lineNums = append(lineNums, line)
		} else if strings.HasPrefix(text, "/*") {
			body := strings.TrimSuffix(strings.TrimPrefix(text, "/*"), "*/")
			for _, l := range strings.Split(body, "\n") {
				rawLines = append(rawLines, strings.TrimSpace(strings.TrimPrefix(strings.TrimSpace(l), "*")))
				lineNums = append(lineNums, line)
			}
		}
	}

	var result []Annotation
	for i := 0; i < len(rawLines); i++ {
		line := rawLines[i]
		if !isAnnotationStart(line) {
			continue
		}

		// Accumulate multi-line annotations until parentheses are balanced.
		startLine := lineNums[i]
		buf := line
		for !hasBalancedDelimiters(buf) && i+1 < len(rawLines) {
			i++
			buf += " " + rawLines[i]
		}
		if !hasBalancedDelimiters(buf) {
			return nil, fmt.Errorf("line %d: unbalanced parentheses or braces in annotation: %s", startLine, buf)
		}

		ann, err := parseSingleAnnotation(buf, startLine)
		if err != nil {
			return nil, fmt.Errorf("line %d: %w", startLine, err)
		}
		result = append(result, ann)
	}

	return result, nil
}

func isAnnotationStart(line string) bool {
	return strings.HasPrefix(line, "@Cacheable") ||
		strings.HasPrefix(line, "@CachePut") ||
		strings.HasPrefix(line, "@CacheEvict") ||
		strings.HasPrefix(line, "@CacheNoEvict") ||
		strings.HasPrefix(line, "@Caching")
}

func hasBalancedDelimiters(s string) bool {
	parens := 0
	braces := 0
	inQuote := false
	var quoteChar byte
	for i := 0; i < len(s); i++ {
		ch := s[i]
		if inQuote {
			if ch == '\\' && i+1 < len(s) {
				i++
				continue
			}
			if ch == quoteChar {
				inQuote = false
			}
			continue
		}
		switch ch {
		case '"', '\'':
			inQuote = true
			quoteChar = ch
		case '(':
			parens++
		case ')':
			parens--
		case '{':
			braces++
		case '}':
			braces--
		}
		if parens < 0 || braces < 0 {
			return false
		}
	}
	return !inQuote && parens == 0 && braces == 0
}

func parseSingleAnnotation(raw string, line int) (Annotation, error) {
	switch {
	case strings.HasPrefix(raw, "@Cacheable"):
		return parseCacheable(raw, line)
	case strings.HasPrefix(raw, "@CachePut"):
		return parseCachePut(raw, line)
	case strings.HasPrefix(raw, "@CacheEvict"):
		return parseCacheEvict(raw, line)
	case strings.HasPrefix(raw, "@CacheNoEvict"):
		return parseCacheNoEvict(raw, line)
	case strings.HasPrefix(raw, "@Caching"):
		return parseCaching(raw, line)
	default:
		return nil, fmt.Errorf("unknown annotation: %s", raw)
	}
}

func extractBody(raw, prefix string) (string, error) {
	rest := strings.TrimSpace(strings.TrimPrefix(raw, prefix))
	if !strings.HasPrefix(rest, "(") || !strings.HasSuffix(rest, ")") {
		return "", fmt.Errorf("%s must be enclosed in parentheses", prefix)
	}
	return strings.TrimSpace(rest[1 : len(rest)-1]), nil
}

func splitTopLevel(s string, sep byte) []string {
	var parts []string
	parens, braces := 0, 0
	inQuote := false
	var quoteChar byte
	start := 0
	for i := 0; i < len(s); i++ {
		ch := s[i]
		if inQuote {
			if ch == '\\' && i+1 < len(s) {
				i++
				continue
			}
			if ch == quoteChar {
				inQuote = false
			}
			continue
		}
		switch ch {
		case '"', '\'':
			inQuote = true
			quoteChar = ch
		case '(':
			parens++
		case ')':
			parens--
		case '{':
			braces++
		case '}':
			braces--
		default:
			if ch == sep && parens == 0 && braces == 0 {
				part := strings.TrimSpace(s[start:i])
				if part != "" {
					parts = append(parts, part)
				}
				start = i + 1
			}
		}
	}
	if tail := strings.TrimSpace(s[start:]); tail != "" {
		parts = append(parts, tail)
	}
	return parts
}

func parseAttributes(body string) (map[string]string, error) {
	attrs := make(map[string]string)
	if body == "" {
		return attrs, nil
	}
	for _, part := range splitTopLevel(body, ',') {
		idx := strings.IndexByte(part, '=')
		if idx < 0 {
			return nil, fmt.Errorf("invalid attribute %q: expected key=value", part)
		}
		k := strings.TrimSpace(part[:idx])
		v := strings.TrimSpace(part[idx+1:])
		if len(v) >= 2 && v[0] == '"' && v[len(v)-1] == '"' {
			v = v[1 : len(v)-1]
		}
		attrs[k] = v
	}
	return attrs, nil
}

func parseCacheable(raw string, line int) (Cacheable, error) {
	body, err := extractBody(raw, "@Cacheable")
	if err != nil {
		return Cacheable{}, err
	}
	attrs, err := parseAttributes(body)
	if err != nil {
		return Cacheable{}, err
	}
	c := Cacheable{
		Cache:  attrs["cache"],
		Key:    attrs["key"],
		RawTTL: attrs["ttl"],
		Unless: attrs["unless"],
		Line:   line,
	}
	if c.Cache == "" {
		return Cacheable{}, fmt.Errorf("@Cacheable requires 'cache' attribute")
	}
	if c.Key == "" {
		return Cacheable{}, fmt.Errorf("@Cacheable requires 'key' attribute")
	}
	if c.RawTTL != "" {
		d, err := time.ParseDuration(c.RawTTL)
		if err != nil {
			return Cacheable{}, fmt.Errorf("invalid ttl %q: %w", c.RawTTL, err)
		}
		c.TTL = d
	}
	return c, nil
}

func parseCachePut(raw string, line int) (CachePut, error) {
	body, err := extractBody(raw, "@CachePut")
	if err != nil {
		return CachePut{}, err
	}
	attrs, err := parseAttributes(body)
	if err != nil {
		return CachePut{}, err
	}
	c := CachePut{
		Cache:  attrs["cache"],
		Key:    attrs["key"],
		RawTTL: attrs["ttl"],
		Line:   line,
	}
	if c.Cache == "" {
		return CachePut{}, fmt.Errorf("@CachePut requires 'cache' attribute")
	}
	if c.Key == "" {
		return CachePut{}, fmt.Errorf("@CachePut requires 'key' attribute")
	}
	if c.RawTTL != "" {
		d, err := time.ParseDuration(c.RawTTL)
		if err != nil {
			return CachePut{}, fmt.Errorf("invalid ttl %q: %w", c.RawTTL, err)
		}
		c.TTL = d
	}
	return c, nil
}

func parseCacheEvict(raw string, line int) (CacheEvict, error) {
	body, err := extractBody(raw, "@CacheEvict")
	if err != nil {
		return CacheEvict{}, err
	}
	attrs, err := parseAttributes(body)
	if err != nil {
		return CacheEvict{}, err
	}
	c := CacheEvict{
		Cache: attrs["cache"],
		Key:   attrs["key"],
		Line:  line,
	}
	if v, ok := attrs["allEntries"]; ok {
		b, err := strconv.ParseBool(v)
		if err != nil {
			return CacheEvict{}, fmt.Errorf("invalid allEntries %q: %w", v, err)
		}
		c.AllEntries = b
	}
	if v, ok := attrs["beforeInvocation"]; ok {
		b, err := strconv.ParseBool(v)
		if err != nil {
			return CacheEvict{}, fmt.Errorf("invalid beforeInvocation %q: %w", v, err)
		}
		c.BeforeInvocation = b
	}
	if c.Cache == "" {
		return CacheEvict{}, fmt.Errorf("@CacheEvict requires 'cache' attribute")
	}
	if !c.AllEntries && c.Key == "" {
		return CacheEvict{}, fmt.Errorf("@CacheEvict requires 'key' unless allEntries=true")
	}
	return c, nil
}

func parseCaching(raw string, line int) (Caching, error) {
	body, err := extractBody(raw, "@Caching")
	if err != nil {
		return Caching{}, err
	}
	attrs, err := parseAttributes(body)
	if err != nil {
		return Caching{}, err
	}
	c := Caching{Line: line}
	if evictList, ok := attrs["evict"]; ok {
		items := unwrapBraces(evictList)
		for _, item := range splitTopLevel(items, ',') {
			ev, err := parseCacheEvict(item, line)
			if err != nil {
				return Caching{}, err
			}
			c.Evicts = append(c.Evicts, ev)
		}
	}
	if putList, ok := attrs["put"]; ok {
		items := unwrapBraces(putList)
		for _, item := range splitTopLevel(items, ',') {
			p, err := parseCachePut(item, line)
			if err != nil {
				return Caching{}, err
			}
			c.Puts = append(c.Puts, p)
		}
	}
	if len(c.Evicts) == 0 && len(c.Puts) == 0 {
		return Caching{}, fmt.Errorf("@Caching requires at least one evict or put entry")
	}
	return c, nil
}

func unwrapBraces(s string) string {
	s = strings.TrimSpace(s)
	if strings.HasPrefix(s, "{") && strings.HasSuffix(s, "}") {
		return strings.TrimSpace(s[1 : len(s)-1])
	}
	return s
}

func parseCacheNoEvict(raw string, line int) (CacheNoEvict, error) {
	body, err := extractBody(raw, "@CacheNoEvict")
	if err != nil {
		return CacheNoEvict{}, err
	}
	attrs, err := parseAttributes(body)
	if err != nil {
		return CacheNoEvict{}, fmt.Errorf("@CacheNoEvict: %w", err)
	}
	reason := strings.TrimSpace(attrs["reason"])
	if reason == "" {
		return CacheNoEvict{}, fmt.Errorf("@CacheNoEvict requires a non-empty reason=\"...\" explaining why invalidation is not needed")
	}
	return CacheNoEvict{
		Reason: reason,
		Cache:  attrs["cache"],
		Line:   line,
	}, nil
}
