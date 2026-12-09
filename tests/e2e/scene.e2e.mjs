import { test } from 'node:test';
import assert from 'node:assert/strict';
import { open, ready } from './helpers.mjs';

test('a missing model falls back to the version built in code', async (t) => {
  const { page, errors } = await open(t, { route: async (p) => {
    await p.route('**/assets/models/manifest.json', (r) => r.fulfill({ json: { door: { file: 'door.glb' } } }));
    await p.route('**/assets/models/door.glb', (r) => r.fulfill({ status: 404, body: '' }));
  } });
  await ready(page);
  assert.ok(await page.evaluate(() => !!window.__oriel.room.scene.getObjectByName('door')));
  assert.deepEqual(errors, []);
});

test('without WebGL the stations show still images', async (t) => {
  const { page, errors } = await open(t, { path: '?nogl#metodo' });
  await page.waitForTimeout(1200);
  assert.ok(await page.evaluate(() => document.querySelector('.stage').classList.contains('posters')));
  assert.match(await page.locator('#poster').getAttribute('src'), /arquivo\.webp$/);
  assert.deepEqual(errors, []);
});

test('rotating a phone keeps the same station lit on the thread', async (t) => {
  const { page } = await open(t, { width: 1024, height: 768, path: '#metodo' });
  await ready(page); await page.waitForTimeout(600);
  const before = await page.evaluate(() => window.__oriel.thread.litCount());
  await page.setViewportSize({ width: 1280, height: 720 }); await page.waitForTimeout(800);
  await page.locator('#metodo .card').evaluate((e) => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(600);
  const after = await page.evaluate(() => window.__oriel.thread.litCount());
  assert.equal(after, before);
});

test('without WebGL the door still opens (open-door image)', async (t) => {
  const { page } = await open(t, { path: '?nogl' });
  await page.click('#abrir'); await page.waitForTimeout(800);
  assert.match(await page.locator('#poster').getAttribute('src'), /porta-aberta\.webp$/);
});
