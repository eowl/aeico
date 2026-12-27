# aeico-view prop syntax reference

All props are passed as a plain object to any tag helper inside an `build()` callback.

## `className`

```ts
// Static string
div({ className: 'card' });
div({ className: 'card active selected' });

// Conditional map — truthy keys are included, joined with a space
div({ className: { card: true, active: isActive, disabled: isDisabled } });
```

Do not mix string and map on the same element — pick one form.

## `textContent` / `text`

```ts
span({ textContent: 'Hello world' });
span({ textContent: String(this.count) });
```

## `innerHTML`

Sets the element's `innerHTML` directly. **No sanitization** is performed.

```ts
div({ innerHTML: '<strong>Bold text</strong>' });
```

## `style`

Plain object with camelCase CSS names; CSS custom properties (`--foo`) are kept as-is.

```ts
div({ style: { color: 'red' } });
div({ style: {
  backgroundColor: '#eee',
  fontSize: '14px',
  borderRadius: '4px',
  display: 'flex',
  alignItems: 'center',
} });
```

## `id`, `part`, `role` and HTML attributes

```ts
div({ id: 'main', part: 'container', role: 'region' });

input({
  type: 'number',
  min: '0',
  max: '100',
  value: String(val),
  disabled: true,
  required: true,
});

a({ href: '/home', target: '_blank', rel: 'noopener noreferrer' });
img({ src: '/logo.png', alt: 'Logo', width: '48', height: '48' });
```

Boolean `true` values are written as presence-only attributes; `null` / `false` removes the attribute.

## Event handlers

Declared with an `@` prefix followed by the DOM event name (**no `on` prefix**). Bound via `addEventListener`; the old listener is removed when the handler changes.

```ts
button({ '@click': handleClick, textContent: 'Submit' });

input({
  '@input': (e) => (this.value = (e.target as HTMLInputElement).value),
  '@focus': () => (this.focused = true),
  '@blur': () => (this.focused = false),
});

div({
  '@mouseenter': () => (this.hovered = true),
  '@mouseleave': () => (this.hovered = false),
});
```

**Do not** pass a function to a bare `onclick` / `oninput` prop — only `@`-prefixed keys are turned into listeners (and removed when changed). A bare key becomes a regular attribute value via `setAttribute`, stringifying the function, so the handler silently never fires.

For managed listeners that auto-clean up on component disconnect, use `this.listen()` from a lifecycle hook (`onMounted`, `onUpdated`) in `AeicoElement` components.

## Children callback

Pass a function as the second argument to nest children; when no props are needed, the callback can be the only argument.

```ts
div({ className: 'wrapper' }, () => {
  header({}, () => {
    h1({ textContent: 'Title' });
  });
  main({ id: 'content' }, () => {
    p({ textContent: 'Body text' });
  });
});

ul(() => {
  items.forEach((item) => li({ textContent: item.label }));
});
```

## SVG

Known SVG-only tags switch to the SVG namespace automatically.

```ts
build(({ svg, circle, path, rect, line }) => {
  svg({ viewBox: '0 0 24 24', width: '24', height: '24' }, () => {
    circle({ cx: '12', cy: '12', r: '10', fill: 'currentColor' });
    path({ d: 'M5 12 L19 12', stroke: 'white', strokeWidth: '2' });
  });
});
```

## Custom elements

Tag names containing a hyphen are available as camelCase helpers; the runtime converts back to kebab-case.

```ts
build(({ myCounter, uiButton, appHeader }) => {
  appHeader({ title: 'My App' });
  myCounter({ count: 5 });
  uiButton({ label: 'Submit', disabled: true });
});
// <app-header title="My App">, <my-counter count="5">, <ui-button label="Submit" disabled>
```
