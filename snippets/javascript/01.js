class EventEmitter {
    constructor() {
        this._events = new Map();
    }

    on(event, listener) {
        if (!this._events.has(event)) {
            this._events.set(event, []);
        }
        this._events.get(event).push(listener);
        return this;
    }

    off(event, listener) {
        const listeners = this._events.get(event);
        if (!listeners) return this;
        const index = listeners.indexOf(listener);
        if (index !== -1) {
            listeners.splice(index, 1);
        }
        return this;
    }

    emit(event, ...args) {
        const listeners = this._events.get(event);
        if (!listeners || listeners.length === 0) return false;
        listeners.slice().forEach(listener => listener(...args));
        return true;
    }

    once(event, listener) {
        const wrapper = (...args) => {
            listener(...args);
            this.off(event, wrapper);
        };
        return this.on(event, wrapper);
    }

    removeAllListeners(event) {
        if (event) {
            this._events.delete(event);
        } else {
            this._events.clear();
        }
        return this;
    }

    listenerCount(event) {
        return this._events.get(event)?.length ?? 0;
    }
}
