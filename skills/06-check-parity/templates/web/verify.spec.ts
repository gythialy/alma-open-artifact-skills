// L0 + L1 for a web UI: role queries and measured geometry, no screenshots.
// Copy beside the app's Playwright config; tune the locators to the real screen.
//
//   npx playwright test verify.spec.ts
//
// L2 (pixels) is opt-in and only for what rasterises: icons, shadows, charts.
// L3 (a full-page screenshot) never gates a merge.

import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const minTarget = 24; // WCAG 2.2 AA 2.5.8; phones raise it to 44

test.describe('settings sheet', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/settings');
    await page.getByRole('heading', { name: '设置' }).waitFor();
  });

  test('L0: every control is reachable by role and name', async ({ page }) => {
    const controls = page.locator('button, [role="switch"], input, select, a[href]');
    const count = await controls.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const el = controls.nth(i);
      const name = (await el.getAttribute('aria-label')) ?? (await el.innerText()).trim();
      expect(name, `control ${i} has no accessible name`).not.toBe('');
    }

    const results = await new AxeBuilder({ page }).include('main').analyze();
    const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(serious.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });

  test('L1: labels share a column and targets are big enough', async ({ page }) => {
    const rows = page.getByTestId('settings-row');
    const n = await rows.count();
    expect(n).toBeGreaterThan(0);

    let left = -1;
    for (let i = 0; i < n; i++) {
      const box = await rows.nth(i).getByTestId('row-label').boundingBox();
      expect(box).not.toBeNull();
      if (left < 0) left = box!.x;
      else expect(box!.x, `row ${i} label column drifted`).toBeCloseTo(left, 0);
    }

    const targets = page.locator('button, [role="switch"], input, select');
    const t = await targets.count();
    for (let i = 0; i < t; i++) {
      const box = await targets.nth(i).boundingBox();
      if (!box) continue; // scrolled out of view: geometry is not measured
      expect(box.width, `target ${i} width`).toBeGreaterThanOrEqual(minTarget);
      expect(box.height, `target ${i} height`).toBeGreaterThanOrEqual(minTarget);
    }
  });

  test('L1: nothing is clipped by the viewport', async ({ page }) => {
    const size = page.viewportSize()!;
    const targets = page.locator('button, [role="switch"], input, select');
    const t = await targets.count();
    for (let i = 0; i < t; i++) {
      const box = await targets.nth(i).boundingBox();
      if (!box) continue;
      expect(box.x, `target ${i} left`).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, `target ${i} right`).toBeLessThanOrEqual(size.width + 0.5);
    }
  });

  test('L0: both themes and reduced motion keep the same structure', async ({ page }) => {
    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await page.reload();
      await expect(page.getByRole('switch', { name: '允许下发' })).toBeVisible();
      await expect(page.getByRole('button', { name: '应用并连接' })).toBeEnabled();
    }
  });

  // L2, opt-in: only when the pixels are the contract.
  // test('icon renders the same', async ({ page }) => {
  //   await expect(page.getByTestId('status-icon')).toHaveScreenshot('status.png', {
  //     maxDiffPixels: 12,
  //     mask: [page.getByTestId('timestamp')],
  //   });
  // });
});
