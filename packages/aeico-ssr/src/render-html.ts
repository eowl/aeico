import { getCallback, withTags, type Renderable, type Tags } from 'aeico-view';
import { HtmlSerializer } from './html-serializer';

/**
 * Serialize a `Renderable` (produced by `build()`) to an HTML string.
 *
 * Runs entirely in the current environment without any DOM API dependency -
 * safe to call in Node.js, Edge Runtime, or at build time (SSG).
 *
 * ```ts
 * import { html } from 'aeico-view';
 * import { renderHtml } from 'aeico-ssr';
 *
 * const template = build(({ div, span }) => {
 *   div({ className: 'box' }, () => {
 *     span({ text: 'Hello SSR' });
 *   });
 * });
 *
 * renderHtml(template); // '<div class="box"><span>Hello SSR</span></div>'
 * ```
 *
 * @param renderable - The `Renderable` to serialize.
 * @returns The rendered HTML fragment as a string.
 */
export function renderHtml(renderable: Renderable): string {
  const serializer = new HtmlSerializer();
  const cb = getCallback(renderable);
  // HtmlSerializer mirrors the Reconciler API via a Proxy but is typed
  // separately to avoid DOM dependencies.  The cast bridges the structural
  // gap so the render callback (typed as `(reconciler: Reconciler) => void`)
  // can be driven by the SSR serializer in a Node.js / Edge Runtime context.
  //
  // `withTags` installs the serializer as the active **tag provider** so the
  // global `tags` proxy resolves against it too - code that reaches tag helpers
  // through `import { tags }` behaves identically to the client.  It installs
  // no engine, so `getReconciler()` remains unavailable (client-only) here.
  return withTags(serializer as unknown as Tags, () => {
    cb(serializer as unknown as Parameters<typeof cb>[0]);

    return serializer.toString();
  });
}
