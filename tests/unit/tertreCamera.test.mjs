// The camera rule of the city in the Tertre passage, on the real ground and
// roofs. No roof covers this passage: only its own walls can hold the camera.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after} from 'node:test';
import {createServer} from 'vite';

const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const {CameraGround, tunnelFloor} = await server.ssrLoadModule('/src/ground/cameraGround.ts');
const {RoofMap} = await server.ssrLoadModule('/src/ground/roofMap.ts');
const {tertreFloor} = await server.ssrLoadModule('/src/roads/tertrePass.ts');

const {terrain} = JSON.parse(readFileSync('public/data/terrain-core.json'));
const xyz = new Float32Array(terrain.heights.length * 3);
terrain.heights.forEach((h, i) => {
 xyz[3 * i + 1] = h - 429;
});
const file = readFileSync('public/data/buildings.bin'),
 {offset, count} = JSON.parse(readFileSync('public/data/buildings-manifest.json')).meshes.roofs.positions;
const roofs = new RoofMap();
roofs.add(new Float32Array(file.buffer.slice(file.byteOffset + offset, file.byteOffset + offset + count * 4)));
roofs.trim();
const camera = () => {
 const ground = new CameraGround();
 ground.add(terrain, xyz);
 ground.roofs = roofs;
 return ground;
};
const covered = p => tertreFloor(p.x, 49.9, p.z) !== undefined && tertreFloor(p.x, 60, p.z) === undefined;
// The middle line of each open approach, from its mouth to its outer end.
const approaches = [
 [139.22, -376.9, 135.54, -379.65],
 [145.78, -373.79, 148.98, -369.31]
];
const beside = ({x, z}) =>
 Math.min(
  ...approaches.map(([a, b, c, d]) => {
   const l = Math.hypot(c - a, d - b),
    t = Math.max(0, Math.min(l, ((x - a) * (c - a) + (z - b) * (d - b)) / l));
   return Math.hypot(x - a - (t * (c - a)) / l, z - b - (t * (d - b)) / l);
  })
 );

test('A step of any length, up or level, stays under the garden or leaves by a mouth', () => {
 let held = 0,
  left = 0;
 for (const [x, z] of [
  [141, -376.5],
  [144.6, -375.6],
  [145.3, -374.6]
 ])
  for (let k = 0; k < 36; k++)
   for (const far of [0.3, 2, 6, 18, 80])
    for (const rise of [0, 0.1, 1]) {
     const ground = camera(),
      p = {x, y: 50, z},
      a = (k * Math.PI) / 18;
     ground.constrain(p, true);
     ground.constrain(p, false, true);
     for (let n = 0; n < 4 && covered(p); n++) {
      p.x += Math.cos(a) * far;
      p.y += rise * far;
      p.z += Math.sin(a) * far;
      ground.constrain(p, false);
      if (covered(p)) {
       held++;
       assert.ok(p.y < 51.3, ['through the ceiling', x, z, k, far, rise, p.y].join());
       assert.ok(tunnelFloor(p.x, p.y, p.z) !== undefined);
       continue;
      }
      left++;
      // However long the step, it ends just off an approach, over its low
      // kerb or past its end, not on the slope behind the walls nor on the lawn.
      assert.ok(beside(p) < 1.4 && (rise || p.y < 53), ['through a wall', x, z, k, far, rise, p.x, p.y, p.z].join());
     }
    }
 assert.ok(held > 1500 && left > 20, [held, left].join());
});

test('From the open slope beside the passage a step through the wall lands on the lawn', () => {
 for (const [x, z, dx, dz] of [
  [142, -372.5, 0, -3.3],
  [142, -371.5, 0, -4.3],
  [148.5, -375.5, -3.4, 0.6]
 ]) {
  const ground = camera(),
   p = {x, y: ground.height(x, z) + 1.8, z};
  ground.constrain(p, true);
  p.x += dx;
  p.z += dz;
  ground.constrain(p, false);
  assert.ok(covered(p) && p.y > 53, [p.x, p.y, p.z].join());
 }
});

test('A camera raised above an approach flies over the passage and is never pulled down', () => {
 // Close to each mouth, half way and near the outer end, off the middle too.
 for (const [a, b, c, d] of approaches)
  for (const t of [0.12, 0.3, 0.5, 0.7, 0.9])
   for (const side of [-0.3, 0, 0.3])
    for (const top of [54, 57, 70, 114, 150])
     for (const rise of [0.4, 5, 200]) {
      const ground = camera(),
       l = Math.hypot(c - a, d - b),
       x = a + (c - a) * t - ((d - b) / l) * side,
       z = b + (d - b) * t + ((c - a) / l) * side,
       p = {x, y: ground.height(x, z) + 2, z};
      const name = [a, t, side, top, rise].join();
      ground.constrain(p, true);
      ground.constrain(p, false);
      assert.ok(p.y < 53.5, ['starts low', name, p.y].join());
      // Straight up under the open sky, as a zoom out from above does.
      for (let n = 0; p.y < top - 1e-6; n++) {
       assert.ok(n < 400, ['held down', name, p.y].join());
       p.y = Math.min(top, p.y + rise);
       ground.constrain(p, false);
       assert.ok(Math.hypot(p.x - x, p.z - z) < 0.7, ['moved aside', name].join());
      }
      // Then a slow pan over the mouth and the garden to the other approach.
      const [e, f] = approaches.find(([u]) => u !== a),
       far = Math.hypot(e - p.x, f - p.z),
       [u, v] = [(e - p.x) / far, (f - p.z) / far];
      for (let s = 0; s < far; s += 0.1) {
       p.x += u * 0.1;
       p.z += v * 0.1;
       ground.constrain(p, false);
       assert.ok(Math.abs(p.y - top) < 0.05, ['pulled', name, p.x, p.y, p.z].join());
      }
     }
});

test('A level pan towards a mouth sinks under the lintel without a jump, or passes above', () => {
 for (const [a, b, c, d] of approaches)
  for (let high = 1.8; high < 8; high += 0.2) {
   const ground = camera(),
    l = Math.hypot(c - a, d - b),
    [u, v] = [(a - c) / l, (b - d) / l],
    p = {x: c - u * 0.5, y: 0, z: d - v * 0.5};
   p.y = ground.height(p.x, p.z) + high;
   ground.constrain(p, true);
   for (let s = 0; s < l + 1; s += 0.05) {
    const y = p.y;
    p.x += u * 0.05;
    p.z += v * 0.05;
    ground.constrain(p, false);
    // Down by the slope of the sinking line at most; up only onto the lawn.
    assert.ok(p.y > y - 0.12, ['jump', a, high.toFixed(1), s.toFixed(2), y, p.y].join());
   }
  }
});

test('A long step that climbs over the passage is not caught under the lintel', () => {
 for (const [a, b, c, d] of approaches)
  for (const high of [2, 4, 7])
   for (const far of [3, 8, 18]) {
    const ground = camera(),
     l = Math.hypot(c - a, d - b),
     p = {x: c, y: ground.height(c, d) + high, z: d};
    ground.constrain(p, true);
    for (let n = 0; n < 60 && p.y < 60; n++) {
     const y = p.y;
     p.x += ((a - c) / l) * far;
     p.y += far * 0.8;
     p.z += ((b - d) / l) * far;
     ground.constrain(p, false);
     assert.ok(p.y > y - 0.01, ['pulled', a, high, far, n, y, p.y].join());
    }
    assert.ok(p.y >= 60, ['held down', a, high, far, p.y].join());
   }
});

test('A camera lifted onto the lawn leaves it over a mouth at that height', () => {
 for (const [x, z, dx, dz] of [
  [141.19, -376.53, -7.05, -3.2],
  [140.5, -376.6, -5.5, -3.2],
  [145.4, -374.6, 3.8, 5.6]
 ])
  for (const y of [51.3, 51.5, 52, 53])
   for (const parts of [1, 2, 7, 70]) {
    const ground = camera(),
     p = {x, y: 60, z};
    ground.constrain(p, true);
    // The lawn lifts this one to eye height.
    p.y = y;
    ground.constrain(p, false);
    assert.ok(p.y > 53.2, String(p.y));
    for (let n = 0; n < parts; n++) {
     p.x += dx / parts;
     p.z += dz / parts;
     ground.constrain(p, false);
     assert.ok(p.y > 53.2, ['dropped', x, y, parts, n, p.y].join());
    }
   }
});

test('Small moves up and down in a mouth do not swing the height', () => {
 for (const [a, b, c, d] of approaches) {
  const l = Math.hypot(c - a, d - b),
   [u, v] = [(c - a) / l, (d - b) / l];
  for (let out = -0.4; out < 0.8; out += 0.1)
   for (const rise of [0.02, 0.05, 0.1]) {
    const ground = camera(),
     p = {x: a + u * out, y: 0, z: b + v * out};
    p.y = tertreFloor(p.x, 49.9, p.z) + 1.8;
    ground.constrain(p, true);
    // A tilt: up and out for a while, then up and in.
    for (let n = 0; n < 60; n++) {
     const y = p.y,
      way = Math.floor(n / 5) % 2 ? -1 : 1;
     p.x += u * way * 0.05;
     p.y += rise;
     p.z += v * way * 0.05;
     ground.constrain(p, false);
     if (tertreFloor(p.x, p.y, p.z) === undefined) break;
     assert.ok(p.y > y - 0.3, ['drop', a, out.toFixed(1), rise, n, y, p.y].join());
    }
   }
 }
});
