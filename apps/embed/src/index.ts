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
const IFRAME_ALLOW = 'clipboard-write; encrypted-media;';
const IFRAME_SANDBOX =
  'allow-scripts allow-same-origin allow-forms allow-popups allow-presentation';

type EmbedMode = 'fill' | 'exit-intent';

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
  triggerExitIntent: () => void;
}

const instances = new Map<HTMLElement, EmbedInstance>();
const exitIntentCleanups = new Map<HTMLElement, () => void>();
let domainAllowlistChecker: DomainAllowlistChecker | null = null;
let eiFiredPageKey: string | null = null;
const exitIntentInstances = new Map<
  HTMLElement,
  { trigger: () => void; setArmed: (v: boolean) => void }
>();
let embedObserver: MutationObserver | null = null;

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

function cleanupContainer(container: HTMLElement): void {
  cleanupInstance(container);
  exitIntentCleanups.get(container)?.();
  exitIntentCleanups.delete(container);
  exitIntentInstances.delete(container);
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

function getPageKey(): string {
  return `${window.location.pathname}${window.location.search}`;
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

// ── Exit Intent ──────────────────────────────────────────────

const EI_DEFAULT_ARM_DELAY = 10_000;
const EI_DEFAULT_COOLDOWN = 5 * 86_400_000;
const EI_DEFAULT_WIDTH = 'min(90vw, 900px)';
const EI_Z_INDEX = '2147483646';

interface ExitIntentConfig {
  armDelay: number;
  cooldown: number;
  mobile: boolean;
  width: string;
  teaserHeading: string;
  teaserBody: string;
  teaserCtaText: string;
  teaserLayout: 'text-only' | 'split';
  teaserImageUrl: string | null;
}

function parseNumericAttr(el: HTMLElement, attr: string, fallback: number): number {
  const raw = el.getAttribute(attr);
  if (raw === null) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

function parseExitIntentConfig(el: HTMLElement): ExitIntentConfig {
  const armDelay = parseNumericAttr(el, 'data-aery-ei-delay', EI_DEFAULT_ARM_DELAY);
  const cooldown = parseNumericAttr(el, 'data-aery-ei-cooldown', EI_DEFAULT_COOLDOWN);
  const mobileAttr = el.getAttribute('data-aery-ei-mobile');
  const mobile = mobileAttr !== 'off';
  const width = el.getAttribute('data-aery-ei-width') || EI_DEFAULT_WIDTH;
  const teaserHeading = el.getAttribute('data-aery-ei-heading') ?? 'Before you go\u2026';
  const teaserBody =
    el.getAttribute('data-aery-ei-body') ??
    'Take a quick quiz and get personalized results \u2014 it only takes a minute.';
  const teaserCtaText = el.getAttribute('data-aery-ei-cta') ?? 'Take the Quiz';
  const teaserLayout =
    (el.getAttribute('data-aery-ei-layout') as 'text-only' | 'split') || 'text-only';
  const teaserImageUrl = el.getAttribute('data-aery-ei-image') || null;
  return {
    armDelay,
    cooldown,
    mobile,
    width,
    teaserHeading,
    teaserBody,
    teaserCtaText,
    teaserLayout,
    teaserImageUrl,
  };
}

function eiStorageKey(slug: string): string {
  return `aery_ei_${slug}`;
}

function eiIsSuppressed(slug: string, cooldown: number): boolean {
  try {
    const ts = localStorage.getItem(eiStorageKey(slug));
    if (ts && Date.now() - Number(ts) < cooldown) return true;
  } catch {
    /* private browsing */
  }
  return false;
}

function eiMarkShown(slug: string): void {
  try {
    localStorage.setItem(eiStorageKey(slug), String(Date.now()));
  } catch {
    /* private browsing */
  }
}

function injectExitIntentStyles(): void {
  if (document.getElementById('aery-ei-styles')) return;
  const style = document.createElement('style');
  style.id = 'aery-ei-styles';
  style.textContent =
    '@keyframes aeryEiFadeIn{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}';
  document.head.appendChild(style);
}

function createExitIntentModal(
  slug: string,
  container: HTMLElement,
  config: ExitIntentConfig
): void {
  injectExitIntentStyles();

  // Scroll lock
  const scrollY = window.scrollY;
  const prevOverflow = document.body.style.overflow;
  const prevPosition = document.body.style.position;
  const prevTop = document.body.style.top;
  const prevWidth = document.body.style.width;
  document.body.style.position = 'fixed';
  document.body.style.top = `-${scrollY}px`;
  document.body.style.width = '100%';
  document.body.style.overflow = 'hidden';

  // Overlay
  const overlay = document.createElement('div');
  overlay.style.cssText = `position:fixed;inset:0;z-index:${EI_Z_INDEX};background:rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;`;

  // Card
  const card = document.createElement('div');
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.style.cssText =
    'background:#fff;border-radius:12px;padding:32px;max-width:420px;width:90vw;position:relative;animation:aeryEiFadeIn .25s ease-out;';

  // Close button
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Close');
  closeBtn.textContent = '\u2715';
  closeBtn.style.cssText =
    'position:absolute;top:12px;right:12px;background:none;border:none;font-size:18px;cursor:pointer;color:#999;padding:4px 8px;';

  // Heading
  const headingId = `aery-ei-heading-${slug}`;
  card.setAttribute('aria-labelledby', headingId);
  const heading = document.createElement('h2');
  heading.id = headingId;
  heading.textContent = config.teaserHeading;
  heading.style.cssText = 'margin:0 0 8px;font-size:20px;font-weight:600;color:#1a1a1a;';

  // Body
  const body = document.createElement('p');
  body.textContent = config.teaserBody;
  body.style.cssText = 'margin:0 0 20px;font-size:15px;color:#555;line-height:1.5;';

  // CTA
  const cta = document.createElement('button');
  cta.type = 'button';
  cta.textContent = config.teaserCtaText;
  cta.style.cssText =
    'display:block;width:100%;padding:12px;border:none;border-radius:8px;background:#4f46e5;color:#fff;font-size:15px;font-weight:500;cursor:pointer;';

  if (config.teaserLayout === 'split') {
    // Split layout: image left, text right
    const wrapper = document.createElement('div');
    wrapper.style.cssText = 'display:flex;gap:16px;align-items:center;';

    const imgContainer = document.createElement('div');
    imgContainer.style.cssText =
      'width:40%;flex-shrink:0;border-radius:8px;overflow:hidden;background:#e2e8f0;min-height:120px;display:flex;align-items:center;justify-content:center;';

    if (config.teaserImageUrl) {
      const img = document.createElement('img');
      img.src = config.teaserImageUrl;
      img.alt = 'Teaser';
      img.style.cssText = 'width:100%;height:100%;object-fit:cover;';
      imgContainer.appendChild(img);
    }

    const textContainer = document.createElement('div');
    textContainer.style.cssText = 'flex:1;';
    textContainer.appendChild(heading);
    textContainer.appendChild(body);
    cta.style.cssText =
      'display:inline-block;padding:10px 16px;border:none;border-radius:8px;background:#4f46e5;color:#fff;font-size:14px;font-weight:500;cursor:pointer;';
    textContainer.appendChild(cta);

    wrapper.appendChild(imgContainer);
    wrapper.appendChild(textContainer);
    card.appendChild(closeBtn);
    card.appendChild(wrapper);
  } else {
    card.appendChild(closeBtn);
    card.appendChild(heading);
    card.appendChild(body);
    card.appendChild(cta);
  }
  overlay.appendChild(card);
  document.body.appendChild(overlay);

  // Focus CTA
  cta.focus();

  // Focus trap
  const focusableEls = [cta, closeBtn];
  function handleTab(e: KeyboardEvent): void {
    if (e.key !== 'Tab') return;
    const first = focusableEls[0];
    const last = focusableEls[focusableEls.length - 1];
    if (!first || !last) return;
    if (e.shiftKey) {
      if (document.activeElement === first) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  function close(): void {
    overlay.remove();
    document.body.style.overflow = prevOverflow;
    document.body.style.position = prevPosition;
    document.body.style.top = prevTop;
    document.body.style.width = prevWidth;
    try {
      window.scrollTo(0, scrollY);
    } catch {
      // Some host/test environments do not implement scroll restoration.
    }
    document.removeEventListener('keydown', handleKeydown);
    document.removeEventListener('keydown', handleTab);
    cleanupContainer(container);
  }

  function handleKeydown(e: KeyboardEvent): void {
    if (e.key === 'Escape') close();
  }

  // Phase 2: expand to quiz
  cta.addEventListener('click', () => {
    card.style.maxWidth = config.width;
    card.style.height = '80vh';
    card.style.display = 'flex';
    card.style.flexDirection = 'column';
    card.style.padding = '0';
    card.style.overflow = 'hidden';

    // Keep close button
    card.innerHTML = '';
    const closeBtn2 = document.createElement('button');
    closeBtn2.type = 'button';
    closeBtn2.setAttribute('aria-label', 'Close');
    closeBtn2.textContent = '\u2715';
    closeBtn2.style.cssText =
      'position:absolute;top:12px;right:12px;background:none;border:none;font-size:18px;cursor:pointer;color:#999;padding:4px 8px;z-index:1;';
    closeBtn2.addEventListener('click', close);
    card.appendChild(closeBtn2);

    // Update focus trap targets
    focusableEls.length = 0;
    focusableEls.push(closeBtn2);

    const iframe = document.createElement('iframe');
    iframe.src = createIframeSrc(slug);
    iframe.setAttribute('loading', 'eager');
    iframe.setAttribute('allow', IFRAME_ALLOW);
    iframe.setAttribute('sandbox', IFRAME_SANDBOX);
    iframe.style.cssText = 'border:0;width:100%;flex:1;';
    card.appendChild(iframe);

    // Wire up message listener on original container
    const listener = createMessageListener(container, iframe, slug);
    window.addEventListener('message', listener);
    instances.set(container, { iframe, container, mode: 'exit-intent', listener });

    closeBtn2.focus();
  });

  closeBtn.addEventListener('click', close);
  overlay.addEventListener('click', e => {
    if (e.target === overlay) close();
  });
  document.addEventListener('keydown', handleKeydown);
  document.addEventListener('keydown', handleTab);
}

function armExitIntent(
  slug: string,
  container: HTMLElement,
  config: ExitIntentConfig
): (() => void) | undefined {
  if (eiIsSuppressed(slug, config.cooldown)) return;

  let fired = false;
  let armed = false;
  const cleanups: Array<() => void> = [];

  function trigger(): void {
    const pageKey = getPageKey();
    if (!armed || fired || eiFiredPageKey === pageKey) return;
    fired = true;
    eiFiredPageKey = pageKey;
    exitIntentInstances.delete(container);
    for (const fn of cleanups) fn();
    eiMarkShown(slug);
    createExitIntentModal(slug, container, config);
  }

  // Arm after delay
  const armTimer = setTimeout(() => {
    armed = true;
  }, config.armDelay);
  cleanups.push(() => clearTimeout(armTimer));

  // Desktop: mouseleave at top
  function onMouseLeave(e: MouseEvent): void {
    if (e.clientY <= 0) trigger();
  }
  document.documentElement.addEventListener('mouseleave', onMouseLeave);
  cleanups.push(() => document.documentElement.removeEventListener('mouseleave', onMouseLeave));

  if (config.mobile) {
    // Mobile: rapid scroll-up
    let lastScrollY = 0;
    let lastScrollTime = 0;
    let maxScrollY = 0;
    function onScroll(): void {
      const now = Date.now();
      const y = window.scrollY;
      const pageH = document.documentElement.scrollHeight;
      if (y > maxScrollY) maxScrollY = y;
      const scrolledPast25 = maxScrollY > pageH * 0.25;
      const dt = now - lastScrollTime;
      const dy = lastScrollY - y; // positive = scrolling up
      if (scrolledPast25 && dy > 300 && dt < 500) trigger();
      lastScrollY = y;
      lastScrollTime = now;
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    cleanups.push(() => window.removeEventListener('scroll', onScroll));

    // Mobile: visibility change (show on return)
    let wasHidden = false;
    function onVisibility(): void {
      if (document.hidden) {
        wasHidden = true;
      } else if (wasHidden) {
        wasHidden = false;
        trigger();
      }
    }
    document.addEventListener('visibilitychange', onVisibility);
    cleanups.push(() => document.removeEventListener('visibilitychange', onVisibility));
  }

  // Track this instance for programmatic triggering
  const setArmed = (v: boolean) => {
    armed = v;
  };
  exitIntentInstances.set(container, { trigger, setArmed });

  return () => {
    for (const fn of cleanups) fn();
    exitIntentInstances.delete(container);
  };
}

function triggerExitIntent(): void {
  // Trigger the first available (non-fired) exit-intent instance
  for (const [, instance] of exitIntentInstances) {
    instance.setArmed(true);
    instance.trigger();
    break;
  }
}

// ── Mount ────────────────────────────────────────────────────

function mount(options: MountOptions): void {
  const { el, slug } = options;
  const mode: EmbedMode = options.mode ?? 'fill';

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

  if (mode === 'exit-intent') {
    el.innerHTML = '';
    cleanupContainer(el);
    const eiConfig = parseExitIntentConfig(el);
    const cleanup = armExitIntent(slug, el, eiConfig);
    if (cleanup) exitIntentCleanups.set(el, cleanup);
    return;
  }

  cleanupContainer(el);

  // Fill mode: container controls height (e.g., style="height:100vh").
  // The iframe fills the container's height.

  const iframe = document.createElement('iframe');
  iframe.src = createIframeSrc(slug);
  iframe.setAttribute('allow', IFRAME_ALLOW);
  iframe.setAttribute('sandbox', IFRAME_SANDBOX);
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
    mountFromAttributes(container);
  });
}

function mountFromAttributes(container: HTMLElement): void {
  const slug = container.getAttribute('data-aery-slug') ?? '';
  const modeAttr = container.getAttribute('data-aery-mode');
  const mode: EmbedMode = modeAttr === 'exit-intent' ? 'exit-intent' : 'fill';
  mount({ el: container, slug, mode });
}

function forEachEmbedElement(node: Node, callback: (container: HTMLElement) => void): void {
  if (!(node instanceof HTMLElement)) return;
  if (node.matches(SELECTOR)) callback(node);
  node.querySelectorAll<HTMLElement>(SELECTOR).forEach(callback);
}

function observeEmbeds(): void {
  if (typeof MutationObserver === 'undefined') return;
  if (!document.documentElement) return;

  const internalWindow = window as typeof window & {
    __AERY_EMBED_OBSERVER__?: MutationObserver;
  };
  internalWindow.__AERY_EMBED_OBSERVER__?.disconnect();
  embedObserver = null;

  embedObserver = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'childList') {
        record.addedNodes.forEach(node => {
          forEachEmbedElement(node, mountFromAttributes);
        });
        record.removedNodes.forEach(node => {
          forEachEmbedElement(node, cleanupContainer);
        });
        continue;
      }

      if (record.type === 'attributes') {
        const target = record.target;
        if (!(target instanceof HTMLElement)) continue;
        if (!target.matches(SELECTOR)) {
          if (
            instances.has(target) ||
            exitIntentCleanups.has(target) ||
            exitIntentInstances.has(target)
          ) {
            target.innerHTML = '';
            cleanupContainer(target);
          }
          continue;
        }
        const slug = target.getAttribute('data-aery-slug');
        if (!slug) {
          target.innerHTML = '';
          cleanupContainer(target);
          continue;
        }
        mountFromAttributes(target);
      }
    }
  });

  internalWindow.__AERY_EMBED_OBSERVER__ = embedObserver;

  embedObserver.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'data-aery-slug', 'data-aery-mode'],
  });
}

function main(): void {
  scanAndMount();
  observeEmbeds();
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
  triggerExitIntent,
  setDomainAllowlistChecker: checker => {
    domainAllowlistChecker = checker;
    if (globalWindow.AeryEmbed) {
      globalWindow.AeryEmbed.allowlist = checker ?? null;
    }
  },
};

if (globalWindow.AeryEmbed) {
  globalWindow.AeryEmbed.mount = api.mount;
  globalWindow.AeryEmbed.triggerExitIntent = api.triggerExitIntent;
  globalWindow.AeryEmbed.setDomainAllowlistChecker = api.setDomainAllowlistChecker;
  globalWindow.AeryEmbed.allowlist = domainAllowlistChecker;
} else {
  globalWindow.AeryEmbed = {
    mount: api.mount,
    triggerExitIntent: api.triggerExitIntent,
    setDomainAllowlistChecker: api.setDomainAllowlistChecker,
    allowlist: domainAllowlistChecker,
  };
}
