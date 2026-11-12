import { expect, test } from '@playwright/test';

const routes = ['/', '/ar', '/about', '/services', '/work', '/contact'];
const legacyRoutes = ['/pages/about.html', '/pages/services.html', '/pages/work.html', '/pages/contact.html'];

test.describe('native route parity', () => {
  for (const route of routes) {
    test(`${route} renders native layout without legacy injector`, async ({ page }) => {
      const errors: string[] = [];
      page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
      const response = await page.goto(route, { waitUntil: 'networkidle' });
      expect(response?.status()).toBe(200);
      await expect(page.locator('#main-nav')).toBeVisible();
      await expect(page.locator('main')).toHaveCount(1);
      expect(await page.locator('script').evaluateAll(scripts => scripts.filter(script => script.src.includes('/js/')).length)).toBe(0);
      expect(errors).toEqual([]);
    });
  }



  test('language switch remains visible on every public route', async ({ page }) => {
    for (const route of routes) {
      await page.goto(route, { waitUntil: 'networkidle' });
      const languageSwitch = page.locator('#main-nav .nav__language');
      await expect(languageSwitch).toBeVisible();
      await expect(languageSwitch).toHaveAttribute('href', route === '/ar' ? '/' : '/ar/');
    }
  });

  test('Studio images use root asset URLs and contain no migration placeholders', async ({ page }) => {
    await page.goto('/about', { waitUntil: 'networkidle' });
    await expect(page.locator('.refused__left > img')).toBeVisible();
    await expect(page.locator('.bts__grid .bts__img')).toHaveCount(5);
    await expect(page.locator('.refused__left > div, .bts__grid .bts__img > div')).toHaveCount(0);
    const invalidSources = await page.locator('.impact-hero img, .touchpoints img, .connection img, .refused img, .bts img').evaluateAll((images) =>
      images.map((image) => image.getAttribute('src') || '').filter((src) => src.startsWith('../assets/')),
    );
    expect(invalidSources).toEqual([]);
    const brokenImages = await page.locator('.impact-hero img, .touchpoints img, .connection img, .refused img, .bts img').evaluateAll((images) =>
      (images as HTMLImageElement[]).filter((image) => !image.complete || image.naturalWidth === 0).map((image) => image.getAttribute('src')),
    );
    expect(brokenImages).toEqual([]);
  });

  test('Studio touchpoint cards respond to scroll progress', async ({ page }) => {
    await page.goto('/about', { waitUntil: 'networkidle' });
    const section = page.locator('[data-touchpoints]');
    await expect(section.locator('[data-flight-card]')).toHaveCount(4);
    await section.evaluate((element) => {
      const top = element.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, top + element.clientHeight * 0.42);
    });
    await page.waitForTimeout(350);
    const cards = await section.locator('[data-flight-card]').evaluateAll((elements) => elements.map((element) => ({
      opacity: Number.parseFloat(getComputedStyle(element).opacity),
      transform: getComputedStyle(element).transform,
    })));
    expect(cards.some((card) => card.opacity > 0.85)).toBeTruthy();
  });

  test('mobile navigation opens and closes with Escape', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.locator('.nav__burger').click();
    await expect(page.locator('#mobile-menu')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#mobile-menu')).toBeHidden();
  });

  for (const route of legacyRoutes) {
    test(`${route} redirects to the clean route`, async ({ page }) => {
      const response = await page.goto(route, { waitUntil: 'networkidle' });
      expect(response?.status()).toBe(200);
      expect(new URL(page.url()).pathname).not.toBe(route);
      await expect(page.locator('#main-nav')).toBeVisible();
    });
  }

  test('work gallery expands width without changing height', async ({ page }) => {
    await page.goto('/pages/work.html', { waitUntil: 'networkidle' });
    const card = page.locator('[data-strip] .wg-card').first();
    const before = await card.boundingBox();
    await card.hover();
    await page.waitForTimeout(650);
    const expanded = await card.boundingBox();
    expect(expanded?.width).toBeGreaterThan((before?.width ?? 0) * 1.2);
    expect(Math.abs((expanded?.height ?? 0) - (before?.height ?? 0))).toBeLessThan(3);
    await page.mouse.move(10, 10);
    await page.waitForTimeout(650);
    const restored = await card.boundingBox();
    expect(restored?.width).toBeLessThan((expanded?.width ?? Infinity) * 0.85);
  });

  test('services reconstructs chevron and phone scroll motion', async ({ page }) => {
    await page.goto('/services', { waitUntil: 'networkidle' });
    await page.waitForTimeout(700);
    await expect(page.locator('#svchero-stage')).toHaveClass(/is-open/);
    await page.locator('#creativity-calls').scrollIntoViewIfNeeded();
    await page.waitForTimeout(900);
    await expect(page.locator('#creativity-calls')).toHaveClass(/is-visible/);
    await expect(page.locator('.svc-calls__phone-stage')).toHaveClass(/is-visible/);
  });


  test('shared footer is present on every public route', async ({ page }) => {
    for (const route of ['/', '/ar', '/about', '/services', '/work', '/contact']) {
      await page.goto(route, { waitUntil: 'networkidle' });
      await expect(page.locator('.tix-section .cta-card')).toHaveCount(1);
      await expect(page.locator('.tix-footer')).toHaveCount(1);
      await expect(page.locator('.tix-footer')).toBeVisible();
    }
  });

  test('Contact is one centered form section and retains the shared footer', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/contact', { waitUntil: 'networkidle' });
    await expect(page.locator('#main-content > section')).toHaveCount(1);
    await expect(page.locator('.contact-hero, .contact-footer-section')).toHaveCount(0);
    const formCard = page.locator('.contact-single-section .contact-form');
    await expect(formCard).toBeVisible();
    const rect = await formCard.boundingBox();
    expect(rect).not.toBeNull();
    expect(Math.abs((rect!.x + rect!.width / 2) - 720)).toBeLessThan(45);
    await expect(formCard.locator('input[name="name"]')).toBeVisible();
    await expect(formCard.locator('input[name="email"]')).toBeVisible();
    await expect(formCard.locator('input[name="building"]')).toBeVisible();
    await expect(formCard.locator('textarea[name="help"]')).toBeVisible();
    await expect(page.locator('.tix-footer')).toHaveCount(1);
  });

  test('Studio Touchpoints do not remain as an empty black scroll section', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/about', { waitUntil: 'networkidle' });
    const section = page.locator('[data-touchpoints]');
    const stage = section.locator('.touchpoints__stage');
    await expect(stage).toBeVisible();
    await expect(section.locator('[data-flight-card]')).toHaveCount(4);
    await section.evaluate((element) => {
      const top = element.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, top + element.clientHeight * 0.7);
    });
    await page.waitForTimeout(500);
    await expect(stage).toHaveClass(/is-entered/);
    const cardOpacities = await section.locator('[data-flight-card]').evaluateAll((items) =>
      items.map((item) => Number.parseFloat(getComputedStyle(item).opacity)),
    );
    expect(cardOpacities.every((opacity) => opacity > 0.9)).toBeTruthy();
  });

});
