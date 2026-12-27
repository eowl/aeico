# Lifecycle, styles, events and types

## Lifecycle order

Each update cycle runs:

```
onPrepare(changedProps)      return false to abort the cycle
  watchers run
    render()                 return an html(...) result
      onUpdated(changedProps)
        onMounted(changedProps)   first render only
```

`changedProps` is a `Map<string, unknown>`: each key is a property name, each value is the **old** value before the change.

### `onPrepare`

Called before each render cycle. Return `false` to abort — watchers and `render()` will not run.

```ts
override onPrepare(changedProps: Map<string, unknown>): boolean | void {
  if (changedProps.size === 1 && changedProps.has('_loading')) return false;
}
```

### `onUpdated`

Called after every render cycle. Safe to read updated DOM measurements or dispatch events.

```ts
override onUpdated(changedProps: Map<string, unknown>): void {
  if (changedProps.has('open')) {
    this.emit('toggle', { detail: { open: this.open } });
  }
}
```

### `onMounted`

Called once after the first render; the shadow DOM is populated and the element is connected.

```ts
override onMounted(): void {
  this.queryElement<HTMLInputElement>('input')?.focus();
  this.listen(window, 'resize', this._onResize, { passive: true });
}
```

## Styles (`AeicoElement` only)

```ts
static styles = `
  :host  { display: block; }
  button { padding: 4px 8px; }
`;

// Array — merged in order, useful for sharing base styles
static styles = [baseButtonStyles, `button { color: red; }`];
```

`AeicoElement` uses `adoptedStyleSheets` when supported, falling back to a `<style>` tag in the shadow root.

## Events

### `emit`

Dispatches a custom event from the component (bubbles + composed by default).

```ts
this.emit('change', { detail: { value: this.count } });
this.emit('close');
this.emit(this.shadowRoot!, 'internal-change', { bubbles: false });
```

### `listen`

Adds a tracked event listener that is automatically removed on disconnect.

```ts
this.listen('click', this._onClick);                 // on the component itself
this.listen(document, 'keydown', this._onKeyDown);
this.listen(window, 'resize', this._onResize, { passive: true });
```

Do not call `listen()` inside `render()` — it throws; use declarative `@event` props in `html()` templates instead.

## TypeScript helpers

```ts
import type { InferProps } from 'aeico-element';

type MyElProps = InferProps<typeof MyEl>;
// { count: number; label: string | undefined; disabled: boolean; ... }
```

```ts
interface Prop<T = unknown> {
  type?: StringConstructor | NumberConstructor | BooleanConstructor
       | ArrayConstructor | ObjectConstructor;
  reflect?: boolean;   // default true
  observe?: boolean;   // default true
  attr?: string;
  parser?: (value: string | null, type?: PropertyType) => T;
  formatter?: (value: T, type?: PropertyType) => string | null;
}
```

## Registration and shadow options

```ts
MyEl.define('my-el');                 // name must contain a dash; defining the same class twice is a no-op
MyEl.create({ count: 3 });            // returns a new instance with props assigned (AeicoElement)

static useShadowDOM = false;          // render to light DOM
static shadowOptions: ShadowRootInit = { mode: 'open', delegatesFocus: false };
```
