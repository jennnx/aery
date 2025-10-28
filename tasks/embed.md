# Aery Embed Architecture: CDN Script + Iframe Runtime

## Overview (2-paragraph introduction)

Aery delivers quizzes to end users in two ways: as hosted pages on `quiz.tryaery.com` and as embeddable widgets customers paste into their own sites. To maximize compatibility, security, and ease-of-use, the embed will be a small, CDN-hosted loader script that injects an iframe pointing to our runtime app. The runtime (React) renders the quiz, fetches the latest published release payload by slug, collects answers, calls Aery’s Convex backend for analytics and AI-generated results, and emits lifecycle events back to the host via `postMessage`.

We will serve the embed loader at `cdn.tryaery.com/embed/v1.js`. Customers copy-paste a one-line `<script>` plus a minimal container (or an attribute on an existing element). The loader scans for `data-aery-...` attributes and initializes one or more widgets in two modes: `inline` and `fill` (fills its container). Both embed iframes and hosted pages load from the same origin: `https://quiz.tryaery.com/:slug`. The single React app serves both use cases. This architecture isolates styles/JS, avoids CORS complexity, simplifies rollout, and keeps the host page fast.

---

## Deep Dive: Design and Flow

### Goals

- Simple snippet integration for non-technical users
- Secure by default: HTTPS, sandboxed iframe, strict `postMessage` origin checks
- Works across CMS platforms (WordPress, Squarespace, Webflow, Shopify, custom)
- Single loader supports multiple widgets per page and multiple modes
- Fast: tiny loader, optional lazy for inline

### Domains and Origins

- Loader CDN: `https://cdn.tryaery.com/embed/v1.js`
- Runtime App (all modes): `https://quiz.tryaery.com/q/:slug`
- Backend API: Convex (`VITE_CONVEX_URL`) used only by runtime app

The loader is served from `cdn.tryaery.com` for performance (edge caching), but both embed iframes and direct hosted pages use the same `quiz.tryaery.com` origin. This keeps API calls same-origin to the runtime, minimizes cross-origin complexity, and avoids duplicate deployments.

### Modes

- `inline`: iframe injected inside a container; responsive width; auto-height via `postMessage`
- `fill`: like inline but designed to fill the container or viewport (100% width/height)

### Embed Snippet Options

We support two snippets to cover both copy-paste and advanced placement.

1. Container-first snippet (recommended):

```html
<div
  class="aery-embed"
  data-aery-slug="{quizSlug}"
  data-aery-mode="inline"
  data-aery-width="100%"
  data-aery-height="600"
  data-aery-lazy="auto"
></div>
<script async src="https://cdn.tryaery.com/embed/v1.js"></script>
```

- `data-aery-slug`: published quiz slug
- `data-aery-mode`: `inline` | `fill` (default `inline`)
- `data-aery-width`: CSS width for iframe/container (default `100%`)
- `data-aery-height`: initial height for iframe; auto-resizes after first paint
- `data-aery-lazy`: `auto` enables `loading="lazy"` for inline; `off` disables

### Loader Responsibilities (`embed/v1.js`)

- Initialization:
  - On load, scan `document` for any `.aery-embed` elements
  - For each `.aery-embed` create an iframe with `inline` or `fill` behavior
  - Support multiple widgets per page and multiple different slugs
- Sizing:
  - Set `width` from attribute or default to `100%`
  - Set initial `height` (e.g., 600px) for inline/fill; update via `postMessage` events
- Lazy behavior:
  - Inline/fill: apply `loading="lazy"` when `data-aery-lazy="auto"`
- Security:
  - All requests HTTPS
  - Iframe `sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation"`
  - `postMessage` listeners validate `event.origin === 'https://quiz.tryaery.com'`
  - Optional simple domain allowlist per quiz slug (configurable in Aery dashboard later)
- Events:
  - Listen for messages: `AERY_IFRAME_READY`, `AERY_SET_HEIGHT`, `AERY_SUBMITTED`, `AERY_ERROR`
  - Expose simple hooks: global callbacks via attributes (e.g., `data-aery-on-submit="myHandler"`) or dispatch DOM CustomEvents on the container (`aery:submit`, `aery:loaded`)

### Runtime App Responsibilities

The single React app at `https://quiz.tryaery.com/q/:slug` serves both direct visitors and embedded iframes.

- Route: `/q/:slug`
  - Uses Convex query `runtime.getRuntimeReleaseBySlug` to load `{ payload, releaseId, quizId, logoUrl }`
- UI lifecycle:
  - Welcome/in-progress/result stages via `useQuizRuntimeStore`
  - Emit `postMessage` to parent (when in iframe):
    - On first render and each layout change: `{ type: 'AERY_SET_HEIGHT', height }`
    - When fully loaded: `{ type: 'AERY_IFRAME_READY' }`
    - On submit completion: `{ type: 'AERY_SUBMITTED', submissionId, metrics }`
- Data writes:
  - Record submission `submissions` (answers, metrics)
  - Optionally generate result via `runtime.actions.generateQuizResult` and persist
  - Optional lead capture saved to `leads` with consent flags
- Theming:
  - Single React runtime supports both `inline` and `fill` via layout props
  - Detect iframe context (e.g., `window.self !== window.top`) and adjust UI accordingly
  - Use `surfaceProps` and container CSS to switch contained vs. full-height behavior

### Height Auto-Resize Protocol

- Runtime measures rendered height using `ResizeObserver` or layout calculations
- Posts `{ type: 'AERY_SET_HEIGHT', height: number }` to parent on changes (debounced)
- Loader sets `iframe.style.height = height + 'px'`
- For `fill` mode, container uses CSS to fill the parent and height messages are ignored (or used to ensure min-height)

### Minimal Loader Pseudocode

```js
(function () {
  var RUNTIME_ORIGIN = 'https://quiz.tryaery.com';
  var SELECTOR = '.aery-embed';

  function createInline(container) {
    var slug = container.getAttribute('data-aery-slug');
    if (!slug) return;
    var width = container.getAttribute('data-aery-width') || '100%';
    var height = container.getAttribute('data-aery-height') || '600';
    var lazy = container.getAttribute('data-aery-lazy') !== 'off';

    var iframe = document.createElement('iframe');
    iframe.src = RUNTIME_ORIGIN + '/q/' + encodeURIComponent(slug);
    iframe.style.width = width;
    iframe.style.border = '0';
    iframe.setAttribute('allow', 'clipboard-write; encrypted-media;');
    iframe.setAttribute(
      'sandbox',
      'allow-scripts allow-same-origin allow-forms allow-popups allow-presentation'
    );
    iframe.style.height = height + 'px';
    if (lazy) iframe.setAttribute('loading', 'lazy');

    container.innerHTML = '';
    container.appendChild(iframe);

    window.addEventListener('message', function (e) {
      if (e.origin !== RUNTIME_ORIGIN) return;
      var data = e.data || {};
      if (data.type === 'AERY_SET_HEIGHT') {
        iframe.style.height = (data.height | 0) + 'px';
      } else if (data.type === 'AERY_SUBMITTED') {
        container.dispatchEvent(
          new CustomEvent('aery:submit', { detail: data })
        );
        var cbName = container.getAttribute('data-aery-on-submit');
        if (cbName && typeof window[cbName] === 'function') {
          try {
            window[cbName](data);
          } catch (_) {}
        }
      }
    });
  }

  function boot() {
    var nodes = document.querySelectorAll(SELECTOR);
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var mode = (el.getAttribute('data-aery-mode') || 'inline').toLowerCase();
      if (mode === 'inline' || mode === 'fill') createInline(el);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.AeryEmbed = window.AeryEmbed || {};
})();
```

### Runtime Height Messaging (Implementation)

**Implemented in:** `/apps/hosted/src/hooks/use-height-observer.ts` and `/apps/hosted/src/hooks/use-iframe-embed.ts`

The runtime now includes two React hooks for iframe communication:

1. **`useIframeEmbed()`** - Detects iframe context and provides postMessage senders
   - Returns `isEmbedded`, `sendReady()`, `sendHeight()`, `sendSubmitted()`, `sendError()`
   - Uses synchronous `window.self !== window.top` check (no race conditions)
   - All functions memoized with `useCallback` for stability

2. **`useHeightObserver(elementRef, options)`** - Tracks element height with ResizeObserver
   - Observes container element and calls `onHeightChange` callback
   - Debounces updates (150ms) to prevent jank
   - Uses callback ref pattern to avoid observer recreation on callback changes
   - Sends initial height immediately on mount

**Integration in RuntimeQuiz:**
```tsx
// apps/hosted/src/pages/runtime-quiz.tsx
const { isEmbedded, sendReady, sendHeight, sendSubmitted } = useIframeEmbed();
const containerRef = useRef<HTMLDivElement>(null);

// Track height and send to parent
useHeightObserver(containerRef, {
  onHeightChange: height => {
    if (isEmbedded) sendHeight(height);
  },
  debounceMs: 150,
});

// Send ready signal when quiz loads
useEffect(() => {
  if (isEmbedded && payload && !hasNotifiedReady.current) {
    sendReady();
    hasNotifiedReady.current = true;
  }
}, [isEmbedded, payload, sendReady]);

// Send submission notification
generateAndRecordResult({ ... }).then(submissionId => {
  if (isEmbedded && submissionId) {
    sendSubmitted({ submissionId });
  }
});
```

### Security Notes

- Serve only over HTTPS; reject non-secure embedding (document.referrer scheme check optional)
- Consider CSP on `quiz.tryaery.com` to allow framing only by `*` (default) or optionally by project allowlist later
- Validate `postMessage` origin strictly in the loader; runtime can also validate `document.referrer`
- Keep loader ≤ 6–8 KB minified, no deps; version at `/embed/v1.js` and retain older versions if we ship `/v2.js`

---

## Detailed Implementation Tasks (>10)

- [x] 1. Provision domains and routes
  - [x] Point `cdn.tryaery.com` to Vercel project serving static `embed/v1.js` (loader script only)
  - [x] Ensure `quiz.tryaery.com` hosts `apps/hosted` with dynamic `/q/:slug` route for all runtime requests
- [x] 2. Create `apps/embed` package for loader build
  - [x] Vanilla TS build output: `dist/index.iife.js` (ES2015 target)
  - [x] No external runtime deps; configured with tsdown 0.15.6
  - [x] Add size budget in CI (8 KB limit via check-size.js)
- [x] 3. Implement loader scanning and mount API
  - [x] Scan `.aery-embed`
  - [x] Implement `inline` and `fill` flows; multi-instance safe
  - [x] Add `window.AeryEmbed.mount({ el, slug, mode })`
- [x] 4. Add security and sandboxing
  - [x] Enforce HTTPS; set iframe `sandbox` attrs
  - [x] Strict origin checks for `postMessage`
  - [x] Add optional allowlist hook (read allowlisted domains by slug in future)
- [x] 4.5 Set up testing suite and vitest system
  - [x] Install and setup vitest
  - [x] Add basic tests to all the already-implemented list items above
  - [x] Migrate the already existing max package size checker to use our test suite
  - [x] Ensure tests are integrated to package.json and CI process naturally
- [x] 5. Implement auto-resize protocol
  - [x] Listen for `AERY_SET_HEIGHT`; update style height
  - [x] Debounce height updates to avoid jank
  - [x] Respect `fill` mode by pinning 100% height where container dictates
- [x] 6. Add global callbacks and DOM events
  - [x] Attributes: `data-aery-on-submit`, `data-aery-on-load`
  - [x] Dispatch `aery:loaded`, `aery:submit`, `aery:error` CustomEvents with details
- [x] 7. Runtime integration (single React app)
  - [x] Ensure `/q/:slug` route stable; add `AERY_IFRAME_READY` post on mount
  - [x] Add `ResizeObserver`-based height emitter
  - [x] Detect iframe context with `window.self !== window.top` and emit `postMessage` events only when embedded
  - [x] On completion, persist submission to Convex; emit `AERY_SUBMITTED` with `submissionId`
- [ ] 8. Convex endpoints and schema checks
  - [ ] Confirm `runtime.queries.getRuntimeReleaseBySlug` returns `{ quizId, releaseId, payload, logoUrl }`
  - [ ] Add `runtime.mutations.recordSubmission` if not present; validate via `@aery/types`
  - [ ] Optional: `runtime.actions.generateQuizResult` wired for AI result
- [ ] 9. Theming and mode-aware UI in runtime
  - [ ] Add `surfaceProps` to chat renderer for contained vs full-height
  - [ ] Respect `displayAeryLogo` flag; pass `logoUrl` down
- [ ] 10. QA across host platforms
  - [ ] Test HTML file, Squarespace/WordPress/Shopify sandbox pages
  - [ ] Verify multiple widgets per page; different slugs; mixed modes
  - [ ] Check mobile responsiveness and scrolling correctness
- [x] 11. Performance and lazy
  - [x] Ensure loader small and async; add `loading="lazy"` for inline by default
  - [ ] Preconnect to `quiz.tryaery.com` via `<link rel="preconnect">` from loader (optional)
- [x] 12. Error handling & observability
  - [x] Loader fallbacks and console warnings if slug missing or 404
  - [x] Post `AERY_ERROR` to host; dispatch `aery:error`
  - [x] Add lightweight ping (optional) when widget initializes with `document.referrer`
- [ ] 13. Docs in `apps/web` marketing/editor
  - [ ] Create "Share & Embed" UI to copy snippet; choose mode and options
  - [ ] Show React/HTML examples; mobile guidance; CSP notes
- [ ] 14. Versioning and caching strategy
  - [ ] Publish as `/embed/v1.js`; long cache with `immutable` + file content hash at deploy level
  - [ ] Process to roll `/v2.js` and keep `/v1.js` for backward compatibility
- [ ] 15. E2E tests
  - [ ] Playwright to load a host page with loader injected; validate mount, resize, submit callbacks
  - [ ] Visual snapshots for inline and fill
- [ ] 16. Governance
  - [ ] Add security review checklist for embeds; document domain allowlist toggle
  - [ ] Record decisions in `docs/` and link from developer handbook
