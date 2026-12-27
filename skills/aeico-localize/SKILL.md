---
name: aeico-localize
description: Use when adding internationalization (i18n) to Aeico components — t(), locale.update(), locale.subscribe(), LocaleStore, localeRegistry and custom LocaleProvider. Translated components re-render automatically when the locale changes. Package: aeico-localize.
---

# aeico-localize

Reactive i18n for Aeico components — calling `t()` inside `render()` automatically subscribes the component to locale changes.

Package: `aeico-localize`. Depends on `aeico-element` (`getCurrentContext`).

References: `references/api.md` (full API details, custom provider, internals).

## Core API

| Export | Description |
|---|---|
| `t(key, fallback?)` | Translate a dot-path key; auto-subscribes the current component |
| `locale` | Global `LocaleStore` instance (also bound as the receiver of `t`) |
| `LocaleStore` | Class — create isolated stores if needed |
| `localeRegistry` | Register a custom `LocaleProvider` implementation |

## Quick start

```ts
import { locale, t } from 'aeico-localize';
import { AeicoElement } from 'aeico-element';
import { build } from 'aeico-view';

// 1. Load translations once (e.g. app entry point)
locale.update('zh-CN', {
  buttons: { save: '保存', cancel: '取消' },
  errors: { notFound: '未找到', required: '必填' },
});

// 2. Use in any component render()
class MyForm extends AeicoElement {
  override render() {
    return build(({ div, button }) => {
      div({}, () => {
        button({ textContent: t('buttons.save', 'Save') });
        button({ textContent: t('buttons.cancel', 'Cancel') });
      });
    });
  }
}
```

`t()` called inside `render()` **automatically subscribes** the component to locale changes. Calling `locale.update()` again re-renders all subscribed components. Disconnected components are pruned automatically.

## `locale.update(lang, resources)`

Loads a translation bundle and switches the active locale:

```ts
locale.update('en-US', { nav: { home: 'Home', about: 'About' } });

// Switch language at runtime — subscribed components re-render automatically
locale.update('zh-CN', { nav: { home: '首页', about: '关于' } });
```

## `locale.subscribe(callback)`

React to locale changes outside a component render; returns an unsubscribe function.

```ts
const unsubscribe = locale.subscribe(() => {
  document.documentElement.lang = locale.lang;
});
unsubscribe();
```

## `locale.lang` / `locale.initialized`

```ts
if (!locale.initialized) {
  // translations haven't been loaded yet
}
console.log(locale.lang); // e.g. 'zh-CN'
```

## `t()` — shorthand

`t` is bound to the global `locale` instance. Keys are dot-separated paths into the resources object (`t('a.b.c')` → `resources.a.b.c`). Returns the translation, else the fallback, else the key itself.

```ts
t('buttons.save');        // translation or key itself
t('buttons.save', 'Save'); // translation or fallback
```

## Custom `LocaleProvider`

Integrate an external i18n library via the registry (`t` and `subscribe` are required; `lang` is optional):

```ts
import { localeRegistry } from 'aeico-localize';
import i18next from 'i18next';

localeRegistry.setProvider({
  t(key: string) {
    return i18next.t(key);
  },
  subscribe(callback: () => void) {
    i18next.on('languageChanged', callback);
    return () => i18next.off('languageChanged', callback);
  },
  get lang() {
    return i18next.language;
  },
});
```
