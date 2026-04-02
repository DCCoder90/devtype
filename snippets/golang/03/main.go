package main

import (
	"errors"
	"fmt"
)

var ErrEmptyStack = errors.New("stack is empty")

type Stack[T any] struct {
	items []T
}

func (s *Stack[T]) Push(item T) {
	s.items = append(s.items, item)
}

func (s *Stack[T]) Pop() (T, error) {
	var zero T
	if len(s.items) == 0 {
		return zero, ErrEmptyStack
	}
	top := s.items[len(s.items)-1]
	s.items = s.items[:len(s.items)-1]
	return top, nil
}

func (s *Stack[T]) Peek() (T, error) {
	var zero T
	if len(s.items) == 0 {
		return zero, ErrEmptyStack
	}
	return s.items[len(s.items)-1], nil
}

func (s *Stack[T]) IsEmpty() bool {
	return len(s.items) == 0
}

func (s *Stack[T]) Size() int {
	return len(s.items)
}

func (s *Stack[T]) Clear() {
	s.items = s.items[:0]
}

func main() {
	s := &Stack[int]{}
	for i := 1; i <= 5; i++ {
		s.Push(i)
	}
	fmt.Printf("Size: %d\n", s.Size())
	for !s.IsEmpty() {
		val, err := s.Pop()
		if err != nil {
			fmt.Println("Error:", err)
			break
		}
		fmt.Println(val)
	}
}
