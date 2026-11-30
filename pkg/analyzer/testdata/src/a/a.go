package a

import "context"

type User struct {
	ID   string
	Name string
}

// @Cacheable(cache="users", key="#id", ttl="15m")
func GetUser(ctx context.Context, id string) (*User, error) {
	return &User{ID: id}, nil
}

// @CachePut(cache="users", key="#user.ID", ttl="15m")
func UpdateUserValid(ctx context.Context, user *User) (*User, error) {
	return user, nil
}

// GCL001: missing eviction
func DeleteUserMissingEvict(ctx context.Context, id string) error { // want "GCL001"
	return nil
}

// GCL002: key type mismatch (int64 vs string)
// @CacheEvict(cache="users", key="#id")
func DeleteUserTypeMismatch(ctx context.Context, id int64) error { // want "GCL002"
	return nil
}

// GCL003: premature eviction without transaction
// @CacheEvict(cache="users", key="#id", beforeInvocation=true)
func DeleteUserPremature(ctx context.Context, id string) error { // want "GCL003"
	return nil
}

// GCL004: orphaned cache namespace
// @CacheEvict(cache="ghost_cache", key="#id")
func DeleteOrphan(ctx context.Context, id string) error { // want "GCL004"
	return nil
}

// GCL005: invalid key parameter reference
// @Cacheable(cache="users", key="#user.NonExistentField", ttl="5m")
func GetUserBadField(ctx context.Context, user *User) (*User, error) { // want "GCL005"
	return user, nil
}

// Exempted write: @CacheNoEvict documents why invalidation is not needed
// @CacheNoEvict(reason="append-only audit log is never cached")
func UpdateAuditLog(ctx context.Context, msg string) error {
	return nil
}
