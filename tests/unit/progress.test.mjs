import { test } from 'node:test';
import assert from 'node:assert/strict';
import { progressFromScroll, stationFromProgress } from '../../js/progress.js';

const anchors = [500, 1500, 2500, 3500, 4500]; // centres of door + 4 stations

test('before the first anchor is 0', () => {
  assert.equal(progressFromScroll(0, anchors), 0);
  assert.equal(progressFromScroll(500, anchors), 0);
});
test('halfway between station 2 and 3 is 2.5', () => {
  assert.ok(Math.abs(progressFromScroll(3000, anchors) - 2.5) < 0.01);
});
test('beyond the last anchor clamps to 4', () => {
  assert.equal(progressFromScroll(99999, anchors), 4);
});
test('station from progress', () => {
  assert.equal(stationFromProgress(0), 0);
  assert.equal(stationFromProgress(0.6), 1);
  assert.equal(stationFromProgress(3.99), 4);
  assert.equal(stationFromProgress(4), 4);
});
