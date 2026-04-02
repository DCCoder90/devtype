using System;
using System.Collections.Generic;

public interface IObserver<T>
{
    void OnNext(T value);
    void OnError(Exception error);
    void OnCompleted();
}

public sealed class EventStream<T> : IDisposable
{
    private readonly List<IObserver<T>> _observers = new();
    private bool _completed;

    public IDisposable Subscribe(IObserver<T> observer)
    {
        if (_completed) throw new InvalidOperationException("Stream is already completed.");
        _observers.Add(observer);
        return new Subscription(() => _observers.Remove(observer));
    }

    public void Publish(T value)
    {
        foreach (var observer in _observers.ToArray())
            observer.OnNext(value);
    }

    public void Complete()
    {
        if (_completed) return;
        _completed = true;
        foreach (var observer in _observers.ToArray())
            observer.OnCompleted();
        _observers.Clear();
    }

    public void Fault(Exception error)
    {
        foreach (var observer in _observers.ToArray())
            observer.OnError(error);
    }

    public void Dispose() => Complete();

    private sealed class Subscription : IDisposable
    {
        private Action _unsubscribe;
        public Subscription(Action unsubscribe) => _unsubscribe = unsubscribe;
        public void Dispose()
        {
            _unsubscribe?.Invoke();
            _unsubscribe = null;
        }
    }
}
