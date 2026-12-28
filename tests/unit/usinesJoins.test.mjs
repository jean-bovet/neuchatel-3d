import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';
import {Raycaster, Vector3} from 'three';

const read = name => JSON.parse(readFileSync('public/data/' + name + '.json', 'utf8'));

test('Rue des Usines meets the lane beside the channel without a lip at either end', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {loadDistricts} = await server.ssrLoadModule('/src/data/geography.ts');
  const {makePlace} = await server.ssrLoadModule('/src/places/index.ts');
  const g = read('geography');
  await loadDistricts(g, read);
  const paving = makePlace('vallon', g).pavement.build('vallon paving', {value: 0});
  paving.updateMatrixWorld(true);
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
  // Start below the high road bridge.
  const top = (x, z) => {
   ray.ray.origin.set(x, 22, z);
   return ray.intersectObject(paving, true)[0]?.point.y;
  };
  // Largest change over 5 cm along the road, within 2 m of the join, at one offset across it.
  const lip = ([x, z], [dx, dz], across) => {
   let most = 0,
    last;
   for (let d = -2; d <= 2; d += 0.05) {
    const y = top(x + d * dx - across * dz, z + d * dz + across * dx);
    assert.ok(y !== undefined, `Nothing drawn at ${d} m along, ${across} m across`);
    if (last !== undefined) most = Math.max(most, Math.abs(y - last));
    last = y;
   }
   return most;
  };
  // Downstream: the pavement on the river side, then the whole carriageway.
  for (const across of [-3.4, -1.8, -0.9, 0, 0.9, 1.8, 2.7, 3.4]) {
   const step = lip([-1949.14, 820.43], [0.678, 0.735], across);
   assert.ok(step < 0.02, `${step} m at the lower join, ${across} m across`);
  }
  // Upstream: the asphalt on both sides of the pavement's end, and the pavement.
  for (const across of [-4.2, -3.6, -3, -1.8, -0.9]) {
   const step = lip([-1985, 773], [0.501, 0.865], across);
   // At -4.2 m the edge of the pavement itself is crossed.
   if (across !== -4.2) assert.ok(step < 0.025, `${step} m at the upper join, ${across} m across`);
  }
  // Both parapets keep their height.
  for (const [x, z, y] of [
   [-1990.32, 772.8, 20.13],
   [-1946.12, 829.53, 17.03]
  ]) {
   const h = top(x, z);
   assert.ok(Math.abs(h - y) < 0.02, `The parapet at ${x}, ${z} stands at ${h}`);
  }
 } finally {
  await server.close();
 }
});
