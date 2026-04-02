using System;
using System.Collections.Generic;
using System.Linq;

public interface IRepository<T> where T : class
{
    T GetById(int id);
    IEnumerable<T> GetAll();
    void Add(T entity);
    void Update(T entity);
    void Delete(int id);
}

public class InMemoryRepository<T> : IRepository<T> where T : class
{
    private readonly Dictionary<int, T> _store = new();
    private readonly Func<T, int> _keySelector;
    private int _nextId = 1;

    public InMemoryRepository(Func<T, int> keySelector)
    {
        _keySelector = keySelector;
    }

    public T GetById(int id) =>
        _store.TryGetValue(id, out var entity) ? entity : null;

    public IEnumerable<T> GetAll() => _store.Values.ToList();

    public void Add(T entity) => _store[_nextId++] = entity;

    public void Update(T entity)
    {
        var id = _keySelector(entity);
        if (!_store.ContainsKey(id))
            throw new KeyNotFoundException($"Entity with id {id} not found.");
        _store[id] = entity;
    }

    public void Delete(int id)
    {
        if (!_store.Remove(id))
            throw new KeyNotFoundException($"Entity with id {id} not found.");
    }
}
