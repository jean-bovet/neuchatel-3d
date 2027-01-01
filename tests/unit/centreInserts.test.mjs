import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';

const server = await createServer({
 configFile: false,
 server: {middlewareMode: true, hmr: false, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
const load = name => server.ssrLoadModule('/src/' + name + '.ts');
const {insertAt, insertMeshes, insertAreas, insertWalls} = await load('ground/centreInserts');
const {sampleGrid, sampleHeight} = await load('data/geography');
const {CameraGround} = await load('ground/cameraGround');
const g = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
g.coreTerrain = JSON.parse(readFileSync('public/data/terrain-core.json', 'utf8')).terrain;
test.after(() => server.close());

// The 4 m ground the inserts replace, away from the edge of the centre.
const before = (x, z) => sampleGrid(g.coreTerrain, x, z, true);
const after = (x, z) => sampleHeight(g, x, z, true);
const meshes = insertMeshes();

test('an insert meets the 4 m ground around it without a step', () => {
 for (const {name, points, edge} of meshes) {
  let edges = 0;
  for (let k = 0; k < edge.length; k++) {
   if (!edge[k]) continue;
   edges++;
   const x = points[2 * k],
    z = points[2 * k + 1];
   // On a line of the 4 m grid, where the ground outside is drawn.
   assert.ok(!((x + 990) % 4) || !((z + 990) % 4), `${name}: edge point off the grid at ${x}, ${z}`);
   assert.ok(Math.abs(after(x, z) - before(x, z)) < 0.002, `${name}: step at its edge, ${x}, ${z}`);
  }
  assert.ok(edges > 0, name);
 }
});

test('the triangles of an insert cover its squares once, none folded', () => {
 for (const {name, points, faces} of meshes) {
  let area = 0;
  for (let f = 0; f < faces.length; f += 3) {
   const [a, b, c] = [0, 1, 2].map(n => [points[2 * faces[f + n]], points[2 * faces[f + n] + 1]]);
   // Seen from above, with z running south, every triangle turns the same way.
   const twice = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
   assert.ok(twice <= 1e-9, `${name}: folded triangle at ${a}`);
   area -= twice / 2;
  }
  assert.ok(Math.round(area / 16) > 10 && Math.abs(area / 16 - Math.round(area / 16)) < 1e-4, `${name}: ${area}`);
 }
});

test('the triangles of an insert join along whole sides', () => {
 for (const {name, points, edge, faces} of meshes) {
  const sides = new Map();
  for (let f = 0; f < faces.length; f += 3)
   for (let n = 0; n < 3; n++) {
    const a = faces[f + n],
     b = faces[f + ((n + 1) % 3)],
     k = Math.min(a, b) + ',' + Math.max(a, b);
    sides.set(k, (sides.get(k) ?? 0) + 1);
   }
  for (const [k, count] of sides) {
   const [a, b] = k.split(',').map(Number);
   // Two triangles share a side, and one has a side on the edge of the insert.
   assert.equal(count, edge[a] && edge[b] ? count : 2, `${name}: open side at ${points[2 * a]}, ${points[2 * a + 1]}`);
   assert.ok(count <= 2, name);
  }
 }
});

test('the drawn triangles stay on the shape they stand for, with few points', () => {
 let count = 0;
 for (const {name, points, faces} of meshes) {
  count += points.length / 2;
  let worst = 0,
   lane = 0;
  for (let f = 0; f < faces.length; f += 3) {
   const [a, b, c] = [0, 1, 2].map(n => [points[2 * faces[f + n]], points[2 * faces[f + n] + 1]]);
   const [ha, hb, hc] = [a, b, c].map(p => after(...p));
   // Not the face of the wall, 10 cm deep between its foot and its top, nor
   // any other sliver that thin.
   const twice = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])),
    longest = Math.max(...[a, b, c].map((p, n) => Math.hypot(p[0] - [b, c, a][n][0], p[1] - [b, c, a][n][1])));
   if (twice / longest < 0.11) continue;
   for (const [u, v] of [
    [1 / 3, 1 / 3],
    [0.5, 0.5],
    [0.5, 0],
    [0, 0.5],
    [0.2, 0.2],
    [0.6, 0.2],
    [0.2, 0.6]
   ]) {
    const x = a[0] + u * (b[0] - a[0]) + v * (c[0] - a[0]),
     z = a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]);
    const off = Math.abs(ha + u * (hb - ha) + v * (hc - ha) - after(x, z));
    worst = Math.max(worst, off);
    // The lane of the ramp, as far as the foot of its wall.
    const s = (x - 277.11) * 0.8264 - (z + 20.53) * 0.5631,
     t = -(x - 277.11) * 0.5631 - (z + 20.53) * 0.8264;
    if (name === 'Quai du Port' && s > 3 && s < 60 && t > -2.05 && t < 3.05) lane = Math.max(lane, off);
   }
  }
  assert.ok(lane < 0.005, `${name}: lane ${lane.toFixed(3)} m off`);
  // Away from the street the triangles are those of the 4 m ground, which
  // leave the smooth surface between its points by up to a third of a metre.
  assert.ok(worst < 0.35, `${name}: ${worst.toFixed(3)} m off`);
 }
 // The half-metre squares took 6,899 points.
 assert.ok(count < 1200, String(count));
});

test('the camera ground answers with the insert where it replaces the grid', () => {
 const ground = new CameraGround();
 for (const area of insertAreas()) ground.addShape(area, (x, z) => (area.has(x, z) ? after(x, z) : undefined));
 assert.equal(ground.height(320.08, -49.81), after(320.08, -49.81));
 // Outside every insert nothing answers.
 assert.equal(ground.height(100, 100), 0);
 assert.equal(insertAt(100, 100), undefined);
});

// Metres along the ramp from (277.11, -20.53) and towards the promenade.
const ramp = (s, t) => [277.11 + 0.8264 * s - 0.5631 * t, -20.53 - 0.5631 * s - 0.8264 * t];
test('the Quai du Port ramp is level across its lane, with the promenade wall beside it', () => {
 for (let s = 6; s <= 58; s += 2) {
  const lane = [-2, -1, 0, 1, 2, 2.9].map(t => after(...ramp(s, t)));
  // It leaned 21.9% over 6.5 m near (324, -50).
  assert.ok(Math.max(...lane) - Math.min(...lane) < 0.02, `lane leans at ${s} m: ${lane}`);
  // The road drawn on it falls from 4.65 m to 1.85 m over 64.98 m.
  assert.ok(Math.abs(lane[2] - (4.65 - (2.8 * s) / 64.98)) < 0.01, `lane level at ${s} m`);
  // The wall stands 3.1 m from the axis and the promenade starts at once.
  const top = after(...ramp(s, 3.3));
  assert.ok(top > 4.6 && top < 4.9, `promenade at ${s} m: ${top}`);
  // The benches stand 4.6 m from the axis. A stronger fit of the 4 m grid
  // lowered them by up to 62 cm: here the ground under them does not go down.
  assert.ok(after(...ramp(s, 4.6)) >= before(...ramp(s, 4.6)) - 0.01, `bench ground lowered at ${s} m`);
  // Nothing changes on the lake side of the lane, nor 8.2 m inland.
  for (const t of [-2.6, -4, 8.2])
   assert.ok(Math.abs(after(...ramp(s, t)) - before(...ramp(s, t))) < 1e-9, `changed ${t} m from the axis at ${s} m`);
 }
});

test('the stone face of each wall follows the step in the ground', () => {
 const sections = [];
 let runs = 0;
 insertWalls(
  after,
  (x, y, z, along, dx, dz, rise, back) => sections.push({x, y, z, along, dx, dz, rise, back}),
  () => runs++
 );
 assert.ok(sections.length > 20);
 for (const {x, y, z, dx, dz, back} of sections) {
  // Its top is the upper level and its foot the street, 10 cm lower for the
  // skirt. The highest wall, on Rue du Roc, is 5.2 m.
  assert.ok(Math.abs(y - after(x - dx / 6, z - dz / 6)) < 0.03, `top at ${x}, ${z}`);
  assert.ok(Math.abs(y + back + 0.1 - after(x + dx, z + dz)) < 0.06, `foot at ${x}, ${z}`);
  assert.ok(back <= -0.35 && back > -5.5, `height at ${x}, ${z}: ${back}`);
 }
 assert.ok(runs >= 2);
});

// Metres along Rue du Roc from (677.44, -912.63) and uphill from its axis.
const roc = (s, t) => [677.44 + 0.7976 * s - 0.6031 * t, -912.63 - 0.6031 * s - 0.7976 * t];
test('Rue du Roc keeps its level to the foot of the uphill wall', () => {
 for (const [s, foot, street] of [
  [6, 4.3, 71.66],
  [10, 3.9, 72.21],
  [14, 3.65, 72.77],
  [18, 3.95, 73.32]
 ]) {
  // It was a bank that started 4 m from the axis and reached the houses.
  assert.ok(Math.abs(after(...roc(s, foot - 0.3)) - street) < 0.03, `street level at the wall, ${s} m`);
  const top = after(...roc(s, foot + 0.3));
  assert.ok(top > 76.6 && top < 77, `terrace at ${s} m: ${top}`);
  // The carriageway, 2 m from the axis, and the ground 11.5 m uphill are unchanged.
  for (const t of [-2, 0, 1.7, 11.5])
   assert.ok(Math.abs(after(...roc(s, t)) - before(...roc(s, t))) < 1e-9, `changed ${t} m from the axis at ${s} m`);
 }
});
