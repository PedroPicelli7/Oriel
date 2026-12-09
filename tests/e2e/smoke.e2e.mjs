import { test } from 'node:test';
import assert from 'node:assert/strict';
import { open } from './helpers.mjs';

test('without JavaScript every station and the form are readable', async (t) => {
  const { page } = await open(t, { js: false });
  for (const id of ['atuacao', 'metodo', 'escritorio', 'contato']) assert.ok(await page.locator(`#${id} h2`).isVisible(), id);
  assert.ok(await page.locator('#contato form').isVisible());
  assert.ok(await page.locator('.phrase-b').isVisible(), 'second half of the phrase shows without JS');
  const hrefs = await page.$$eval('a[href^="#"]', (as) => as.map((a) => a.getAttribute('href')).filter((h) => h.length > 1));
  for (const h of hrefs) assert.ok(await page.locator(h).count(), `link target ${h}`);
});
