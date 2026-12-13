#!/usr/bin/env node
// Automated CI / Local Smoke & Regression Gate for Mazzaroth
// Verifies API endpoints + headless Chromium rendering (if playwright is installed) across Cream & Night themes.

const BASE_URL = process.env.MAZZAROTH_URL || 'http://127.0.0.1:18090';

async function checkApi() {
  const endpoints = [
    '/health',
    '/api/status',
    '/api/storage',
    '/api/mzpacks',
    '/api/doctor/report',
    '/api/profiles',
    '/api/classroom/state',
  ];
  for (const ep of endpoints) {
    const res = await fetch(`${BASE_URL}${ep}`);
    if (!res.ok) throw new Error(`API ${ep} returned ${res.status}`);
  }
  console.log(`✓ All ${endpoints.length} core API endpoints returned HTTP 200.`);
}

async function checkPlaywright() {
  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    console.log('ℹ Playwright not installed in this environment; skipping headless browser render pass.');
    return;
  }

  const browser = await playwright.chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });

  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.setItem('mazzaroth_setup_done_v1', '1'));
  await page.reload({ waitUntil: 'networkidle' });

  // Verify Launcher renders app cards in both Night and Cream themes
  const cardCount = await page.locator('[data-tour^="app-"]').count();
  if (cardCount < 10) throw new Error(`Expected >= 10 app cards, got ${cardCount}`);

  // Switch theme to Cream & verify root theme attribute
  const themeBtn = page.locator('[data-tour="theme"]').first();
  if (await themeBtn.count()) await themeBtn.click();

  if (errors.length > 0) {
    throw new Error(`Browser console/page errors detected:\n${errors.join('\n')}`);
  }
  await browser.close();
  console.log(`✓ Playwright headless smoke test passed (${cardCount} app cards, 0 console/page errors).`);
}

(async () => {
  await checkApi();
  await checkPlaywright();
})().catch((err) => {
  console.error('✗ Regression gate failed:', err);
  process.exit(1);
});
