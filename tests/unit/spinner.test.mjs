import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
indexGrades(roads);

// Point, half a road width across, swissALTI3D height of the road above 429 m
// LN02 (2021, 0.5 m grid) and the ground of the 20 m grid there.
const check = rows => {
 for (const [[x, z], [nx, nz], height, before] of rows) {
  const at = s => graded(x + s * nx, z + s * nz, before);
  assert.ok(Math.abs(at(0) - height) < 0.2, `${x}, ${z}: ${at(0)}`);
  assert.ok(Math.abs(at(1) - at(-1)) < 0.35, `${x}, ${z} leans from ${at(-1)} to ${at(1)}`);
 }
};

test('Chemin Henri-Spinner leaves Maujobia on the level road, not on the bank', () => {
 check([
  [[-1370.4, -287.7], [2.04, -0.14], 136.59, 136.5],
  [[-1374.3, -295.5], [0.45, -2], 137.7, 138.4],
  [[-1379.1, -296.6], [0.45, -2], 138, 139.1],
  [[-1389, -296.9], [-0.05, -2.05], 138.7, 139.9],
  [[-1403.9, -298.6], [0.4, -2.01], 140.76, 140.6]
 ]);
});

test('Chemin Henri-Spinner stays level through the woods to the track', () => {
 check([
  [[-1427, -345.6], [2.01, -0.4], 148.82, 148.97],
  [[-1429, -355.5], [2.01, -0.4], 150.28, 150.49],
  [[-1431.9, -370.2], [2.01, -0.4], 152.67, 152.51],
  [[-1430.9, -385], [2.04, 0.15], 154.82, 154.81],
  [[-1429.5, -405], [2.04, 0.15], 157.6, 157.76],
  [[-1428.6, -416.9], [2.04, 0.15], 159.03, 159.15]
 ]);
});

test('Chemin de Maujobia follows the survey past the two woodland paths', () => {
 check([
  // The bank of the first path still reaches the edge of the lane here.
  [[-1281.4, -341], [0.59, 1.16], 148.95, 148.22],
  [[-1274.3, -344.6], [1.17, 2.32], 149.24, 148.76],
  [[-1268, -347.7], [1.17, 2.32], 149.52, 149.54],
  [[-1259.1, -352.2], [1.17, 2.32], 149.86, 150.01],
  [[-1250.2, -356.8], [1.17, 2.32], 150.17, 149.98]
 ]);
});

test('The pavement opens for Chemin Henri-Spinner and runs on opposite', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {network} = await server.ssrLoadModule('/src/roads/network.ts');
  const pair = [44680663, 39529525].map(id => ({...roads.find(r => r.id === id), rim: undefined}));
  const batch = {positions: [], colors: [], edges: [], indices: []};
  const {geometry} = network({roads: pair}, {height: () => 135}, batch).mesh;
  const [from, to, shape] = ['startPoint', 'endPoint', 'endShape'].map(name => geometry.getAttribute(name));
  // Along Maujobia from the junction, and across it towards the bank.
  const place = (a, i) => {
   const x = a.getX(i) + 1370.77,
    z = a.getZ(i) + 282.69;
   return [0.8627 * x - 0.5057 * z, -0.5057 * x - 0.8627 * z];
  };
  const downhill = [],
   mouth = [];
  for (let i = 0; i < geometry.instanceCount; i++) {
   const [a, v] = place(from, i),
    [b, w] = place(to, i);
   if (Math.max(Math.abs(a), Math.abs(b)) > 12) continue;
   if (v < -2 && w < -2) downhill.push([a, b]);
   else if (v > 2 && w > 2)
    mouth.push({
     ends: [a, b],
     clear: Math.min(...[from, to].map(lane => Math.abs(lane.getX(i) + 1370.77 + 0.0707 * (lane.getZ(i) + 282.69)))),
     rise: shape.getZ(i),
     width: Math.hypot(shape.getX(i), shape.getY(i))
    });
  }
  downhill.sort((a, b) => a[0] - b[0]);
  assert.ok(downhill.length > 2);
  for (let i = 1; i < downhill.length; i++)
   assert.ok(Math.abs(downhill[i][0] - downhill[i - 1][1]) < 0.02, `Gap after ${downhill[i - 1][1]}`);
  // Clear of the 4.2 m lane, with the kerb down to the asphalt at one tip each side.
  assert.ok(mouth.every(({clear}) => clear > 2));
  assert.ok(mouth.some(({ends}) => ends[0] < 0) && mouth.some(({ends}) => ends[0] > 0));
  assert.ok(mouth.some(({rise, width}) => rise === 18 && width < 110));
 } finally {
  await server.close();
 }
});

test('Chemin de Maujobia stays level above the Spinner junction', () => {
 check([
  [[-1355.8, -291.4], [1.31, 2.25], 138.14, 138.3],
  [[-1347.2, -296.4], [1.31, 2.25], 139.48, 140.2],
  [[-1338.5, -301.5], [1.31, 2.25], 140.81, 140.6],
  // The twisted 20 m square beyond would lift the street if the grade ended
  // before it.
  [[-1319.3, -314.1], [1.53, 2.1], 143.96, 144.34]
 ]);
});

test('The woodland path meets Chemin Henri-Spinner on one point', () => {
 const way = id => roads.find(r => r.id === id);
 assert.deepEqual(way(282511427).points.at(-1), way(39529525).points[4]);
 assert.equal(way(39529525).rim.length, way(39529525).points.length);
 const [x, z] = way(39529525).points[4];
 const level = graded(x, z, 139.8);
 assert.ok(Math.abs(level - 139.35) < 0.2, String(level));
});
