import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after} from 'node:test';
import {createServer} from 'vite';

// The Pierre-à-Bot erratic boulder (#259): its top is the swissALTI3D
// surface, its foot the model's ground.
const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
const {place, centre, summit, survey} = await server.ssrLoadModule('/src/places/blocerratique-place.ts');

const ground = 278;
const kit = new Kit({});
kit.height = () => ground;
place.draw(kit);
const geometry = kit.batches.solid.build(),
 p = geometry.getAttribute('position');
const points = Array.from({length: p.count}, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]);

test('the table holds fourteen directions of the survey', () => {
 assert.equal(survey.length, 14 * 4);
 for (let i = 0; i < survey.length; i += 4) {
  const [edge, inner, middle, rim] = survey.slice(i, i + 4);
  // 4.3 m to 6.4 m from the centre to the edge; the top falls outwards.
  assert.ok(edge >= 43 && edge <= 64, `edge ${edge}`);
  assert.ok(inner <= 150 && inner >= middle && middle >= rim && rim >= 87, `heights ${inner}, ${middle}, ${rim}`);
 }
 assert.equal(summit, 145);
 assert.equal(Math.max(...survey.filter((_, i) => i % 4)), 150);
});

test('the boulder has its surveyed top and stands on the ground', () => {
 assert.equal(geometry.index.count / 3, 98);
 assert.equal(kit.close, undefined);
 // 285.0 m above the lake, 714 m above the sea; the survey's own top is 714.1 m.
 assert.ok(Math.abs(Math.max(...points.map(q => q[1])) - 285) < 0.01);
 assert.ok(Math.abs(Math.min(...points.map(q => q[1])) - (ground - 0.6)) < 0.01);
 for (const [x, , z] of points) assert.ok(Math.hypot(x - centre[0], z - centre[1]) <= 6.41, `(${x}, ${z})`);
 // The mapped stone (OpenStreetMap node 476861087) is on it.
 assert.ok(Math.hypot(-1366.4 - centre[0], -1466 - centre[1]) < 3);
});

test('the south-west end hangs over its foot', () => {
 const foot = points.filter(q => q[1] < ground);
 // West-south-west, 154° clockwise from east: the edge is 6.4 m out.
 const reach = angle =>
  Math.max(
   ...foot
    .filter(([x, , z]) => Math.abs(Math.atan2(z - centre[1], x - centre[0]) - angle) < 0.01)
    .map(([x, , z]) => Math.hypot(x - centre[0], z - centre[1]))
  );
 assert.ok(Math.abs(reach((6 * 2 * Math.PI) / 14) - 3.4) < 0.01);
 // East, the foot is under the edge.
 assert.ok(Math.abs(reach(0) - 5.3) < 0.01);
});

test('it has a view, named in four languages', () => {
 const view = JSON.parse(readFileSync('src/stages.json', 'utf8')).find(row => row.id === 'blocerratique');
 assert.equal(view.name, 'Pierre-à-Bot boulder');
 assert.equal(view.area, 'town');
 assert.ok(Math.hypot(view.target[0] - centre[0], view.target[2] - centre[1]) < 1);
 // The view stands in the clearing south of the boulder, clear of it.
 assert.ok(view.eye[2] > centre[1] + 12);
 const named = /'Pierre-à-Bot boulder': \[\s*'[^']+',\s*'[^']+',\s*'[^']+'\s*\]/;
 assert.ok(named.test(readFileSync('src/app/locale.ts', 'utf8')), 'French, German and Italian names');
});
