import { expect } from '@esm-bundle/chai';
import { build, html, render, getReconciler, tags, withTags, Renderable } from '../../src/renderer.js';
import Reconciler, { type Tags } from '../../src/reconciler.js';

describe('build()', () => {
  it('returns a Renderable', () => {
    const result = build(() => {});
    expect(result).to.be.instanceOf(Renderable);
  });

  it('stores the callback as _cb', () => {
    const cb = (b: Tags) => {
      b.div();
    };
    const result = build(cb);
    expect(result._cb).to.equal(cb);
  });

  it('does not execute the callback immediately', () => {
    let called = false;
    build(() => {
      called = true;
    });
    expect(called).to.be.false;
  });

  it('keeps the deprecated html() alias working', () => {
    const result = html(() => {});

    expect(result).to.be.instanceOf(Renderable);
  });
});

describe('render()', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
  });

  it('appends elements from the template to the root', () => {
    render(
      build(({ div }) => {
        div({ textContent: 'hello' });
      }),
      container,
    );
    expect(container.children.length).to.equal(1);
    expect(container.firstElementChild?.textContent).to.equal('hello');
  });

  it('returns void', () => {
    const result = render(
      build(() => {}),
      container,
    );
    expect(result).to.be.undefined;
  });

  it('reuses the same builder instance across renders to the same root', () => {
    render(
      build(({ div }) => {
        div({ id: 'first' });
      }),
      container,
    );
    const el = container.firstElementChild;

    render(
      build(({ div }) => {
        div({ id: 'first', className: 'updated' });
      }),
      container,
    );
    expect(container.firstElementChild).to.equal(el);
    expect(container.firstElementChild?.className).to.equal('updated');
  });

  it('creates separate builder instances for different roots', () => {
    const root2 = document.createElement('div');
    document.body.appendChild(root2);

    render(
      build(({ div }) => {
        div({ textContent: 'root1' });
      }),
      container,
    );
    render(
      build(({ div }) => {
        div({ textContent: 'root2' });
      }),
      root2,
    );

    expect(container.firstElementChild?.textContent).to.equal('root1');
    expect(root2.firstElementChild?.textContent).to.equal('root2');

    root2.remove();
  });

  it('removes elements no longer in the template', () => {
    render(
      build(({ div }) => {
        div({ id: 'a' });
        div({ id: 'b' });
      }),
      container,
    );
    expect(container.children.length).to.equal(2);

    render(
      build(({ div }) => {
        div({ id: 'a' });
      }),
      container,
    );
    expect(container.children.length).to.equal(1);
    expect(container.firstElementChild?.id).to.equal('a');
  });

  it('passes a Reconciler to the callback', () => {
    let captured: unknown;
    render(
      build((b) => {
        captured = b;
      }),
      container,
    );
    expect(captured).to.be.instanceOf(Reconciler);
  });

  it('supports shadow root as render target', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const shadow = host.attachShadow({ mode: 'open' });

    render(
      build(({ span }) => {
        span({ textContent: 'in shadow' });
      }),
      shadow,
    );
    expect(shadow.firstElementChild?.textContent).to.equal('in shadow');

    host.remove();
  });
});

describe('getReconciler()', () => {
  it('throws when called outside a render() context', () => {
    expect(() => getReconciler()).to.throw(
      'getReconciler() called outside of a render() context.',
    );
  });

  it('returns the active builder during render()', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    let captured: Reconciler | null = null;

    render(
      build(() => {
        captured = getReconciler();
      }),
      container,
    );

    expect(captured).to.be.instanceOf(Reconciler);
    container.remove();
  });

  it('is null again after render() finishes', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    render(
      build(() => {}),
      container,
    );
    expect(() => getReconciler()).to.throw();
    container.remove();
  });
});

describe('tags', () => {
  it('throws when accessed outside a render() context', () => {
    expect(() => (tags as any).div()).to.throw(
      'getReconciler() called outside of a render() context.',
    );
  });

  it('delegates property access to the active builder during render()', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    render(
      build(() => {
        const { div, span } = tags;
        div({}, () => {
          span({ textContent: 'via tags' });
        });
      }),
      container,
    );

    expect(container.querySelector('span')?.textContent).to.equal('via tags');
    container.remove();
  });

  it('allows destructuring tag helpers inside render()', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    render(
      build(() => {
        const { ul, li } = tags;
        ul({}, () => {
          li({ textContent: 'one' });
          li({ textContent: 'two' });
        });
      }),
      container,
    );

    expect(container.querySelectorAll('li').length).to.equal(2);
    container.remove();
  });
});

describe('withTags()', () => {
  it('serves the tags proxy from the supplied provider', () => {
    const calls: unknown[] = [];
    const provider = {
      div: (...args: unknown[]) => {
        calls.push(args);

        return undefined;
      },
    } as unknown as Tags;

    let resolved: unknown;

    withTags(provider, () => {
      resolved = tags.div;
      (tags as any).div({ textContent: 'x' });
    });

    expect(resolved).to.equal(provider.div);
    expect(calls.length).to.equal(1);
  });

  it('does not install an engine - getReconciler() still throws inside withTags', () => {
    const provider = {} as Tags;

    withTags(provider, () => {
      expect(() => getReconciler()).to.throw(
        'getReconciler() called outside of a render() context.',
      );
    });
  });

  it('restores the previous provider after returning', () => {
    withTags({} as Tags, () => {
      // inside
    });

    expect(() => (tags as any).div()).to.throw(
      'getReconciler() called outside of a render() context.',
    );
  });

  it('restores the previous provider after a throw', () => {
    expect(() =>
      withTags({} as Tags, () => {
        throw new Error('boom');
      }),
    ).to.throw('boom');

    expect(() => (tags as any).div()).to.throw(
      'getReconciler() called outside of a render() context.',
    );
  });

  it('is stack-safe for nested providers', () => {
    const outer = { div: () => 'outer' } as unknown as Tags;
    const inner = { div: () => 'inner' } as unknown as Tags;

    withTags(outer, () => {
      expect((tags as any).div()).to.equal('outer');

      withTags(inner, () => {
        expect((tags as any).div()).to.equal('inner');
      });

      expect((tags as any).div()).to.equal('outer');
    });
  });

  it('leaves no provider active after use', () => {
    withTags({} as Tags, () => {});

    expect(() => (tags as any).span()).to.throw();
  });
});
