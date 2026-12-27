# Aeico

**A**bstract **E**lement **I**nterface for **C**omponent **O**bjects - a lightweight Web Components framework with reactive properties, declarative DOM rendering, and i18n support.

## Packages

| Package | Version | Description | Dependencies | Docs |
|---|---|---|---|---|
| [`aeico`](packages/aeico) | 0.2.0 | **Main entry** - bundles `aeico-element` + `aeico-view` | `aeico-element`, `aeico-view` | [docs](packages/aeico/docs/index.md) |
| [`aeico-element`](packages/aeico-element) | 0.2.0 | Reactive base classes and decorators | `aeico-view` | [docs](packages/aeico-element/docs/index.md) |
| [`aeico-view`](packages/aeico-view) | 0.2.0 | DOM rendering - `html()`, `render()`, `tags` | *(none)* | [docs](packages/aeico-view/docs/index.md) |
| [`aeico-localize`](packages/aeico-localize) | 0.2.0 | *(optional)* i18n - `t()`, `locale`, `localeRegistry` | `aeico-element` | [docs](packages/aeico-localize/docs/index.md) |
| [`aeico-ssr`](packages/aeico-ssr) | 0.2.0 | *(optional)* Server-side rendering - `renderHtml()`, `renderToString()` | `aeico-view` (+ optional `aeico-element`) | [docs](packages/aeico-ssr/docs/index.md) |
| [`aeico-signals`](packages/aeico-signals) | 0.1.1 | *(optional)* TC39 Signals proposal polyfill | *(none)* | [docs](packages/aeico-signals/docs/index.md) |



## Installation

```bash
# Recommended: install everything at once
npm install aeico

# Or pick individual core packages
npm install aeico-element aeico-view

# Optional extensions
npm install aeico-localize   # i18n
npm install aeico-ssr        # server-side rendering
npm install aeico-signals    # TC39 Signals polyfill
```

## Quick Start

```typescript
import { AeicoElement, prop, watch, html } from 'aeico';

class MyCounter extends AeicoElement {
  @prop() accessor count = 0;

  @watch('count')
  onCountChange(next: number) {
    console.log('count is now', next);
  }

  override render() {
    return html(({ button, span }) => {
      button({ onclick: () => this.count++, textContent: '+' });
      span({ textContent: String(this.count) });
    });
  }
}

MyCounter.define('my-counter');
```

## i18n

```typescript
import { locale, t } from 'aeico-localize';

// update() sets the language and loads translations in one call
locale.update('zh-CN', { hello: '你好' });

console.log(t('hello', 'Hello')); // "你好"
```

## Agent Skills

Official [Agent Skills](https://agentskills.io/) live in [`skills/`](skills/README.md) — one per package (`aeico`, `aeico-element`, `aeico-view`, `aeico-ssr`, `aeico-localize`, `aeico-signals`). Install them into your project so your AI coding agent knows how to use Aeico:

```bash
# All Aeico skills
npx skills add <owner>/aeico

# Only the packages you use
npx skills add <owner>/aeico --skill aeico-element aeico-view
```

See [`skills/README.md`](skills/README.md) for manual install targets (`.claude/skills`, `.github/skills`, `.cursor/skills`) and how skills are loaded on demand.

## Development

```bash
# Install dependencies
npm install

# Build all packages
npm run build

# Test all packages
npm run test

# Validate the agent skills (frontmatter + references)
npm run skills:check
```

Contributors using an AI coding agent should read [`AGENTS.md`](AGENTS.md).

## License
[MIT](LICENSE) 2026 Eowl
