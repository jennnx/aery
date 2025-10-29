/**
 * Aery Embed Loader v1
 *
 * This script scans the page for `.aery-embed` containers and injects
 * quiz iframes from quiz.tryaery.com. It handles auto-resize via postMessage
 * and provides callbacks for lifecycle events.
 */

const RUNTIME_ORIGIN = 'https://quiz.tryaery.com';
const RUNTIME_PATH_PREFIX = '/q/';
const SELECTOR = '.aery-embed';
const DEFAULT_HEIGHT = 600;

type EmbedMode = 'inline' | 'fill';

interface MountOptions {
  el: HTMLElement;
  slug: string;
  mode?: EmbedMode;
}

type DomainAllowlistChecker = (host: string, slug: string) => boolean;

interface EmbedInstance {
  iframe: HTMLIFrameElement;
  container: HTMLElement;
  mode: EmbedMode;
  listener: (event: MessageEvent) => void;
  heightDebounceTimer: number | null;
}

interface AeryEmbedApi {
  mount: (options: MountOptions) => void;
  setDomainAllowlistChecker: (checker: DomainAllowlistChecker | null) => void;
}

const instances = new Map<HTMLElement, EmbedInstance>();
let domainAllowlistChecker: DomainAllowlistChecker | null = null;

function toEmbedMode(value: string | null | undefined): EmbedMode {
  if (value === 'fill') return 'fill';
  return 'inline';
}

function ensurePx(value: string | null | undefined): string {
  if (!value) {
    return `${DEFAULT_HEIGHT}px`;
  }

  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) {
    return `${trimmed}px`;
  }

  return trimmed;
}

function isSecureHost(): boolean {
  // Primary, tamper-resistant platform signal
  if (typeof window.isSecureContext === 'boolean' && window.isSecureContext) return true;

  // Fallbacks
  const { protocol, hostname } = window.location;
  if (protocol === 'https:') return true;
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') return true;

  // As a last resort, probe top (may throw on cross-origin)
  try {
    if (window.top?.location?.protocol === 'https:') return true;
  } catch {
    /* ignore */
  }

  return false;
}

function isDomainAllowed(slug: string): boolean {
  if (!domainAllowlistChecker) return true;

  try {
    return domainAllowlistChecker(window.location.hostname, slug);
  } catch (error) {
    console.warn('[AeryEmbed] Domain allowlist checker threw an error:', error);
    return false;
  }
}

function cleanupInstance(container: HTMLElement): void {
  const existing = instances.get(container);
  if (!existing) return;

  if (existing.heightDebounceTimer !== null) {
    clearTimeout(existing.heightDebounceTimer);
  }
  window.removeEventListener('message', existing.listener);
  instances.delete(container);
}

function createIframeSrc(slug: string): string {
  // Try to capture the embedding page's origin for server-side validation
  let parentOrigin = '';
  try {
    parentOrigin = window.top?.location?.origin || window.location.origin || '';
  } catch {
    // Cross-origin/top not readable; fall back to referrer
    parentOrigin = document.referrer ? new URL(document.referrer).origin : '';
  }

  const url = new URL(`${RUNTIME_ORIGIN}${RUNTIME_PATH_PREFIX}${encodeURIComponent(slug)}`);
  if (parentOrigin) url.searchParams.set('parent', parentOrigin);
  return url.toString();
}

function dispatchCustomEvent(container: HTMLElement, eventName: string, detail: unknown): void {
  const event = new CustomEvent(eventName, { detail });
  container.dispatchEvent(event);
}

function callGlobalCallback(container: HTMLElement, attributeName: string, data: unknown): void {
  const callbackName = container.getAttribute(attributeName);
  if (!callbackName) return;

  const globalWindow = window as typeof window & {
    [key: string]: unknown;
  };

  const callback = globalWindow[callbackName];
  if (typeof callback === 'function') {
    try {
      callback(data);
    } catch (error) {
      console.error(`[AeryEmbed] Error calling callback ${callbackName}:`, error);
    }
  }
}

function createMessageListener(
  container: HTMLElement,
  iframe: HTMLIFrameElement,
  mode: EmbedMode,
  slug: string
): (event: MessageEvent) => void {
  const DebounceMs = 150;

  return (event: MessageEvent) => {
    if (event.origin !== RUNTIME_ORIGIN) {
      return;
    }

    if (event.source !== iframe.contentWindow) {
      return;
    }

    const data = event.data;
    if (!data || typeof data !== 'object') {
      return;
    }

    // Type guard: ensure data has a string type property
    if (!('type' in data) || typeof data.type !== 'string') {
      return;
    }

    const type = data.type;

    const instance = instances.get(container);
    if (!instance) return;

    switch (type) {
      case 'AERY_SET_HEIGHT': {
        if (mode === 'fill') {
          return;
        }

        // Type guard: validate height property
        if (!('height' in data) || typeof data.height !== 'number' || data.height < 0) {
          return;
        }

        const height = data.height;

        if (instance.heightDebounceTimer !== null) {
          clearTimeout(instance.heightDebounceTimer);
        }

        instance.heightDebounceTimer = window.setTimeout(() => {
          const target = Math.ceil(height);
          iframe.style.height = `${target}px`;

          // Framer compatibility: when our loader is running inside a sandboxed
          // iframe via srcdoc (about:srcdoc), some wrappers only auto-resize
          // based on the body/html element size inside that srcdoc, not on
          // the child iframe's size. Help them out by reflecting the content
          // height to the srcdoc document and sending a compatibility message.
          try {
            const isSrcDoc =
              document.URL === 'about:srcdoc' || document.location.href === 'about:srcdoc';
            if (isSrcDoc) {
              // Reflect height on container as well to improve layout signals
              container.style.height = `${target}px`;

              // Ensure html/body reflect the content height so ResizeObserver on
              // body (used by some hosts) will observe the correct height.
              const docEl = document.documentElement as HTMLElement | null;
              const bodyEl = document.body as HTMLElement | null;
              if (docEl) docEl.style.height = `${target}px`;
              if (bodyEl) bodyEl.style.height = `${target}px`;

              // Best-effort: emit a generic message many hosts accept for resizing.
              // This is additive to the host's own srcdoc script and does not
              // affect our strict origin checks for inbound messages.
              try {
                // Target the parent origin explicitly for safety; for srcdoc,
                // window.location.origin equals the parent document's origin.
                window.parent?.postMessage(
                  { embedHeight: target, source: 'aery' },
                  window.location.origin
                );
              } catch {
                /* ignore */
              }
            }
          } catch {
            // ignore srcdoc detection errors
          }

          instance.heightDebounceTimer = null;
        }, DebounceMs);
        break;
      }

      case 'AERY_IFRAME_READY': {
        dispatchCustomEvent(container, 'aery:loaded', data);
        callGlobalCallback(container, 'data-aery-on-load', data);
        break;
      }

      case 'AERY_SUBMITTED': {
        dispatchCustomEvent(container, 'aery:submit', data);
        callGlobalCallback(container, 'data-aery-on-submit', data);
        break;
      }

      case 'AERY_ERROR': {
        dispatchCustomEvent(container, 'aery:error', data);
        console.error('[AeryEmbed] Error from runtime:', data);
        break;
      }

      default:
        if (typeof console !== 'undefined' && typeof console.debug === 'function') {
          console.debug('[AeryEmbed] Received message', type, 'for slug', slug);
        }
    }
  };
}

function mount(options: MountOptions): void {
  const { el, slug } = options;
  const rawMode = options.mode ?? toEmbedMode(el.getAttribute('data-aery-mode'));
  const mode = rawMode === 'fill' ? 'fill' : 'inline';

  if (!slug) {
    console.warn('[AeryEmbed] Cannot mount embed without a slug.');
    return;
  }

  if (!isSecureHost()) {
    console.warn(
      '[AeryEmbed] Embeds require HTTPS. Skipping initialization.',
      'secureContext=',
      window.isSecureContext,
      'self=',
      window.location.href,
      'top=',
      (() => {
        try {
          return window.top?.location?.href;
        } catch {
          return '(unreadable)';
        }
      })(),
      'referrer=',
      document.referrer || '(none)'
    );
    return;
  }

  if (!isDomainAllowed(slug)) {
    console.warn('[AeryEmbed] Domain not allowed to embed quiz slug:', slug);
    return;
  }

  cleanupInstance(el);

  // In fill mode, we avoid injecting global CSS into the host document.
  // The container should explicitly control height (e.g., style="height:100vh").

  const iframe = document.createElement('iframe');
  iframe.src = createIframeSrc(slug);
  iframe.setAttribute('allow', 'clipboard-write; encrypted-media;');
  iframe.setAttribute(
    'sandbox',
    'allow-scripts allow-same-origin allow-forms allow-popups allow-presentation'
  );
  iframe.style.border = '0';
  iframe.style.width = '100%';
  iframe.style.display = 'block';

  if (mode === 'fill') {
    // Respect container sizing; iframe fills the container's height.
    iframe.style.height = '100%';
    if (!el.style.width) {
      el.style.width = '100%';
    }
    el.style.position = el.style.position || 'relative';

    // Warn if no explicit height is provided and computed/box height is zero
    try {
      const hasInlineHeight = !!el.style.height;
      const computed = window.getComputedStyle(el);
      const computedHeight = parseFloat(computed?.height || '0');
      const hasBoxHeight = el.offsetHeight > 0;
      if (!hasInlineHeight && computedHeight <= 0 && !hasBoxHeight) {
        console.warn(
          '[AeryEmbed] Fill mode requires a container height (e.g., style="height:100vh").',
          'Container has no explicit height; embed may not be visible.'
        );
      }
    } catch {
      // ignore computed style errors
    }
  } else {
    const widthAttr = el.getAttribute('data-aery-width');
    const heightAttr = el.getAttribute('data-aery-height');
    iframe.style.width = widthAttr ? widthAttr : '100%';
    iframe.style.height = ensurePx(heightAttr);
    // Ensure the container itself can expand to available width
    if (!el.style.width) {
      el.style.width = '100%';
    }
  }

  // Apply lazy loading attribute if not explicitly disabled
  const lazyAttr = el.getAttribute('data-aery-lazy');
  if (lazyAttr !== 'off') {
    iframe.setAttribute('loading', 'lazy');
  }

  el.innerHTML = '';
  el.appendChild(iframe);

  const listener = createMessageListener(el, iframe, mode, slug);
  window.addEventListener('message', listener);
  instances.set(el, {
    iframe,
    container: el,
    mode,
    listener,
    heightDebounceTimer: null,
  });
}

function scanAndMount(): void {
  const nodes = document.querySelectorAll<HTMLElement>(SELECTOR);
  nodes.forEach(container => {
    const slug = container.getAttribute('data-aery-slug') ?? '';
    const mode = toEmbedMode(container.getAttribute('data-aery-mode'));
    mount({ el: container, slug, mode });
  });
}

function main(): void {
  scanAndMount();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', main);
} else {
  main();
}

const globalWindow = window as typeof window & {
  AeryEmbed?: Partial<AeryEmbedApi> & {
    allowlist?: DomainAllowlistChecker | null;
  };
};

if (globalWindow.AeryEmbed?.allowlist) {
  domainAllowlistChecker = globalWindow.AeryEmbed.allowlist ?? null;
}

const api: AeryEmbedApi = {
  mount,
  setDomainAllowlistChecker: checker => {
    domainAllowlistChecker = checker;
    if (globalWindow.AeryEmbed) {
      globalWindow.AeryEmbed.allowlist = checker ?? null;
    }
  },
};

globalWindow.AeryEmbed = {
  ...globalWindow.AeryEmbed,
  ...api,
  allowlist: domainAllowlistChecker,
};
