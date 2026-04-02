using System;
using System.Collections.Generic;
using System.Linq;

public static class EnumerableExtensions
{
    public static IEnumerable<T> DistinctBy<T, TKey>(
        this IEnumerable<T> source,
        Func<T, TKey> keySelector)
    {
        var seen = new HashSet<TKey>();
        foreach (var item in source)
        {
            if (seen.Add(keySelector(item)))
                yield return item;
        }
    }

    public static IEnumerable<IEnumerable<T>> Batch<T>(
        this IEnumerable<T> source, int size)
    {
        if (size <= 0) throw new ArgumentOutOfRangeException(nameof(size));
        var batch = new List<T>(size);
        foreach (var item in source)
        {
            batch.Add(item);
            if (batch.Count == size)
            {
                yield return batch;
                batch = new List<T>(size);
            }
        }
        if (batch.Count > 0) yield return batch;
    }

    public static IEnumerable<T> Flatten<T>(
        this IEnumerable<IEnumerable<T>> source) =>
        source.SelectMany(x => x);

    public static (IEnumerable<T> Matching, IEnumerable<T> NonMatching) Partition<T>(
        this IEnumerable<T> source,
        Func<T, bool> predicate)
    {
        var groups = source
            .GroupBy(predicate)
            .ToDictionary(g => g.Key, g => g.AsEnumerable());
        return (
            groups.GetValueOrDefault(true,  Enumerable.Empty<T>()),
            groups.GetValueOrDefault(false, Enumerable.Empty<T>())
        );
    }

    public static IEnumerable<(T Item, int Index)> WithIndex<T>(
        this IEnumerable<T> source) =>
        source.Select((item, index) => (item, index));
}
