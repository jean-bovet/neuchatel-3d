import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {street} from '../../src/roads/street.ts';
import {oldTown} from '../../src/roads/oldTownWays.ts';
import {waterfront} from '../../src/roads/waterfrontWays.ts';
import {stairs} from '../../src/roads/stairsWays.ts';
import {station} from '../../src/roads/stationWays.ts';
import {centre} from '../../src/roads/centreWays.ts';
import {east} from '../../src/roads/eastWays.ts';
import {west} from '../../src/roads/westWays.ts';
import {north} from '../../src/roads/northWays.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
test('Every street correction reaches one mapped way through one area', () => {
 const ids = new Set(roads.map(r => r.id));
 for (const area of [oldTown, waterfront, stairs, station, centre, east, west, north])
  for (const [id, rule] of Object.entries(area)) {
   assert.ok(ids.has(+id), id);
   assert.equal(street[+id], rule, 'another area replaced ' + id);
  }
 assert.equal(street[0], undefined);
});

test('The port sheet and ribbon read the same uncut source nodes', () => {
 const road = roads.find(r => r.id === 113470165);
 const original = structuredClone(road);
 const {c: clip, f: fit, P: port} = street[road.id];
 const ribbon = fit(road, road.points);
 assert.equal(port, true);
 assert.equal(clip, 4);
 assert.deepEqual(ribbon.points, [...road.points.slice(0, 3), [380.13, -81.79], road.points[3], [396.58, -90.65]]);
 assert.equal(ribbon.rim.length, ribbon.points.length);
 assert.deepEqual(road, original);
});
