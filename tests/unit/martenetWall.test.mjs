import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const g = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
indexGrades(g.roads);
const road = id => g.roads.find(r => r.id === id);

// swissALTI3D heights above 429 m LN02 (2021, 0.5 m grid).
const near = (rows, most) => {
 for (const [x, z, height] of rows) {
  const h = graded(x, z, 0);
  assert.ok(Math.abs(h - height) < most, `${x}, ${z}: ${h} instead of ${height}`);
 }
};

test('Rue Martenet keeps its level at the foot of the wall under Chemin-Vieux', () => {
 // The centreline, then the edge of the asphalt towards the wall.
 near(
  [
   [-1614.7, 759.4, 18.75],
   [-1609.9, 750.7, 19.16],
   [-1603.9, 742.7, 19.62],
   [-1597.1, 735.3, 20.03],
   [-1612.5, 749.2, 19.26],
   [-1604.9, 739.2, 19.75]
  ],
  0.3
 );
});

test('The gardens above meet Chemin-Vieux without a trench', () => {
 near(
  [
   [-1620, 748.4, 22.3],
   [-1613.4, 740.9, 22.5],
   [-1606.8, 733.4, 22.5]
  ],
  0.3
 );
});

test('The south end of Rue Martenet and the foot of Rue Guillaume-Farel follow the survey', () => {
 near(
  [
   [-1823.1, 997.9, 4.28],
   [-1821.8, 990, 4.89],
   [-1819, 982.5, 5.49],
   [-1845, 955.3, 10.85],
   [-1834.9, 961.8, 9.26],
   [-1826, 969.7, 7.11]
  ],
  0.35
 );
});

test('The asphalt of the lower Rue Guillaume-Farel stays clear of its ground beside the house', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const load = name => server.ssrLoadModule('/src/' + name + '.ts');
  const {network} = await load('roads/network');
  const {indexGrades} = await load('ground/streetGrades');
  const {groundCuts} = await load('ground/groundCuts');
  const {CameraGround} = await load('ground/cameraGround');
  const {cutPositions} = await load('roads/rail');
  const {outerHeight} = await load('data/geography');
  const city = {...g, coreTerrain: JSON.parse(readFileSync('public/data/terrain-core.json')).terrain};
  indexGrades(city.roads);
  const ground = new CameraGround();
  for (const c of groundCuts(city)) {
   if (c.minX > -1810 || c.minX + c.width < -1870 || c.minZ > 990 || c.minZ + c.depth < 940) continue;
   ground.add(c, cutPositions(c, {height: (x, z) => outerHeight(city, x, z, true)}));
  }
  const batch = {positions: [], colors: [], edges: [], indices: []};
  const way = road(374489773);
  network({...city, roads: [way], districts: []}, ground, batch);
  const vertex = i => batch.positions.slice(3 * i, 3 * i + 3);
  let samples = 0;
  for (let i = 0; i < batch.indices.length; i += 3) {
   const [a, b, c] = [0, 1, 2].map(k => vertex(batch.indices[i + k]));
   for (let u = 0.02; u < 1; u += 0.06)
    for (let v = 0.02; u + v < 1; v += 0.06) {
     const [x, y, z] = [0, 1, 2].map(k => a[k] + u * (b[k] - a[k]) + v * (c[k] - a[k]));
     // The stretch beside the house, where the ground showed through.
     if (x < -1836.5 || x > -1829) continue;
     samples++;
     assert.ok(y > ground.height(x, z) + 0.02, `${y - ground.height(x, z)} at ${x}, ${z}`);
    }
  }
  assert.ok(samples > 500);
 } finally {
  await server.close();
 }
});

test('The streets of Serrières meet the painted sheets without a step', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {network} = await server.ssrLoadModule('/src/roads/network.ts');
  const districts = [
   {name: 'roulant', minX: -1590, minZ: 470, width: 380, depth: 280},
   {name: 'serrieres', minX: -2330, minZ: 770, width: 380, depth: 280}
  ];
  // Where each street enters the sheet, 3 m inside its edge.
  for (const [id, x, z] of [
   [30573024, -1587, 698.9],
   [44680234, -1587, 717.3],
   [44680235, -1587, 724.4],
   [1593990708, -1587, 697.2],
   [374018698, -1575.5, 747],
   [157637741, -2030.2, 773],
   [157637743, -2038.2, 773],
   [35535518, -1953, 934.2]
  ]) {
   const batch = {positions: [], colors: [], edges: [], indices: []};
   const {rim, ...way} = road(id);
   network({...g, roads: [way], districts}, {height: () => 0}, batch);
   const at = [];
   for (let i = 0; i < batch.positions.length; i += 3)
    at.push([Math.hypot(batch.positions[i] - x, batch.positions[i + 2] - z), batch.positions[i + 1]]);
   const [, joint] = at.sort((a, b) => a[0] - b[0])[0];
   assert.ok(joint > 0.025 && joint < 0.05, `${id} meets the sheet ${joint} m above its ground`);
   if (id !== 35535518) {
    // The rest of the street keeps the height of the network, the join in Peseux too.
    if (id === 157637743) assert.ok(at.filter(([d]) => d > 14).every(([, h]) => h > 0.11));
    const far = at.filter(([d]) => d > 14).map(([, h]) => h);
    assert.ok(Math.max(...far) > 0.11, `${id} stays low`);
   }
  }
 } finally {
  await server.close();
 }
});

test('Rue des Battieux leaves the Serrières sheet and passes Chemin de la Papeterie without a step', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {network} = await server.ssrLoadModule('/src/roads/network.ts');
  const districts = [{name: 'serrieres', minX: -2330, minZ: 770, width: 380, depth: 280}];
  // Heights of the drawn asphalt above the ground, for the points that pass the filter.
  const above = (ids, height, keep) => {
   const batch = {positions: [], colors: [], edges: [], indices: []};
   network({...g, roads: ids.map(road), districts}, {height}, batch);
   const out = [];
   for (let i = 0; i < batch.positions.length; i += 3) {
    const [x, y, z] = batch.positions.slice(i, i + 3);
    if (keep(x, z)) out.push(y - height(x, z));
   }
   assert.ok(out.length);
   return out;
  };
  // Along the street at z 825 the ground falls 14 %, from 32.7 m.
  const slope = (x, z) => 32.7 - 0.14 * ((x + 1975.4) * 0.72 + (z - 825) * 0.69);
  const start = above([157637741], slope, (x, z) => Math.hypot(x + 1975.4, z - 825) < 3.5);
  assert.ok(Math.max(...start) < 0.13, `The street starts ${Math.max(...start)} m above the sheet`);
  // The ground at the corner falls 11 % across the lane, towards Rue des Battieux.
  const tilt = (x, z) => 42.38 - 0.11 * ((x + 2031.4) * 0.74 + (z - 767.7) * 0.67);
  const edge = above([157637741, 157637743, 158080365], tilt, (x, z) => Math.hypot(x + 2030.1, z - 770.2) < 1.1);
  assert.ok(Math.max(...edge) < 0.24, `The corner hangs ${Math.max(...edge)} m over the ground`);
 } finally {
  await server.close();
 }
});

test('Chemin-Vieux stands on its wall and Rue Martenet has no pavement below it', async () => {
 const lane = road(44680234),
  street = road(44680235);
 // The copy that the network draws keeps its surveyed centre heights.
 assert.equal(lane.rim.length, lane.points.length - 1);
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {network} = await server.ssrLoadModule('/src/roads/network.ts');
  const batch = {positions: [], colors: [], edges: [], indices: []};
  const {geometry} = network({...g, roads: [lane, street]}, {height: (x, z) => graded(x, z, 0)}, batch).mesh;
  const [start, end, shape] = ['startPoint', 'endPoint', 'startShape'].map(name => geometry.getAttribute(name));
  // Distance along and across the straight leg of the lane beside the wall.
  const [a, b] = [
    [-1621.97, 756.15],
    [-1594.68, 725.03]
   ],
   l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [u, v] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  let wall = 0;
  for (let i = 0; i < geometry.instanceCount; i++) {
   const x = (start.getX(i) + end.getX(i)) / 2 - a[0],
    z = (start.getZ(i) + end.getZ(i)) / 2 - a[1];
   const along = x * u + z * v,
    across = z * u - x * v;
   // Both ends of the wall run out into the slope.
   if (along < 8 || along > l - 6) continue;
   if (across > 1 && across < 2.2) {
    // The face of the wall reaches the ground, 2 to 3 m down.
    wall += Math.hypot(start.getX(i) - end.getX(i), start.getZ(i) - end.getZ(i));
    assert.ok(shape.getW(i) < -1200, `The wall is ${-shape.getW(i)} mm high at ${along} m`);
    // Its cap is wider than the 0.24 m of its inner row, or it folds over.
    assert.ok(Math.hypot(shape.getX(i), shape.getY(i)) >= 250);
   }
   assert.ok(across < 2.2 || across > 7, `A pavement stands at the foot of the wall, ${along} m along it`);
  }
  assert.ok(wall > l - 18, `The wall covers ${wall} m of ${l} m`);
 } finally {
  await server.close();
 }
});
