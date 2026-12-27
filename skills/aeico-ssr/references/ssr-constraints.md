# aeico-ssr constraints and hydration

## Lifecycle in SSR

| Lifecycle | Runs in SSR? | Notes |
|---|---|---|
| `render()` | Yes | Always called — generates the HTML |
| `static computed` / `@computed` | Yes | Installed as lazy getters on the render context |
| `onPrepare()` | No | See pitfall below |
| `onMounted()` | No | Correct — browser-only (DOM queries, listeners, animations) |
| `onUpdated()` | No | Correct — reactive update cycle is browser-only |
| `connectedCallback()` | No | Correct — browser-only |

## The `onPrepare` pitfall

Using `onPrepare` to compute values that `render()` then reads breaks on the server, because `onPrepare` does not run in SSR:

```ts
// SSR-UNFRIENDLY: render() depends on state set in onPrepare
class ProductCard extends AeicoBase {
  static props = { rawPrice: { type: Number } };
  rawPrice?: number;
  formattedPrice?: string; // not a prop — invisible to renderToString

  protected onPrepare() {
    this.formattedPrice = `¥${((this.rawPrice ?? 0) / 100).toFixed(2)}`;
  }

  protected render() {
    return build(({ span }) => span({ text: this.formattedPrice })); // undefined in SSR
  }
}
```

Fix — make `render()` a pure function of props:

**Option A — derive inline in `render()`:**

```ts
protected render() {
  const formatted = `¥${((this.rawPrice ?? 0) / 100).toFixed(2)}`;
  return build(({ span }) => span({ text: formatted }));
}
```

**Option B — declare as `static computed` (works on client and server):**

```ts
static computed = {
  formattedPrice: {
    deps: ['rawPrice'],
    compute: (ctx: ProductCard) => `¥${((ctx.rawPrice ?? 0) / 100).toFixed(2)}`,
  },
};
declare formattedPrice: string;
```

**Option B with decorators:**

```ts
import { computed } from 'aeico-element';   // NOT 'aeico-element/decorators'

@computed('rawPrice')
get formattedPrice() {
  return `¥${((this.rawPrice ?? 0) / 100).toFixed(2)}`;
}
```

## Async data

Data fetching in `onMounted` cannot run during SSR. Fetch at the route/framework level and pass data as props:

```ts
// server route
const user = await fetchUser(req.params.id);
const html = renderToString(UserCard, { name: user.name, avatar: user.avatar });
```

Same constraint as React Server Components, Nuxt `asyncData`, and SvelteKit `load` — components receive initial data through their public interface.

## `tags` vs `getReconciler()` in SSR

- `import { tags } from 'aeico-view'` works inside `renderHtml` / `renderToString` (they install the serializer as the tag provider via `withTags`). Render helpers that reach tag helpers indirectly behave identically on client and server.
- `getReconciler()` remains **client-only**: SSR installs a tag provider but no render engine, so calling it inside an SSR render throws.

## Hydration (Declarative Shadow DOM)

No special hydration step is required.

Server output for a shadow-DOM component (`static useShadowDOM = true`, the default):

```html
<my-counter count="5">
  <template shadowrootmode="open">
    <div>5</div>
  </template>
</my-counter>
```

On the client, `AeicoElement` / `AeicoBase` guard `attachShadow` so they do not overwrite a DSR shadow root the browser already created. The first `render()` runs a normal reconciliation pass against the existing nodes, adopting them in place with minimal DOM mutations.

## Summary rule

> If the initial visual output of a component depends solely on its props (and computed properties derived from props), it is SSR-compatible with zero changes. Lifecycle methods that perform DOM operations, set up listeners, or trigger side effects are browser-only by design.
