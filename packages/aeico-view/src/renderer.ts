import Reconciler, { type Tags } from './reconciler';

/**
 * Renderable - opaque wrapper produced by `build()`.
 *
 * Holds the render callback that will be executed when `render()` applies
 * the template to a DOM root.  This object is intentionally opaque to
 * consumers - just pass it to `render(renderable, root)`.
 */
export class Renderable {
  /** @internal */
  constructor(readonly _cb: (tags: Tags) => void) {}
}

class Renderer {
  private readonly _reconcilerCache = new WeakMap<Node, Reconciler>();

  /**
   * Active tag provider - what the {@link tags} proxy delegates to.
   *
   * Set by both {@link render} (to the driving {@link Reconciler}) and
   * {@link withTags} (to any user-supplied provider, e.g. an SSR serializer
   * or a test double).  Deliberately wider than `Reconciler`: the proxy only
   * needs the {@link Tags} vocabulary.
   */
  private _activeProvider: Tags | null = null;

  /**
   * Active engine - what {@link getReconciler} returns.
   *
   * Only ever set by {@link render} to a real {@link Reconciler}, because it
   * exposes engine-level capabilities (`patch`, `detached`) that a plain tag
   * provider cannot implement.  Kept separate from {@link _activeProvider} so
   * installing a non-DOM provider never makes `getReconciler()` lie.
   */
  private _activeEngine: Reconciler | null = null;

  /**
   * Proxy that exposes the {@link Tags} view of the currently active provider.
   *
   * Lets you destructure tag helpers without explicitly calling `getReconciler()`:
   *
   * ```ts
   * const { div, span, button } = tags
   * ```
   *
   * Works inside a `render()` context and inside {@link withTags}.  Throws when
   * no provider is active.
   */
  readonly tags: Tags = new Proxy({} as Tags, {
    get: (_t, prop) => Reflect.get(this._getProvider(), prop),
  });

  /**
   * @internal - Returns the active tag provider, or throws when none is active.
   *
   * Shared assertion for the {@link tags} proxy.  Uses the same error message as
   * {@link getReconciler} so the two failure modes are indistinguishable to
   * callers that only need tag helpers.
   */
  private _getProvider = (): Tags => {
    if (!this._activeProvider) {
      throw new Error('getReconciler() called outside of a render() context.');
    }

    return this._activeProvider;
  };

  /**
   * Return the {@link Reconciler} that is currently executing inside a
   * `render()` call.  Useful for helper methods that need engine-level
   * access (e.g. `detached()`) without receiving it as a parameter.
   *
   * Unlike the {@link tags} proxy, this returns the full engine - use `tags`
   * instead when only the tag helpers are needed.
   *
   * Throws if called outside a `render()` execution context.
   */
  getReconciler = (): Reconciler => {
    if (!this._activeEngine) {
      throw new Error('getReconciler() called outside of a render() context.');
    }

    return this._activeEngine;
  };

  /**
   * Run `fn` with `provider` installed as the active tag provider.
   *
   * Enables non-DOM implementations (an SSR serializer, a test double) to serve
   * the global {@link tags} proxy, so code that resolves tag helpers through
   * `tags` works outside a {@link render} call - e.g. inside `aeico-ssr`.
   *
   * Scope: sets the tag provider **only**.  It does not install an engine, so
   * {@link getReconciler} keeps throwing inside `fn` unless a `render()` is
   * already in progress - a plain provider cannot serve `patch`/`detached`.
   *
   * Stack-safe and exception-safe.  Synchronous only (like {@link render}).
   *
   * @param provider - Any {@link Tags} implementation.
   * @param fn       - Function to run while `provider` is active.
   * @returns Whatever `fn` returns.
   */
  withTags = <T>(provider: Tags, fn: () => T): T => {
    const prev = this._activeProvider;
    this._activeProvider = provider;

    try {
      return fn();
    } finally {
      this._activeProvider = prev;
    }
  };

  /**
   * Declare a render structure as a reusable {@link Renderable}.
   *
   * `build` is a **callback DSL**, not a tagged template literal. The callback
   * receives the active {@link Tags} view whose tag helpers (`div`, `span`, …)
   * can be destructured. The callback is **not** executed immediately - it is
   * deferred until {@link render} applies it to a DOM root.
   *
   * **Prop syntax cheat-sheet:**
   * ```typescript
   * build(({ div, button, input, svg, circle }) => {
   *   // Static string class
   *   div({ className: 'card' }, () => {
   *
   *     // Conditional class map: keys whose value is true are included
   *     div({ className: { active: isActive, disabled: isDisabled } })
   *
   *     // Text content shorthand
   *     div({ textContent: label })
   *
   *     // Inline styles as a camelCase object
   *     div({ style: { color: 'red', fontSize: '14px' } })
   *
   *     // Event handlers via the '@event' syntax (addEventListener).
   *     // value without the '@' prefix falls through to setAttribute and is
   *     // stringified.  Always use '@' + the DOM event name (e.g. '@click').
   *     button({ '@click': () => doSomething(), textContent: 'Click me' })
   *
   *     // Any HTML attribute (pass-through)
   *     input({ type: 'number', min: '0', max: '100', value: String(val) })
   *
   *     // SVG works too
   *     svg({ viewBox: '0 0 24 24' }, () => {
   *       circle({ cx: '12', cy: '12', r: '10' })
   *     })
   *   })
   * })
   * ```
   *
   * @param cb - Tags callback that describes the desired DOM tree.
   * @returns An opaque {@link Renderable} to pass to {@link render}.
   */
  build = (cb: (tags: Tags) => void): Renderable => {
    return new Renderable(cb);
  };

  /**
   * @deprecated Use `build()` instead. Retained as an alias for backwards compatibility.
   */
  html = (cb: (tags: Tags) => void): Renderable => {
    return this.build(cb);
  };

  /**
   * Apply a {@link Renderable} (produced by {@link build}) to a DOM root node.
   *
   * A `Reconciler` instance is cached per root, so repeated calls with the
   * same root reuse the same instance and only patch nodes that changed
   * (cursor-based diffing - no virtual DOM).
   *
   * Typically called inside an Aeico component's `render()` method, but can
   * also be used standalone to drive any DOM node:
   *
   * ```typescript
   * import { build, render } from 'aeico-view'
   *
   * const app = (count: number) =>
   *   build(({ div, button, span }) => {
   *     div({}, () => {
   *       button({ '@click': () => render(app(count - 1), root), textContent: '-' })
   *       span({ textContent: String(count) })
   *       button({ '@click': () => render(app(count + 1), root), textContent: '+' })
   *     })
   *   })
   *
   * const root = document.getElementById('app')!
   * render(app(0), root)
   * ```
   *
   * @param renderable - The {@link Renderable} to apply.
   * @param root   - Target DOM node (shadow root, element, or `document.body`).
   */
  render = (renderable: Renderable, root: Node): void => {
    let reconciler = this._reconcilerCache.get(root);

    if (!reconciler) {
      reconciler = new Reconciler();
      this._reconcilerCache.set(root, reconciler);
    }

    const prevProvider = this._activeProvider;
    const prevEngine = this._activeEngine;
    this._activeProvider = reconciler;
    this._activeEngine = reconciler;

    try {
      reconciler.patch(root, () => renderable._cb(reconciler));
    } finally {
      this._activeProvider = prevProvider;
      this._activeEngine = prevEngine;
    }
  };
}

export const { build, html, render, getReconciler, tags, withTags } = new Renderer();

/**
 * @internal - Returns the render callback stored inside a {@link Renderable}.
 *
 * Used by `aeico-ssr` to execute the callback against a non-DOM serializer
 * implementation without accessing the private `_cb` field directly.
 */
export function getCallback(r: Renderable): (tags: Tags) => void {
  return r._cb;
}
