# aeico-localize API details

## How automatic re-render works

`LocaleStore.t()` calls `getCurrentContext()` from `aeico-element` to detect the component currently executing `render()`. If a context is active, the component is added to an internal `Set`. When `locale.update()` runs, every component in the set has `.update()` called — triggering a new render cycle. Disconnected components are automatically pruned from the set.

## `LocaleStore`

The global `locale` is an instance of `LocaleStore`. `new LocaleStore()` exports the class — note that `localeRegistry.setProvider()` requires `t` and `subscribe`, and `LocaleStore` implements both.

### Members

| Member | Description |
|---|---|
| `update(lang: string, resources: Record<string, unknown>)` | Load a bundle and switch the active locale; notifies subscribers and re-renders subscribed components |
| `t(key: string, fallback?: string)` | Resolve a dot-path key; auto-subscribes the current component if a render context is active |
| `subscribe(callback: () => void)` | Register a change listener; returns an unsubscribe function |
| `lang` | Current language tag (e.g. `'zh-CN'`) |
| `initialized` | Whether any translations have been loaded |

### Key resolution

Keys are dot-separated paths into the resources object: `t('a.b.c')` accesses `resources.a.b.c`. Missing keys return the `fallback` argument if provided, otherwise the key string itself.

## `LocaleProvider` interface

As declared in `packages/aeico-localize/src/locale.ts`:

```ts
interface LocaleProvider {
  t(key: string, ...args: unknown[]): string;
  subscribe(callback: () => void): () => void;
  lang?: string;
}

interface LocaleRegistry {
  readonly provider: LocaleProvider | null;
  setProvider(provider: LocaleProvider): void;
}
```

`setProvider()` requires both `t` and `subscribe` to be functions (otherwise it warns and ignores the provider). There is no `setProvider(null)` reset — pass another provider (e.g. the global `locale`) to switch back.

## `localeRegistry`

```ts
import { localeRegistry } from 'aeico-localize';

localeRegistry.setProvider({
  t: (key) => translations[key] ?? key,
  subscribe: (cb) => {
    onLanguageChanged(cb);
    return () => offLanguageChanged(cb);
  },
  get lang() {
    return currentLang;
  },
});

// Back to the built-in store
localeRegistry.setProvider(locale);
```

## Types

`LocaleProvider`, `LocaleRegistry` are exported as types from `'aeico-localize'`.

## Note

There is no `aeico-localize` README; this skill is the entry point for downstream projects. The package's own docs live in `packages/aeico-localize/docs/index.md` in the aeico repository.
