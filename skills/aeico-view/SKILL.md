---
name: aeico-view
description: Use when rendering DOM with aeico-view — build() callback DSL, render(), Reconciler, tags, getReconciler, withTags. Covers props syntax (className, style, text/textContent, @event handlers, keyed lists), custom element tag helpers, el(), text(), node(), fragment(), SVG.
---

# aeico-view

Cursor-based DOM reconciler — no virtual DOM, zero dependencies. Package: `aeico-view` (also re-exported by `aeico`).

Detailed references: `references/props-syntax.md` (prop syntax, events, SVG, custom elements) and `references/reconciler-api.md` (`text`, `node`, `fragment`, `detached`, `el`, `withTags`, `getReconciler`).

## Core API

| Export | Signature | Description |
|---|---|---|
| `build` | `(cb: (t: Tags) => void) => Renderable` | Declares a render template; the callback does **not** run until `render()` |
| `render` | `(renderable: Renderable, root: Node) => void` | Applies a template to a root node (any `Node`, including `ShadowRoot`); repeated calls reuse the cached `Reconciler` |
| `tags` | proxy | Tag helpers outside the `build()` callback; must be accessed inside an active render context |
| `getReconciler` | `() => Reconciler` | Active reconciler inside a `render()` — throws outside a render context |
| `withTags` | `(provider: Tags, fn: () => T) => T` | Serves the `tags` proxy from a custom provider (SSR / tests); does **not** install a render engine |
| `Reconciler` | class | Low-level reconciler (`Tags` superset, plus `patch`, `detached`) |

## Basic usage

```ts
import { build, render } from 'aeico-view';

const tpl = build(({ div, span, button }) => {
  div({ className: 'card' }, () => {
    span({ text: 'Hello world' });
    button({ text: 'Click me', '@click': () => alert('hi') });
  });
});

render(tpl, document.querySelector('#app')!);
```

`build()` takes a **callback**, not a tagged template. Every HTML/SVG tag is a method on the callback argument; overloads are `(props?, cb?)` and `(cb)`.

```ts
override render() {
  return build(({ div, button, span }) => {
    div({}, () => {
      button({ '@click': () => this.count++, textContent: '+' });
      span({ textContent: String(this.count) });
    });
  });
}
```

## Props syntax (summary)

| Prop | Effect |
|---|---|
| `text` / `textContent` | Sets text content (escaped in SSR) |
| `className` / `class` | String, or `Record<string, boolean>` map — `{ active: true, hidden: false }` → `class="active"`. Do not mix both forms on one element |
| `style` | Object with camelCase keys; `--custom-props` supported |
| `key` | Keyed reconciliation hint — not written to the DOM |
| `'@click'`, `'@input'`, … | Registered with `addEventListener` (old listener removed on change/stale); **must** have the `@` prefix and no `on` prefix |
| `disabled`, `hidden`, … | `true` → presence-only attribute; `null`/`false` removes it |
| other string/number | `setAttribute` |
| other object | Assigned as a JS property |
| `innerHTML` | Sets raw `innerHTML` — no sanitization |

**Event handler gotcha:** always use the `'@event'` key (`'@click'`), not `onclick`. Only keys starting with `@` whose value is a function are registered with `addEventListener` and removed when they change/stale; a bare `onclick: fn` is treated as a normal attribute value (`setAttribute('onclick', …)`) and is stringified, so the handler silently never fires.

```ts
div({ className: { card: true, active: isActive } });
span({ style: { color: 'red', '--gap': '8px' } });
input({ type: 'number', min: '0', value: String(val), disabled: true, '@input': onInput });
button({ '@click': handleClick, '@pointerenter': handleHover });
```

## Keyed lists

```ts
build(({ ul, li }) => {
  ul(() => {
    for (const item of items) {
      li({ key: item.id, text: item.label });
    }
  });
});
```

Without `key`, nodes are reconciled by position; with `key`, existing DOM nodes move instead of being recreated.

## Custom elements and dynamic tags

camelCase helpers are converted to kebab-case tag names:

```ts
build(({ myWidget, benchRow }) => {
  myWidget();   // <my-widget>
  benchRow();   // <bench-row>
});
```

For runtime-determined tag names use `el()`:

```ts
build((b) => {
  b.el(isHeading ? 'h1' : 'h2', { text: title });
});
```

## Text, fragments, pre-built nodes

```ts
build((b) => {
  b.text('plain text node');                              // Text node
  b.node(existingNodeOrFragment);                         // insert existing DOM
  const frag = b.fragment(() => {                         // one-time DocumentFragment
    b.li({ text: 'a' });
    b.li({ text: 'b' });
  });
});
```

## `tags` and `getReconciler()` outside the callback

```ts
import { build, render, tags, getReconciler } from 'aeico-view';

// `tags` must be resolved inside an active render context
render(build(() => {
  const { div, span } = tags;
  div(() => {
    span({ text: 'hello' });
  });
}), root);

// Helper functions can grab the active reconciler
function badge(label: string) {
  const b = getReconciler();
  b.span({ className: 'badge', text: label });
}
```

`detached(fn)` (engine method, via `getReconciler().detached`) runs builder calls outside the current build context — use it for shared helpers that must not advance the cursor during a render pass.

## SVG

SVG-only tags switch namespace automatically:

```ts
build(({ svg, circle, path }) => {
  svg({ viewBox: '0 0 24 24', width: '24', height: '24' }, () => {
    circle({ cx: '12', cy: '12', r: '10', fill: 'currentColor' });
    path({ d: 'M5 12 L19 12', stroke: 'white', strokeWidth: '2' });
  });
});
```

## Vanilla `HTMLElement` usage (no base class)

`aeico-view` works with any `HTMLElement`; call `render()` yourself whenever state changes:

```ts
class MyCounter extends HTMLElement {
  #count = 0;
  shadow = this.attachShadow({ mode: 'open' });

  connectedCallback() { this.#render(); }
  #render() {
    render(build(({ button, span }) => {
      button({ text: '++', '@click': () => { this.#count++; this.#render(); } });
      span({ text: String(this.#count) });
    }), this.shadow);
  }
}
customElements.define('my-counter', MyCounter);
```
