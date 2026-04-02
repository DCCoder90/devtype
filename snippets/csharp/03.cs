using System;
using System.Collections.Generic;

public class QueryBuilder
{
    private string _table;
    private readonly List<string> _conditions = new();
    private readonly List<string> _columns = new();
    private int? _limit;
    private string _orderBy;
    private bool _descending;

    public QueryBuilder From(string table)
    {
        _table = table;
        return this;
    }

    public QueryBuilder Select(params string[] columns)
    {
        _columns.AddRange(columns);
        return this;
    }

    public QueryBuilder Where(string condition)
    {
        _conditions.Add(condition);
        return this;
    }

    public QueryBuilder Limit(int count)
    {
        _limit = count;
        return this;
    }

    public QueryBuilder OrderBy(string column, bool descending = false)
    {
        _orderBy = column;
        _descending = descending;
        return this;
    }

    public string Build()
    {
        if (string.IsNullOrEmpty(_table))
            throw new InvalidOperationException("Table name is required.");

        var cols = _columns.Count > 0 ? string.Join(", ", _columns) : "*";
        var sql = $"SELECT {cols} FROM {_table}";

        if (_conditions.Count > 0)
            sql += $" WHERE {string.Join(" AND ", _conditions)}";
        if (_orderBy != null)
            sql += $" ORDER BY {_orderBy} {(_descending ? "DESC" : "ASC")}";
        if (_limit.HasValue)
            sql += $" LIMIT {_limit}";

        return sql;
    }
}
