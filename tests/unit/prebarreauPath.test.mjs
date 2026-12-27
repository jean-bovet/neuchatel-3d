import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {
 prebarreauPath,
 prebarreauPathCut,
 prebarreauPathFloor,
 prebarreauPathGrade,
 prebarreauPathSkip
} from '../../src/roads/prebarreauPath.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
const {terrain} = JSON.parse(readFileSync('public/data/terrain-core.json'));
const surveyed = terrain.heights.slice();
prebarreauPathGrade(terrain);
const way = id => roads.find(r => r.id === id);
const index = (x, z) => ((z - terrain.minZ) / 4) * terrain.columns + (x - terrain.minX) / 4;
const node = (x, z) => terrain.heights[index(x, z)] - 429;
// The same triangles as the terrain, the street sheet and the camera.
function height(x, z) {
 const col = Math.floor((x - terrain.minX) / 4),
  row = Math.floor((z - terrain.minZ) / 4);
 const a = (x - terrain.minX) / 4 - col,
  b = (z - terrain.minZ) / 4 - row;
 const at = (i, j) => terrain.heights[(row + j) * terrain.columns + col + i] - 429;
 return a + b <= 1
  ? at(0, 0) * (1 - a - b) + at(1, 0) * a + at(0, 1) * b
  : at(1, 1) * (a + b - 1) + at(1, 0) * (1 - b) + at(0, 1) * (1 - a);
}
const pit = (s, w) => [-320.7 + 0.9925 * s + 0.1227 * w, -220.7 - 0.1227 * s + 0.9925 * w];
const bore = t => [-315.33 - 0.544 * t, -220.05 + 0.839 * t];
const flight = k => [-322.9 - 0.65 * k, -197 - 0.76 * k];
// Building records the drawn ground the camera stands on.
const faces = [];
const mesh = prebarreauPath({height}, (...p) => faces.push(p));
// The camera rests on a tunnel floor where there is one, else on the terrain.
const camera = (x, z) => prebarreauPathFloor(x, 30, z) ?? height(x, z);
// Highest drawn ground triangle of the southern patch over a point.
const ground = faces.filter(([a, , c, d]) => c === d && a[2] > -212);
function drawn(x, z) {
 let top;
 for (const [a, b, c] of ground) {
  const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]),
   u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d,
   v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
  if (u >= 0 && v >= 0 && u + v <= 1) top = Math.max(top ?? -Infinity, c[1] + u * (a[1] - c[1]) + v * (b[1] - c[1]));
 }
 return top;
}

test('Prébarreau footway replaces only its own ramps and steps', () => {
 assert.deepEqual(
  roads
   .filter(r => prebarreauPathSkip(r.id))
   .map(r => r.id)
   .sort(),
  [1489776458, 276776250]
 );
 assert.equal(way(276776245).tunnel, 'yes');
 // The mapped northern end is the level foot of the lower ramp.
 const [, [x, z]] = way(276776245).points;
 assert.equal(prebarreauPathFloor(x, 16.6, z), 14.8);
 assert.equal(prebarreauPathCut(-318, -214), false);
 assert.equal(prebarreauPathCut(-322, -214), false);
});

test('The levelled street keeps the surrounding survey and covers the bore', () => {
 let changed = 0;
 surveyed.forEach((h, i) => {
  if (h === terrain.heights[i]) return;
  changed++;
  const x = terrain.minX + 4 * (i % terrain.columns),
   z = terrain.minZ + 4 * Math.floor(i / terrain.columns);
  assert.ok(x >= -338 && x <= -294 && z >= -226 && z <= -198, `Node ${x},${z}`);
  assert.ok(terrain.heights[i] - 429 > 17.4 && terrain.heights[i] - 429 < 19.1, `Node ${x},${z}`);
 });
 // Forty-four nodes are levelled; a few already lay exactly on the plane.
 assert.ok(changed >= 38 && changed <= 44, 'Changed ' + changed);
 // Nodes that already lay on the street move by a few decimetres at most.
 for (const [x, z] of [
  [-322, -222],
  [-294, -222],
  [-310, -226],
  [-338, -206],
  [-318, -206],
  [-330, -210]
 ])
  assert.ok(Math.abs(node(x, z) - (surveyed[index(x, z)] - 429)) < 0.15, `Node ${x},${z}`);
 // Street, kerb and cameras over the passage keep the surface level.
 for (const id of [48050663, 865754596, 43985771]) {
  const {points} = way(id);
  for (let i = 1; i < points.length; i++)
   for (let k = 0; k <= 40; k++) {
    const x = points[i - 1][0] + ((points[i][0] - points[i - 1][0]) * k) / 40,
     z = points[i - 1][1] + ((points[i][1] - points[i - 1][1]) * k) / 40;
    if (x < -340 || x > -292 || z > -196) continue;
    const h = height(x, z);
    assert.ok(h > 17.9 && h < 19.2, `${id} at ${x},${z}: ${h}`);
    assert.ok(Math.abs(camera(x, z) - h) < 0.01, `${id} at ${x},${z}: ${camera(x, z)}`);
   }
 }
 for (let t = 1; t < 17.5; t += 0.25) {
  const [x, z] = bore(t);
  assert.equal(prebarreauPathFloor(x, 16.6, z), 14.8);
  assert.ok(Math.abs((prebarreauPathFloor(x, 20.2, z) ?? height(x, z)) - height(x, z)) < 0.01);
  assert.ok(height(x, z) > 14.8 + 2.4 + 1, `Cover at ${x},${z}: ${height(x, z)}`);
 }
});

test('A walker crosses from the northern steps to the southern pavement without a jump', () => {
 const route = [
  pit(24.7, 1),
  pit(20, 1.3),
  pit(8, 1.3),
  bore(0.2),
  bore(18.5),
  [-326.4, -202.6],
  flight(4.99),
  flight(0.01)
 ];
 let previous;
 for (let i = 1; i < route.length; i++)
  for (let k = 0; k <= 200; k++) {
   const x = route[i - 1][0] + ((route[i][0] - route[i - 1][0]) * k) / 200,
    z = route[i - 1][1] + ((route[i][1] - route[i - 1][1]) * k) / 200;
   const h = prebarreauPathFloor(x, (previous ?? 18) + 1.8, z);
   assert.notEqual(h, undefined, `No floor at ${x},${z}`);
   if (previous !== undefined) assert.ok(Math.abs(h - previous) < 0.1, `${x},${z}: ${previous} to ${h}`);
   previous = h;
  }
 assert.ok(Math.abs(previous - 17.15) < 0.02);
 // The upper ramp and the northern steps reach the levelled street.
 for (const [inside, outside] of [
  [pit(0.01, -1.3), pit(-0.3, -1.3)],
  [pit(24.79, 1), pit(25.1, 1)]
 ]) {
  const h = prebarreauPathFloor(inside[0], 30, inside[1]);
  assert.equal(prebarreauPathFloor(outside[0], 30, outside[1]), undefined);
  assert.ok(Math.abs(h - height(...outside)) < 0.03, `Head at ${inside}: ${h} against ${height(...outside)}`);
 }
 // The southern flight starts on the surveyed pavement.
 assert.ok(Math.abs(node(-322, -194) - 17.15) < 0.1);
 assert.equal(node(-322, -194), surveyed[index(-322, -194)] - 429);
 // The upper ramp passes beside the lower one, never above the bore.
 const [a, b] = [pit(10, -1.3), pit(10, 1.3)];
 assert.ok(prebarreauPathFloor(a[0], 30, a[1]) > prebarreauPathFloor(b[0], 30, b[1]) + 1);
});

test('The lining keeps 2.4 m of headroom and every opening meets its terrain nodes', () => {
 assert.equal(mesh.name, 'Passage de Prébarreau');
 const positions = mesh.geometry.getAttribute('position');
 for (let i = 0; i < 4; i++) {
  assert.equal(positions.getY(i), Math.fround(14.8));
  assert.ok(Math.abs(positions.getY(i + 4) - positions.getY(i) - 2.4) < 0.001);
 }
 let top = -Infinity;
 for (let i = 0; i < positions.count; i++) {
  top = Math.max(top, positions.getY(i));
  assert.ok(
   positions.getY(i) < height(positions.getX(i), positions.getZ(i)) - 0.3,
   `Lining through the street at ${i}`
  );
 }
 assert.equal(top, 18);
 for (const face of faces) for (const p of face) for (const v of p) assert.ok(Number.isFinite(v));
 // Each node on the edge of both replaced patches is a corner of the new ground.
 const corners = new Set(faces.flatMap(f => f.slice(0, 3).map(([x, y, z]) => `${x},${z},${y.toFixed(3)}`)));
 for (const [west, east, north, south] of [
  [-338, -322, -210, -194],
  [-322, -294, -226, -218]
 ])
  for (let x = west; x <= east; x += 4)
   for (let z = north; z <= south; z += 4)
    if (x === west || x === east || z === north || z === south)
     assert.ok(corners.has(`${x},${z},${node(x, z).toFixed(3)}`), `Open edge at ${x},${z}`);
 // New ground above the street sheet would hide its paint.
 for (const [a, b, c, d] of faces) {
  if (c !== d || Math.abs(a[1] - b[1]) > 0.5 || Math.abs(a[1] - c[1]) > 0.5 || a[1] < 18) continue;
  const x = (a[0] + b[0] + c[0]) / 3,
   z = (a[2] + b[2] + c[2]) / 3;
  if (!prebarreauPathCut(x, z) || (z > -212 && (z > -202 || x > -322))) continue;
  assert.ok(Math.abs((a[1] + b[1] + c[1]) / 3 - height(x, z)) < 0.002, `Ground at ${x},${z}`);
 }
 // Fifteen risers in the south and twelve in the north.
 const risers = faces.filter(([a, , , d]) => a[0] === d[0] && a[2] === d[2] && Math.abs(d[1] - a[1] - 0.158) < 0.004);
 assert.equal(risers.length, 27);
});

test('The camera stands on the drawn ground around the southern court', () => {
 let compared = 0;
 for (let x = -337.75; x < -318; x += 0.5)
  for (let z = -209.75; z < -194; z += 0.5) {
   // East of the patch the terrain itself is drawn.
   const top = x < -322 ? drawn(x, z) : height(x, z);
   // Only the steps of the flight are not ground triangles.
   if (top === undefined) {
    assert.ok(Math.hypot(x + 324.5, z + 198.9) < 3.4, `No ground at ${x},${z}`);
    continue;
   }
   compared++;
   assert.ok(Math.abs(camera(x, z) - top) < 0.3, `Camera at ${x},${z}: ${camera(x, z)} over ground at ${top}`);
   // Nothing is drawn above a camera standing in the open.
   assert.ok(camera(x, z) + 1.8 > top);
  }
 assert.ok(compared > 1200, 'Compared ' + compared);
 // Stepping off the court onto the bank is no jump.
 for (let x = -331; x <= -327; x += 0.5) assert.ok(Math.abs(camera(x, -200.7) - camera(x, -201.1)) < 0.3);
});

test('The planted bank follows the height readings from the pavement to the court', () => {
 // swissALTI3D 2 m blocks, LN02 − 429, from x −337.5 eastwards every 2 m.
 // The wall of the curve crosses the first two blocks of the first row.
 const readings = {
  '-200.5': [, , 15.3, 15.1, 15.3, 15.1, 14.9],
  '-198.5': [16.0, 15.7, 15.7, 15.9, 15.9, 15.9, 15.7],
  '-196.5': [16.0, 16.1, 16.3, 16.7, 16.8, 16.8, 16.7],
  '-194.5': [16.4, 16.7, 16.9, 17.0, 17.3, 17.2, 17.3]
 };
 let compared = 0;
 for (const [z, row] of Object.entries(readings))
  row.forEach((reading, i) => {
   const top = drawn(-337.5 + 2 * i, +z);
   if (top === undefined) return;
   compared++;
   assert.ok(Math.abs(top - reading) < 0.6, `Ground at ${-337.5 + 2 * i},${z}: ${top} against ${reading}`);
  });
 assert.ok(compared >= 25, 'Compared ' + compared);
 // No ridge between the pavement and the court.
 for (let x = -337.5; x <= -325; x += 0.5)
  for (let z = -198.5; z <= -194.5; z += 0.5) {
   const top = drawn(x, z);
   if (top !== undefined) assert.ok(top < 17.4 && top > 14.7, `Ground at ${x},${z}: ${top}`);
  }
});

test('The walls of the court face the court', () => {
 const walls = faces.filter(
  ([a, b, c, d, tint]) =>
   tint.getHex() === 0x80807a && a[2] > -212 && b !== c && a[0] === d[0] && a[2] === d[2] && b[0] === c[0]
 );
 assert.equal(walls.length, 7);
 for (const [a, b] of walls)
  assert.ok(-(b[2] - a[2]) * (-328.5 - a[0]) + (b[0] - a[0]) * (-202 - a[2]) > 0, `Wall from ${a} to ${b}`);
});
