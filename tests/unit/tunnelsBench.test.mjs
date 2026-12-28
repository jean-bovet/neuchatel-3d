import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';
import {tunnelsBench} from '../../src/ground/tunnelsBench.ts';

const read = name => JSON.parse(readFileSync(`public/data/${name}.json`, 'utf8'));

test('Rue des Tunnels runs level across, and the bank covers the tunnel roof', async () => {
 const vite = await createServer({
  appType: 'custom',
  logLevel: 'error',
  optimizeDeps: {noDiscovery: true},
  server: {middlewareMode: true, ws: false}
 });
 try {
  const {loadDistricts} = await vite.ssrLoadModule('/src/data/geography.ts');
  const {vauseyonFloor} = await vite.ssrLoadModule('/src/roads/vauseyon.ts');
  const g = read('geography');
  g.coreTerrain = read('terrain-core');
  await loadDistricts(g, async name => read(name));
  const tile = g.districts.find(t => t.name === 'vauseyon');
  // The drawn triangles, split along the diagonal of each 2 m square.
  const height = (x, z) => {
   const i = Math.floor((x - tile.minX) / 2),
    j = Math.floor((z - tile.minZ) / 2),
    a = (x - tile.minX) / 2 - i,
    b = (z - tile.minZ) / 2 - j,
    at = (m, n) => tile.heights[(j + n) * tile.columns + i + m] - 429;
   return a + b <= 1
    ? at(0, 0) * (1 - a - b) + at(1, 0) * a + at(0, 1) * b
    : at(1, 1) * (a + b - 1) + at(1, 0) * (1 - b) + at(0, 1) * (1 - a);
  };
  // Place on the centreline and swissALTI3D 2021 height above 429 m LN02.
  for (const [x, z, survey] of [
   [-1394, 184.27, 71.46],
   [-1396, 184.31, 71.36],
   [-1400, 184.37, 71.19],
   [-1408, 184.51, 70.86],
   [-1416, 184.64, 70.64],
   [-1424, 184.77, 70.47],
   [-1432, 184.91, 70.4]
  ])
   for (const side of [0, 1.7, 3.4]) {
    const h = height(x, z + side);
    assert.ok(h < survey + 0.3, `ground ${side} m south of (${x}, ${z}): ${h}`);
   }
  for (let x = -1432; x <= -1392; x += 0.5) {
   const z = x < -1414.3 ? 189.55 - ((x + 1432.96) * 0.15) / 18.66 : 189.4 - ((x + 1414.3) * 0.4) / 13.97;
   const roof = vauseyonFloor(x, undefined, z + 0.01);
   if (roof) assert.ok(height(x, z) > roof, `roof bare at ${x}`);
  }
 } finally {
  await vite.close();
 }
});

test('The bench moves only the ground beside the street', () => {
 const tile = read('vauseyon'),
  {roads} = read('geography'),
  before = [...tile.heights];
 tunnelsBench(tile, roads);
 const moved = before.flatMap((h, i) =>
  h === tile.heights[i] ? [] : [[tile.minX + (i % tile.columns) * 2, tile.minZ + Math.floor(i / tile.columns) * 2]]
 );
 assert.ok(moved.length);
 for (const [x, z] of moved) assert.ok(x >= -1434 && x <= -1392 && z >= 186 && z <= 190, `${x}, ${z}`);
 // The ramp west of the portal is open.
 assert.ok(!moved.some(([x, z]) => x === -1434 && z === 190));
 // An older copy of the map has no surveyed heights here.
 const plain = read('vauseyon');
 tunnelsBench(plain, [{id: 39267344, kind: 'primary', points: [[0, 0]]}]);
 assert.deepEqual(plain.heights, before);
});

test('The two halves of Rue des Tunnels share their edges where they meet', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {network} = await server.ssrLoadModule('/src/roads/network.ts');
  const g = read('geography');
  const roads = [39267344, 1312964410].map(id => g.roads.find(r => r.id === id));
  const [x, z] = roads[0].points.at(-1);
  assert.deepEqual(roads[1].points[0], [x, z]);
  const positions = [];
  network({...g, roads}, {height: () => 60}, {positions, colors: [], edges: [], indices: []});
  // Each half ends in a row of its own there. North and south edge of both.
  for (const side of [-3.5, 3.5]) {
   const edge = [];
   for (let i = 0; i < positions.length; i += 3)
    if (Math.hypot(positions[i] - x, positions[i + 2] - z - side) < 0.2) edge.push(positions.slice(i, i + 3));
   assert.equal(edge.length, 2);
   const gap = Math.hypot(...edge[0].map((v, i) => v - edge[1][i]));
   assert.ok(gap < 0.001, `${gap} m apart ${side} m from the centre`);
  }
 } finally {
  await server.close();
 }
});
