---
name: aeico-ssr
description: Use when server-side rendering Aeico templates or components without a DOM — renderHtml(), renderToString(), HtmlSerializer, renderToString with Declarative Shadow DOM (DSR) for hydration, slot content, or fixing SSR-incompatible component code. Package: aeico-ssr.
---

# aeico-ssr

Server-side rendering for Aeico — serialize `build()` templates and Aeico components to HTML strings with **no DOM dependency**. Works in Node.js, Edge Runtime (Cloudflare Workers, Vercel Edge Functions), and at build time (SSG).

Package: `aeico-ssr` (optional and standalone). Peer dependencies: `aeico-view` (always), `aeico-element` (optional — only needed for `renderToString`).

```bash
npm install aeico-ssr
```

Details: `references/serialization.md` (serialization rules, `HtmlSerializer`), `references/ssr-constraints.md` (lifecycle-in-SSR table, `onPrepare` pitfall, async data, hydration).

## `renderHtml(renderable)` — template → HTML string

```ts
import { build } from 'aeico-view';
import { renderHtml } from 'aeico-ssr';

const result = build(({ div, span }) => {
  div({ className: 'card' }, () => {
    span({ textContent: 'Hello SSR' });
  });
});

renderHtml(result);
// '<div class="card"><span>Hello SSR</span></div>'
```

## `renderToString(ComponentClass, props?, slotContent?)` — component → HTML string

Serializes a component class to the host element markup including reflected attributes and inner markup, without instantiating the element or touching the DOM.

```ts
import { renderToString } from 'aeico-ssr';
import { MyCounter } from './my-counter';

renderToString(MyCounter, { count: 5 });
// '<my-counter count="5"><template shadowrootmode="open"><div>5</div></template></my-counter>'
```

- Shadow DOM is the default (`static useShadowDOM = true`): inner markup is inside `<template shadowrootmode="open">` (Declarative Shadow DOM). Clients hydrate with **zero extra configuration** — `AeicoElement` guards `attachShadow` so the existing DSR shadow root is reused, and the first `render()` reconciles in place.
- `static useShadowDOM = false` emits inner markup directly inside the host (`<my-light label="hello"><p>hello</p></my-light>`).
- `static styles` are injected as a `<style>` tag inside the template before the markup.
- Props are coerced to the types declared in `static props` (so `{ count: '5' }` becomes `5`).
- `static computed` properties are wired up as lazy getters.
- Tag name comes from `customElements.getName()` — the component must be `define()`d with a hyphenated name, otherwise `renderToString` throws.
- **Slots:** pass a `Renderable` as the third argument; top-level elements with `slot="name"` fill named slots (no `slot` attribute fills the default slot).

```ts
renderToString(AeNavbar, { siteTitle: 'Docs' }, build(({ a }) => {
  a({ slot: 'brand', href: '/', text: 'Docs' });
  a({ slot: 'start', href: '/guide', text: 'Guide' });
}));
```

## `HtmlSerializer` — low-level string builder

Mirrors the `Reconciler` API via a proxy; used internally by `renderHtml` and `renderToString`. Methods: `toString()`, `reset()`, `text()`, `fragment()`, `detached()`, `node()` (no-op), `el()`.

```ts
import { HtmlSerializer } from 'aeico-ssr';

const s = new HtmlSerializer();
(s as any).div({ className: 'box' }, () => {
  (s as any).span({ text: 'hello' });
});
s.toString(); // '<div class="box"><span>hello</span></div>'
```

## SSR constraints (the important rules)

1. **`render()` must be a pure function of props** (and `static computed` / `@computed` derived values). Lifecycle methods do **not** run during SSR:

   | Lifecycle | Runs in SSR? |
   |---|---|
   | `render()` | Yes |
   | `computed` (static or decorator) | Yes |
   | `onPrepare()` | No |
   | `onMounted()` / `onUpdated()` | No |
   | `connectedCallback()` | No |

   PITFALL: computing derived state in `onPrepare` (e.g. `this.formattedPrice`) and reading it in `render()` yields `undefined` on the server. Derive inline in `render()`, or declare it as a computed property (which works on both client and server).

2. **`tags` works in SSR; `getReconciler()` does not.** `renderHtml` / `renderToString` install the serializer as the tag provider via `withTags`, so `import { tags } from 'aeico-view'` works. `getReconciler()` throws during SSR (client-only).

3. **No data fetching in components.** Fetch at the route/framework level and pass the data as props:

   ```ts
   const user = await fetchUser(req.params.id);
   const html = renderToString(UserCard, { name: user.name, avatar: user.avatar });
   ```

4. **Events are stripped** (`@…` props), complex object props (arrays, DOM refs) are skipped, boolean `true` becomes presence-only attributes, text/attribute values are HTML-escaped.

5. **Hydration needs no special step** — deploy DSR markup and load the same component definitions on the client; the first `render()` adopts existing nodes.

## Choosing between the two

| | `renderHtml` | `renderToString` |
|---|---|---|
| Input | `Renderable` from `build()` | Component class + props |
| Output | HTML fragment | Complete host element HTML |
| Shadow / Light DOM, `static styles`, slots | No | Yes |
| Requires `aeico-element` | No | Yes |

## Import note

Use `import { computed } from 'aeico-element'` — there is no `aeico-element/decorators` subpath export.
