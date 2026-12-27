# AGENTS.md — aeico monorepo

Instructions for AI coding agents working on the aeico repository itself (not for consumers — those are in `skills/`).

## Repository layout

npm workspaces monorepo (`packages/*`), TypeScript, ESM (`"type": "module"`). Each package has its own `rollup.config.js`, `tsconfig.json`, `tsconfig.build.json`, `docs/` and tests.

| Package | Role | Depends on |
|---|---|---|
| `packages/aeico-view` | Cursor-based DOM reconciler + `html()` DSL (`html`, `render`, `tags`, `Reconciler`, `withTags`) | — (zero deps) |
| `packages/aeico-element` | Reactive Web Component base classes (`AeicoElement`, `AeicoBase`), decorators (`prop`, `watch`, `computed`), lifecycle, styles, events | `aeico-view` |
| `packages/aeico-localize` | Reactive i18n (`t`, `locale`, `LocaleStore`, `localeRegistry`) | `aeico-element` |
| `packages/aeico-ssr` | DOM-free serialization (`renderHtml`, `renderToString`, `HtmlSerializer`) | `aeico-view` (+ `aeico-element` for `renderToString`) |
| `packages/aeico-signals` | TC39 Signals (Stage 1) polyfill (`Signal.State`, `Signal.Computed`, `Signal.subtle.*`) | — |
| `packages/aeico` | Meta package re-exporting `aeico-element` + `aeico-view` | `aeico-element`, `aeico-view` |
| `skills/` | Official Agent Skills for consumers (one per package) + `README.md` | — |

Deeper internal design: `dev-docs/architecture.md`.

## Commands

```bash
npm run build                                          # all packages, fixed order: view → element → localize → ssr → aeico
npm run build -w packages/aeico-element                # single package (rollup + tsc declarations to dist/types)
npm run type-check                                     # all workspaces
npm run test                                           # all workspaces (web-test-runner + Chromium for browser packages; node --test for ssr)
npm run test -w packages/aeico-view                    # single package
npm run lint                                           # eslint over packages/*/src and packages/*/test *.ts
npm run lint:fix
npm run format:check                                   # prettier over packages/*/src/**/*.ts
npm run skills:check                                   # validates skills/*/SKILL.md frontmatter + references
```

## Conventions and pitfalls

- **Build order matters**: `aeico-ssr` and `aeico` consume the **built** `dist` of `aeico-view` / `aeico-element`. After changing a public API in `aeico-view`, run `npm run build -w packages/aeico-view` before type-checking or testing `aeico-ssr` / `aeico`.
- `npm run build` at the root does not include `aeico-signals` (the package has no build step in root script yet); run `npm run build -w packages/aeico-signals` if needed.
- Public exports are defined in each package's `src/index.ts`. Changing them means updating: the package's `docs/` / `README.md`, the matching `skills/<package>/SKILL.md` (and references), and `skills/aeico/SKILL.md` when the meta-package re-export list changes.
- Reactivity: prop setters schedule `update()` via `queueMicrotask`; update order is `onPrepare` → watchers → `render()` → `onUpdated` → `onMounted` (first render only). See `packages/aeico-element/src/base-element.ts`.
- Decorators are TC39 Stage 3; metadata lives on `Symbol.metadata` (polyfilled via `Symbol.for('Symbol.metadata')`). Static `props` / `watchers` / `computed` are merged with decorator metadata; child-class values win.
- Template event handlers must use `'@event'` keys (`'@click'`), not `onclick` — only `@`-prefixed function values become `addEventListener` listeners in `aeico-view`.
- Tests run in a real browser (`@web/test-runner` + Playwright Chromium) for `aeico-view`, `aeico-element`, `aeico-localize`; no jsdom/happy-dom.
- Docs: no YAML frontmatter in `docs/*.md` or `README.md`; `skills/*/SKILL.md` must have YAML frontmatter (`name` = directory name, `description` stating when to use it).
- Known stale docs (do not copy them into new docs/skills): root `README.md` and `packages/aeico/README.md` quick starts import `watch` from `'aeico'` (not re-exported — use `'aeico-element'`); root `README.md` uses `onclick` in a template (use `'@click'`); `packages/aeico-ssr/README.md` references a non-existent `aeico-element/decorators` subpath.
- `packages/*/package.json` `files` is `["dist", "development", "!dist/*.tsbuildinfo", "src"]` — `docs/` and `skills/` are not published to npm.
- Never add `.d.ts` files under `packages/*/src`; declarations are emitted to `dist/types`.
- Release is triggered by tags `<pkg>@<version>` via `.github/workflows/release.yml`; CI (`.github/workflows/ci.yml`) runs build → format:check → lint → type-check → Playwright → test. Add new validation scripts to CI when appropriate.

## When editing skills

- Content source is `skills/<name>/SKILL.md` + `skills/<name>/references/*.md`, one skill per package.
- Keep `SKILL.md` concise (routing, core API, canonical example); put detailed reference material in `references/`.
- Every example must match the current `packages/*/src/index.ts` exports and real API signatures.
- Run `npm run skills:check` after edits.
