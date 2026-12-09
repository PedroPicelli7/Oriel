import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDoorState } from '../../js/door.js';

function clock() { let t = 0; const q = []; return {
  now: () => t,
  later: (fn, ms) => q.push([t + ms, fn]),
  advance(ms) { t += ms; q.sort((a,b)=>a[0]-b[0]); while (q.length && q[0][0] <= t) q.shift()[1](); },
}; }

test('open() goes closed → opening → open after the duration', () => {
  const c = clock(); const seen = [];
  const d = createDoorState({ duration: 2400, clock: c, onChange: s => seen.push(s) });
  assert.equal(d.state, 'closed');
  d.open();
  assert.equal(d.state, 'opening');
  c.advance(2399); assert.equal(d.state, 'opening');
  c.advance(1);    assert.equal(d.state, 'open');
  assert.deepEqual(seen, ['opening', 'open']);
});
test('open() twice is idempotent', () => {
  const c = clock(); let n = 0;
  const d = createDoorState({ duration: 100, clock: c, onChange: () => n++ });
  d.open(); d.open(); c.advance(100); d.open();
  assert.equal(n, 2);
});
test('starts open when asked (deep link / reduced motion)', () => {
  const d = createDoorState({ duration: 100, clock: clock(), initial: 'open' });
  assert.equal(d.state, 'open');
  assert.equal(d.amount(), 1);
});
test('amount() eases from 0 to 1 while opening', () => {
  const c = clock();
  const d = createDoorState({ duration: 1000, clock: c });
  assert.equal(d.amount(), 0);
  d.open(); c.advance(500);
  const a = d.amount(); assert.ok(a > 0.3 && a < 0.7, String(a));
  c.advance(500); assert.equal(d.amount(), 1);
});
