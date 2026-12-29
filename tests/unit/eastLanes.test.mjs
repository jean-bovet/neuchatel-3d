import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';

// Way, then metres along it and the swissALTI3D 2021 height above 429 m LN02
// (2 m grid, © swisstopo).
const lanes = {
 'Drive below Rue du Vully': [
  1134524922,
  [10, 103.54],
  [20, 104.98],
  [30, 106.43],
  [40, 107.76],
  [50, 109.05],
  [58, 109.13]
 ],
 'Side road of Rue de la Dîme': [37210694, [130, 61.74], [138, 63.03], [146, 64.22], [154, 65.28], [162, 66.32]],
 'Upper lane at Rue Paul-Bouvier': [119832823, [12, 47.18], [18, 47.22], [24, 47.24], [30, 47.24]],
 'Lower lane at Rue Paul-Bouvier': [1589598878, [2, 45.32], [8, 45.37], [14, 45.71], [20, 45.92]],
 'End of the lower lane': [1589598879, [4, 44.69], [8, 43.91]],
 'Footway above the lower lane': [1093528350, [75, 44.43], [78, 44.53], [81, 44.62], [83, 44.59]],
 "Vy-d'Etra under the funicular": [
  307763123,
  [6, 95.26],
  [12, 95.31],
  [18, 95.48],
  [24, 95.81],
  [30, 96.23],
  [38, 96.78]
 ],
 'Footway beside the funicular bank': [1493034947, [190, 95.33], [193, 95.5], [194, 95.37], [198, 95.47], [202, 95.61]],
 'Lane above Rue Frédéric-Carl-de-Marval': [
  119832829,
  [16, 29.0],
  [20, 29.89],
  [28, 31.64],
  [34, 32.97],
  [42, 34.06],
  [48, 34.73]
 ]
};

test("Lanes, two footways and the start of Vy-d'Etra in the east are drawn at the survey, level across and never covered", async () => {
 const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 // The ground builder also prepares photographs and a mask, which nothing here reads.
 const blank = () =>
  new Proxy(() => {}, {get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : blank()), apply: blank});
 globalThis.document = {createElement: blank, createElementNS: blank};
 try {
  const load = name => server.ssrLoadModule('/src/' + name + '.ts');
  const grades = await load('ground/streetGrades');
  const {CameraGround} = await load('ground/cameraGround');
  const {createTerrain, createRoads} = await load('ground/terrain');
  const g = JSON.parse(readFileSync(process.env.LANES_MAP ?? 'public/data/geography.json', 'utf8'));
  g.coreTerrain = JSON.parse(readFileSync('public/data/terrain-core.json', 'utf8')).terrain;
  grades.indexGrades(g.roads);
  const ground = new CameraGround();
  createTerrain(g, ground, {forests: [], vineyards: []}, () => {});
  const {attributes, index} = createRoads(g, ground).geometry;
  const p = attributes.position.array,
   order = index.array;
  const near = (x, z) => x > 2260 && x < 2990 && z > -2250 && z < -1590;
  const asphalt = [],
   paving = [];
  for (let i = 0; i < order.length; i += 3) {
   if (!near(p[3 * order[i]], p[3 * order[i] + 2])) continue;
   const surface = attributes.color.getX(order[i]) > 0.2 ? paving : asphalt;
   surface.push([0, 1, 2].flatMap(k => [0, 1, 2].map(a => p[3 * order[i + k] + a])));
  }
  // The highest asphalt or paving drawn over a point.
  const drawn = (x, z, surface) => {
   let top = -Infinity;
   for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of surface) {
    const area = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(area) < 1e-9) continue;
    const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / area,
     v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / area;
    if (u >= 0 && v >= 0 && u + v <= 1) top = Math.max(top, u * ay + v * by + (1 - u - v) * cy);
   }
   return top;
  };
  for (const [name, [id, ...heights]] of Object.entries(lanes)) {
   const {points, kind} = g.roads.find(r => r.id === id);
   const [surface, half, off, lean] = kind === 'footway' ? [paving, 0.65, 0.3, 0.1] : [asphalt, 1.5, 0.5, 0.2];
   const at = (d, side) => {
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
   };
   for (const [d, survey] of heights) {
    const [left, centre, right] = [-half, 0, half].map(side => {
     const [x, z] = at(d, side),
      h = drawn(x, z, surface);
     assert.ok(h > ground.height(x, z), `${name}, ${d} m, ${side} m across: covered`);
     return h;
    });
    assert.ok(Math.abs(centre - survey) < off, `${name}, ${d} m: ${(centre - survey).toFixed(2)} m over the survey`);
    assert.ok(Math.abs(left - right) / (2 * half) < lean, `${name}, ${d} m: leans by ${(left - right).toFixed(2)} m`);
   }
  }
  // The squares of ground beside the railway are not refined, so its bank stays.
  for (const [x, z] of [
   [2280, -1660],
   [2360, -1600]
  ])
   assert.equal(grades.hasGrade(x, z), false, `Railway square at ${x}, ${z}`);
  // The regional ground meets these heights at the edge of the model.
  for (let z = -2190; z <= -2150; z++) assert.equal(grades.graded(2989.99, z, 7), 7, `Edge at ${z}`);
 } finally {
  delete globalThis.document;
  await server.close();
 }
});
