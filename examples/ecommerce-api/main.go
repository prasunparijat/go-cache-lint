package main

import (
	"context"
	"net/http"
)

type User struct {
	ID    string `json:"id"`
	Email string `json:"email"`
}

type Order struct {
	ID     string `json:"id"`
	UserID string `json:"user_id"`
	Total  int64  `json:"total"`
}

type UserService struct{}

// @Cacheable(cache="users", key="#id", ttl="15m", unless="#result == nil")
func (s *UserService) GetUserByID(ctx context.Context, id string) (*User, error) {
	return &User{ID: id, Email: "demo@example.com"}, nil
}

// @CachePut(cache="users", key="#user.ID", ttl="15m")
func (s *UserService) UpdateUser(ctx context.Context, user *User) (*User, error) {
	return user, nil
}

// @CacheEvict(cache="users", key="#id", beforeInvocation=false)
func (s *UserService) DeleteUser(ctx context.Context, id string) error {
	return nil
}

// Intentional GCL001 bug: UpdateUserEmail mutates user data without @CacheEvict or @CachePut.
func (s *UserService) UpdateUserEmail(ctx context.Context, id string, email string) error {
	return nil
}

type OrderService struct{}

// @Caching(
//   evict = { @CacheEvict(cache="users", key="#order.UserID"), @CacheEvict(cache="user_orders", key="#order.UserID") },
//   put   = { @CachePut(cache="orders", key="#order.ID") }
// )
func (s *OrderService) PlaceOrder(ctx context.Context, order *Order) error {
	return nil
}

type Handler struct {
	users  *UserService
	orders *OrderService
}

func (h *Handler) GetUser(w http.ResponseWriter, r *http.Request) {
	_, _ = h.users.GetUserByID(r.Context(), "u-1")
}

func (h *Handler) UpdateUser(w http.ResponseWriter, r *http.Request) {
	_, _ = h.users.UpdateUser(r.Context(), &User{ID: "u-1"})
}

func (h *Handler) PatchUserEmail(w http.ResponseWriter, r *http.Request) {
	_ = h.users.UpdateUserEmail(r.Context(), "u-1", "new@example.com")
}

func (h *Handler) DeleteUser(w http.ResponseWriter, r *http.Request) {
	_ = h.users.DeleteUser(r.Context(), "u-1")
}

func (h *Handler) CreateOrder(w http.ResponseWriter, r *http.Request) {
	_ = h.orders.PlaceOrder(r.Context(), &Order{ID: "o-1", UserID: "u-1"})
}

func main() {
	mux := http.NewServeMux()
	h := &Handler{users: &UserService{}, orders: &OrderService{}}
	mux.HandleFunc("/users/{id}", h.GetUser)
	mux.HandleFunc("/users/update", h.UpdateUser)
	mux.HandleFunc("/users/email", h.PatchUserEmail)
	mux.HandleFunc("/users/delete", h.DeleteUser)
	mux.HandleFunc("/orders", h.CreateOrder)
	_ = http.ListenAndServe(":8090", mux)
}
