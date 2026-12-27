import { build, type Renderable, type Tags } from 'aeico-view';

type ComponentTags = Omit<Tags, 'html' | 'head' | 'body'>;

/**
 * Declare a render structure for an `aeico-element` component.
 *
 * A thin alias for `aeico-view`'s `build()`, kept on the framework layer so
 * component `render()` methods can keep using the familiar `return html(...)`
 * form. `aeico-view` itself uses `build()`.
 *
 * The callback omits the document-level `html`, `head`, and `body` tag helpers,
 * so component templates stay focused on allowed component/body content. This is
 * a compile-time guard: `el('html')` remains available for explicit document use.
 *
 * ```ts
 * import { AeicoElement } from 'aeico-element';
 * import { html } from 'aeico-element';
 *
 * class MyCounter extends AeicoElement {
 *   override render() {
 *     return html(({ div, span }) => {
 *       div(() => span({ text: 'hello' }));
 *     });
 *   }
 * }
 * ```
 *
 * @param cb - Tags callback that describes the desired DOM tree.
 * @returns An opaque {@link Renderable} to pass to `render()`.
 */
export const html = (cb: (tags: ComponentTags) => void): Renderable =>
  build(cb as (tags: Tags) => void);
