package annotation

import (
	"go/ast"
	"go/parser"
	"go/token"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestParseCommentGroup(t *testing.T) {
	src := `package demo

// @Cacheable(cache="users", key="#id", ttl="15m", unless="#result == nil")
func GetUser(id string) {}

// @CachePut(cache="users", key="#user.ID", ttl="10m")
func UpdateUser(user any) {}

// @CacheEvict(cache="users", key="#id", beforeInvocation=true)
func DeleteUser(id string) {}

// @CacheEvict(cache="users", allEntries=true)
func ClearUsers() {}

// @Caching(
//   evict = { @CacheEvict(cache="users", key="#order.UserID"), @CacheEvict(cache="user_orders", key="#order.UserID") },
//   put   = { @CachePut(cache="orders", key="#order.ID") }
// )
func PlaceOrder(order any) {}
`
	fset := token.NewFileSet()
	f, err := parser.ParseFile(fset, "demo.go", src, parser.ParseComments)
	require.NoError(t, err)
	require.Len(t, f.Decls, 5)

	anns0, err := ParseCommentGroup(fset, f.Decls[0].(*ast.FuncDecl).Doc)
	require.NoError(t, err)
	require.Len(t, anns0, 1)
	c0 := anns0[0].(Cacheable)
	assert.Equal(t, "users", c0.Cache)
	assert.Equal(t, "#id", c0.Key)
	assert.Equal(t, 15*time.Minute, c0.TTL)
	assert.Equal(t, "#result == nil", c0.Unless)

	anns4, err := ParseCommentGroup(fset, f.Decls[4].(*ast.FuncDecl).Doc)
	require.NoError(t, err)
	require.Len(t, anns4, 1)
	c4 := anns4[0].(Caching)
	assert.Len(t, c4.Evicts, 2)
	assert.Len(t, c4.Puts, 1)
	assert.Equal(t, "orders", c4.Puts[0].Cache)
}

func TestParseErrors(t *testing.T) {
	src := `package demo
// @Cacheable(cache="users")
func MissingKey() {}
`
	fset := token.NewFileSet()
	f, err := parser.ParseFile(fset, "err.go", src, parser.ParseComments)
	require.NoError(t, err)
	_, err = ParseCommentGroup(fset, f.Decls[0].(*ast.FuncDecl).Doc)
	assert.Error(t, err)
}

func TestParseCacheNoEvict(t *testing.T) {
	src := `package demo
// @CacheNoEvict(reason="append-only audit log is never cached", cache="users")
func WriteAudit() {}

// @CacheNoEvict(reason=" ")
func EmptyReason() {}
`
	fset := token.NewFileSet()
	f, err := parser.ParseFile(fset, "noevict.go", src, parser.ParseComments)
	require.NoError(t, err)

	anns, err := ParseCommentGroup(fset, f.Decls[0].(*ast.FuncDecl).Doc)
	require.NoError(t, err)
	require.Len(t, anns, 1)
	ne := anns[0].(CacheNoEvict)
	assert.Equal(t, "append-only audit log is never cached", ne.Reason)
	assert.Equal(t, "users", ne.Cache)

	_, err = ParseCommentGroup(fset, f.Decls[1].(*ast.FuncDecl).Doc)
	assert.Error(t, err)
}
