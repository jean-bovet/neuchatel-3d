import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {
 sablonsCut,
 sablonsDeck,
 sablonsFloor,
 sablonsGrade,
 sablonsJamb,
 sablonsJoin,
 sablonsPass,
 sablonsPath
} from '../../src/roads/sablonsPass.ts';

const {roads, railFeatures} = JSON.parse(readFileSync('public/data/geography.json'));
const core = JSON.parse(readFileSync('public/data/terrain-core.json')).terrain;
const [[x, z], [a, b]] = roads.find(r => r.id === 31728116).points;

test('The Sablons subway carries walkers from wall to wall below five lines', () => {
 assert.deepEqual(
  roads.filter(r => sablonsPath(r.id)).map(r => r.id),
  [1169604182]
 );
 let previous = sablonsFloor(x, 49.2, z),
  low = 60;
 assert.ok(Math.abs(previous - 47.57) < 0.02);
 for (let i = 1; i <= 390; i++) {
  const h = sablonsFloor(x + ((a - x) * i) / 390, 49.2, z + ((b - z) * i) / 390);
  assert.ok(Math.abs(h - previous) < 0.01, i + ' at ' + h);
  low = Math.min(low, (previous = h));
 }
 assert.ok(Math.abs(previous - 47.71) < 0.01);
 assert.equal(low, 47.3);
 // The street in front of the ramp wall keeps its own ground.
 assert.equal(sablonsFloor(425.81, 49.2, -640.04), undefined);
 // A camera or a train on the bed is never pulled into the bore.
 let lines = 0;
 for (const {points} of railFeatures) {
  let crossed = false;
  for (let i = 1; i < points.length; i++) {
   const [p, q] = points[i - 1],
    [r, s] = points[i];
   for (let k = 0; k <= 200; k++) {
    const at = [p + ((r - p) * k) / 200, q + ((s - q) * k) / 200];
    assert.equal(sablonsFloor(at[0], 50.44, at[1]), undefined);
    assert.equal(sablonsFloor(at[0], 51.9, at[1]), undefined);
    crossed ||= sablonsFloor(at[0], 49.2, at[1]) !== undefined;
   }
  }
  lines += crossed;
 }
 // Mapped track ways, more than the five lines where they split overhead.
 assert.equal(lines, 7);
});

test('Both mouths open below ground that stays closed over the bore', () => {
 assert.deepEqual([85, 87, 89, 91].map(sablonsJamb), [undefined, -0.8025, 0.8025, undefined]);
 const grid = {...core, heights: [...core.heights]};
 const node = (x, z) => grid.heights[((z - grid.minZ) / 4) * grid.columns + (x - grid.minX) / 4] - 429;
 const before = node(410, -678);
 sablonsGrade(grid);
 assert.ok(before > 48.2 && Math.abs(node(410, -678) - 47.7) < 1e-9);
 assert.equal(grid.heights.filter((h, i) => h !== core.heights[i]).length, 2);
 let cuts = 0;
 for (let x = 398; x <= 434; x += 4) for (let z = -690; z <= -630; z += 4) cuts += sablonsCut(x, z);
 assert.equal(cuts, 5);
 // Every ground cell left in place clears the soffit and its backing. In
 // the first 10 m, below the station ramp and its bed slab, the cells that
 // stay are held up for the rail beds or lie under the ramp wall.
 const ground = (x, z) => {
  const cx = 2 + 4 * Math.floor((x - 2) / 4),
   cz = 2 + 4 * Math.floor((z - 2) / 4);
  // The two triangles of a terrain cell share the diagonal from +x to +z.
  const p = (x - cx) / 4,
   q = (z - cz) / 4;
  return p + q <= 1
   ? node(cx, cz) * (1 - p - q) + node(cx + 4, cz) * p + node(cx, cz + 4) * q
   : node(cx + 4, cz + 4) * (p + q - 1) + node(cx + 4, cz) * (1 - q) + node(cx, cz + 4) * (1 - p);
 };
 const spot = (s, w) => [425.241 - 0.41744 * s + 0.9087 * w, -641.069 - 0.9087 * s - 0.41744 * w];
 let held = 0;
 for (let s = 0; s <= 39.2; s += 0.1)
  for (const w of [-2, -1, 0, 1, 2].map(k => k * (1.6 - Math.min(1, Math.max(0, s - 30) / 3) * 0.8))) {
   const [x, z] = spot(s, w);
   // Opened cells and the low ground east of them lie under the bed slab.
   if (sablonsCut(2 + 4 * Math.floor((x - 2) / 4), 2 + 4 * Math.floor((z - 2) / 4)) || (s < 12 && w > 2)) continue;
   const deck = sablonsDeck(x, z);
   held += deck !== undefined;
   const h = Math.max(ground(x, z), deck ?? 0);
   assert.ok(s < 1.45 || h > 49.98 - Math.max(0, s - 33) * 0.0303, s + ' ' + w + ' under ' + h);
  }
 assert.ok(held > 80, 'held ' + held);
 // The rail beds read 50.05 over the bore behind the wall and nowhere else.
 for (let s = -2; s <= 14; s += 0.25)
  for (let w = -6; w <= 6; w += 0.25)
   assert.equal(sablonsDeck(...spot(s, w)), s > 1.4 && s < 9.3 && Math.abs(w) < 3.6 ? 50.05 : undefined, s + ' ' + w);
 assert.equal(sablonsDeck(408.85, -676.75), undefined);
 const faces = [];
 // The station grades its street ramp to 47.24 at the south mouth.
 const mesh = sablonsPass({height: (x, z) => (z > -642 ? 47.236 : ground(x, z))}, (...p) => faces.push(p));
 const p = mesh.geometry.getAttribute('position');
 assert.equal(p.count, 68);
 assert.ok([60, 61, 62, 63].every(i => p.getY(i) === Math.fround(49.97)));
 // Floor and soffit strips: at least 1.85 m at either threshold, 2.2 m inside.
 const clear = Array.from({length: 10}, (_, i) => p.getY(i + 10) - p.getY(i));
 assert.ok(
  clear.every(h => h > 1.85 && h < 2.21),
  clear.join()
 );
 assert.ok(Math.abs(clear[4] - 2.2) < 0.001);
 // From the bed slab to the headwall the backing stays inside the ground.
 for (let i = 62; i < 66; i++) assert.ok(p.getY(i) < ground(p.getX(i), p.getZ(i)), 'backing ' + i);
 // Headwall, returns and apron: every face corner is on the ground, on the
 // threshold or on the wall line, and the paved apron is close to level.
 assert.equal(faces.length, 14);
 for (const f of faces)
  for (const [x, y, z] of f.slice(0, 4))
   assert.ok([ground(x, z), 47.71, 50.3].some(h => Math.abs(y - h) < 0.002) || y > 49.7, x + ' ' + y + ' ' + z);
 // The three footways rest on the paved apron where they meet.
 for (const [id, x, z] of [
  [32113180, 408.82, -677.24],
  [1314736889, 407.63, -677.26],
  [1169604173, 408.71, -677.17]
 ]) {
  assert.ok(Math.abs(sablonsJoin(id, x, z) - 47.76) < 0.06, id + ' ' + sablonsJoin(id, x, z));
  assert.ok(ground(x, z) > 47.9);
  assert.equal(sablonsJoin(1, x, z), undefined);
 }
 // Beside the apron the western footway keeps the ground of its bank: its
 // next row of vertices, the gravel return and the kerb line.
 for (const [x, z] of [
  [406.24, -675.86],
  [405.3, -677.62],
  [408.24, -678.05],
  [409.2, -676.5]
 ])
  assert.equal(sablonsJoin(1169604173, x, z), undefined);
 // The eastern footway stays level below the bank at the end of the wall.
 const edge = sablonsJoin(32113180, 413.48, -680.56);
 assert.ok(ground(413.48, -680.56) - edge > 0.2 && Math.abs(edge - 0.08 - ground(412.4, -681.2)) < 0.05, edge);
 assert.ok(Math.abs(sablonsJoin(32113180, 411.5, -681.5) - 0.08 - ground(411.5, -681.5)) < 1e-9);
 assert.equal(sablonsJoin(32113180, 415.8, -682.2), undefined);
 // Outside the mouth the camera stands on the whole apron, gravel included.
 for (const [x, z, low, high] of [
  [407, -676, 47.7, 48.1],
  [406.5, -676, 47.9, 48.4],
  [408.6, -677.4, 47.6, 47.72],
  [410.8, -677.9, 47.9, 48.2]
 ]) {
  const h = sablonsFloor(x, 60, z);
  assert.ok(h > low && h < high && h < ground(x, z) + 0.01, x + ' ' + h);
 }
 assert.equal(sablonsFloor(405.5, 49, -676) ?? sablonsFloor(409, 49, -679) ?? sablonsFloor(412.5, 49, -677), undefined);
});
