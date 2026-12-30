import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {port} from '../../src/history/blocks/port.ts';
import {wings} from '../../src/history/blocks/timing.ts';
import {coastline} from '../../src/history/shore/coast.ts';

const {formed} = coastline(JSON.parse(readFileSync('public/data/geography.json')).water);
const height = x => (x > 1000 ? 11.75 : 50);
const phases = new Map();
for (const roof of [false, true]) {
 const {position: p, color, timeline: t, facadeKind} = port(height, formed, roof).attributes;
 test(`venue ${roof ? 'roofs' : 'walls'} share the shader layout and never split a triangle between dates`, () => {
  assert.equal(t.itemSize, 4);
  assert.equal(t.count, p.count);
  assert.equal(color.count, p.count);
  assert.ok(p.array.every(Number.isFinite));
  if (!roof) assert.equal(facadeKind.count, p.count);
  for (let i = wings.length * (roof ? 18 : 24); i < p.count; i++) {
   if (!roof) assert.equal(facadeKind.getX(i), 0);
   assert.equal(t.getY(i), t.getZ(i) - 1);
   if (i % 3) assert.deepEqual(t.array.subarray(4 * i, 4 * i + 4), t.array.subarray(4 * i - 4, 4 * i));
  }
 });
 for (let i = wings.length * (roof ? 18 : 24); i < p.count; i++) {
  const key = t.getZ(i) + '/' + t.getW(i);
  if (!phases.has(key)) phases.set(key, []);
  phases.get(key).push([p.getX(i), p.getY(i), p.getZ(i)]);
 }
}

test('replacement and demolition years are exclusive in either direction', () => {
 const active = year =>
  [...phases.keys()].filter(key => {
   const [start, end] = key.split('/').map(Number);
   return year >= start && (!end || year < end);
  });
 const expected = [
  [1858, []],
  [1859, ['1859/1883']],
  [1882, ['1859/1883']],
  [1883, ['1883/1936']],
  [1935, ['1883/1936', '1924/1936', '1924/2005']],
  [1936, ['1924/2005']],
  [1977, ['1924/2005']],
  [1978, ['1924/2005', '1978/2005']],
  [1986, ['1924/2005', '1978/2005', '1986/2005']],
  [2004, ['1924/2005', '1978/2005', '1986/2005']],
  [2005, []],
  [2006, []],
  [2007, ['2007/0']]
 ];
 for (const [year, keys] of [...expected, ...expected.reverse()]) assert.deepEqual(active(year), keys);
});

test('the two masts flank the main stand and the modern playing surface fits the shell', () => {
 const masts = phases.get('1978/2005');
 for (const side of [-1, 1])
  assert.ok(masts.some(([x, y, z]) => y >= 44.75 && side * ((x - 1168) * 0.927 - (z + 513) * 0.375) > 35 && z < -530));
 const modern = phases.get('2007/0');
 const deck = modern.filter(([x, y, z]) => y === 14.5 && Math.hypot(x - 1188.1, z + 520.4) > 60);
 assert.equal(deck.length, 6);
 for (const [x, , z] of deck) {
  const u = (x - 1188.1) * 0.9165 - (z + 520.4) * 0.4;
  const v = (x - 1188.1) * 0.4 + (z + 520.4) * 0.9165;
  assert.ok(Math.abs(Math.abs(u) - 57) < 0.01);
  assert.ok(Math.abs(Math.abs(v) - 37.5) < 0.01);
 }
});
