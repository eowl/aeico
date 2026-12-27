# aeico-view

Cursor-based DOM rendering - no virtual DOM, zero dependencies.

## Installation

```bash
npm install aeico-view
```

## Core API

| Export | Description |
|---|---|
| `build(cb)` | Declare a render structure; returns a `Renderable` (the old `html` name is a deprecated alias) |
| `render(renderable, root)` | Apply a `Renderable` to a DOM node (incremental) |
| `tags` | Proxy giving access to tag helpers outside a callback |
| `getReconciler()` | Access the active `Reconciler` inside a `render()` context |
| `withTags(provider, fn)` | Serve the `tags` proxy from a custom tag provider (SSR / tests) |

## Reconciler methods

Beyond tag helpers (`div`, `span`, `button`, …), the reconciler also exposes utility
methods that are available inside any `build()` callback:

| Method | Description |
|---|---|
| `text(content)` | Create or reconcile a `Text` node at the cursor position |
| `node(existingNode)` | Insert a pre-built `Node` or `DocumentFragment` into the tree |
| `fragment(cb)` | Build a one-time `DocumentFragment` (no reconciliation, append-only) |
| `detached(fn)` | Run builder calls outside the current build context |
| `el(tagName, props?, cb?)` | Create/reconcile an element with a dynamic tag name string |

### `text(content)` — text nodes

Inserts or reconciles a `Text` node. Inside a build context, the existing text node at
the cursor is reused and its content is updated only when changed:

```typescript
build(({ div, span, text }) => {
  div({}, () => {
    span({ className: 'label' })
    text('Hello world')  // appends a Text node as sibling of the span
    span({ className: 'suffix' })
  })
})
```

Use `text()` when you need to mix text nodes with element siblings — for example,
inline text between two `<span>` elements or text inside a `<pre>` block.

### `node(existingNode)` — insert existing DOM

Inserts a pre-built `Node` (or `DocumentFragment`) into the current parent and advances
the cursor by the correct number of top-level nodes:

```typescript
build(({ div, node }) => {
  div({}, () => {
    const prebuilt = document.createElement('span')
    prebuilt.textContent = 'Injected'
    node(prebuilt)  // inserts the pre-built element at the cursor
  })
})
```

When a `DocumentFragment` is passed, all of its children are transferred and the cursor
skips over all of them. Use this to portal pre-built subtrees or adopt externally
created nodes into the reconciled tree.

### `fragment(cb)` — one-time fragment construction

Runs `cb` inside a bare `DocumentFragment` and returns the populated fragment.
Elements inside the callback are always freshly appended — no cursor-based reconciliation:

```typescript
build(({ div, fragment, span }) => {
  const frag = fragment(() => {
    span({ textContent: 'Static' })
    span({ textContent: 'Content' })
  })
  div({}, () => {
    node(frag)  // insert the populated fragment
  })
})
```

Use `fragment()` for one-time subtree construction (e.g. initial content, template
cloning). Not suitable for re-renderable components — use a `build()` callback instead.

### `detached(fn)` — escape the build context

An engine method on `Reconciler` (not part of `Tags` - access it via `getReconciler()`).
Executes `fn` with the build context temporarily cleared (fresh-append mode, no
cursor advancement), then restores the previous context.  Elements created inside
are not reconciled and not attached - `fn`'s return value hands them to you:

```typescript
import { getReconciler, build, render } from 'aeico-view'

build(({ div, button }) => {
  div({}, () => {
    button({
      textContent: 'Add',
      '@click': () => {
        // Click handlers run after the render pass, so the context is already
        // empty and plain tag calls would work too - detached() is shown for
        // helpers that may also run *during* a build pass.
        const toast = getReconciler().detached(() => {
          const { div: d, span } = getReconciler()
          return d({ className: 'toast' }, () => {
            span({ textContent: 'Added!' })
          })
        })
        document.body.appendChild(toast)
      },
    })
  })
})
```

### `el(tagName, props?, cb?)` — dynamic tag names

Creates or reconciles an element when the tag name is not known at compile time.
Supports the same `(props?, cb?)` / `(cb)` overloads as the Proxy tag helpers:

```typescript
build(({ el, div }) => {
  const tag = isHeading ? 'h1' : 'p'
  el(tag, { textContent: 'Dynamic heading' })

  div({}, () => {
    items.forEach(item => el(item.tag, { textContent: item.label }))
  })
})
```

Prefer the Proxy shorthand (`builder.div(…)`) for statically known tags. Use `el()`
only when the tag name is determined at runtime.

## `build()` - declare structure

```typescript
import { build } from 'aeico-view'

const tpl = build(({ div, span, button }) => {
  div({ className: 'card' }, () => {
    span({ textContent: 'Hello' })
    button({ '@click': () => alert('hi'), textContent: 'Click' })
  })
})
```

The callback is **not** executed immediately. It runs when passed to `render()`.
`build` is a callback DSL, not a tagged template literal; `html` remains as a deprecated alias.
The callback receives every HTML/SVG tag helper, including document-level `html`, `head`, and `body` via `tags.html(...)` / `el('html')`; `Reconciler.patch(root, block)` applies a render pass.

## `render()` - apply to DOM

```typescript
import { build, render } from 'aeico-view'

const root = document.getElementById('app')!

function update(count: number) {
  render(
    build(({ div, button, span }) => {
      div({}, () => {
        button({ '@click': () => update(count - 1), textContent: '-' })
        span({ textContent: String(count) })
        button({ '@click': () => update(count + 1), textContent: '+' })
      })
    }),
    root,
  )
}

update(0)
```

Repeated `render()` calls on the **same root** reuse the cached `Reconciler` - only changed nodes are patched.

## Prop syntax reference

See [props-syntax.md](./props-syntax.md) for the full reference covering className maps,
style objects, event handlers, SVG, and custom elements.

## `tags` - outside callback

```typescript
import { tags } from 'aeico-view'

// Access tag helpers without destructuring in a callback.
// Must be called inside an active render() context (or `withTags`).
const { div, span } = tags
```

## `withTags()` - custom tag provider

```typescript
import { withTags } from 'aeico-view'

// Run fn with `provider` serving the global `tags` proxy.
// Used by aeico-ssr to enable `tags` during serialization; useful for tests.
withTags(provider, () => {
  // tags.div(…) resolves against provider
})
```

Only the tag provider is set - `getReconciler()` still throws inside the callback
(no engine is installed).  Stack-safe and exception-safe.

## `getReconciler()` - helper access

```typescript
import { getReconciler } from 'aeico-view'

function renderList(items: string[]) {
  // Call inside a build() callback or render()
  const { ul, li } = getReconciler()
  ul({}, () => items.forEach(item => li({ textContent: item })))
}
```

## Design notes

- No virtual DOM - a cursor tracks position in the real DOM; reconciliation is O(n) with
  the rendered node count, not the full tree.
- Per-root caching - each root node gets its own `Reconciler` stored in a `WeakMap`; GC
  handles cleanup automatically.
- Not a tagged template literal - `build` is a callback DSL with full TypeScript type safety.
- Event handlers are assigned via direct property assignment (`el.onclick = fn`), not
  `addEventListener`. Use `this.listen()` inside lifecycle hooks for managed listeners.
