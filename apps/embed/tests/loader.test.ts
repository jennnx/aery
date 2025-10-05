import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type ReadyState = 'loading' | 'interactive' | 'complete';

declare global {
  interface Window {
    AeryEmbed?: {
      mount?: (options: {
        el: HTMLElement;
        slug: string;
        mode?: 'inline' | 'fill';
      }) => void;
      setDomainAllowlistChecker?: (
        checker: ((host: string, slug: string) => boolean) | null
      ) => void;
    } & Record<string, unknown>;
  }
}

const RUNTIME_ORIGIN = 'https://quiz.tryaery.com';
const RUNTIME_PATH_PREFIX = '/q/';
const originalLocation = window.location;

async function loadEmbedModule() {
  await import('../src/index');
}

function setLocation(url: string): void {
  const parsed = new URL(url);
  const stub = Object.create(originalLocation) as Location;

  Object.defineProperties(stub, {
    ancestorOrigins: {
      configurable: true,
      value: originalLocation.ancestorOrigins,
    },
    assign: {
      configurable: true,
      value: vi.fn<Location['assign']>(),
    },
    hash: {
      configurable: true,
      value: parsed.hash,
    },
    host: {
      configurable: true,
      value: parsed.host,
    },
    hostname: {
      configurable: true,
      value: parsed.hostname,
    },
    href: {
      configurable: true,
      value: parsed.href,
    },
    origin: {
      configurable: true,
      value: parsed.origin,
    },
    pathname: {
      configurable: true,
      value: parsed.pathname,
    },
    port: {
      configurable: true,
      value: parsed.port,
    },
    protocol: {
      configurable: true,
      value: parsed.protocol,
    },
    reload: {
      configurable: true,
      value: vi.fn<Location['reload']>(),
    },
    replace: {
      configurable: true,
      value: vi.fn<Location['replace']>(),
    },
    search: {
      configurable: true,
      value: parsed.search,
    },
    toString: {
      configurable: true,
      value: () => parsed.href,
    },
  });

  Object.defineProperty(window, 'location', {
    configurable: true,
    value: stub,
  });
}

function restoreLocation(): void {
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: originalLocation,
  });
}

function mockReadyState(value: ReadyState): () => void {
  Object.defineProperty(document, 'readyState', {
    configurable: true,
    get: () => value,
  });

  return () => {
    Reflect.deleteProperty(document, 'readyState');
  };
}

beforeEach(() => {
  vi.resetModules();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  setLocation('https://example.com/');
  Reflect.deleteProperty(document, 'readyState');
  Reflect.deleteProperty(window, 'AeryEmbed');
});

afterEach(() => {
  restoreLocation();
});

describe('Aery Embed Loader', () => {
  it('exposes a mount API on the global namespace', async () => {
    await loadEmbedModule();

    expect(window.AeryEmbed).toBeDefined();
    expect(typeof window.AeryEmbed?.mount).toBe('function');
  });

  it('mounts an inline iframe with sizing attributes', async () => {
    await loadEmbedModule();

    const container = document.createElement('div');
    container.setAttribute('data-aery-width', '80%');
    container.setAttribute('data-aery-height', '640');
    document.body.appendChild(container);

    window.AeryEmbed!.mount!({ el: container, slug: 'demo', mode: 'inline' });

    const iframe = container.querySelector('iframe');
    expect(iframe).not.toBeNull();
    expect(iframe?.src).toBe(`${RUNTIME_ORIGIN}${RUNTIME_PATH_PREFIX}demo`);
    expect(iframe?.style.width).toBe('80%');
    expect(iframe?.style.height).toBe('640px');
    expect(iframe?.getAttribute('sandbox')).toBe(
      'allow-scripts allow-same-origin allow-forms allow-popups allow-presentation'
    );
    expect(iframe?.getAttribute('allow')).toBe(
      'clipboard-write; encrypted-media;'
    );
  });

  it('applies fill mode sizing rules to the iframe and container', async () => {
    await loadEmbedModule();

    const container = document.createElement('div');
    document.body.appendChild(container);

    window.AeryEmbed!.mount!({
      el: container,
      slug: 'demo-fill',
      mode: 'fill',
    });

    const iframe = container.querySelector('iframe');
    expect(iframe).not.toBeNull();
    expect(iframe?.style.height).toBe('100%');
    expect(iframe?.style.width).toBe('100%');
    expect(container.style.width).toBe('100%');
    expect(container.style.height).toBe('100%');
    expect(container.style.position).toBe('relative');
  });

  it('refuses to mount on insecure, non-local origins', async () => {
    setLocation('http://example.com/');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await loadEmbedModule();

    const container = document.createElement('div');
    document.body.appendChild(container);

    window.AeryEmbed!.mount!({ el: container, slug: 'demo' });

    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('Embeds require HTTPS'),
      expect.stringContaining('http://example.com')
    );
    expect(container.querySelector('iframe')).toBeNull();
  });

  it('respects the domain allowlist checker when provided', async () => {
    await loadEmbedModule();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    window.AeryEmbed!.setDomainAllowlistChecker?.(() => false);

    const container = document.createElement('div');
    document.body.appendChild(container);

    window.AeryEmbed!.mount!({ el: container, slug: 'blocked-slug' });

    expect(warn).toHaveBeenCalledWith(
      '[AeryEmbed] Domain not allowed to embed quiz slug:',
      'blocked-slug'
    );
    expect(container.querySelector('iframe')).toBeNull();
  });

  it('automatically mounts discovered containers on load', async () => {
    const container = document.createElement('div');
    container.className = 'aery-embed';
    container.setAttribute('data-aery-slug', 'auto-slug');
    document.body.appendChild(container);

    const restoreReadyState = mockReadyState('complete');
    await loadEmbedModule();
    restoreReadyState();

    const iframe = container.querySelector('iframe');
    expect(iframe).not.toBeNull();
    expect(iframe?.src).toBe(
      `${RUNTIME_ORIGIN}${RUNTIME_PATH_PREFIX}auto-slug`
    );
  });
});
