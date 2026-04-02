using System;
using System.Threading;
using System.Threading.Tasks;

public static class AsyncRetry
{
    public static async Task<T> ExecuteAsync<T>(
        Func<Task<T>> operation,
        int maxRetries = 3,
        TimeSpan? delay = null,
        CancellationToken cancellationToken = default)
    {
        var retryDelay = delay ?? TimeSpan.FromSeconds(1);
        Exception lastException = null;

        for (int attempt = 0; attempt <= maxRetries; attempt++)
        {
            cancellationToken.ThrowIfCancellationRequested();
            try
            {
                return await operation();
            }
            catch (Exception ex) when (attempt < maxRetries)
            {
                lastException = ex;
                var backoff = TimeSpan.FromMilliseconds(
                    retryDelay.TotalMilliseconds * Math.Pow(2, attempt));
                await Task.Delay(backoff, cancellationToken);
            }
        }

        throw new AggregateException("All retry attempts failed.", lastException);
    }

    public static Task ExecuteAsync(
        Func<Task> operation,
        int maxRetries = 3,
        TimeSpan? delay = null,
        CancellationToken cancellationToken = default) =>
        ExecuteAsync(
            async () => { await operation(); return true; },
            maxRetries, delay, cancellationToken);
}
