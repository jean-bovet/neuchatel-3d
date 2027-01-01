import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {scheduleFor} from '../../src/moving/transn/timetable.ts';

const data = JSON.parse(readFileSync('public/data/transn.json', 'utf8'));

test('transN coverage matches an independent scan of all Swiss calls in the terrain core', () => {
 const lines = {};
 const trips = new Set();
 const segments = new Map();
 for (const {line, direction, destination, calls, runs} of data.patterns) {
  assert.ok(destination);
  const byDirection = (lines[line] ??= [new Set(), new Set()]);
  const inside = calls.map(([id]) => data.stops[id].inside);
  assert.ok(inside.includes(true));
  assert.ok(inside.slice(1, -1).every(Boolean));
  assert.equal(calls[0][1], 0);
  let last = 0;
  for (const [, arrival, departure] of calls) {
   assert.ok(last <= arrival && arrival <= departure);
   last = departure;
  }
  assert.ok(last > 0);
  const [terminal, arrival, departure] = calls.at(-1);
  const duration = data.stops[terminal].inside ? departure : arrival;
  assert.ok(duration > 0);
  for (const [start, service, id] of runs) {
   assert.ok(start >= 0 && start + last < 2 * 86400);
   assert.match(data.calendars[service], /^[01]{364}$/);
   assert.ok(data.calendars[service].includes('1'));
   byDirection[direction].add(id);
   trips.add(id);
   const intervals = segments.get(id) ?? [];
   for (const [from, to] of intervals) assert.ok(start >= to || start + duration <= from);
   intervals.push([start, start + duration]);
   segments.set(id, intervals);
  }
 }
 assert.equal(trips.size, 5660);
 assert.deepEqual(Object.fromEntries(Object.entries(lines).map(([line, [a, b]]) => [line, [a.size, b.size]])), {
  16: [2, 2],
  101: [828, 826],
  102: [239, 238],
  106: [67, 67],
  107: [240, 253],
  108: [199, 198],
  109: [649, 577],
  120: [119, 99],
  121: [112, 112],
  122: [224, 193],
  151: [3, 1],
  152: [3, 0],
  153: [1, 0],
  154: [1, 0],
  155: [1, 0],
  421: [43, 43],
  422: [171, 138],
  425: [2, 2],
  450: [4, 3]
 });
 for (const {inside, x, z} of Object.values(data.stops)) {
  assert.equal(inside, x >= -990 && x <= 1010 && z >= -990 && z <= 610);
 }
});

test('weekday 101 waits at Place Pury with its real headsign and a different holiday service', () => {
 const day = scheduleFor(data, '2027-01-04');
 const weekday = bus => bus.tripId === '.ojp-92-101.1.TA.551.j27';
 const bus = day.activeAt(28860).find(weekday);
 assert.equal(bus.pattern.destination, 'Marin-Epagnier, gare');
 const [, arrival, departure] = bus.pattern.calls.find(([id]) => data.stops[id].name === 'Neuchâtel, Place Pury');
 assert.deepEqual([bus.start + arrival, bus.start + departure], [28800, 28980]);
 assert.ok(!day.activeAt(bus.end).some(weekday));
 assert.ok(day.activeAt(bus.start).some(weekday));
 const holiday = scheduleFor(data, '2027-01-01');
 assert.ok(!holiday.runs.some(weekday));
 assert.ok(holiday.activeAt(29100).some(b => b.tripId === '.ojp-92-101.1.TA.49.j27'));
});

test('Saturday 25:30 is Sunday 01:30 in the simulated city', () => {
 const sunday = scheduleFor(data, '2027-01-03');
 const night = b => b.tripId === '.ojp-92-152-A.1.TA.3.j27';
 assert.ok(!sunday.activeAt(5399.9).some(night));
 assert.equal(sunday.activeAt(5400).find(night).serviceDate, '2027-01-02');
 assert.equal(scheduleFor(data, '2028-01-01').runs.length, 0);
 assert.throws(() => scheduleFor(data, '2027-02-29'), RangeError);
 assert.throws(() => sunday.activeAt(86400), RangeError);
});

test('seeking across split runs agrees with a full scan without duplicating a bus', () => {
 const day = scheduleFor(data, '2027-01-04');
 for (const t of [80000, 0, 43199.5, ...day.runs.filter(b => b.pattern.line === '106').map(b => b.start)]) {
  const active = day.activeAt(t);
  assert.deepEqual(
   active,
   day.runs.filter(b => b.start <= t && t < b.end)
  );
  assert.equal(new Set(active.map(b => b.tripId)).size, active.length);
 }
});
