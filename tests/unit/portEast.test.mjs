import assert from 'node:assert/strict';
import test from 'node:test';
import {DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3} from 'three';
import {createServer} from 'vite';

test('the north return stair climbs from the lower lane to the street in walkable rises', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
  const {portEast} = await server.ssrLoadModule('/src/places/portEast.ts');
  const kit = new Kit({});
  portEast(kit);
  const material = new MeshBasicMaterial({side: DoubleSide});
  const meshes = [kit.batches.solid, kit.ground.batches.asphalt].map(batch => new Mesh(batch.build(), material));
  const down = new Vector3(0, -1, 0);
  const heights = Array.from({length: 91}, (_, i) => {
   const p = new Vector3(417.95 + i * 0.087, 8, -106.02 - i * 0.0496);
   return new Raycaster(p, down).intersectObjects(meshes)[0].point.y;
  });
  assert.ok(Math.abs(heights[0] - 1.75) < 0.01);
  assert.ok(Math.abs(heights.at(-1) - 4.93) < 0.01);
  for (let i = 1; i < heights.length; i++) {
   const rise = heights[i] - heights[i - 1];
   assert.ok(rise >= -0.001 && rise <= 0.18, `rise of ${rise} m at sample ${i}`);
  }
 } finally {
  await server.close();
 }
});
