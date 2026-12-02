# aeico-ssr Changelog

## Unreleased

### Fixed

* The global `tags` proxy now works inside `renderHtml` and `renderToString` (including slot content). Both paths install their serializer as the active tag provider via `aeico-view`'s new `withTags`, so render helpers that resolve tag helpers indirectly no longer throw under SSR.

## [0.2.0] 2026-09-02

* Refactor/aeico view  reconciler proxy by @eowl in [#69](https://github.com/eowl/aeico/pull/69)

**Full Changelog**: https://github.com/eowl/aeico/compare/aeico-ssr@0.1.9...v0.2.0
