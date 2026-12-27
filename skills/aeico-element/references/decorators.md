# Decorators and static configuration

## `@prop` options

| Option | Type | Default | Description |
|---|---|---|---|
| `type` | `String`, `Number`, `Boolean`, `Array`, `Object` constructor | inferred | Constructor used for attribute deserialization |
| `reflect` | `boolean` | `true` | Reflect the JS value to the HTML attribute |
| `observe` | `boolean` | `true` | React to attribute changes from HTML / `setAttribute()` |
| `attr` | `string` | kebab-case of the property name | Custom HTML attribute name |
| `parser` | `(raw: string \| null, type?) => T` | — | Custom attribute-to-value converter |
| `formatter` | `(val: T, type?) => string \| null` | — | Custom value-to-attribute converter |

## `@prop` forms

```ts
@prop accessor label: string | undefined   // type inferred from TypeScript
@prop({ type: Number }) accessor count = 0
@prop({ type: Boolean }) accessor disabled = false
@prop({ type: Number, attr: 'max-val' }) accessor maxVal = 100
@prop({ reflect: false, observe: false }) accessor _draft = ''  // JS-only state

@prop({
  type: String,
  parser: (raw) => raw?.toUpperCase() ?? '',
  formatter: (val) => val.toLowerCase(),
}) accessor code = '';
```

### `accessor` vs field

- `@prop accessor count = 0` — supports an inline default; the default is reflected to the attribute on the first render cycle.
- `@prop count?: number` — simpler, no `accessor`; inline defaults are not reflected. Set initial values in `onPrepare` if needed.
- `accessor` does not support `?`; write `T | undefined` instead:

```ts
@prop accessor label: string | undefined   // correct
@prop accessor label?: string              // TS error
```

## `@watch`

```ts
@watch('count')
onCountChange(newValue: number, oldValue: number) {}

// Multiple props: called when any of them changes.
// newValue / oldValue refer to the specific prop that triggered the call.
@watch('min', 'max')
onRangeChange(newValue: number, oldValue: number) {
  this._validate();
}
```

## `@computed`

Applied to a getter; the result is cached and recomputed only when a declared dependency changes.

```ts
@prop({ type: Number }) accessor price = 0;
@prop({ type: Number }) accessor qty = 1;

@computed('price', 'qty')
get total() {
  return this.price * this.qty;
}
```

## Static configuration (no decorators)

Equivalent to the decorator API; useful when decorators are unsupported.

```ts
class MyEl extends AeicoElement {
  declare count: number;
  declare doubled: number;

  static props = {
    count: { type: Number },
    label: { type: String },
  };

  static computed = {
    doubled: {
      deps: ['count'],
      compute: (self: MyEl) => self.count * 2,
    },
  };

  static watchers = {
    count: 'onCountChange',   // method name string
    label: (next: unknown, prev: unknown) => console.log(next, prev),  // inline function
  };

  onCountChange(next: number, prev: number) {
    console.log(next, prev);
  }
}
```

Static config and decorators can be mixed on the same class; decorator metadata is merged with static declarations, and child-class values take priority over parent-class values.
