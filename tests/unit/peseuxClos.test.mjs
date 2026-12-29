import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after, before} from 'node:test';
import {createServer} from 'vite';

const way = (g, id) => g.roads.find(r => r.id === id);
let server, g, bank, top, treads;

// The real builders, as the viewer runs them.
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
 const {indexGrades} = await load('ground/streetGrades');
 const {CameraGround} = await load('ground/cameraGround');
 const {createTerrain, createRoads} = await load('ground/terrain');
 g = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
 g.coreTerrain = JSON.parse(readFileSync('public/data/terrain-core.json', 'utf8')).terrain;
 indexGrades(g.roads);
 const ground = new CameraGround();
 const {group} = createTerrain(g, ground, {forests: [], vineyards: []}, () => {}),
  streets = createRoads(g, ground);
 // The highest drawn triangle at a point. Flat cells of the drawn ground merge
 // to within 8 cm, so ground.height misses what covers Chemin de la Chênaie.
 const surface = meshes => {
  const near = [];
  for (const {geometry} of meshes) {
   const p = geometry.attributes.position.array,
    index = geometry.index.array;
   for (let i = 0; i < index.length; i += 3) {
    const t = [index[i], index[i + 1], index[i + 2]].map(v => [p[3 * v], p[3 * v + 1], p[3 * v + 2]]);
    if (t[0][0] > -2830 && t[0][0] < -2480 && t[0][2] > 0 && t[0][2] < 210) near.push(t);
   }
  }
  return (x, z) => {
   let y = -Infinity;
   for (const [a, b, c] of near) {
    if (x < Math.min(a[0], b[0], c[0]) || x > Math.max(a[0], b[0], c[0])) continue;
    const area = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (Math.abs(area) < 1e-9) continue;
    const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / area,
     v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / area;
    if (u >= 0 && v >= 0 && u + v <= 1) y = Math.max(y, u * a[1] + v * b[1] + (1 - u - v) * c[1]);
   }
   return y;
  };
 };
 top = surface([streets]);
 // Depth and place of the stair treads near the steps: slabs 1.56 m wide, one instance each.
 streets.updatePavements({x: -2793, y: 180, z: 65});
 treads = [];
 streets.traverse(({geometry}) => {
  const [a, b, shape] = ['startPoint', 'endPoint', 'startShape'].map(k => geometry?.attributes[k]?.array);
  for (let i = 0; shape && i < 4 * geometry.instanceCount; i += 4)
   if (Math.abs(a[i + 3] + 0.78) < 1e-4 && Math.abs(b[i + 3] - 0.78) < 1e-4)
    treads.push([(a[i] + b[i]) / 2, (a[i + 2] + b[i + 2]) / 2, Math.hypot(shape[i], shape[i + 1]) / 1000]);
 });
 bank = surface(group.children.filter(o => o.name === 'Outer terrain'));
});
after(async () => {
 delete globalThis.document;
 await server.close();
});

// How deep the ground covers a way, on lines 20 cm apart over its full width.
function covered(id, half, from = 0, to = Infinity) {
 const {points} = way(g, id);
 let deepest = 0,
  share = 0,
  n = 0,
  start = 0;
 for (let i = 1; i < points.length; i++) {
  const [x, z] = points[i - 1],
   length = Math.hypot(points[i][0] - x, points[i][1] - z),
   u = (points[i][0] - x) / length,
   v = (points[i][1] - z) / length;
  for (let d = 0; d < length; d += 0.2)
   for (let s = -half; s <= half + 1e-9; s += half / 5) {
    if (start + d < from || start + d > to) continue;
    const a = x + u * d - v * s,
     b = z + v * d + u * s,
     over = bank(a, b) - top(a, b);
    if (over === Infinity) continue;
    n++;
    if (over > 0) share++;
    deepest = Math.max(deepest, over);
   }
  start += length;
 }
 return {deepest, share: share / n};
}

for (const [name, id, half, deepest, share, from, to] of [
 ['The steps above Rue du Clos', 36285606, 0.7, 0.01, 0.001],
 ['The end of the footway above the steps', 35474165, 0.7, 0.01, 0.001, 20],
 ['The lane beside the steps', 41993827, 1.6, 0.02, 0.002, 78, 104],
 ['The steep lane at Rue du Clos', 35473640, 2.2, 0.04, 0.01],
 ['The level lane at Rue du Clos', 35473641, 2.2, 0.03, 0.01],
 ['Chemin de la Chênaie', 35474175, 2.2, 0.01, 0.001]
])
 test(`${name} is clear of the ground across its full width`, () => {
  const c = covered(id, half, from, to);
  assert.ok(c.deepest < deepest, `${id}: ${c.deepest.toFixed(3)} m of ground`);
  assert.ok(c.share < share, `${id}: ${(100 * c.share).toFixed(1)}% covered`);
 });

test('The steps above Rue du Clos follow the survey on both sides of the lane they cross', () => {
 // Point and swissALTI3D height (2021), in metres above 429 m LN02. The 20 m
 // ground is up to 1.9 m off. Their bed is highest just below the lane, by up to 0.6 m.
 for (const [x, z, height] of [
  [-2797.38, 32.33, 152.61],
  [-2795.4, 42.1, 148.81],
  [-2793.4, 52.0, 144.61],
  [-2791.5, 70.0, 136.36],
  [-2789.9, 79.7, 132.9],
  [-2788.1, 90.3, 127.34],
  [-2785.5, 105.9, 120.01]
 ]) {
  const off = bank(x, z) - height;
  assert.ok(Math.abs(off) < 0.75, `${x}, ${z}: ${off.toFixed(2)} m from the survey`);
 }
 // The lane 41993827 passes at its own level, 139.1 m, without a step or a leaning edge.
 for (const s of [-1.6, 0, 1.6]) {
  const y = top(-2794, 62.95 + s);
  assert.ok(Math.abs(y - 139.2) < 0.15, `${y.toFixed(2)} m at ${s} m from the centre`);
 }
});

test('The steps above Rue du Clos are drawn as stairs on both sides of the lane they cross', () => {
 // A bed that bends too much keeps its paving only, as a ramp.
 const depth = (from, to) =>
  treads.reduce((sum, [x, z, run]) => sum + (x > -2801 && x < -2783 && z > from && z < to ? run : 0), 0);
 assert.ok(depth(22, 61) > 23.5, `${depth(22, 61).toFixed(1)} m of stairs above the lane`);
 assert.ok(depth(65, 109) > 25, `${depth(65, 109).toFixed(1)} m of stairs below the lane`);
});

test('The steps above Rue du Clos meet the footway without a gap or a high edge', () => {
 // Paving seen on each side of the shared point, across the width. Footways lie
 // 10 cm over the ground and the bedding of steps 18 cm, so 8 cm is the least.
 const [x, z] = way(g, 36285606).points[0];
 // The footway runs on under the steps, or the grass shows below their edge.
 const [u, v] = way(g, 35474165).points.at(-1);
 assert.ok(Math.hypot(u - x, v - z) > 0.7, 'the footway ends at the edge of the steps');
 for (const s of [-0.8, -0.4, 0, 0.4, 0.8]) {
  const at = d => [x + 0.081 * d - 0.997 * s, z + 0.997 * d + 0.081 * s];
  let last = top(...at(-0.6));
  for (let d = -0.55; d < 0.65; d += 0.05) {
   const y = top(...at(d));
   assert.ok(y > bank(...at(d)), `ground at ${d.toFixed(2)} m, ${s} m from the centre`);
   assert.ok(Math.abs(y - last) < 0.14, `${(y - last).toFixed(2)} m edge, ${s} m from the centre`);
   last = y;
  }
 }
});
