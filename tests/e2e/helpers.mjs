import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
export const URL = process.env.ORIEL_URL || 'http://localhost:8080/';
export async function open(t, { width = 1440, height = 900, js = true, reducedMotion = 'no-preference', path = '', route } = {}) {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width, height }, javaScriptEnabled: js, reducedMotion });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  if (route) await route(page);
  await page.goto(URL + path);
  return { browser, page, errors };
}
export const ready = (page) => page.waitForFunction(() => window.__oriel?.ready, null, { timeout: 60000 });
