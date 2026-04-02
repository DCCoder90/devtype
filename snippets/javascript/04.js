class StateMachine {
    constructor(config) {
        this.states = config.states;
        this.current = config.initial;
        this.context = config.context ?? {};
        this._listeners = [];
    }

    get state() {
        return this.current;
    }

    can(event) {
        const stateConfig = this.states[this.current];
        return Boolean(stateConfig?.on?.[event]);
    }

    send(event, payload = {}) {
        if (!this.can(event)) {
            throw new Error(`Event "${event}" not valid in state "${this.current}"`);
        }
        const transition = this.states[this.current].on[event];
        const prev = this.current;
        this.current = transition.target;
        if (typeof transition.action === 'function') {
            this.context = transition.action(this.context, payload);
        }
        this._listeners.forEach(fn => fn({ prev, next: this.current, event, context: this.context }));
        return this;
    }

    onTransition(fn) {
        this._listeners.push(fn);
        return () => {
            this._listeners = this._listeners.filter(l => l !== fn);
        };
    }

    matches(state) {
        return this.current === state;
    }
}


const trafficLight = new StateMachine({
    initial: 'red',
    context: { count: 0 },
    states: {
        red:    { on: { NEXT: { target: 'green',  action: ctx => ({ ...ctx, count: ctx.count + 1 }) } } },
        green:  { on: { NEXT: { target: 'yellow', action: ctx => ctx } } },
        yellow: { on: { NEXT: { target: 'red',    action: ctx => ctx } } },
    },
});
