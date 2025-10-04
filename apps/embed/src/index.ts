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
  listener: (event: MessageEvent) => void;
}

interface AeryEmbedAPI {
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
  const { protocol, hostname } = window.location;
  if (protocol === 'https:') return true;
  return hostname === 'localhost' || hostname === '127.0.0.1';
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
  return `${RUNTIME_ORIGIN}${RUNTIME_PATH_PREFIX}${encodeURIComponent(slug)}`;
}

function createMessageListener(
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

    // Placeholder for future message handling; ensures listener attached for
    // subsequent tasks (auto-resize, callbacks, etc.).
    const type = (data as { type?: string }).type;
    if (
      type &&
      typeof console !== 'undefined' &&
      typeof console.debug === 'function'
    ) {
      console.debug('[AeryEmbed] Received message', type, 'for slug', slug);
    }
  };
}

function mount(options: MountOptions): void {
  const { el, slug } = options;
  const rawMode =
    options.mode ?? toEmbedMode(el.getAttribute('data-aery-mode'));
  const mode = rawMode === 'fill' ? 'fill' : 'inline';

  if (!slug) {
    console.warn('[AeryEmbed] Cannot mount embed without a slug.');
    return;
  }

  if (!isSecureHost()) {
    console.warn(
      '[AeryEmbed] Embeds require HTTPS. Skipping initialization on insecure origin:',
      window.location.href
    );
    return;
  }

  if (!isDomainAllowed(slug)) {
    console.warn('[AeryEmbed] Domain not allowed to embed quiz slug:', slug);
    return;
  }

  cleanupInstance(el);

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
    iframe.style.height = '100%';
    if (!el.style.width) {
      el.style.width = '100%';
    }
    if (!el.style.height) {
      el.style.height = '100%';
    }
    el.style.position = el.style.position || 'relative';
  } else {
    const widthAttr = el.getAttribute('data-aery-width');
    const heightAttr = el.getAttribute('data-aery-height');
    iframe.style.width = widthAttr ? widthAttr : '100%';
    iframe.style.height = ensurePx(heightAttr);
  }

  el.innerHTML = '';
  el.appendChild(iframe);

  const listener = createMessageListener(iframe, slug);
  window.addEventListener('message', listener);
  instances.set(el, { iframe, listener });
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
  AeryEmbed?: Partial<AeryEmbedAPI> & {
    allowlist?: DomainAllowlistChecker | null;
  };
};

if (globalWindow.AeryEmbed?.allowlist) {
  domainAllowlistChecker = globalWindow.AeryEmbed.allowlist ?? null;
}

const api: AeryEmbedAPI = {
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
