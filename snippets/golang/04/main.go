package main

import (
	"context"
	"fmt"
	"time"
)

type Server struct {
	host         string
	port         int
	timeout      time.Duration
	maxConns     int
	readTimeout  time.Duration
	writeTimeout time.Duration
}

type Option func(*Server)

func WithHost(host string) Option {
	return func(s *Server) { s.host = host }
}

func WithPort(port int) Option {
	return func(s *Server) { s.port = port }
}

func WithTimeout(d time.Duration) Option {
	return func(s *Server) {
		s.timeout = d
		s.readTimeout = d
		s.writeTimeout = d
	}
}

func WithMaxConnections(n int) Option {
	return func(s *Server) { s.maxConns = n }
}

func NewServer(opts ...Option) *Server {
	s := &Server{
		host:     "localhost",
		port:     8080,
		timeout:  30 * time.Second,
		maxConns: 100,
	}
	for _, opt := range opts {
		opt(s)
	}
	return s
}

func (s *Server) Run(ctx context.Context) error {
	addr := fmt.Sprintf("%s:%d", s.host, s.port)
	fmt.Printf("Listening on %s (timeout=%s, maxConns=%d)\n", addr, s.timeout, s.maxConns)
	<-ctx.Done()
	return ctx.Err()
}

func main() {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	srv := NewServer(
		WithHost("0.0.0.0"),
		WithPort(9090),
		WithTimeout(10*time.Second),
		WithMaxConnections(500),
	)
	if err := srv.Run(ctx); err != nil {
		fmt.Println("Server stopped:", err)
	}
}
