# aeico-ssr serialization rules and `HtmlSerializer`

## Serialization rules (`renderHtml` / `renderToString`)

| Prop | Behaviour |
|---|---|
| `text` / `textContent` | Emitted as HTML-escaped text content |
| `className` / `class` (string) | `class="…"` |
| `className` / `class` (object) | Truthy keys joined: `{ active: true, hidden: false }` → `class="active"` |
| `style` (object) | Inline style; camelCase → kebab-case; CSS custom properties (`--foo`) kept as-is |
| `key` | Emitted as `data-key="…"` |
| `disabled: true` / boolean `true` | Presence-only attribute (e.g. `disabled`) |
| `disabled: false` / `null` / `undefined` | Attribute omitted entirely |
| `'@click'` / any `@…` event handler | **Stripped** — events are client-only |
| Complex object props (arrays, DOM refs) | **Skipped** — cannot be serialized as attributes |
| Void elements (`br`, `hr`, `input`, …) | No closing tag |
| camelCase tag name (e.g. `myCounter`) | Converted to kebab-case: `<my-counter>` |

## Security

All text content and attribute values are HTML-escaped before being emitted (`&`, `<`, `>`, `"`); event handlers are stripped entirely.

## `HtmlSerializer` methods

| Method | Description |
|---|---|
| `toString()` | Returns the accumulated HTML string |
| `reset()` | Clears the buffer so the instance can be reused |
| `text(content)` | Appends an HTML-escaped text node |
| `fragment(cb)` | Runs `cb` inline without wrapping in a tag |
| `detached(fn)` | Executes `fn` directly (no-op context switch — SSR has no stateful render context) |
| `node(_existingNode)` | No-op — client-only; the node will be rendered on upgrade |
| `el(tagName, props?, cb?)` | Explicit dynamic-tag API (same as client-side `Reconciler.el`) |

`HtmlSerializer` is typed separately from `Reconciler` (to avoid DOM dependencies); use `as any` or `as unknown as Reconciler` when passing it where a `Reconciler` is expected.

## `renderToString` internals worth knowing

- Tag name is resolved via `customElements.getName()` — a tag name without a hyphen throws.
- Props are coerced using `static props` type declarations (`Number`, `Boolean`, `String`, `Array`, `Object`).
- `static computed` and `@computed` are installed as lazy getters on the render context.
- When `static styles` is declared, a `<style>` tag is injected inside the template immediately before the inner markup.
- `renderToString` builds a plain render context via `Object.create(ComponentClass.prototype)` and assigns props directly — it never calls `new ComponentClass()`.
- Slot content: the optional third argument is a `Renderable`; `slot="name"` attributes on top-level elements fill named slots, no attribute fills the default slot. The same `Renderable` can be reused across many `renderToString` calls.
