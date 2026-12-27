# aeico-view reconciler API

## Utility methods inside `build()`

| Method | Description |
|---|---|
| `text(content)` | Create or reconcile a `Text` node at the cursor position |
| `node(existingNode)` | Insert a pre-built `Node` or `DocumentFragment` into the tree |
| `fragment(cb)` | Build a one-time `DocumentFragment` (append-only, no reconciliation) |
| `detached(fn)` | Run builder calls outside the current build context |
| `el(tagName, props?, cb?)` | Create/reconcile an element with a dynamic tag name string |

### `text(content)`

Reuses the existing text node at the cursor and updates only when changed. Use it to mix text nodes with element siblings.

```ts
build(({ div, span, text }) => {
  div({}, () => {
    span({ className: 'label' });
    text('Hello world');
    span({ className: 'suffix' });
  });
});
```

### `node(existingNode)`

Inserts a pre-built `Node` (or `DocumentFragment`) at the cursor; a fragment donates all children and the cursor advances by their count.

```ts
build(({ div, node }) => {
  div({}, () => {
    const prebuilt = document.createElement('span');
    prebuilt.textContent = 'Injected';
    node(prebuilt);
  });
});
```

### `fragment(cb)`

Runs `cb` in a bare `DocumentFragment`; elements are freshly appended (no cursor reconciliation). Suitable for one-time subtree construction, not re-renderable components.

```ts
build(({ div, fragment, node, span }) => {
  const frag = fragment(() => {
    span({ textContent: 'Static' });
    span({ textContent: 'Content' });
  });
  div({}, () => {
    node(frag);
  });
});
```

### `detached(fn)`

Engine method on `Reconciler` (via `getReconciler()`), not part of `Tags`. Temporarily clears the build context, runs `fn` in fresh-append mode, then restores the context. Elements created are not reconciled and not attached.

```ts
import { getReconciler, build } from 'aeico-view';

build(({ div, button }) => {
  div({}, () => {
    button({
      textContent: 'Add',
      '@click': () => {
        const toast = getReconciler().detached(() => {
          const { div: d, span } = getReconciler();
          return d({ className: 'toast' }, () => {
            span({ textContent: 'Added!' });
          });
        });
        document.body.appendChild(toast);
      },
    });
  });
});
```

Inside a synchronous render pass, plain tag calls advance the cursor — wrap helpers that must not disturb traversal in `detached()`. Event handlers run after the render pass, so they are already in fresh-append mode.

### `el(tagName, props?, cb?)`

For tag names known only at runtime. Prefer the proxy shorthand (`builder.div(...)`) for static tags.

```ts
build(({ el, div }) => {
  const tag = isHeading ? 'h1' : 'p';
  el(tag, { textContent: 'Dynamic heading' });

  div({}, () => {
    items.forEach((item) => el(item.tag, { textContent: item.label }));
  });
});
```

## `withTags(provider, fn)`

Runs `fn` while `provider` serves the `tags` proxy. Stack-safe; restores the previous provider on return or throw. Sets the **tag provider only** — `getReconciler()` still throws inside `fn` unless a render engine is also active.

```ts
import { withTags } from 'aeico-view';

withTags(serializer, () => {
  // `tags.div(...)` resolves against `serializer`
});
```

## `getReconciler()`

Returns the `Reconciler` executing inside a `render()` call; throws outside a render context.

```ts
import { getReconciler, build, render } from 'aeico-view';

function badge(label: string) {
  const b = getReconciler();
  b.span({ className: 'badge', text: label });
}

render(build(() => {
  badge('new');
}), root);
```

## How the cursor reconciler works

On each render pass the `Reconciler` walks the existing child list in lock-step with the render callback. Nodes at the current position with the right tag are reused; only changed props are written; nodes no longer visited are removed. No diff tree is allocated. The reconciler maintains a parent stack and a per-level child cursor.

## ShadowRoot roots

```ts
const shadow = host.attachShadow({ mode: 'open' });
render(build(({ div }) => { div({ text: 'shadow content' }); }), shadow);
```
