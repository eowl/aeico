# aeico-signals API reference

## Error caching in `Computed`

If the callback throws, the error is cached and re-thrown on every subsequent `get()` until a dependency changes and the callback succeeds.

```ts
const s = new Signal.State(0);
const c = new Signal.Computed(() => {
  if (s.get() === 0) throw new Error('zero!');
  return s.get() * 10;
});

try { c.get(); } catch (e) { /* Error: zero! */ }
s.set(3);
c.get(); // 30 — error cleared
```

## `Signal.subtle.Watcher` details

Constructor: `new Signal.subtle.Watcher(notify: (this: Watcher) => void)`.

- `notify` fires synchronously the first time any watched dependency changes after each `watch()` call.
- Do not read or write signals inside `notify`; schedule the work instead:

```ts
const watcher = new Signal.subtle.Watcher(function notify() {
  queueMicrotask(() => {
    for (const s of watcher.getPending()) s.get();
    watcher.watch();
  });
});
```

- Must re-arm with `watcher.watch()` (no args) after handling a notification, otherwise it will not fire again.

## Introspection

```ts
const a = new Signal.State(1);
const b = new Signal.Computed(() => a.get() + 1);
b.get();
Signal.subtle.introspectSources(b); // [a]
```

- `introspectSources(signal)` — dependencies of a `Computed`, or directly-watched signals of a `Watcher`.
- `introspectSinks(signal)` — active consumers (Computeds and Watchers) currently watching a State or Computed.
- `hasSinks(signal)` — `true` if observed by at least one Watcher (directly or transitively).
- `hasSources(signal)` — `true` if the Computed or Watcher has at least one source.

## `untrack`

```ts
Signal.subtle.untrack(() => {
  console.log(someSignal.get()); // read without tracking
});
```

Use only when the untracked read can never affect correctness.

## `currentComputed()`

```ts
const c = new Signal.Computed(() => {
  Signal.subtle.currentComputed() === c; // true
  return 42;
});
```

## `watched` / `unwatched` options

```ts
import { Signal } from 'aeico-signals';
const { watched, unwatched } = Signal.subtle;

function lazyInterval(ms: number) {
  const tick = new Signal.State(0, {
    [watched]() { this._timer = setInterval(() => tick.set(tick.get() + 1), ms); },
    [unwatched]() { clearInterval((this as any)._timer); },
  });
  return tick;
}
```

The callbacks are invoked with `frozen = true` when the signal gains its first subscriber / loses its last one.

## `equals`

```ts
interface SignalOptions<T> {
  equals?: (this: Signal.State<T> | Signal.Computed<T>, a: T, b: T) => boolean;
}
```

Called on `set()` and after a Computed re-evaluation; return `true` to suppress propagation. Defaults to `Object.is`.

## Reactivity semantics

- Reads inside a `Computed` callback are automatically tracked. Reads outside, or inside `untrack`, are not.
- `Computed` is lazy and cached: the callback only runs on `get()` when stale.
- `State.set()` propagates to dependents only when the value changed per `equals`.

## Conformance

Targets the [TC39 Signals proposal](https://github.com/tc39/proposal-signals) at Stage 1; API shape matches the proposal's polyfill reference implementation and may evolve.
