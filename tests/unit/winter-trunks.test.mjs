import assert from 'node:assert/strict';
import test from 'node:test';
import {createServer} from 'vite';

// The leaf maps are drawn on a canvas. Their pixels do not matter here.
const ink = new Proxy(() => ink, {get: () => ink, set: () => true});
globalThis.document ??= {createElement: () => ({getContext: () => ink})};

test('a bare patch gives winter boughs and twigs to its deciduous trees only', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const T = await import('three');
  const {createVegetation} = await server.ssrLoadModule('/src/ground/vegetation.ts');
  const {setSeason} = await server.ssrLoadModule('/src/ground/season.ts');
  const {ORIGIN} = await server.ssrLoadModule('/src/data/geography.ts');
  // One patch of surveyed trees, alternating broadleaf and conifer.
  const survey = Array.from({length: 12}, (_, i) => [2100 + 9 * (i % 4), 2100 + 11 * Math.floor(i / 4), 9 + i, 3]);
  const conifers = survey.map((_, i) => (i % 3 === 1 ? '1' : '0')).join('');
  const level = ORIGIN[2] + 50;
  const terrain = {minX: 2000, minZ: 2000, width: 400, depth: 400, rows: 2, columns: 2, heights: Array(4).fill(level)};
  const vegetation = createVegetation(
   {roads: [], parks: [], terrain},
   {survey, conifers, forests: [], trees: [], vineyards: []},
   {buildings: []},
   {height: () => 50}
  );
  const at = (mesh, i) => {
   const m = new T.Matrix4();
   mesh.getMatrixAt(i, m);
   return m.elements[12] + ',' + m.elements[14];
  };
  const drawn = mesh => Array.from({length: mesh.count}, (_, i) => at(mesh, i)).sort();
  const places = kind => survey.filter((_, i) => (conifers[i] === '1') === kind).map(([x, z]) => x + ',' + z);
  const broadleaves = places(false).sort(),
   pines = places(true).sort();
  assert.equal(pines.length, 4);
  const named = name => vegetation.children.filter(mesh => mesh.name === name);
  const [crown] = named('Deciduous trees'),
   [pineTrunks] = named('Conifer trunks'),
   [twigs] = named('Fine winter twigs');
  const trunks = vegetation.children.find(
   mesh => mesh.isInstancedMesh && !mesh.name && mesh.material === pineTrunks.material
  );
  const triangles = mesh => mesh.geometry.index.count / 3;
  const camera = new T.PerspectiveCamera(48);
  camera.position.set(2110, 56, 2085);

  setSeason(vegetation, '2026-06-21');
  vegetation.updateCrowns(camera, false);
  assert.equal(crown.visible, true);
  assert.deepEqual(drawn(trunks), [...broadleaves, ...pines].sort());
  assert.equal(pineTrunks.visible, false);
  assert.equal(twigs.count, 0);
  const leafy = triangles(trunks);

  setSeason(vegetation, '2026-01-15');
  for (const moving of [false, true]) {
   vegetation.updateCrowns(camera, moving);
   assert.equal(crown.visible, false);
   assert.deepEqual(drawn(trunks), broadleaves);
   assert.ok(triangles(trunks) > leafy, 'bare trees show their boughs');
   assert.equal(pineTrunks.visible, true);
   assert.deepEqual(drawn(pineTrunks), pines);
   assert.equal(triangles(pineTrunks), leafy, 'conifers keep the stem they have under their needles');
   assert.deepEqual(drawn(twigs), moving ? [] : broadleaves);
  }

  // Far away every tree is a plain stem again, in the one shared mesh.
  camera.position.set(2110, 56, 1700);
  vegetation.updateCrowns(camera, false);
  assert.deepEqual(drawn(trunks), [...broadleaves, ...pines].sort());
  assert.equal(pineTrunks.visible, false);
  assert.equal(twigs.count, 0);
 } finally {
  await server.close();
 }
});
