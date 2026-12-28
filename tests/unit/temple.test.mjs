import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';
import {graded, indexGrades} from '../../src/ground/streetGrades.ts';

const g = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
indexGrades(g.roads);

test('The ground at the mouth of Passage du Temple is level with Rue Guillaume-Farel', () => {
 // swissALTI3D heights above 429 m LN02 (2021, 0.5 m grid): along the north
 // edge of the street, on its centreline and down the passage.
 for (const [x, z, height] of [
  [-1865, 938.7, 12.86],
  [-1864, 939.4, 12.75],
  [-1863, 940, 12.54],
  [-1862, 940.7, 12.4],
  [-1861, 941.3, 12.26],
  [-1865.2, 942.2, 12.7],
  [-1870.1, 938.8, 13.51],
  [-1878.1, 932.8, 14.96],
  [-1857.7, 938.4, 11.67],
  [-1854.2, 931.8, 11.06]
 ]) {
  const h = graded(x, z, 0);
  assert.ok(Math.abs(h - height) < 0.3, `${x}, ${z}: ${h} instead of ${height}`);
 }
});

test('No kerb crosses the mouth of Passage du Temple', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {network} = await server.ssrLoadModule('/src/roads/network.ts');
  const ids = [32795606, 35535518, 40703680, 374180949, 374489773];
  const roads = ids.map(id => g.roads.find(r => r.id === id));
  const batch = {positions: [], colors: [], edges: [], indices: []};
  const {geometry} = network({...g, roads}, {height: () => 12}, batch).mesh;
  const [start, end] = ['startPoint', 'endPoint'].map(name => geometry.getAttribute(name));
  // Distance along Rue Guillaume-Farel, on its north side and its south side.
  const sides = [[], []];
  for (let i = 0; i < geometry.instanceCount; i++)
   for (const p of [start, end]) {
    const x = p.getX(i) + 1861.88,
     z = p.getZ(i) - 944.48;
    const along = -0.8231 * x - 0.5679 * z,
     across = 0.5679 * x - 0.8231 * z;
    if (along > -1 && along < 13 && Math.abs(across) < 4) sides[across > 0 ? 0 : 1].push(along);
   }
  const [north, south] = sides.map(side => Math.min(...side));
  assert.ok(Math.abs(north - 6) < 0.1, `The north kerb starts at ${north} m`);
  assert.ok(south < 6, `The south kerb starts at ${south} m`);
 } finally {
  await server.close();
 }
});
