// Run with node --experimental-strip-types --test tests/unit/solar.test.mjs.
// The date and hour controls are Swiss civil time. Switzerland changes its
// clocks on the last Sunday of March and of October.
import assert from 'node:assert/strict';
import test from 'node:test';
import {solarDirection, swissHour, swissInstant} from '../../src/rendering/solar.ts';

const utc = (date, hour) => swissInstant(date, hour).toISOString().slice(0, 16);

test('the opening hour is the time on the clocks of Neuchâtel', () => {
 // Winter time is one hour ahead of UTC, summer time two.
 assert.equal(swissHour(new Date('2026-12-29T08:30:00Z')), 9.5);
 assert.equal(swissHour(new Date('2026-06-21T18:12:00Z')), 20.2);
 // Rounded to the 0.05 h steps of the slider, within its range.
 assert.equal(swissHour(new Date('2026-12-29T23:00:00Z')), 0);
 assert.equal(swissHour(new Date('2026-12-29T22:59:00Z')), 23.95);
 assert.equal(swissHour(new Date('2026-12-29T11:07:00Z')), 12.1);
});

test('summer time is two hours ahead of UTC, winter time one', () => {
 assert.equal(utc('2026-06-21', 12), '2026-06-21T10:00');
 assert.equal(utc('2026-12-21', 12), '2026-12-21T11:00');
 assert.equal(utc('2026-06-21', 17.5), '2026-06-21T15:30');
 assert.equal(utc('2026-01-01', 0), '2025-12-31T23:00');
});

test('the days of the clock change', () => {
 // 29 March 2026: 02:00 becomes 03:00, so 02:30 does not exist and reads as 03:30.
 assert.equal(utc('2026-03-29', 1.5), '2026-03-29T00:30');
 assert.equal(utc('2026-03-29', 2.5), '2026-03-29T01:30');
 assert.equal(utc('2026-03-29', 3.5), '2026-03-29T01:30');
 // 25 October 2026: 03:00 becomes 02:00, so 02:30 comes twice. The first one counts.
 assert.equal(utc('2026-10-25', 1.5), '2026-10-24T23:30');
 assert.equal(utc('2026-10-25', 2.5), '2026-10-25T00:30');
 assert.equal(utc('2026-10-25', 3.5), '2026-10-25T02:30');
});

test('the sun is due south at solar noon, at the height of the season', () => {
 // The scene is metres east (x), up (y) and south (z). At 46.99° N the noon
 // sun stands 90 − 46.99 ± 23.44 degrees high at the solstices.
 const sine = degrees => Math.sin((degrees * Math.PI) / 180);
 for (const [date, hour, height] of [
  ['2026-06-21', 13.55, 66.45],
  ['2026-12-21', 12.5, 19.57]
 ]) {
  const sun = solarDirection(date, hour);
  assert.ok(Math.abs(sun.length() - 1) < 1e-9);
  assert.ok(Math.abs(sun.x) < 0.02 && sun.z > 0, date + ' noon sun is not in the south');
  assert.ok(Math.abs(sun.y - sine(height)) < 0.01, date + ' noon sun height');
 }
});

test('the sun rises in the east, sets in the west and is down at night', () => {
 const morning = solarDirection('2026-06-21', 8),
  evening = solarDirection('2026-06-21', 19),
  night = solarDirection('2026-06-21', 1);
 assert.ok(morning.x > 0.8 && morning.y > 0);
 assert.ok(evening.x < -0.8 && evening.y > 0);
 assert.ok(night.y < 0 && night.z < 0);
});
