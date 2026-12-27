---
name: aeico-element
description: Use when building a Web Component with Aeico — extends AeicoElement or AeicoBase. Covers @prop, @watch, @computed, static props/watchers/computed, lifecycle hooks (onPrepare, onUpdated, onMounted), render(), static styles, emit/listen, and define().
---

# aeico-element

Reactive Web Component base classes and decorators. Package: `aeico-element`. `aeico-view` is installed automatically as its dependency.

For full prop options, see `references/decorators.md`. For lifecycle order and event details, see `references/lifecycle.md`.

## Base classes

| Class | Styles | Use for |
|---|---|---|
| `AeicoElement` | `static styles` → `adoptedStyleSheets` / `<style>` | Most components (default) |
| `AeicoBase` | None | Style-free utility components |

Both share the reactive prop system, lifecycle hooks, decorators, `emit` / `listen`, and `static define(name)`.

```ts
import { AeicoElement, prop, watch, computed } from 'aeico-element';
import { html } from 'aeico-element';

class MyCounter extends AeicoElement {
  @prop({ type: Number }) accessor count = 0;

  @computed('count')
  get doubled() {
    return this.count * 2;
  }

  @watch('count')
  onCountChange(next: number, prev: number) {
    console.log(`${prev} -> ${next}`);
  }

  override render() {
    return html(({ div, button, span }) => {
      div({}, () => {
        button({ '@click': () => this.count--, textContent: '-' });
        span({ textContent: `${this.count} (${this.doubled})` });
        button({ '@click': () => this.count++, textContent: '+' });
      });
    });
  }

  static override styles = `button { padding: 4px 8px; }`;
}

MyCounter.define('my-counter');
```

## `@prop`

Declares a reactive property; changing it schedules a batched re-render.

```ts
@prop accessor label: string | undefined        // type inferred, reflected to `label` attr
@prop({ type: Number }) accessor count = 0
@prop({ type: Boolean }) accessor disabled = false   // presence-only attribute
@prop({ type: Number, attr: 'max-val' }) accessor maxVal = 100
@prop({ reflect: false, observe: false }) accessor _draft = ''  // JS-only state
```

Options: `type`, `reflect` (default `true`), `observe` (default `true`), `attr` (default kebab-case of the prop name), `parser(raw, type?)`, `formatter(val, type?)`.

`accessor` with an inline default reflects that default on the first render; a plain field `@prop count?: number` does not. Do not use the `?` modifier with `accessor` — write `string | undefined` instead.

## `@watch` and `@computed`

```ts
@watch('count')                      // single prop
@watch('min', 'max')                 // any listed prop; newValue/oldValue are for the changed one
onRangeChange(next: number, prev: number) {}

@computed('price', 'qty')            // getter re-evaluated only when a dependency changes
get total() {
  return this.price * this.qty;
}
```

Watchers run before `render()` in the same cycle.

## Without decorators

Static class fields are the equivalent API. They can be mixed with decorators; child-class values win.

```ts
class MyCounter extends AeicoElement {
  declare count: number;

  static props = {
    count: { type: Number },
  };

  static watchers = {
    count: 'onCountChange',                              // method name
    label: (next: unknown, prev: unknown) => {},        // or inline function
  };

  static computed = {
    doubled: {
      deps: ['count'],
      compute: (self: MyCounter) => self.count * 2,
    },
  };

  onCountChange(next: number, prev: number) {}
}
```

## `render()` — returns `html(...)`

```ts
import { html } from 'aeico-element';   // component render helper (omits html/head/body tag helpers)

override render() {
  return html(({ button, span }) => {
    button({ '@click': () => this.count++, textContent: '+' });
    span({ textContent: String(this.count) });
  });
}
```

Tag helpers return real DOM elements and can be captured; see the `aeico-view` skill for the full DSL, props syntax, and keyed lists.

## Lifecycle (per update)

```
onPrepare(changedProps)    return false to abort the cycle
  watchers
    render()
      onUpdated(changedProps)
        onMounted(changedProps)   first render only
```

`changedProps` is a `Map<propName, oldValue>`.

- `onPrepare` — before each update; return `false` to abort (no watchers, no render).
- `onUpdated` — after every render; safe to measure DOM or emit events.
- `onMounted` — once after the first render, in the document; set up spans, focus, observers.

```ts
override onMounted() {
  this.queryElement<HTMLInputElement>('input')?.focus();
  this.listen(window, 'resize', this._onResize, { passive: true });
}
```

## Styles

`static styles` — string or array of strings (`StyleResult` instances also accepted):

```ts
static override styles = `:host { display: block; }`;
static override styles = [baseStyles, `button { color: red; }`];
```

Shadow DOM is on by default. Set `static useShadowDOM = false` to render to the light DOM, or override `static shadowOptions: ShadowRootInit`.

## Events

```ts
this.emit('change', { detail: { value: this.count } });   // bubbles + composed by default
this.emit(this.shadowRoot!, 'internal', { bubbles: false });
this.listen('click', this._onClick);                     // auto-removed on disconnect
this.listen(document, 'keydown', this._onKeyDown);
```

- `emit` / `listen` are protected methods on the component.
- Call `listen()` from lifecycle hooks (`onMounted`, `onUpdated`), **not** inside `render()` — it throws there. Use declarative `'@event'` props in templates instead.
- If you override `disconnectedCallback`, call `super.disconnectedCallback()` (it cleans up tracked listeners).

## TypeScript helpers

```ts
import type { InferProps } from 'aeico-element';

type MyElProps = InferProps<typeof MyEl>;  // { count: number; label: string | undefined; ... }
```

## Import note

`prop` is exported by both `aeico` and `aeico-element`; `watch` and `computed` are exported **only** by `aeico-element`. From the meta package use:

```ts
import { AeicoElement, prop } from 'aeico';
import { watch, computed } from 'aeico-element';
```
