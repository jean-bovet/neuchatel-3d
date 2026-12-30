import assert from 'node:assert/strict';
import test from 'node:test';
import {DoubleSide, Group, Mesh, MeshBasicMaterial, Raycaster, Vector3} from 'three';
import {createServer} from 'vite';

test('passenger guards flank the waiting area and leave the steamer gangway open', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
  const {portStage} = await server.ssrLoadModule('/src/places/portStages.ts');
  const kit = new Kit({});
  portStage(kit, 2, Math.hypot(27.5, 41.6) - 10.57);
  const mesh = new Mesh(kit.close.batches.solid.build(), new MeshBasicMaterial({side: DoubleSide}));
  const hits = (x, side) => new Raycaster(new Vector3(x, 1.3, 0), new Vector3(0, 0, side)).intersectObject(mesh);
  for (const side of [-1, 1]) {
   for (const x of [12, 20]) {
    const distance = hits(x, side)[0].distance;
    assert.ok(distance > 1.55 && distance < 1.75);
   }
   for (let x = 32; x <= 34; x += 0.1) assert.equal(hits(x, side).length, 0);
  }
 } finally {
  await server.close();
 }
});

test('both quay rows keep separate, upright crowns at both leaf detail levels', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
  const {quayPoplars} = await server.ssrLoadModule('/src/places/portEast.ts');
  const {districtPlanting} = await server.ssrLoadModule('/src/ground/district.ts');
  const g = {hill: {minX: 400, minZ: -150, width: 100, depth: 100, rows: 2, columns: 2, heights: [434, 434, 434, 434]}};
  const kit = new Kit(g);
  quayPoplars(kit);
  assert.equal(kit.trees.length, 20);
  const {cells, emitters, fruit} = districtPlanting({trees: kit.trees, shrubs: []}, g);
  const group = new Group();
  fruit.build(group);
  assert.equal(group.children.length, 0);
  assert.equal(emitters.length, 20);
  const [{leaves, blades, wood, twigs, crowns}] = cells.values();
  assert.equal(crowns.length, 20);
  assert.equal(wood.matrices.length, 20 * 16);
  assert.ok(twigs.matrices.length > 0);
  for (const [i, [x, y, z, h, r]] of emitters.entries()) {
   assert.deepEqual(kit.trees[i].slice(0, 4), [x, z, r, 2]);
   if (i < 10) assert.ok(Math.abs(y - 4.89) < 0.001);
   assert.ok(h >= 8 && h <= 10 && r >= 1.1 && r <= 1.4);
   if (i % 10) assert.ok(Math.abs(Math.hypot(x - emitters[i - 1][0], z - emitters[i - 1][2]) - 4.62) < 0.001);
   const [, , , start, end] = crowns[i];
   assert.equal(end - start, 19);
   for (let j = start; j < end; j++) {
    const center = new Vector3().setFromMatrixPosition(leaves.matrices[j]);
    assert.deepEqual(new Vector3().setFromMatrixPosition(blades.matrices[j]), center);
    const level = (center.y - y) / h;
    if (j === start) assert.ok(Math.abs(level - 0.3) < 0.01);
    if (j === end - 1) assert.ok(Math.abs(level - 0.95) < 0.02);
    assert.ok(Math.hypot(center.x - x, center.z - z) < r * (level > 0.9 ? 0.35 : 0.7));
   }
  }
 } finally {
  await server.close();
 }
});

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
  // The pavement just behind the parapet must span the whole return.
  const height = (x, z) => new Raycaster(new Vector3(x, 10, z), down).intersectObjects(meshes)[0]?.point.y;
  for (let x = 416; x <= 427; x += 0.25) {
   const z = -112.8 + (427.3 - x) * 0.514;
   assert.ok(height(x, z - 1.2) > 3, `missing upper pavement at x=${x}`);
  }
  assert.ok(Math.abs(height(430, -107) - 1.75) < 0.01);
 } finally {
  await server.close();
 }
});
