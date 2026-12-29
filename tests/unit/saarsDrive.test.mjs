import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after, before} from 'node:test';
import {createServer} from 'vite';

// The drive off Rue des Saars climbs over the A5 (Tunnel Est) in a hairpin.
const drive = 40163238,
 walk = 1150911144;
let server, g, ground, surfaces, est, ouest;

before(async () => {
 server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 // The ground builder also prepares photographs and a mask, which nothing here reads.
 const blank = () =>
  new Proxy(() => {}, {get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : blank()), apply: blank});
 globalThis.document = {createElement: blank, createElementNS: blank};
 const load = name => server.ssrLoadModule('/src/' + name + '.ts');
 const grades = await load('ground/streetGrades');
 const {CameraGround} = await load('ground/cameraGround');
 const {createTerrain, createRoads} = await load('ground/terrain');
 est = await load('roads/tunnelEst');
 ouest = await load('roads/tunnelOuest');
 g = JSON.parse(readFileSync(process.env.SAARS_MAP ?? 'public/data/geography.json', 'utf8'));
 g.coreTerrain = JSON.parse(readFileSync('public/data/terrain-core.json', 'utf8')).terrain;
 grades.indexGrades(g.roads);
 ground = new CameraGround();
 createTerrain(g, ground, {forests: [], vineyards: []}, () => {});
 const {attributes, index} = createRoads(g, ground).geometry,
  p = attributes.position.array,
  order = index.array;
 surfaces = {asphalt: [], paving: []};
 for (let i = 0; i < order.length; i += 3) {
  const x = p[3 * order[i]],
   z = p[3 * order[i] + 2];
  if (x < 1680 || x > 1770 || z < -850 || z > -765) continue;
  surfaces[attributes.color.getX(order[i]) > 0.2 ? 'paving' : 'asphalt'].push(
   [0, 1, 2].flatMap(k => [0, 1, 2].map(a => p[3 * order[i + k] + a]))
  );
 }
});
after(async () => {
 delete globalThis.document;
 await server.close();
});

const road = id => g.roads.find(r => r.id === id);
// A place on a way: metres along it, and metres to one side.
function at({points}, d, side = 0) {
 let i = 1;
 for (; i < points.length - 1; i++) {
  const span = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  if (d <= span) break;
  d -= span;
 }
 const [x, z] = points[i - 1],
  [u, v] = points[i],
  length = Math.hypot(u - x, v - z);
 return [x + (d * (u - x) - side * (v - z)) / length, z + (d * (v - z) + side * (u - x)) / length];
}
function drawn(x, z, surface) {
 let top = -Infinity;
 for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of surface) {
  const area = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
  if (Math.abs(area) < 1e-9) continue;
  const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / area,
   v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / area;
  if (u >= 0 && v >= 0 && u + v <= 1) top = Math.max(top, u * ay + v * by + (1 - u - v) * cy);
 }
 return top;
}

// Metres along the way and swissALTI3D 2021 (2 m grid, © swisstopo) above 429 m LN02.
test('The drive off Rue des Saars is whole, level across and on the survey', () => {
 const way = road(drive);
 for (const [d, survey] of [
  [14, 15.58],
  [20, 16.34],
  [24, 16.78],
  [28, 17.33],
  [45, 19.82],
  [51, 20.6],
  [59, 21.47],
  [69, 22.33],
  [81, 24.07],
  [89, 25.38],
  [97, 26.09],
  [107, 26.06],
  [117, 25.86],
  [125, 25.52]
 ]) {
  const [left, centre, right] = [-1.5, 0, 1.5].map(side => {
   const [x, z] = at(way, d, side),
    h = drawn(x, z, surfaces.asphalt);
   assert.ok(h > ground.height(x, z) - 0.01, `${d} m, ${side} m across: covered`);
   return h;
  });
  assert.ok(Math.abs(centre - survey) < 0.45, `${d} m: ${(centre - survey).toFixed(2)} m over the survey`);
  assert.ok(Math.abs(left - right) / 3 < 0.12, `${d} m: leans by ${(left - right).toFixed(2)} m`);
 }
});

test('The footway above the drive keeps its height, and the roof beside the bend stays clear', () => {
 for (const [d, survey] of [
  [6, 25.05],
  [12, 26.46],
  [18, 28.84],
  [24, 30.13],
  [36, 33.08]
 ]) {
  const [x, z] = at(road(walk), d);
  const h = drawn(x, z, surfaces.paving);
  assert.ok(h > ground.height(x, z), `${d} m: covered`);
  assert.ok(Math.abs(h - survey) < 0.95, `${d} m: ${(h - survey).toFixed(2)} m over the survey`);
 }
 // The flat roof south of the bend lies at 21.5 m, 3 m from the drive.
 for (const x of [1718, 1718.5, 1719, 1719.5, 1720, 1722])
  assert.ok(ground.height(x, -788.5) < 21.5, `(${x}, -788.5): ${ground.height(x, -788.5).toFixed(2)}`);
});

test('The steps beside the bend are level across and meet the footway above', () => {
 const steps = road(1150911143);
 for (let d = 0.4; d < 4.9; d += 0.5) {
  const [left, right] = [-0.65, 0.65].map(side => {
   const [x, z] = at(steps, d, side),
    h = drawn(x, z, surfaces.paving);
   assert.ok(h > ground.height(x, z), `${d.toFixed(1)} m, ${side} m across: covered`);
   return h;
  });
  assert.ok(Math.abs(left - right) / 1.3 < 0.1, `${d.toFixed(1)} m: leans by ${(left - right).toFixed(2)} m`);
 }
 const [below, above] = [at(steps, 4.9), at(road(walk), 0.3)].map(([x, z]) => drawn(x, z, surfaces.paving));
 assert.ok(Math.abs(above - below) < 0.25, `a step of ${(above - below).toFixed(2)} m at the join`);
});

test('At least 8 m of ground stays between the drive and the A5 below it', () => {
 let least = Infinity;
 const paths = est.estPaths(g.roads);
 for (let d = 0; d < 126; d += 0.5) {
  const [x, z] = at(road(drive), d),
   floor = Math.max(...paths.map(p => ouest.a5Floor(p, x, 3, z) ?? -Infinity));
  least = Math.min(least, ground.height(x, z) - floor - ouest.clearance);
 }
 assert.ok(least > 8 && least < 20, `${least} m`);
});
