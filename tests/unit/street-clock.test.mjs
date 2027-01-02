import assert from 'node:assert/strict';
import test from 'node:test';
import {streetClock} from '../../src/moving/streetClock.ts';
import {serviceDay} from '../../src/moving/transn/timetable.ts';

test('Live crosses midnight, pauses and follows date and time edits', () => {
 const tick = streetClock();
 const date = '2026-12-31';
 assert.deepEqual(tick(date, 23.95, 182), {date: '2027-01-01', seconds: 2});
 assert.deepEqual(tick(date, 23.95, 0), {date: '2027-01-01', seconds: 2});
 assert.deepEqual(tick(date, 8, 0), {date, seconds: 28800});
 assert.deepEqual(tick('2027-03-01', 8, 1), {date: '2027-03-01', seconds: 28801});
});

test('dates outside the service year retain the weekday', () => {
 const feed = {first: '2026-12-13', last: '2027-12-11'};
 for (const day of [feed.first, feed.last, '2027-05-01']) assert.equal(serviceDay(feed, day), day);
 assert.equal(serviceDay(feed, '2026-06-21'), '2027-06-20');
 assert.equal(serviceDay(feed, '2027-12-12'), feed.first);
});
