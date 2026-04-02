class Observable {
    constructor(subscriber) {
        this._subscriber = subscriber;
    }

    static of(...values) {
        return new Observable(observer => {
            values.forEach(value => observer.next(value));
            observer.complete();
        });
    }

    static from(iterable) {
        return new Observable(observer => {
            try {
                for (const value of iterable) {
                    observer.next(value);
                }
                observer.complete();
            } catch (error) {
                observer.error(error);
            }
        });
    }

    subscribe(observer) {
        const safe = {
            next: v => observer.next?.(v),
            error: e => observer.error?.(e),
            complete: () => observer.complete?.(),
        };
        return this._subscriber(safe) ?? (() => {});
    }

    map(transform) {
        return new Observable(observer =>
            this.subscribe({
                next: v => observer.next(transform(v)),
                error: e => observer.error(e),
                complete: () => observer.complete(),
            })
        );
    }

    filter(predicate) {
        return new Observable(observer =>
            this.subscribe({
                next: v => predicate(v) && observer.next(v),
                error: e => observer.error(e),
                complete: () => observer.complete(),
            })
        );
    }

    take(count) {
        return new Observable(observer => {
            let seen = 0;
            const unsub = this.subscribe({
                next: v => {
                    observer.next(v);
                    if (++seen >= count) {
                        observer.complete();
                        unsub();
                    }
                },
                error: e => observer.error(e),
                complete: () => observer.complete(),
            });
            return unsub;
        });
    }
}
