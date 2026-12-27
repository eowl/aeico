---
name: aeico-signals
description: Use when working with standalone TC39 Signals (Stage 1 proposal) reactive primitives from aeico-signals — Signal.State, Signal.Computed, Signal.subtle.Watcher, untrack, currentComputed, introspection helpers, and building effect() helpers. Package: aeico-signals.
---

# aeico-signals

TC39 Signals (Stage 1 proposal) polyfill for the Aeico ecosystem. Zero runtime dependencies; works in any modern JavaScript environment. Independent from `aeico-element` / `aeico-view`.

Package: `aeico-signals`.

Reference: `references/api.md` (full API: options, error caching, introspection, watched/unwatched callbacks).

## Quick start

```ts
import { Signal } from 'aeico-signals';

const count = new Signal.State(0);
const doubled = new Signal.Computed(() => count.get() * 2);

console.log(doubled.get()); // 0
count.set(3);
console.log(doubled.get()); // 6
```

## Architecture

```
Signal.State  --- push ->  Signal.Computed  --- push ->  Signal.subtle.Watcher
   (source)                    (derived)                       (consumer / scheduler)
```

- **State** stores a value and notifies downstream on `set()`.
- **Computed** lazily re-evaluates its callback when a dependency changes; the result is cached until stale. Reads inside the callback are tracked automatically.
- **Watcher** is a low-level scheduler handle — it fires `notify` **synchronously** on the first change after `watch()` and exposes `getPending()` to retrieve stale computeds for re-evaluation.

## `Signal.State<T>`

```ts
const count = new Signal.State(0);
count.get(); // 0
count.set(1);
count.get(); // 1
```

| Method | Description |
|---|---|
| `get(): T` | Read the value; registers as a dependency when called inside a `Computed` |
| `set(value: T): void` | Write a new value; propagates to dependents if it changed (per `equals`) |

Constructor: `new Signal.State(initialValue, options?)`.

## `Signal.Computed<T>`

```ts
const doubled = new Signal.Computed(() => count.get() * 2);
doubled.get(); // runs callback, caches result
count.set(5);
doubled.get(); // re-runs callback → 10
```

- Constructor: `new Signal.Computed(cb, options?)`.
- `get()` returns the cached value, re-evaluating when stale; cached errors are re-thrown until a dependency changes and the callback succeeds.

## `Signal.subtle.Watcher` — building effects

**Important:** Do not read or write any Signal inside the watcher's `notify` callback. Its only job is to schedule work (e.g. `queueMicrotask`).

```ts
function effect(cb: () => void): () => void {
  const w = new Signal.subtle.Watcher(() => {
    queueMicrotask(() => {
      for (const s of w.getPending()) s.get(); // re-evaluate stale computeds
      w.watch(); // re-arm for the next change
    });
  });
  const c = new Signal.Computed(cb);
  w.watch(c);
  c.get(); // initial evaluation
  return () => w.unwatch(c);
}

const name = new Signal.State('World');
const stop = effect(() => console.log(`Hello, ${name.get()}!`));
name.set('世界'); // logs on the next microtask
stop();
```

| Method | Description |
|---|---|
| `watch(...signals)` | Add signals to the watched set and arm the watcher; no args re-arms after `notify` |
| `unwatch(...signals)` | Remove signals from the watched set |
| `getPending()` | Return directly-watched `Computed` signals that are dirty or checked |

## `Signal.subtle` utilities

| Utility | Description |
|---|---|
| `untrack(cb)` | Run `cb` without tracking reads |
| `currentComputed()` | The `Computed` currently evaluating, or `null` |
| `introspectSources(signal)` | Dependencies of a `Computed`, or directly-watched signals of a `Watcher` |
| `introspectSinks(signal)` | Active consumers of a `State`/`Computed` |
| `hasSinks(signal)` | Whether a signal is currently observed |
| `hasSources(signal)` | Whether a signal has dependencies |
| `watched` / `unwatched` | Option keys — callbacks on first subscriber / last unsubscribe |

## Options

```ts
interface SignalOptions<T> {
  equals?: (this: ..., a: T, b: T) => boolean;   // default Object.is
  [Signal.subtle.watched]?: (this: ...) => void;
  [Signal.subtle.unwatched]?: (this: ...) => void;
}
```

```ts
import { Signal } from 'aeico-signals';
const { watched, unwatched } = Signal.subtle;

const tick = new Signal.State(0, {
  [watched]() { this._timer = setInterval(() => tick.set(tick.get() + 1), 1000); },
  [unwatched]() { clearInterval((this as any)._timer); },
});
```

## Import note

Named top-level exports also exist for the subtle helpers (`Watcher`, `untrack`, `currentComputed`, `introspectSources`, `introspectSinks`, `hasSinks`, `hasSources`, `watched`, `unwatched`, plus classes `StateSignal`, `ComputedSignal`). The canonical usage is via the `Signal` namespace shown above.
