import { expect, type Page, test } from '@playwright/test';

const RUNTIME_ORIGIN = 'https://quiz.tryaery.com';
const RUNTIME_PATH_PREFIX = '/q/';

async function bootEmbed(page: Page, html: string): Promise<void> {
  await page.route('https://quiz.tryaery.com/**', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'text/html; charset=utf-8',
      body: '<!doctype html><html><body>runtime</body></html>',
    });
  });

  await page.goto('/');
  await page.setContent(html);
  await page.addScriptTag({ url: '/embed.js' });
  await page.waitForFunction(() => typeof window.AeryEmbed?.mount === 'function');
}

test.describe('Embed Loader (Playwright)', () => {
  test('mounts discovered containers on initial script load', async ({ page }) => {
    await bootEmbed(
      page,
      '<div class="aery-embed" data-aery-slug="initial-e2e" style="height:100vh"></div>'
    );

    const iframe = page.locator('.aery-embed iframe');
    await expect(iframe).toHaveCount(1);
    await expect(iframe).toHaveAttribute(
      'src',
      new RegExp(`${RUNTIME_ORIGIN}${RUNTIME_PATH_PREFIX}initial-e2e`)
    );
  });

  test('auto-mounts containers added after initialization', async ({ page }) => {
    await bootEmbed(page, '<main id="root"></main>');

    await page.evaluate(() => {
      const container = document.createElement('div');
      container.className = 'aery-embed';
      container.setAttribute('data-aery-slug', 'dynamic-e2e');
      container.style.height = '100vh';
      document.body.appendChild(container);
    });

    const iframe = page.locator('.aery-embed iframe');
    await expect(iframe).toHaveCount(1);
    await expect(iframe).toHaveAttribute(
      'src',
      new RegExp(`${RUNTIME_ORIGIN}${RUNTIME_PATH_PREFIX}dynamic-e2e`)
    );
  });

  test('cleans up mounted iframe when slug attribute is removed', async ({ page }) => {
    await bootEmbed(
      page,
      '<div class="aery-embed" data-aery-slug="remove-slug-e2e" style="height:100vh"></div>'
    );

    const iframe = page.locator('.aery-embed iframe');
    await expect(iframe).toHaveCount(1);

    await page.evaluate(() => {
      document.querySelector('.aery-embed')?.removeAttribute('data-aery-slug');
    });

    await expect(iframe).toHaveCount(0);
  });

  test('switching from fill to exit-intent removes iframe and opens modal on trigger', async ({
    page,
  }) => {
    await bootEmbed(
      page,
      '<div class="aery-embed" data-aery-slug="mode-switch-e2e" style="height:100vh"></div>'
    );

    const iframe = page.locator('.aery-embed iframe');
    await expect(iframe).toHaveCount(1);

    await page.evaluate(() => {
      document.querySelector('.aery-embed')?.setAttribute('data-aery-mode', 'exit-intent');
    });
    await expect(iframe).toHaveCount(0);

    await page.evaluate(() => {
      window.AeryEmbed?.triggerExitIntent?.();
    });

    const dialog = page.locator('[role="dialog"]');
    await expect(dialog).toHaveCount(1);
    await page.getByLabel('Close').first().click();
    await expect(dialog).toHaveCount(0);
  });

  test('exit-intent can trigger again after route change for manual mounts', async ({ page }) => {
    await bootEmbed(page, '<main id="app"></main>');

    await page.evaluate(() => {
      const first = document.createElement('div');
      document.body.appendChild(first);
      window.AeryEmbed?.mount?.({ el: first, slug: 'manual-first-e2e', mode: 'exit-intent' });
      window.AeryEmbed?.triggerExitIntent?.();
    });

    const dialog = page.locator('[role="dialog"]');
    await expect(dialog).toHaveCount(1);
    await page.getByLabel('Close').first().click();
    await expect(dialog).toHaveCount(0);

    await page.evaluate(() => {
      history.pushState({}, '', '/next-route?case=manual-e2e');
      const second = document.createElement('div');
      document.body.appendChild(second);
      window.AeryEmbed?.mount?.({ el: second, slug: 'manual-second-e2e', mode: 'exit-intent' });
      window.AeryEmbed?.triggerExitIntent?.();
    });

    await expect(dialog).toHaveCount(1);
    await page.getByLabel('Close').first().click();
    await expect(dialog).toHaveCount(0);
  });

  test('mounts multiple discovered containers with different slugs', async ({ page }) => {
    await bootEmbed(
      page,
      [
        '<div class="aery-embed" data-aery-slug="multi-a" style="height:100vh"></div>',
        '<div class="aery-embed" data-aery-slug="multi-b" style="height:100vh"></div>',
      ].join('')
    );

    const iframes = page.locator('.aery-embed iframe');
    await expect(iframes).toHaveCount(2);
    await expect(iframes.nth(0)).toHaveAttribute(
      'src',
      new RegExp(`${RUNTIME_ORIGIN}${RUNTIME_PATH_PREFIX}multi-a`)
    );
    await expect(iframes.nth(1)).toHaveAttribute(
      'src',
      new RegExp(`${RUNTIME_ORIGIN}${RUNTIME_PATH_PREFIX}multi-b`)
    );
  });

  test('remounts iframe when slug attribute changes', async ({ page }) => {
    await bootEmbed(
      page,
      '<div class="aery-embed" data-aery-slug="old-slug-e2e" style="height:100vh"></div>'
    );

    const iframe = page.locator('.aery-embed iframe');
    await expect(iframe).toHaveCount(1);
    await expect(iframe).toHaveAttribute(
      'src',
      new RegExp(`${RUNTIME_ORIGIN}${RUNTIME_PATH_PREFIX}old-slug-e2e`)
    );

    await page.evaluate(() => {
      document.querySelector('.aery-embed')?.setAttribute('data-aery-slug', 'new-slug-e2e');
    });

    await expect(iframe).toHaveCount(1);
    await expect(iframe).toHaveAttribute(
      'src',
      new RegExp(`${RUNTIME_ORIGIN}${RUNTIME_PATH_PREFIX}new-slug-e2e`)
    );
  });

  test('cleans up mounted iframe when embed class is removed', async ({ page }) => {
    await bootEmbed(
      page,
      '<div class="aery-embed" data-aery-slug="remove-class-e2e" style="height:100vh"></div>'
    );

    const iframe = page.locator('.aery-embed iframe');
    await expect(iframe).toHaveCount(1);

    await page.evaluate(() => {
      const el = document.querySelector('.aery-embed');
      if (el) el.className = '';
    });

    await expect(page.locator('.aery-embed iframe')).toHaveCount(0);
  });

  test('switching from exit-intent back to fill mounts iframe', async ({ page }) => {
    await bootEmbed(
      page,
      '<div class="aery-embed" data-aery-slug="mode-back-e2e" data-aery-mode="exit-intent" style="height:100vh"></div>'
    );

    await expect(page.locator('.aery-embed iframe')).toHaveCount(0);

    await page.evaluate(() => {
      document.querySelector('.aery-embed')?.setAttribute('data-aery-mode', 'fill');
    });

    const iframe = page.locator('.aery-embed iframe');
    await expect(iframe).toHaveCount(1);
    await expect(iframe).toHaveAttribute(
      'src',
      new RegExp(`${RUNTIME_ORIGIN}${RUNTIME_PATH_PREFIX}mode-back-e2e`)
    );
  });

  test('respects allowlist checker and blocks disallowed slug', async ({ page }) => {
    await bootEmbed(page, '<main></main>');

    await page.evaluate(() => {
      window.AeryEmbed?.setDomainAllowlistChecker?.((_, slug) => slug === 'allowed-e2e');
      const blocked = document.createElement('div');
      blocked.className = 'aery-embed';
      blocked.setAttribute('data-aery-slug', 'blocked-e2e');
      blocked.style.height = '100vh';
      document.body.appendChild(blocked);

      const allowed = document.createElement('div');
      allowed.className = 'aery-embed';
      allowed.setAttribute('data-aery-slug', 'allowed-e2e');
      allowed.style.height = '100vh';
      document.body.appendChild(allowed);
    });

    const embeds = page.locator('.aery-embed');
    await expect(embeds).toHaveCount(2);
    await expect(embeds.nth(0).locator('iframe')).toHaveCount(0);
    await expect(embeds.nth(1).locator('iframe')).toHaveCount(1);
  });

  test('renders custom split teaser content and image for exit-intent modal', async ({ page }) => {
    await bootEmbed(
      page,
      [
        '<div class="aery-embed"',
        ' data-aery-slug="split-teaser-e2e"',
        ' data-aery-mode="exit-intent"',
        ' data-aery-ei-layout="split"',
        ' data-aery-ei-heading="Wait before you leave"',
        ' data-aery-ei-body="Custom teaser body"',
        ' data-aery-ei-cta="Open Quiz"',
        ' data-aery-ei-image="https://example.com/teaser.png"',
        ' style="height:100vh">',
        '</div>',
      ].join('')
    );

    await page.evaluate(() => {
      window.AeryEmbed?.triggerExitIntent?.();
    });

    const dialog = page.locator('[role="dialog"]');
    await expect(dialog).toHaveCount(1);
    await expect(dialog.getByText('Wait before you leave')).toHaveCount(1);
    await expect(dialog.getByText('Custom teaser body')).toHaveCount(1);
    await expect(dialog.getByRole('button', { name: 'Open Quiz' })).toHaveCount(1);
    await expect(dialog.locator('img[src="https://example.com/teaser.png"]')).toHaveCount(1);
  });

  test('suppresses exit-intent modal when cooldown is active', async ({ page }) => {
    await bootEmbed(page, '<main></main>');

    await page.evaluate(() => {
      localStorage.setItem('aery_ei_cooldown-e2e', String(Date.now()));
      const container = document.createElement('div');
      container.className = 'aery-embed';
      container.setAttribute('data-aery-slug', 'cooldown-e2e');
      container.setAttribute('data-aery-mode', 'exit-intent');
      document.body.appendChild(container);
    });

    await page.evaluate(() => {
      window.AeryEmbed?.triggerExitIntent?.();
    });

    await expect(page.locator('[role="dialog"]')).toHaveCount(0);
  });

  test('accepts postMessage only from runtime origin and matching iframe source', async ({
    page,
  }) => {
    await bootEmbed(
      page,
      '<div class="aery-embed" data-aery-slug="message-security-e2e" style="height:100vh"></div>'
    );

    await page.evaluate(() => {
      const container = document.querySelector('.aery-embed');
      let submitCount = 0;
      container?.addEventListener('aery:submit', () => {
        submitCount += 1;
      });
      (window as typeof window & { __aerySubmitCount?: () => number }).__aerySubmitCount = () =>
        submitCount;
    });

    await page.evaluate(runtimeOrigin => {
      const iframe = document.querySelector('iframe');
      const iframeWindow = iframe?.contentWindow;
      if (!iframeWindow) return;

      // Rejected: wrong origin.
      window.dispatchEvent(
        new MessageEvent('message', {
          origin: 'https://evil.example',
          source: iframeWindow,
          data: { type: 'AERY_SUBMITTED', submissionId: 'wrong-origin' },
        })
      );

      // Rejected: wrong source.
      window.dispatchEvent(
        new MessageEvent('message', {
          origin: runtimeOrigin,
          source: window,
          data: { type: 'AERY_SUBMITTED', submissionId: 'wrong-source' },
        })
      );

      // Accepted: correct origin + matching iframe source.
      window.dispatchEvent(
        new MessageEvent('message', {
          origin: runtimeOrigin,
          source: iframeWindow,
          data: { type: 'AERY_SUBMITTED', submissionId: 'accepted' },
        })
      );
    }, RUNTIME_ORIGIN);

    await page.waitForFunction(() => window.__aerySubmitCount?.() === 1);
  });

  test('cleans removed exit-intent instances before trigger and supports next mount', async ({
    page,
  }) => {
    await bootEmbed(page, '<main></main>');

    await page.evaluate(() => {
      const first = document.createElement('div');
      first.className = 'aery-embed';
      first.setAttribute('data-aery-slug', 'removed-node-first-e2e');
      first.setAttribute('data-aery-mode', 'exit-intent');
      document.body.appendChild(first);
      first.remove();
    });
    await page.waitForTimeout(50);
    await page.evaluate(() => {
      // Should not open anything because the only known instance was removed.
      window.AeryEmbed?.triggerExitIntent?.();
    });

    await expect(page.locator('[role="dialog"]')).toHaveCount(0);

    await page.evaluate(() => {
      const second = document.createElement('div');
      second.className = 'aery-embed';
      second.setAttribute('data-aery-slug', 'removed-node-second-e2e');
      second.setAttribute('data-aery-mode', 'exit-intent');
      document.body.appendChild(second);
    });
    await page.waitForTimeout(50);
    await page.evaluate(() => {
      window.AeryEmbed?.triggerExitIntent?.();
    });

    const dialog = page.locator('[role="dialog"]');
    await expect(dialog).toHaveCount(1);
    await page.getByLabel('Close').first().click();
    await expect(dialog).toHaveCount(0);
  });

  test('triggers exit-intent modal on rapid scroll-up pattern in mobile-sized viewport', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await bootEmbed(
      page,
      [
        '<div style="height:6000px"></div>',
        '<div class="aery-embed" data-aery-slug="mobile-scroll-e2e" data-aery-mode="exit-intent" data-aery-ei-delay="0"></div>',
      ].join('')
    );

    // First scroll down past 25% page depth.
    await page.evaluate(() => window.scrollTo(0, 3000));
    await page.waitForTimeout(50);
    // Then rapidly scroll up to simulate intent to leave.
    await page.evaluate(() => window.scrollTo(0, 200));

    const dialog = page.locator('[role="dialog"]');
    await expect(dialog).toHaveCount(1);
    await page.getByLabel('Close').first().click();
    await expect(dialog).toHaveCount(0);
  });
});
