# aeico-ssr Changelog

## [0.2.2] 2026-12-27

* Refactors the rendering API to avoid the naming collision between the `html()` template factory and the `<html>` tag helper, and clarifies the engine-level operation name by @eowl in [#76](https://github.com/eowl/aeico/pull/76)

**Full Changelog**: https://github.com/eowl/aeico/compare/aeico-ssr@0.2.1...aeico-ssr@0.2.2



## [0.2.1] 2026-12-03

* The global `tags` proxy now works inside `renderHtml` and `renderToString` (including slot content). Both paths install their serializer as the active tag provider via `aeico-view`'s new `withTags`, so render helpers that resolve tag helpers indirectly no longer throw under SSR.

**Full Changelog**: https://github.com/eowl/aeico/compare/aeico-ssr@0.2.0...aeico-ssr@0.2.1

## [0.2.0] 2026-09-02

* Refactor/aeico view  reconciler proxy by @eowl in [#69](https://github.com/eowl/aeico/pull/69)

**Full Changelog**: https://github.com/eowl/aeico/compare/aeico-ssr@0.1.9...v0.2.0
