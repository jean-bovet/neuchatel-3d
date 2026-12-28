import assert from 'node:assert/strict';
import test from 'node:test';
import {createServer} from 'vite';

test('single leaves and fine forks go to the crowns around the camera, nearest first', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {nearCrowns, districtPlanting} = await server.ssrLoadModule('/src/ground/district.ts');
  const eye = {x: 0, y: 10, z: 0};
  // Two patches of crowns, each row [x, y, z, ...rows of leaves and forks].
  const patches = [
   [
    [30, 10, 0],
    [0, 10, 70],
    [500, 10, 0]
   ],
   [
    [0, 10, -59],
    [0, 90, 0]
   ]
  ];
  const near = nearCrowns(patches, eye, 60, 80, 64);
  assert.deepEqual(
   near.map(([patch, row]) => [patch, row]),
   [
    [0, 0],
    [1, 0],
    [0, 1]
   ]
  );
  // Complete up to the first range, then shrinking; nothing from the second range on.
  assert.deepEqual(
   near.map(([, , share]) => share),
   [1, 1, 0.5]
  );
  // A small step of the camera changes a share a little: no crown appears at once.
  const step = nearCrowns(patches, {x: 0, y: 10, z: 1.5}, 60, 80, 64);
  assert.ok(Math.abs(step[2][2] - near[2][2]) < 0.12);
  assert.ok(
   nearCrowns(patches, {x: 0, y: 10, z: -9.9}, 60, 80, 64).find(([patch, row]) => !patch && row === 1)[2] < 0.001
  );

  // In a dense stand the ranges shrink to the allowed number of crowns, so
  // the next crown out would start from nothing.
  const stand = [Array.from({length: 40}, (_, i) => [2 * i, 10, 0])];
  const kept = nearCrowns(stand, eye, 60, 80, 8);
  assert.deepEqual(
   kept.map(([, row]) => row),
   [0, 1, 2, 3, 4, 5, 6, 7]
  );
  assert.equal(kept[0][2], 1);
  assert.deepEqual([kept[6][2], kept[7][2]], [1, 0.5]);
  assert.ok(kept.every(([, , share], i) => !i || share <= kept[i - 1][2]));

  // Every planted tree records its centre and its own rows of leaves and forks.
  const g = {hill: {minX: 0, minZ: 0, width: 90, depth: 90, rows: 2, columns: 2, heights: [430, 430, 430, 430]}};
  const {cells} = districtPlanting(
   {
    trees: [
     [20, 15, 3, 1],
     [32, 12, 2]
    ],
    shrubs: []
   },
   g
  );
  const [{crowns, blades, twigs}] = cells.values();
  assert.equal(crowns.length, 2);
  assert.deepEqual([crowns[0][0], crowns[0][2], crowns[1][0], crowns[1][2]], [20, 15, 32, 12]);
  assert.deepEqual([crowns[0][3], crowns[0][4], crowns[1][3], crowns[1][4]], [0, 19, 19, blades.matrices.length]);
  assert.deepEqual([crowns[0][5], crowns[1][5], crowns[1][6]], [0, crowns[0][6], twigs.matrices.length]);
  assert.ok(crowns[0][6] > 100);
 } finally {
  await server.close();
 }
});
