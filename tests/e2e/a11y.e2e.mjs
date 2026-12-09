import { test } from 'node:test';
import assert from 'node:assert/strict';
import { open } from './helpers.mjs';

test('Tab reaches the form submit and never lands on the canvas', async (t) => {
  const { page } = await open(t, { path: '#atuacao' });
  await page.waitForTimeout(600);
  await page.evaluate(() => { window.scrollTo(0, 0); document.activeElement?.blur(); });
  let reached = false;
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab');
    const tag = await page.evaluate(() => { const a = document.activeElement; return a.tagName + (a.type === 'submit' ? ':submit' : ''); });
    assert.notEqual(tag, 'CANVAS');
    if (tag === 'BUTTON:submit') { reached = true; break; }
  }
  assert.ok(reached, 'submit button reached by keyboard');
});

test('a detail panel opens with Enter, closes with Esc and returns focus', async (t) => {
  const { page } = await open(t, { path: '#atuacao' });
  await page.waitForTimeout(600);
  await page.focus('[data-panel="estante"]'); await page.keyboard.press('Enter');
  assert.ok(await page.locator('#panel-estante').isVisible());
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#panel-estante').isVisible(), false);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.panel), 'estante');
});

test('form shows a clear error, then the ready message', async (t) => {
  const { page } = await open(t, { path: '#contato' });
  await page.waitForTimeout(600);
  await page.click('#form button[type=submit]'); await page.waitForTimeout(100);
  assert.match(await page.locator('#form-error').textContent(), /nome/);
  await page.fill('#f-nome', 'Ana Souza'); await page.fill('#f-tel', '19 99999-0000'); await page.check('#f-lgpd');
  await page.click('#form button[type=submit]');
  assert.ok(await page.locator('#sent').isVisible());
  assert.match(await page.locator('#sent-msg').textContent(), /Ana Souza/);
});

test('reduced motion: door opens without the long animation', async (t) => {
  const { page } = await open(t, { reducedMotion: 'reduce' });
  await page.click('#abrir'); await page.waitForTimeout(900);
  assert.equal(await page.evaluate(() => window.__oriel.door.state), 'open');
});

test('hidden controls are not focusable: nav links while closed, door button after opening', async (t) => {
  const { page } = await open(t);
  assert.equal(await page.locator('.nav-links a').first().evaluate((a) => getComputedStyle(a).visibility), 'hidden');
  await page.click('#abrir'); await page.waitForTimeout(3000);
  assert.equal(await page.locator('#abrir').evaluate((b) => getComputedStyle(b).visibility), 'hidden');
});
