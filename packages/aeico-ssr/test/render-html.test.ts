import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { build, tags, getReconciler } from 'aeico-view';
import { renderHtml } from 'aeico-ssr';

describe('renderHtml', () => {
  test('produces expected HTML', () => {
    const result = build(({ div, span }: any) => {
      div({ className: 'wrap' }, () => {
        span({ text: 'SSR' });
      });
    });
    assert.equal(renderHtml(result), '<div class="wrap"><span>SSR</span></div>');
  });

  test('strips events', () => {
    const result = build(({ button }: any) => {
      button({ '@click': () => {}, text: 'go' });
    });
    assert.equal(renderHtml(result), '<button>go</button>');
  });

  // Contract gap: the global `tags` proxy used to throw under SSR because the
  // render callback was driven without an active tag provider.  renderHtml now
  // installs the serializer via `withTags`.
  test('serves the global `tags` proxy during serialization', () => {
    const helper = () => tags.div({ textContent: 'hello' });
    const result = build(() => {
      helper();
    });
    assert.equal(renderHtml(result), '<div>hello</div>');
  });

  test('does not expose an engine through getReconciler()', () => {
    let threw = false;
    const result = build(() => {
      try {
        getReconciler();
      } catch {
        threw = true;
      }
      tags.span({ textContent: 'ok' });
    });
    renderHtml(result);
    assert.equal(threw, true);
  });
});
