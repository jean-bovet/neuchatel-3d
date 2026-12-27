// A camera moved by hand through Passage Marval, on the real ground and roofs.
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
const {marvalFloor} = await server.ssrLoadModule('/src/roads/marvalPass.ts');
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

// The walls of the gallery, seen from above, once round. Sides 3 and 7 are the mouths.
const walls = [
 [-59.47, -77.42],
 [-43.94, -80.55],
 [-40.87, -105.47],
 [-35.4, -106.21],
 [-35.4, -103.39],
 [-38.35, -102.99],
 [-41.4, -78.21],
 [-59.63, -74.54]
];
const inside = ({x, z}) =>
 walls.reduce((odd, [a, b], i) => {
  const [c, d] = walls[(i + 1) % 8];
  return b > z !== d > z && x < a + ((z - b) * (c - a)) / (d - b) ? !odd : odd;
 }, false);
const clearance = ({x, z}) =>
 Math.min(
  ...walls.map(([a, b], i) => {
   if (i % 4 === 3) return Infinity;
   const [c, d] = walls[(i + 1) % 8],
    t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)));
   return Math.hypot(a + t * (c - a) - x, b + t * (d - b) - z);
  })
 );
// Under a roof and not in a passage: inside a house.
const lost = p => roofs.closed(p) && tunnelFloor(p.x, p.y, p.z) === undefined;

// The middle of each leg, both bends and both mouths.
const spots = [
 [-58.8, -76.1],
 [-51.1, -77.68],
 [-42.67, -79.38],
 [-41.2, -91.3],
 [-39.61, -104.23],
 [-36.2, -104.7]
];
const turns = (count, visit) => {
 for (let a = 0; a < count; a++) visit(Math.cos((a * 2 * Math.PI) / count), Math.sin((a * 2 * Math.PI) / count));
};
const start = (ground, [x, z], y = marvalFloor(x, 7, z) + 1.8) => {
 const p = {x, y, z};
 ground.constrain(p, true);
 return p;
};
const step = (ground, p, dx, dy, dz) => {
 const goal = {x: p.x + dx, y: p.y + dy, z: p.z + dz};
 ground.constrain(goal, false);
 return goal;
};

test('No step from the gallery passes a wall, whatever its length, direction or rise', () => {
 for (const spot of spots)
  for (const far of [0.05, 0.8, 6, 11, 18, 80])
   for (const slope of [0, 0.3])
    turns(24, (dx, dz) => {
     const ground = camera();
     let p = start(ground, spot);
     // The first step after a scripted pose counts as well.
     for (let i = 0; i < 6; i++) {
      const was = p;
      p = step(ground, p, dx * far, far * slope, dz * far);
      const at = `${spot} by ${far}: ${was.x}, ${was.z} to ${p.x}, ${p.y}, ${p.z}`;
      assert.ok(!lost(p), at);
      // Never nearer than the view's own start, 0.36 m at its corners.
      if (inside(p) && p.y < 9.5) assert.ok(clearance(p) > 0.39, `${clearance(p)} m from a wall, ${at}`);
      if (inside(was) && !inside(p)) assert.ok(p.x < -59.4 || p.x > -35.5, `through a wall, ${at}`);
     }
    });
});

test('Small steps slide along the walls, stay under the ceiling and always find a way out', () => {
 for (const spot of spots)
  turns(16, (dx, dz) => {
   const ground = camera();
   let p = start(ground, spot);
   for (let i = 0; i < 60 && inside(p); i++) {
    p = step(ground, p, dx * 0.1, 0.05, dz * 0.1);
    if (inside(p)) assert.ok(p.y + 0.24 < marvalFloor(p.x, 7, p.z) + 2.9, `${p.y} at ${p.x}, ${p.z}`);
   }
   // Walk to the nearer mouth from wherever that ended.
   for (const [x, z] of p.z > -92
    ? [
       [-42.67, -79.38],
       [-59.5, -76],
       [-64, -75.6]
      ]
    : [
       [-39.8, -103.8],
       [-35.4, -104.8],
       [-31.5, -106.9],
       [-28, -107.3]
      ])
    for (let i = 0; i < 300 && Math.hypot(x - p.x, z - p.z) > 0.6; i++) {
     const far = Math.hypot(x - p.x, z - p.z);
     p = step(ground, p, ((x - p.x) * 0.1) / far, 0, ((z - p.z) * 0.1) / far);
     assert.ok(!lost(p));
    }
   assert.ok(p.x < -62 || p.x > -30, `stuck at ${p.x}, ${p.z} from ${spot}`);
  });
 // The recess of the eastern lane, open to the sky beside the arch, is no trap.
 for (const spot of [
  [-32.6, -104.5],
  [-33.4, -106.3]
 ]) {
  const ground = camera();
  let p = start(ground, spot, 8.3);
  for (const [x, z] of [
   [-32.9, -106],
   [-31.5, -106.9],
   [-28, -107.3]
  ])
   for (let i = 0; i < 100 && Math.hypot(x - p.x, z - p.z) > 0.4; i++) {
    const far = Math.hypot(x - p.x, z - p.z);
    p = step(ground, p, ((x - p.x) * 0.1) / far, 0, ((z - p.z) * 0.1) / far);
   }
  assert.ok(p.x > -29, `stuck at ${p.x}, ${p.z} from ${spot}`);
 }
});

test('A camera walks in from the open lanes at both ends, whatever its step', () => {
 for (const [end, target] of [
  [
   [-23.5, -107.2],
   [-37, -104.6]
  ],
  [
   [-27, -108.2],
   [-37, -104.6]
  ],
  [
   [-29.5, -106.9],
   [-37, -104.6]
  ],
  // Due west, against the house wall beside the arch.
  [
   [-24, -107],
   [-37, -107]
  ],
  [
   [-68, -76.5],
   [-57.5, -76.4]
  ],
  [
   [-66.8, -79.4],
   [-57.5, -76.4]
  ]
 ])
  for (const far of [0.02, 0.1, 0.5, 1.5]) {
   const ground = camera(),
    length = Math.hypot(target[0] - end[0], target[1] - end[1]);
   assert.equal(roofs.floor(...end), -Infinity, `${end} is not in the open`);
   let p = start(ground, end, 8.3);
   for (let i = 0; i < (1.6 * length) / far && !(inside(p) && p.x > -58.5 && p.x < -36.5); i++) {
    p = step(ground, p, ((target[0] - end[0]) * far) / length, 0, ((target[1] - end[1]) * far) / length);
    assert.ok(!lost(p));
   }
   assert.ok(inside(p), `from ${end} by ${far}: stopped at ${p.x}, ${p.z}`);
  }
});

test('Scripted views, cameras above the roofs and cameras set down elsewhere are left alone', () => {
 for (const [from, q, scripted, placed] of [
  [7.8, {x: -51.1, y: 30, z: -74}, true, false],
  [40, {x: -51.1, y: 30, z: -77.68}, false, false],
  [7.8, {x: -76, y: 30, z: -50}, false, true]
 ]) {
  const ground = camera();
  start(ground, [-51.1, -77.68], from);
  const {x, z} = q;
  ground.constrain(q, scripted, placed);
  assert.deepEqual([q.x, q.z], [x, z]);
 }
});

test('One long step enters by a mouth and never through the houses', () => {
 // Aimed at the middle of the long leg, from the open ground on every side.
 for (const far of [6, 12, 18, 30])
  turns(48, (dx, dz) => {
   const ground = camera(),
    x = -41.2 - dx * far,
    z = -91.3 - dz * far;
   if (roofs.closed({x, y: 8.3, z}) || tunnelFloor(x, 8.3, z) !== undefined) return;
   const p = start(ground, [x, z], 8.3),
    end = step(ground, p, dx * far, 0, dz * far);
   // It may slide along the houses into a mouth, never on to the long leg.
   assert.ok(!inside(end) || end.z < -103 || end.x < -50, `${x}, ${z} to ${end.x}, ${end.z}`);
  });
 // Straight over the western threshold, also from a spot against the houses.
 for (const [x, z] of [
  [-64, -75.6],
  [-66, -74.68]
 ]) {
  const ground = camera(),
   end = step(ground, start(ground, [x, z], 8.3), 12, 0, -2.42);
  assert.ok(inside(end), `${end.x}, ${end.z}`);
 }
});

test('No step from above the roofs drops into a passage below', () => {
 // Marval, both bays of Corbets, Halles, the arcade and Rue de l'Hôpital 20.
 // The arcade's floor follows the ground it is drawn on.
 meuronPass(camera(), () => {});
 let tried = 0;
 for (const [x, z] of [...spots, [-15, -106], [0.7, -109.8], [22, -38.7], [225, -196], [66, -168]]) {
  const top = roofs.floor(x, z);
  assert.ok(top > 10 && tunnelFloor(x, 8, z) !== undefined, `${x}, ${z} is no passage under a roof`);
  for (const far of [0, 0.3, 1.5, 6, 20])
   for (const up of [0.5, 5, 15])
    turns(16, (dx, dz) => {
     // Only over the houses: from the open street a mouth is a fair way in.
     for (let d = 0; d <= far; d += 0.5) if (roofs.floor(x - dx * d, z - dz * d) < 10) return;
     const ground = camera(),
      from = [x - dx * far, z - dz * far],
      y = Math.max(top, roofs.floor(...from)) + up;
     tried++;
     let p = start(ground, from, y);
     p = step(ground, p, dx * far, 8 - y, dz * far);
     for (let i = 0; i < 4; i++) {
      assert.ok(!roofs.closed(p), `${from}, ${y} to ${p.x}, ${p.y}, ${p.z}`);
      p = step(ground, p, dx * 0.3, -0.3, dz * 0.3);
     }
    });
 }
 assert.ok(tried > 1000, `${tried} steps`);
});
