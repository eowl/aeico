# aeico-view Changelog

## [0.4.0] 2026-12-27

* Refactors the rendering API to avoid the naming collision between the `html()` template factory and the `<html>` tag helper, and clarifies the engine-level operation name by @eowl in [#76](https://github.com/eowl/aeico/pull/76)

**Full Changelog**: https://github.com/eowl/aeico/compare/aeico-view@0.3.0...aeico-view@0.4.0



## [0.3.0] 2026-12-03

* fix: support the global `tags` proxy under SSR by @eowl in [#72](https://github.com/eowl/aeico/pull/72)

### Added

* `withTags(provider, fn)` - runs `fn` with a custom `Tags` implementation serving the global `tags` proxy (stack-safe, exception-safe). Enables non-DOM providers such as SSR serializers and test doubles.

### Changed

* The active tag provider and the active render engine are now tracked separately. `tags` reads the provider; `getReconciler()` reads the engine. `render()` sets both. No behavior change for existing code.

**Full Changelog**: https://github.com/eowl/aeico/compare/aeico-view@0.2.0...aeico-view@0.3.0

## [0.2.0] 2026-09-02

* Refactor/aeico view  reconciler proxy by @eowl in [#69](https://github.com/eowl/aeico/pull/69)
* docs: update aeico-view doc by @eowl in [#68](https://github.com/eowl/aeico/pull/68)
* Chore/dev builder by @eowl in [#63](https://github.com/eowl/aeico/pull/63)
* chore: added packages path by @eowl in [#58](https://github.com/eowl/aeico/pull/58)

**Full Changelog**: https://github.com/eowl/aeico/compare/aeico-view@0.1.3...v0.2.0
