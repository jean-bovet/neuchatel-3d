import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const read = name => readFileSync('public/data/' + name);
const map = JSON.parse(read('history-ages.json'));

test('age map covers the current roof survey without support posts', () => {
 const manifest = read('buildings-manifest.json');
 assert.equal(map.survey, createHash('sha256').update(manifest).update(read('buildings.bin')).digest('hex'));
 const buildings = JSON.parse(manifest).buildings.filter(b => !b.id.endsWith('-posts'));
 assert.equal(map.roofs.length, buildings.length);
 const counts = Array(14).fill(0);
 for (const [i, [period, path]] of map.roofs.entries()) {
  assert.match(path, /^(M-?\d+[ -]\d+l-?\d+[ -]\d+([ -]\d+[ -]\d+)+Z)+$/);
  const [x, , z, right, , bottom] = buildings[i].bounds;
  if (!path.includes('ZM')) assert.ok(Math.max(right - x, bottom - z) < 400);
  for (const ring of path.slice(1, -1).split('ZM')) {
   const values = ring.match(/-?\d+/g).map(Number);
   let a = 0;
   let b = 0;
   for (let j = 0; j < values.length; j += 2) {
    a += values[j];
    b += values[j + 1];
    assert.ok(a >= x * 10 - 1 && a <= right * 10 + 1 && b >= z * 10 - 1 && b <= bottom * 10 + 1);
   }
  }
  counts[period]++;
 }
 assert.deepEqual(counts, [427, 1301, 557, 538, 330, 148, 79, 76, 41, 74, 41, 91, 55, 105]);
 for (const {id, key} of JSON.parse(read('landmarks.json')).landmarks) {
  assert.equal(map.roofs[buildings.findIndex(b => b.id === id)][0], key === 'prisons' ? 0 : 1);
 }
});
