import { test, expect } from '@playwright/test';

test.describe('page navigation scroll restoration', () => {
  test('navigating from middle/bottom of home to another page resets scroll to top', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    // 1. Scroll down to middle of Home
    await page.evaluate(() => window.scrollTo({ top: 1200, behavior: 'instant' }));
    await page.waitForTimeout(300);
    const scrollYBefore = await page.evaluate(() => window.scrollY);
    expect(scrollYBefore).toBeGreaterThan(500);

    // Click Services in nav
    await page.locator('nav#main-nav a[href="/services"]').first().click();
    await expect(page).toHaveURL(/\/services/);
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    // 2. Scroll to bottom of Services
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(500);

    // Click Work in nav
    await page.locator('nav#main-nav a[href="/work"]').first().click();
    await expect(page).toHaveURL(/\/work/);
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    // 3. Scroll to bottom of Work
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(500);

    // Click Studio (About) in nav
    await page.locator('nav#main-nav a[href="/about"]').first().click();
    await expect(page).toHaveURL(/\/about/);
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    // 4. Scroll to bottom of Studio and click Contact button in nav
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(500);

    await page.locator('nav#main-nav a[href="/contact"]').first().click();
    await expect(page).toHaveURL(/\/contact/);
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('mobile navigation drawer resets scroll to top on page transition', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    // Scroll down on mobile
    await page.evaluate(() => window.scrollTo({ top: 800, behavior: 'instant' }));
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(300);

    // Open mobile burger menu
    await page.locator('.nav__burger').click();
    await expect(page.locator('#mobile-menu')).toBeVisible();

    // Click Work in mobile drawer
    await page.locator('#mobile-menu [data-menu-links] a[href="/work"]').click();
    await expect(page).toHaveURL(/\/work/);
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });
});
