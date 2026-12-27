---
name: aeico
description: Use when developing a project that depends on the aeico framework (import { ... } from 'aeico'). Overview of what 'aeico' exports, how it relates to the per-package skills, and which skill to read next.
---

# aeico — entry point

`aeico` is a meta package that re-exports the two core packages:

- `aeico-element` — reactive Web Component base classes (`AeicoElement`, `AeicoBase`) and decorators (`prop`, `watch`, `computed`).
- `aeico-view` — a cursor-based DOM reconciler and `build()` callback DSL (`build`, `render`, `tags`, `Reconciler`).

Install: `npm install aeico` (this installs `aeico-element` and `aeico-view` as dependencies).

Optional packages are **not** included and must be installed separately: `aeico-localize`, `aeico-ssr`, `aeico-signals`.

## What `import ... from 'aeico'` actually exports

| From `aeico` | Origin |
|---|---|
| `AeicoBase`, `AeicoElement` | aeico-element |
| `prop` | aeico-element |
| `getCurrentContext`, `styleStore`, `StyleResult`, `supportAdoptStyle` | aeico-element |
| `Reconciler`, `build`, `render`, `getReconciler`, `tags` | aeico-view |
| types: `AeicoElementProps`, `AeicoBaseProps`, `Prop`, `Props`, `InferProps`, `PropertyType`, `WatcherHandler`, `Watchers`, `TagProps`, `Renderable`, `Tags`, `Updatable`, `StyleEntry`, `StyleItem`, `StyleItems`, `StyleOptions`, `StyleScope` | both |

**Not re-exported by `aeico`** — import these from `'aeico-element'` (or the package that owns them):

- `watch`, `computed` (decorators) and `WATCHER_METADATA_KEY`, `COMPUTED_METADATA_KEY`, `ACCESSOR_PROPS_KEY`, `PROP_METADATA_KEY`
- `listenEvent`, `cleanupListeners`
- `withTags`, `getCallback` (from `'aeico-view'`, not re-exported by `aeico`)
- everything from `aeico-ssr`, `aeico-localize`, `aeico-signals`

Do not write `import { watch } from 'aeico'` — it fails at runtime/type-check. Use:

```ts
import { AeicoElement, prop, build } from 'aeico';
import { watch, computed } from 'aeico-element';
```

## Minimal canonical example

```ts
import { AeicoElement, prop, build } from 'aeico';
import { watch, computed } from 'aeico-element';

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
    return build(({ div, button, span }) => {
      div({}, () => {
        button({ '@click': () => this.count--, textContent: '-' });
        span({ textContent: `${this.count} (${this.doubled})` });
        button({ '@click': () => this.count++, textContent: '+' });
      });
    });
  }

  static override styles = `:host { display: inline-flex; gap: 4px; }`;
}

MyCounter.define('my-counter');
```

Key conventions:
- Event handlers in templates use the `@` prefix (`'@click'`), not `onclick`.
- Props are read as `this.count`; updates schedule a batched re-render via a microtask.
- Decorators are TC39 Stage 3; when decorators are unavailable, use `static props` / `static watchers` / `static computed` instead.

## Routing — read the matching skill next

| You are doing... | Read |
|---|---|
| Writing Web Components: props, decorators, lifecycle, events, styles, `define()` | `aeico-element` skill |
| Writing templates: `build()` DSL, `render()`, keyed lists, props syntax, `tags`, `withTags` | `aeico-view` skill |
| Server-side rendering / `renderHtml` / `renderToString` / DSR hydration | `aeico-ssr` skill |
| i18n: `t()`, `locale`, `LocaleStore`, custom locale provider | `aeico-localize` skill |
| Standalone TC39 signals: `Signal.State`, `Signal.Computed`, `Watcher` | `aeico-signals` skill |

Install only the skills you need with `npx skills add <owner>/aeico --skill aeico-element aeico-view` (see `skills/README.md`).
