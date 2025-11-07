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

type EmbedMode = 'fill';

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
}

interface AeryEmbedApi {
  mount: (options: MountOptions) => void;
  setDomainAllowlistChecker: (checker: DomainAllowlistChecker | null) => void;
}

const instances = new Map<HTMLElement, EmbedInstance>();
let domainAllowlistChecker: DomainAllowlistChecker | null = null;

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
  slug: string
): (event: MessageEvent) => void {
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
        // Fill mode ignores height updates; container controls height
        return;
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
  const mode: EmbedMode = 'fill';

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

  // Fill mode: container controls height (e.g., style="height:100vh").
  // The iframe fills the container's height.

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

  // Apply lazy loading attribute if not explicitly disabled
  const lazyAttr = el.getAttribute('data-aery-lazy');
  if (lazyAttr !== 'off') {
    iframe.setAttribute('loading', 'lazy');
  }

  el.innerHTML = '';
  el.appendChild(iframe);

  const listener = createMessageListener(el, iframe, slug);
  window.addEventListener('message', listener);
  instances.set(el, {
    iframe,
    container: el,
    mode,
    listener,
  });
}

function scanAndMount(): void {
  const nodes = document.querySelectorAll<HTMLElement>(SELECTOR);
  nodes.forEach(container => {
    const slug = container.getAttribute('data-aery-slug') ?? '';
    mount({ el: container, slug });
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
