import { test } from 'node:test';
import assert from 'node:assert/strict';
import { open } from './helpers.mjs';

test('clicking the door opens it and completes the phrase', async (t) => {
  const { page, errors } = await open(t);
  assert.equal(await page.evaluate(() => document.body.classList.contains('is-closed')), true);
  await page.click('#abrir');
  await page.waitForTimeout(3200);
  assert.equal(await page.evaluate(() => window.__oriel.door.state), 'open');
  assert.equal(await page.locator('.phrase-b').evaluate((e) => getComputedStyle(e).opacity), '1');
  await page.mouse.move(700, 400); await page.mouse.wheel(0, 1200); await page.waitForTimeout(1200);
  assert.ok(await page.evaluate(() => scrollY) > 0, 'page scrolls after opening');
  assert.deepEqual(errors, []);
});

test('scrolling fast before the 3D loads still opens the door and reaches the content', async (t) => {
  const { page } = await open(t, { route: (p) => p.route('**/scene/room.js', (r) => new Promise((ok) => setTimeout(() => ok(r.continue()), 4000))) });
  await page.mouse.move(700, 400);
  await page.mouse.wheel(0, 3000);
  await page.waitForTimeout(3000);
  assert.equal(await page.evaluate(() => window.__oriel.door.state), 'open');
  await page.locator('#atuacao h2').scrollIntoViewIfNeeded();
  assert.ok(await page.locator('#atuacao h2').isVisible());
});

test('a link to #contato skips the intro and lands on the form', async (t) => {
  const { page } = await open(t, { path: '#contato' });
  await page.waitForTimeout(800);
  assert.equal(await page.evaluate(() => document.body.classList.contains('is-closed')), false);
  assert.ok(await page.locator('#f-nome').isVisible());
  const top = await page.locator('#t-contato').evaluate((e) => e.getBoundingClientRect().top);
  assert.ok(top > -50 && top < 900, `form heading in view (top ${top})`);
});

test('keyboard: Enter on the button opens the door', async (t) => {
  const { page } = await open(t);
  await page.focus('#abrir'); await page.keyboard.press('Enter');
  await page.waitForTimeout(2800);
  assert.equal(await page.evaluate(() => window.__oriel.door.state), 'open');
});

test('an odd hash (#1) does not break the page or lock the scroll', async (t) => {
  const { page, errors } = await open(t, { path: '#1' });
  await page.click('#abrir'); await page.waitForTimeout(3000);
  assert.equal(await page.evaluate(() => window.__oriel.door.state), 'open');
  assert.deepEqual(errors, []);
});
