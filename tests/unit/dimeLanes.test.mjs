import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';
import {graded, hasGrade, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
indexGrades(roads);

// swissALTI3D 2021 above 429 m LN02 along the garage roofs the lanes cross.
for (const [id, height] of [
 [1590066077, 62],
 [-1590066077, 62],
 [-1590066079, 63.34]
])
 test(`The paving ${id} keeps the level of its garage roof to its end`, () => {
  const {points, rim} = way(id);
  assert.equal(rim?.length, points.length);
  for (const h of rim) assert.ok(Math.abs(h - height) < 0.1, `${h}, survey ${height}`);
 });

test('The ground is level under the end of the first garage lane', () => {
 for (const [x, z] of way(1590066077).points.slice(2)) assert.ok(Math.abs(graded(x, z, 59) - 62) < 0.05, `${x} ${z}`);
});

test('The second garage lane runs under the paving of its whole roof', () => {
 const lane = way(1590066078),
  roof = way(-1590066079);
 const [[x, z], [u, v]] = roof.points,
  length = Math.hypot(u - x, v - z);
 for (const [a, b] of lane.points.slice(2)) {
  const along = ((a - x) * (u - x) + (b - z) * (v - z)) / length,
   across = ((a - x) * (z - v) + (b - z) * (u - x)) / length;
  assert.ok(along > 0 && along < length && Math.abs(across) < roof.width / 2 - 1.7);
 }
 // From the street it keeps the level of the roof, so that Rue des Berthoudes
 // stays where it is. Its end is lower, or its kerbs would show on the paving.
 assert.deepEqual(lane.rim.slice(0, 2), [63.3, 63.3]);
 assert.ok(lane.rim[2] <= 63 && lane.rim[2] > 62.5);
});

test('Faces close the open edges of the second garage roof', () => {
 const {points, rim} = way(-1590066078),
  roof = way(-1590066079);
 const [[x, z], [u, v]] = roof.points,
  length = Math.hypot(u - x, v - z);
 const local = points.map(([a, b]) => [
  ((a - x) * (u - x) + (b - z) * (v - z)) / length,
  ((a - x) * (z - v) + (b - z) * (u - x)) / length
 ]);
 // The west side and the end above the footway, 0.8 m either side of the record.
 const [, corner, far, last] = local;
 for (const [, across] of [corner, far]) assert.ok(Math.abs(across - roof.width / 2 + 0.9) < 0.1);
 for (const [along] of [far, last]) assert.ok(length - along > 0.8 && length - along < 1);
 assert.ok(Math.abs(last[1] + roof.width / 2) < 0.1);
 // Under the paving, or its edge would show on it.
 for (const h of rim) assert.ok(h <= roof.rim[0] - 0.19 && h > 63);
});

test('The roof of the first garage covers its lane and is closed to the west', () => {
 const roof = way(-1590066077),
  side = way(-1590066076),
  lane = way(1590066077);
 const [first, split, last] = roof.points,
  length = Math.hypot(last[0] - first[0], last[1] - first[1]);
 const local = ([a, b]) => [
  ((a - first[0]) * (last[0] - first[0]) + (b - first[1]) * (last[1] - first[1])) / length,
  ((a - first[0]) * (first[1] - last[1]) + (b - first[1]) * (last[0] - first[0])) / length
 ];
 // Its edge is split where the lane enters, 1.7 m wide on either side. A
 // piece that crossed the entrance would draw a kerb over it.
 const [entry] = local(lane.points[1]);
 assert.ok(Math.abs(local(split)[0] - entry - 1.4) < 0.4, `${local(split)[0]} ${entry}`);
 // Over the lane it is 4 cm higher, or the lane's kerb would show.
 assert.deepEqual(roof.rim, [62.04, 62.04, 62]);
 // The record of the west side runs its half width inside that edge.
 const [front, corner, , end] = side.points;
 for (const p of [front, corner]) assert.ok(Math.abs(length - local(p)[0] - 0.85) < 0.1, `${local(p)}`);
 const run = Math.abs(local(front)[1] - local(corner)[1]);
 assert.ok(run < roof.width && run > roof.width - 1, `${run}`);
 for (const h of side.rim) assert.ok(h < 62 - 0.15);
 // Then it passes under the paving and the lane, past the lane's end, and
 // stops just inside the second roof: no open slit between the two.
 const second = way(-1590066079),
  [a, b] = second.points,
  size = Math.hypot(b[0] - a[0], b[1] - a[1]);
 const inside = ([x, z]) => second.width / 2 - Math.abs((x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0])) / size;
 assert.ok(inside(lane.points.at(-1)) < 0, 'the lane itself stops short');
 assert.ok(inside(end) > 0.3 && inside(end) < 1.2, `${inside(end)}`);
});

test('The terrace east of the second garage is level up to its wall', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const load = name => server.ssrLoadModule('/src/' + name + '.ts');
  const {indexGrades} = await load('ground/streetGrades');
  const {groundCuts} = await load('ground/groundCuts');
  const {CameraGround} = await load('ground/cameraGround');
  const {cutPositions} = await load('roads/rail');
  const {outerHeight} = await load('data/geography');
  const g = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
  g.coreTerrain = JSON.parse(readFileSync('public/data/terrain-core.json', 'utf8')).terrain;
  indexGrades(g.roads);
  const ground = new CameraGround();
  for (const cut of groundCuts(g))
   if (cut.minX < 2770 && cut.minX + cut.width > 2730 && cut.minZ < -2010 && cut.minZ + cut.depth > -2030)
    ground.add(cut, cutPositions(cut, {height: (x, z) => outerHeight(g, x, z, true)}));
  // swissALTI3D 2021 (0.5 m) is 59.7 m at each of these.
  for (const [x, z] of [
   [2747.2, -2022.3],
   [2749.7, -2023.9],
   [2752.3, -2025.5]
  ])
   assert.ok(Math.abs(ground.height(x, z) - 59.7) < 0.15, `${x} ${z}: ${ground.height(x, z)}`);
  // Both edges of the footway at its foot, 0.7 m from its centre, stay low.
  const [, a, b] = g.roads.find(r => r.id === 1590066079).points,
   length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let d = 1; d < 13; d++)
   for (const s of [-0.7, 0.7]) {
    const x = a[0] + (d * (b[0] - a[0]) - s * (b[1] - a[1])) / length,
     z = a[1] + (d * (b[1] - a[1]) + s * (b[0] - a[0])) / length;
    assert.ok(ground.height(x, z) < 56.6, `${d} m: ${ground.height(x, z)}`);
   }
 } finally {
  await server.close();
 }
});

test('The footway below the garages follows the survey', () => {
 // swissALTI3D 2021 (0.5 m) on its centreline.
 for (const [x, z, height] of [
  [2716.5, -1997.3, 54.36],
  [2725.5, -2001.7, 54.49],
  [2734, -2007, 54.55],
  [2742.5, -2012.2, 54.64],
  [2749.6, -2011.3, 54.62]
 ])
  assert.ok(Math.abs(graded(x, z, 59) - height) < 0.15, `${x} ${z}: ${graded(x, z, 59)}, survey ${height}`);
});

test('The garage lanes leave the ground of the street and footway alone', () => {
 // Rue des Berthoudes at the mouth of the second lane keeps the outer grid.
 assert.equal(hasGrade(2725.55, -2038.35), false);
 const spots = [37139675, 1590066076, 1590066079, 1353881836].flatMap(id => way(id).points);
 const levels = () => spots.map(([x, z]) => graded(x, z, 58));
 const now = levels();
 indexGrades(roads.filter(r => r.id !== 1590066077 && r.id !== 1590066078));
 assert.deepEqual(now, levels());
 indexGrades(roads);
});
