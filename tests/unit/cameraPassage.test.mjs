// The camera rule for covered ways, on the real ground, roofs and arcade.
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
const {meuronPass} = await server.ssrLoadModule('/src/roads/meuronPass.ts');

const {terrain} = JSON.parse(readFileSync('public/data/terrain-core.json'));
const xyz = new Float32Array(terrain.heights.length * 3);
terrain.heights.forEach((h, i) => {
 xyz[3 * i + 1] = h - 429;
});
const manifest = JSON.parse(readFileSync('public/data/buildings-manifest.json')),
 file = readFileSync('public/data/buildings.bin'),
 {offset, count} = manifest.meshes.roofs.positions;
const roofs = new RoofMap();
roofs.add(new Float32Array(file.buffer.slice(file.byteOffset + offset, file.byteOffset + offset + count * 4)));
roofs.trim();
const camera = () => {
 const ground = new CameraGround();
 ground.add(terrain, xyz);
 ground.roofs = roofs;
 return ground;
};
meuronPass(camera(), () => {});

const length = Math.hypot(62.71, 25.64),
 ux = 62.71 / length,
 uz = -25.64 / length,
 depth = 3.86;
const at = (s, w) => [183.88 + ux * s + uz * w, -178.05 + uz * s - ux * w];
const local = ({x, z}) => [(x - 183.88) * ux + (z + 178.05) * uz, (x - 183.88) * uz - (z + 178.05) * ux];
const step = (ground, p, ds, dw, dy = 0) => {
 const goal = {x: p.x + ux * ds + uz * dw, y: p.y + dy, z: p.z + uz * ds - ux * dw};
 ground.constrain(goal, false);
 return goal;
};
const start = (ground, s, w) => {
 const [x, z] = at(s, w),
  p = {x, y: ground.height(x, z) + 1.8, z};
 ground.constrain(p, true);
 return p;
};
// Under a roof and not in the walk: inside a building.
const lost = p => roofs.closed(p) && tunnelFloor(p.x, p.y, p.z) === undefined;
// A step of the map's zoom out: back and up, then up by what a wall took.
const zoomOut = (ground, p, ds, dw, dy) => {
 let q = step(ground, p, ds, dw, dy);
 if (ground.blocked) {
  const [s, w] = local(p),
   [t, v] = local(q);
  q = step(ground, q, 0, 0, Math.hypot(s + ds - t, w + dw - v));
 }
 return q;
};

test('no step from the walk ends inside a building, whatever its length or direction', () => {
 let checked = 0;
 for (const s of [0.5, 10, 30, 48, 67.55])
  for (const w of [0.4, 1.5, 2.6])
   for (let a = 0; a < 24; a++)
    for (const far of [0.06, 0.8, 6, 18, 150])
     for (const slope of [0, 0.25, 1]) {
      const ground = camera();
      let p = start(ground, s, w);
      for (let i = 0; i < 3; i++) {
       p = step(ground, p, far * Math.cos((a * Math.PI) / 12), far * Math.sin((a * Math.PI) / 12), far * slope);
       assert.ok(!lost(p), [s, w, a, far, slope, i, ...local(p), p.y].join());
       checked++;
      }
     }
 assert.equal(checked, 5 * 3 * 24 * 5 * 3 * 3);
});

test('zooming out from the walk comes out over the street and rises in front of the building', () => {
 for (const s of [10, 30, 55])
  for (const [ds, dw] of [
   [0, 1],
   [-1, 0],
   [1, 0]
  ])
   for (const far of [0.04, 0.6, 4, 20]) {
    const ground = camera();
    let p = start(ground, s, 2.5),
     y = p.y;
    for (let i = 0; i < 4000 && p.y < 14; i++) {
     p = zoomOut(ground, p, ds * far, dw * far, 0.25 * far);
     assert.ok(!lost(p), [s, ds, dw, far, ...local(p), p.y].join());
     // Never far away: it leaves by the nearest opening.
     assert.ok(Math.abs(local(p)[1]) < 25);
     y = Math.max(y, p.y);
    }
    assert.ok(p.y >= 14, [s, ds, dw, far, ...local(p), p.y].join());
   }
});

test('backing up and away from the street stays in front of the building', () => {
 for (const far of [0.5, 2.5, 8, 60]) {
  const ground = camera();
  let p = start(ground, 30, -2.5);
  for (let i = 0; i < 60 && p.y < 16; i++) {
   p = zoomOut(ground, p, 0, far, 0.25 * far);
   assert.ok(!roofs.closed(p) && local(p)[1] < 1, [far, ...local(p)].join());
  }
  assert.ok(p.y >= 16, String(far));
 }
});

test('the camera keeps headroom under the ceiling and 1.2 m from the shop wall', () => {
 const ground = camera();
 let p = start(ground, 20, 1);
 for (let i = 0; i < 40; i++) p = step(ground, p, 0, 0.3, 0.01);
 assert.ok(Math.abs(local(p)[1] - (depth - 1.2)) < 1e-6);
 for (let i = 0; i < 30; i++) {
  p = step(ground, p, 0.01, 0, 0.2);
  assert.ok(p.y <= 11.1 - 0.6 + 1e-6, String(p.y));
 }
});

test('on foot the walk is entered from the street and left by the bays and both ends', () => {
 for (const [from, ds, dw] of [
  [[30, -6], 0, 1],
  [[-7, 2], 1, 0],
  [[length + 7, 2], -1, 0]
 ])
  for (const far of [0.05, 0.8, 1.9]) {
   const ground = camera();
   let p = start(ground, ...from);
   for (let i = 0; i < 14 / far && !roofs.closed(p); i++) p = step(ground, p, ds * far, dw * far);
   assert.ok(roofs.closed(p) && !lost(p), [from, far, ...local(p)].join());
   for (let i = 0; i < 14 / far; i++) p = step(ground, p, -ds * far, -dw * far);
   assert.ok(!roofs.closed(p), [from, far, ...local(p)].join());
  }
});

test('neither end corner lets the camera behind the shop wall or traps it', () => {
 for (const s of [-1, -0.7, -0.5, 0.1, length - 0.35, length - 0.2, length + 0.3, length + 0.8]) {
  const ground = camera();
  let p = start(ground, s, 1.5);
  for (let i = 0; i < 8; i++) {
   p = step(ground, p, 0, 0.82);
   const [t, w] = local(p);
   assert.ok(!lost(p) && !(w > depth && t > 0 && t < length), [s, t, w].join());
  }
  for (let i = 0; i < 24; i++) p = step(ground, p, 0, -0.82);
  assert.ok(local(p)[1] < -4, [s, ...local(p)].join());
 }
});
