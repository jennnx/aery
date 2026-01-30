import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type ReadyState = 'loading' | 'interactive' | 'complete';

declare global {
  interface Window {
    AeryEmbed?: {
      mount?: (options: { el: HTMLElement; slug: string; mode?: 'fill' | 'exit-intent' }) => void;
      setDomainAllowlistChecker?: (
        checker: ((host: string, slug: string) => boolean) | null
      ) => void;
      triggerExitIntent?: () => void;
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
  document.body.style.cssText = '';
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

  it('mounts an iframe with fill mode sizing', async () => {
    await loadEmbedModule();

    const container = document.createElement('div');
    container.setAttribute('style', 'height: 100vh');
    document.body.appendChild(container);

    window.AeryEmbed?.mount?.({ el: container, slug: 'demo' });

    const iframe = container.querySelector('iframe');
    expect(iframe).not.toBeNull();
    expect(iframe?.src).toContain(`${RUNTIME_ORIGIN}${RUNTIME_PATH_PREFIX}demo`);
    expect(iframe?.style.width).toBe('100%');
    expect(iframe?.style.height).toBe('100%');
    expect(iframe?.getAttribute('sandbox')).toBe(
      'allow-scripts allow-same-origin allow-forms allow-popups allow-presentation'
    );
    expect(iframe?.getAttribute('allow')).toBe('clipboard-write; encrypted-media;');
  });

  it('applies fill mode sizing rules to the iframe and container', async () => {
    await loadEmbedModule();

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const container = document.createElement('div');
    document.body.appendChild(container);

    window.AeryEmbed?.mount?.({
      el: container,
      slug: 'demo-fill',
      mode: 'fill',
    });

    const iframe = container.querySelector('iframe');
    expect(iframe).not.toBeNull();
    expect(iframe?.style.height).toBe('100%');
    expect(iframe?.style.width).toBe('100%');
    expect(container.style.width).toBe('100%');
    // Container height should not be forced by the loader anymore; host controls it.
    expect(container.style.height).toBe('');
    expect(container.style.position).toBe('relative');

    // Since the test container has no height, a warning is expected.
    expect(warn).toHaveBeenCalled();
    const msg = warn.mock.calls.map(args => args.join(' ')).join('\n');
    expect(msg).toContain('Fill mode requires a container height');
  });

  it('refuses to mount on insecure, non-local origins', async () => {
    setLocation('http://example.com/');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await loadEmbedModule();

    const container = document.createElement('div');
    document.body.appendChild(container);

    window.AeryEmbed?.mount?.({ el: container, slug: 'demo' });

    expect(warn).toHaveBeenCalled();
    const warnCall = warn.mock.calls[0];
    expect(warnCall).toBeDefined();
    if (warnCall) {
      expect(warnCall[0]).toContain('Embeds require HTTPS');
      expect(warnCall.join(' ')).toContain('http://example.com');
    }
    expect(container.querySelector('iframe')).toBeNull();
  });

  it('respects the domain allowlist checker when provided', async () => {
    await loadEmbedModule();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    window.AeryEmbed?.setDomainAllowlistChecker?.(() => false);

    const container = document.createElement('div');
    document.body.appendChild(container);

    window.AeryEmbed?.mount?.({ el: container, slug: 'blocked-slug' });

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
    expect(iframe?.src).toContain(`${RUNTIME_ORIGIN}${RUNTIME_PATH_PREFIX}auto-slug`);
  });

  function simulateIframeMessage(iframe: HTMLIFrameElement, data: Record<string, unknown>): void {
    const messageEvent = new MessageEvent('message', {
      data,
      origin: RUNTIME_ORIGIN,
      source: iframe.contentWindow,
    });
    window.dispatchEvent(messageEvent);
  }

  describe('auto-resize protocol', () => {
    it('ignores height updates (fill mode always ignores)', async () => {
      await loadEmbedModule();

      const container = document.createElement('div');
      container.setAttribute('style', 'height: 100vh');
      document.body.appendChild(container);

      window.AeryEmbed?.mount?.({ el: container, slug: 'test-fill' });
      const iframe = container.querySelector('iframe');
      expect(iframe).not.toBeNull();

      const initialHeight = iframe?.style.height;

      simulateIframeMessage(iframe as HTMLIFrameElement, { type: 'AERY_SET_HEIGHT', height: 999 });

      await new Promise(resolve => setTimeout(resolve, 300));

      expect(iframe?.style.height).toBe(initialHeight);
      expect(iframe?.style.height).not.toContain('999');
    });

    it('ignores invalid height values', async () => {
      await loadEmbedModule();

      const container = document.createElement('div');
      container.setAttribute('style', 'height: 100vh');
      document.body.appendChild(container);

      window.AeryEmbed?.mount?.({ el: container, slug: 'test-slug' });
      const iframe = container.querySelector('iframe');
      expect(iframe).not.toBeNull();

      const initialHeight = iframe?.style.height;

      simulateIframeMessage(iframe as HTMLIFrameElement, { type: 'AERY_SET_HEIGHT', height: -100 });
      simulateIframeMessage(iframe as HTMLIFrameElement, {
        type: 'AERY_SET_HEIGHT',
        height: 'invalid' as unknown as number,
      });
      simulateIframeMessage(iframe as HTMLIFrameElement, { type: 'AERY_SET_HEIGHT' });

      await new Promise(resolve => setTimeout(resolve, 300));

      expect(iframe?.style.height).toBe(initialHeight);
    });
  });

  describe('custom events and callbacks', () => {
    it('dispatches aery:loaded event on AERY_IFRAME_READY', async () => {
      await loadEmbedModule();

      const container = document.createElement('div');
      document.body.appendChild(container);

      window.AeryEmbed?.mount?.({ el: container, slug: 'test-slug' });
      const iframe = container.querySelector('iframe');
      expect(iframe).not.toBeNull();

      const eventPromise = new Promise(resolve => {
        container.addEventListener('aery:loaded', (e: Event) => {
          resolve((e as CustomEvent).detail);
        });
      });

      simulateIframeMessage(iframe as HTMLIFrameElement, { type: 'AERY_IFRAME_READY' });

      const detail = await eventPromise;
      expect(detail).toEqual({ type: 'AERY_IFRAME_READY' });
    });

    it('dispatches aery:submit event on AERY_SUBMITTED', async () => {
      await loadEmbedModule();

      const container = document.createElement('div');
      document.body.appendChild(container);

      window.AeryEmbed?.mount?.({ el: container, slug: 'test-slug' });
      const iframe = container.querySelector('iframe');
      expect(iframe).not.toBeNull();

      const eventPromise = new Promise(resolve => {
        container.addEventListener('aery:submit', (e: Event) => {
          resolve((e as CustomEvent).detail);
        });
      });

      const submissionData = {
        type: 'AERY_SUBMITTED',
        submissionId: 'sub-123',
        metrics: { completed: true },
      };

      simulateIframeMessage(iframe as HTMLIFrameElement, submissionData);

      const detail = await eventPromise;
      expect(detail).toEqual(submissionData);
    });

    it('dispatches aery:error event on AERY_ERROR', async () => {
      await loadEmbedModule();
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const container = document.createElement('div');
      document.body.appendChild(container);

      window.AeryEmbed?.mount?.({ el: container, slug: 'test-slug' });
      const iframe = container.querySelector('iframe');
      expect(iframe).not.toBeNull();

      const eventPromise = new Promise(resolve => {
        container.addEventListener('aery:error', (e: Event) => {
          resolve((e as CustomEvent).detail);
        });
      });

      const errorData = {
        type: 'AERY_ERROR',
        message: 'Something went wrong',
      };

      simulateIframeMessage(iframe as HTMLIFrameElement, errorData);

      const detail = await eventPromise;
      expect(detail).toEqual(errorData);
      expect(errorSpy).toHaveBeenCalledWith('[AeryEmbed] Error from runtime:', errorData);
    });

    it('calls global callback on load when data-aery-on-load is set', async () => {
      await loadEmbedModule();

      const container = document.createElement('div');
      container.setAttribute('data-aery-on-load', 'myLoadHandler');
      document.body.appendChild(container);

      const callbackPromise = new Promise(resolve => {
        (window as typeof window & { myLoadHandler?: (data: unknown) => void }).myLoadHandler = (
          data: unknown
        ) => {
          resolve(data);
        };
      });

      window.AeryEmbed?.mount?.({ el: container, slug: 'test-slug' });
      const iframe = container.querySelector('iframe');
      expect(iframe).not.toBeNull();

      const loadData = { type: 'AERY_IFRAME_READY', timestamp: Date.now() };
      simulateIframeMessage(iframe as HTMLIFrameElement, loadData);

      const result = await callbackPromise;
      expect(result).toEqual(loadData);
    });

    it('calls global callback on submit when data-aery-on-submit is set', async () => {
      await loadEmbedModule();

      const container = document.createElement('div');
      container.setAttribute('data-aery-on-submit', 'mySubmitHandler');
      document.body.appendChild(container);

      const callbackPromise = new Promise(resolve => {
        (
          window as typeof window & {
            mySubmitHandler?: (data: unknown) => void;
          }
        ).mySubmitHandler = (data: unknown) => {
          resolve(data);
        };
      });

      window.AeryEmbed?.mount?.({ el: container, slug: 'test-slug' });
      const iframe = container.querySelector('iframe');
      expect(iframe).not.toBeNull();

      const submitData = {
        type: 'AERY_SUBMITTED',
        submissionId: 'sub-456',
      };
      simulateIframeMessage(iframe as HTMLIFrameElement, submitData);

      const result = await callbackPromise;
      expect(result).toEqual(submitData);
    });

    it('handles callback errors gracefully', async () => {
      await loadEmbedModule();
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const container = document.createElement('div');
      container.setAttribute('data-aery-on-load', 'faultyHandler');
      document.body.appendChild(container);

      (window as typeof window & { faultyHandler?: () => void }).faultyHandler = () => {
        throw new Error('Callback error');
      };

      window.AeryEmbed?.mount?.({ el: container, slug: 'test-slug' });
      const iframe = container.querySelector('iframe');
      expect(iframe).not.toBeNull();

      simulateIframeMessage(iframe as HTMLIFrameElement, { type: 'AERY_IFRAME_READY' });

      await new Promise(resolve => setTimeout(resolve, 100));

      expect(errorSpy).toHaveBeenCalledWith(
        expect.stringContaining('Error calling callback faultyHandler'),
        expect.any(Error)
      );
    });
  });

  describe('Lazy loading attribute', () => {
    it('applies loading="lazy" by default', async () => {
      await loadEmbedModule();

      const container = document.createElement('div');
      document.body.appendChild(container);

      window.AeryEmbed?.mount?.({ el: container, slug: 'test-slug' });

      const iframe = container.querySelector('iframe');
      expect(iframe).not.toBeNull();
      expect(iframe?.getAttribute('loading')).toBe('lazy');
    });

    it('applies loading="lazy" when data-aery-lazy="auto"', async () => {
      await loadEmbedModule();

      const container = document.createElement('div');
      container.setAttribute('data-aery-lazy', 'auto');
      document.body.appendChild(container);

      window.AeryEmbed?.mount?.({ el: container, slug: 'test-slug' });

      const iframe = container.querySelector('iframe');
      expect(iframe).not.toBeNull();
      expect(iframe?.getAttribute('loading')).toBe('lazy');
    });

    it('does not apply loading="lazy" when data-aery-lazy="off"', async () => {
      await loadEmbedModule();

      const container = document.createElement('div');
      container.setAttribute('data-aery-lazy', 'off');
      document.body.appendChild(container);

      window.AeryEmbed?.mount?.({ el: container, slug: 'test-slug' });

      const iframe = container.querySelector('iframe');
      expect(iframe).not.toBeNull();
      expect(iframe?.getAttribute('loading')).toBeNull();
    });
  });

  describe('Exit Intent', () => {
    it('does not create an iframe in the container for exit-intent mode', async () => {
      await loadEmbedModule();

      const container = document.createElement('div');
      document.body.appendChild(container);

      window.AeryEmbed?.mount?.({ el: container, slug: 'ei-test', mode: 'exit-intent' });

      expect(container.querySelector('iframe')).toBeNull();
    });

    it('suppresses trigger when localStorage cooldown is active', async () => {
      localStorage.setItem('aery_ei_cooldown-slug', String(Date.now()));

      await loadEmbedModule();

      const container = document.createElement('div');
      document.body.appendChild(container);

      window.AeryEmbed?.mount?.({ el: container, slug: 'cooldown-slug', mode: 'exit-intent' });

      // Force trigger via API — should not show modal because suppressed
      window.AeryEmbed?.triggerExitIntent?.();

      expect(document.querySelector('[role="dialog"]')).toBeNull();

      localStorage.removeItem('aery_ei_cooldown-slug');
    });

    it('does not trigger before arming delay', async () => {
      await loadEmbedModule();

      const container = document.createElement('div');
      document.body.appendChild(container);

      window.AeryEmbed?.mount?.({ el: container, slug: 'arm-test', mode: 'exit-intent' });

      // Simulate mouseleave immediately (before 10s arm delay)
      const event = new MouseEvent('mouseleave', { clientY: -10 });
      document.documentElement.dispatchEvent(event);

      expect(document.querySelector('[role="dialog"]')).toBeNull();
    });

    it('triggers on desktop mouseleave with clientY <= 0 (via triggerExitIntent)', async () => {
      await loadEmbedModule();

      const container = document.createElement('div');
      document.body.appendChild(container);

      window.AeryEmbed?.mount?.({ el: container, slug: 'desktop-test', mode: 'exit-intent' });

      // Use API trigger (forces armed)
      window.AeryEmbed?.triggerExitIntent?.();

      const dialog = document.querySelector('[role="dialog"]');
      expect(dialog).not.toBeNull();

      // Verify modal structure
      const heading = dialog?.querySelector('h2');
      expect(heading?.textContent).toContain('Before you go');

      const cta = dialog?.querySelector('button');
      expect(cta).not.toBeNull();

      const closeBtn = dialog?.querySelector('[aria-label="Close"]');
      expect(closeBtn).not.toBeNull();

      localStorage.removeItem('aery_ei_desktop-test');
    });

    it('shows iframe on CTA click (phase 2)', async () => {
      await loadEmbedModule();

      const container = document.createElement('div');
      document.body.appendChild(container);

      window.AeryEmbed?.mount?.({ el: container, slug: 'phase2-test', mode: 'exit-intent' });
      window.AeryEmbed?.triggerExitIntent?.();

      const dialog = document.querySelector('[role="dialog"]');
      expect(dialog).not.toBeNull();

      // Click CTA (first non-close button)
      const buttons = dialog?.querySelectorAll('button');
      const ctaButton = Array.from(buttons ?? []).find(
        b => b.getAttribute('aria-label') !== 'Close'
      );
      expect(ctaButton).not.toBeNull();
      ctaButton?.click();

      const iframe = dialog?.querySelector('iframe');
      expect(iframe).not.toBeNull();
      expect(iframe?.src).toContain(`${RUNTIME_ORIGIN}${RUNTIME_PATH_PREFIX}phase2-test`);
      expect(iframe?.getAttribute('loading')).toBe('eager');

      localStorage.removeItem('aery_ei_phase2-test');
    });

    it('closes modal on close button click', async () => {
      await loadEmbedModule();

      const container = document.createElement('div');
      document.body.appendChild(container);

      window.AeryEmbed?.mount?.({ el: container, slug: 'close-test', mode: 'exit-intent' });
      window.AeryEmbed?.triggerExitIntent?.();

      expect(document.querySelector('[role="dialog"]')).not.toBeNull();

      const closeBtn = document.querySelector('[aria-label="Close"]') as HTMLButtonElement;
      closeBtn?.click();

      expect(document.querySelector('[role="dialog"]')).toBeNull();

      localStorage.removeItem('aery_ei_close-test');
    });

    it('closes modal on Escape key', async () => {
      await loadEmbedModule();

      const container = document.createElement('div');
      document.body.appendChild(container);

      window.AeryEmbed?.mount?.({ el: container, slug: 'esc-test', mode: 'exit-intent' });
      window.AeryEmbed?.triggerExitIntent?.();

      expect(document.querySelector('[role="dialog"]')).not.toBeNull();

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

      expect(document.querySelector('[role="dialog"]')).toBeNull();

      localStorage.removeItem('aery_ei_esc-test');
    });

    it('uses custom teaser text from data attributes', async () => {
      const container = document.createElement('div');
      container.className = 'aery-embed';
      container.setAttribute('data-aery-slug', 'custom-teaser');
      container.setAttribute('data-aery-mode', 'exit-intent');
      container.setAttribute('data-aery-ei-heading', 'Wait!');
      container.setAttribute('data-aery-ei-body', 'Custom body text here.');
      container.setAttribute('data-aery-ei-cta', 'Start Now');
      document.body.appendChild(container);

      const restoreReadyState = mockReadyState('complete');
      await loadEmbedModule();
      restoreReadyState();

      window.AeryEmbed?.triggerExitIntent?.();

      const dialog = document.querySelector('[role="dialog"]');
      expect(dialog).not.toBeNull();

      const heading = dialog?.querySelector('h2');
      expect(heading?.textContent).toBe('Wait!');

      const bodyEl = dialog?.querySelector('p');
      expect(bodyEl?.textContent).toBe('Custom body text here.');

      const buttons = dialog?.querySelectorAll('button');
      const ctaButton = Array.from(buttons ?? []).find(
        b => b.getAttribute('aria-label') !== 'Close'
      );
      expect(ctaButton?.textContent).toBe('Start Now');

      const closeBtn = document.querySelector('[aria-label="Close"]') as HTMLButtonElement;
      closeBtn?.click();
      localStorage.removeItem('aery_ei_custom-teaser');
    });

    it('renders split layout with image', async () => {
      const container = document.createElement('div');
      container.className = 'aery-embed';
      container.setAttribute('data-aery-slug', 'split-test');
      container.setAttribute('data-aery-mode', 'exit-intent');
      container.setAttribute('data-aery-ei-layout', 'split');
      container.setAttribute('data-aery-ei-image', 'https://example.com/image.jpg');
      document.body.appendChild(container);

      const restoreReadyState = mockReadyState('complete');
      await loadEmbedModule();
      restoreReadyState();

      window.AeryEmbed?.triggerExitIntent?.();

      const dialog = document.querySelector('[role="dialog"]');
      expect(dialog).not.toBeNull();

      const img = dialog?.querySelector('img');
      expect(img).not.toBeNull();
      expect(img?.src).toBe('https://example.com/image.jpg');

      const closeBtn = document.querySelector('[aria-label="Close"]') as HTMLButtonElement;
      closeBtn?.click();
      localStorage.removeItem('aery_ei_split-test');
    });

    it('falls back to defaults when no teaser attributes provided', async () => {
      await loadEmbedModule();

      const container = document.createElement('div');
      document.body.appendChild(container);

      window.AeryEmbed?.mount?.({ el: container, slug: 'default-test', mode: 'exit-intent' });
      window.AeryEmbed?.triggerExitIntent?.();

      const dialog = document.querySelector('[role="dialog"]');
      expect(dialog).not.toBeNull();

      const heading = dialog?.querySelector('h2');
      expect(heading?.textContent).toContain('Before you go');

      const bodyEl = dialog?.querySelector('p');
      expect(bodyEl?.textContent).toContain('Take a quick quiz');

      const buttons = dialog?.querySelectorAll('button');
      const ctaButton = Array.from(buttons ?? []).find(
        b => b.getAttribute('aria-label') !== 'Close'
      );
      expect(ctaButton?.textContent).toBe('Take the Quiz');

      // No img element in text-only layout
      expect(dialog?.querySelector('img')).toBeNull();

      const closeBtn = document.querySelector('[aria-label="Close"]') as HTMLButtonElement;
      closeBtn?.click();
      localStorage.removeItem('aery_ei_default-test');
    });

    it('restores scroll position on close', async () => {
      await loadEmbedModule();

      const container = document.createElement('div');
      document.body.appendChild(container);

      window.AeryEmbed?.mount?.({ el: container, slug: 'scroll-test', mode: 'exit-intent' });
      window.AeryEmbed?.triggerExitIntent?.();

      // Body should have scroll lock
      expect(document.body.style.position).toBe('fixed');

      const closeBtn = document.querySelector('[aria-label="Close"]') as HTMLButtonElement;
      closeBtn?.click();

      // Scroll lock should be removed
      expect(document.body.style.position).not.toBe('fixed');

      localStorage.removeItem('aery_ei_scroll-test');
    });

    it('triggers on visibilitychange when returning to page', async () => {
      vi.useFakeTimers();

      await loadEmbedModule();

      const container = document.createElement('div');
      document.body.appendChild(container);

      window.AeryEmbed?.mount?.({ el: container, slug: 'vis-test', mode: 'exit-intent' });

      // Fast-forward arming delay
      vi.advanceTimersByTime(11_000);

      // Simulate tab hidden then visible
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));

      Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
      document.dispatchEvent(new Event('visibilitychange'));

      const dialog = document.querySelector('[role="dialog"]');
      expect(dialog).not.toBeNull();

      // Cleanup
      const closeBtn = document.querySelector('[aria-label="Close"]') as HTMLButtonElement;
      closeBtn?.click();
      Reflect.deleteProperty(document, 'hidden');
      localStorage.removeItem('aery_ei_vis-test');
      vi.useRealTimers();
    });
  });
});
