import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after, before} from 'node:test';
import {createServer} from 'vite';
import {roadOffsets} from '../../src/roads/rail.ts';
import {walkBanks} from '../../src/roads/raisedWalks.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const way = id => roads.find(r => r.id === id);
const faces = (id, height = () => 0) => {
 const banks = [];
 walkBanks({roads: [way(id)]}, {height}, banks, () => undefined, roadOffsets);
 return banks;
};
// Which side is lower: the wedge between the lanes, or Rue Martenet.
const lanes = [
 [44680234, 2, [-1583, 725]],
 [43492372, 4, [-1766.5, 163.8]],
 [86914149, 4, [-1766.5, 163.8]]
];
let server, network;

before(async () => {
 server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 ({network} = await server.ssrLoadModule('/src/roads/network.ts'));
});
after(() => server.close());

test('The open edges of three lanes are closed down to the ground, on the lower side', () => {
 for (const [id, count, [x, z]] of lanes) {
  const banks = faces(id);
  assert.equal(banks.length, count);
  for (const [a, b, top, , n, m, drop] of banks) {
   assert.ok(Math.abs(Math.hypot(n, m) - 1) < 1e-9);
   assert.ok((x - a) * n + (z - b) * m > 0, `${id} faces away at ${a}, ${b}`);
   assert.ok(Math.abs(drop - top - 0.1) < 1e-9);
  }
 }
 // The two sides of the point at Vauseyon meet at its tip.
 const tip = banks => banks.map(([a, b, , , n, m]) => [a + n * 0.03, b + m * 0.03]);
 const [one, two] = [tip(faces(43492372))[0], tip(faces(86914149)).at(-1)];
 assert.ok(Math.hypot(one[0] - two[0], one[1] - two[1]) < 1e-6);
 // The streets that they leave get no face.
 for (const id of [44680235, 43492370]) assert.equal(faces(id).length, 0);
});

test('The faces follow the edges that the network draws', () => {
 // The easing at Vauseyon ends on the ground: the drawn heights near the joins.
 const height = (x, z) => (x > -1600 ? 21 : z > 163 ? 102.7 : 102.9);
 const districts = [
  {name: 'roulant', minX: -1590, minZ: 470, width: 380, depth: 280},
  {name: 'vauseyon', minX: -1770, minZ: -30, width: 380, depth: 280}
 ];
 for (const [id] of lanes) {
  const batch = {positions: [], colors: [], edges: [], indices: []};
  network({roads: [way(id)], districts}, {height}, batch);
  const {positions: p, indices} = batch;
  // Nearest drawn side, in plan, to every end of a face.
  for (const [a, b, , , n, m] of faces(id)) {
   const x = a + n * 0.03,
    z = b + m * 0.03;
   let best = Infinity;
   for (let i = 0; i < indices.length; i++) {
    const s = 3 * indices[i],
     e = 3 * indices[i % 3 === 2 ? i - 2 : i + 1],
     dx = p[e] - p[s],
     dz = p[e + 2] - p[s + 2],
     t = Math.max(0, Math.min(1, ((x - p[s]) * dx + (z - p[s + 2]) * dz) / (dx * dx + dz * dz || 1)));
    // Sides along the lane only: the face is parallel to them.
    if (Math.abs(dx * n + dz * m) < 0.02 * Math.hypot(dx, dz))
     best = Math.min(best, Math.hypot(x - p[s] - t * dx, z - p[s + 2] - t * dz));
   }
   assert.ok(best < 0.02, `${id}: a face stands ${best} m from the edge at ${x}, ${z}`);
  }
 }
});
