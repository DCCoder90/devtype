package main

import (
	"context"
	"errors"
	"fmt"
	"time"
)

var ErrTimeout = errors.New("operation timed out")

type AsyncResult[T any] struct {
	Value T
	Err   error
}

func RunWithTimeout[T any](ctx context.Context, timeout time.Duration, fn func() (T, error)) (T, error) {
	ctx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()

	ch := make(chan AsyncResult[T], 1)
	go func() {
		v, err := fn()
		ch <- AsyncResult[T]{Value: v, Err: err}
	}()

	select {
	case <-ctx.Done():
		var zero T
		return zero, ErrTimeout
	case r := <-ch:
		return r.Value, r.Err
	}
}

func Retry[T any](ctx context.Context, attempts int, delay time.Duration, fn func() (T, error)) (T, error) {
	var (
		zero T
		last error
	)
	for i := range attempts {
		if i > 0 {
			select {
			case <-ctx.Done():
				return zero, ctx.Err()
			case <-time.After(delay):
			}
		}
		result, err := fn()
		if err == nil {
			return result, nil
		}
		last = err
	}
	return zero, fmt.Errorf("all %d attempts failed: %w", attempts, last)
}

func main() {
	ctx := context.Background()
	result, err := RunWithTimeout(ctx, 2*time.Second, func() (string, error) {
		time.Sleep(100 * time.Millisecond)
		return "hello", nil
	})
	if err != nil {
		fmt.Println("Error:", err)
		return
	}
	fmt.Println("Result:", result)
}
