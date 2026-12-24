// Run with node scripts/check-serrieres.mjs. Use the viewer's triangle
// interpolation, including the boundary between the valley and city grids.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createServer} from 'vite';
import {Raycaster, Vector3} from 'three';

const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
try {
 const read = name => JSON.parse(readFileSync('public/data/' + name + '.json', 'utf8'));
 const {loadDistricts} = await server.ssrLoadModule('/src/data/geography.ts');
 const {CameraGround} = await server.ssrLoadModule('/src/ground/cameraGround.ts');
 const {river} = await server.ssrLoadModule('/src/places/serrieresGrade.ts');
 const {makePlace} = await server.ssrLoadModule('/src/places/index.ts');
 const g = read('geography');
 const original = g.terrain.heights.slice();
 await loadDistricts(g, read);
 const t = g.terrain;
 original.forEach((height, i) => {
  if (height === t.heights[i]) return;
  const x = t.minX + ((i % t.columns) * t.width) / (t.columns - 1);
  const z = t.minZ + (Math.floor(i / t.columns) * t.depth) / (t.rows - 1);
  assert.ok(x >= -2010 && x <= -1910 && z >= 750 && z <= 870, 'Grade outside the valley');
 });
 const ground = new CameraGround();
 for (const grid of [...g.districts, g.terrain]) {
  const xyz = new Float32Array(grid.heights.length * 3);
  grid.heights.forEach((h, i) => (xyz[3 * i + 1] = h - 429));
  ground.add(grid, xyz);
 }
 const kit = makePlace('vallon', g);
 const parts = [kit.build('vallon', {value: 0}), kit.pavement.build('vallon paving', {value: 0})];
 const up = new Raycaster(new Vector3(), new Vector3(0, 1, 0));
 const down = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
 const surface = parts[1].getObjectByName('vallon paving asphalt');
 assert.ok(surface);
 let margin = Infinity,
  clearance = Infinity;
 for (let i = 1; i < river.length; i++) {
  const [x, z, h] = river[i - 1],
   [u, v, y] = river[i],
   length = Math.hypot(u - x, v - z);
  for (let j = 1; j < length * 4; j++) {
   const t = j / (4 * length),
    level = h + t * (y - h);
   for (const d of [-2.1, -1, 0, 1, 2.1]) {
    const a = x + t * (u - x) - (d * (v - z)) / length,
     b = z + t * (v - z) + (d * (u - x)) / length;
    down.ray.origin.set(a, level + 0.1, b);
    const water = down.intersectObject(surface)[0];
    assert.ok(water && Math.abs(water.point.y - level) < 0.06, 'Missing water or discontinuity');
    margin = Math.min(margin, water.point.y - ground.height(a, b));
    if (i === 3 && j > 37 && j < 76) {
     up.ray.origin.set(a, level + 0.1, b);
     const hit = up.intersectObjects(parts)[0];
     if (j === 58) assert.ok(hit, 'Bridge must span the channel');
     if (hit) clearance = Math.min(clearance, hit.point.y - water.point.y);
    }
   }
  }
 }
 console.log('Minimum bed margin and service bridge clearance (m)', margin, clearance);
 assert.ok(margin > 0.05);
 assert.ok(clearance > 2.8 && clearance < 4);
 // Check the lower road on either side of its centreline, including
 // where the coarse terrain used to rise to meet the elevated deck.
 const lane = g.roads.find(r => r.id === 158080366).points.slice(-4);
 // The lower lane now uses the asphalt batch. Cast below the upper deck
 // and require the lower road grade so water cannot count as pavement.
 for (let i = 1; i < lane.length; i++) {
  const [x, z] = lane[i - 1],
   [u, v] = lane[i],
   length = Math.hypot(u - x, v - z);
  for (let j = 1; j < length; j++)
   for (const d of [-2, 0, 2]) {
    const a = x + ((u - x) * j - (v - z) * d) / length,
     b = z + ((v - z) * j + (u - x) * d) / length;
    down.ray.origin.set(a, 20, b);
    const hit = down.intersectObject(surface)[0];
    assert.ok(
     hit && hit.point.y >= 13.6 && hit.point.y <= 16.6 && hit.point.y > ground.height(a, b),
     `Lower lane at ${a},${b}: road ${hit?.point.y}, ground ${ground.height(a, b)}`
    );
   }
 }
} finally {
 await server.close();
}
