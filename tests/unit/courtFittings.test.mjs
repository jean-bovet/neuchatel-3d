import assert from 'node:assert/strict';
import test, {after} from 'node:test';
import {BoxGeometry, Group, Mesh, MeshStandardMaterial, PerspectiveCamera} from 'three';
import {createServer} from 'vite';

const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const {patientLoad, placeFittings} = await server.ssrLoadModule('/src/ground/courtyards.ts');
const {fittings} = await server.ssrLoadModule('/src/ground/courtObjects.ts');
const {setSeason} = await server.ssrLoadModule('/src/ground/season.ts');
const ground = {height: () => 0};

test('a failed load is retried after a pause, then given up', async () => {
 let time = 0,
  calls = 0;
 const warnings = [];
 const load = patientLoad(
  () => Promise.reject(Error('offline ' + ++calls)),
  error => warnings.push(error.message),
  [3000, 20000],
  () => time
 );
 assert.equal(load.idle(), true);
 // The frame loop asks on every frame near the centre.
 const frame = async () => {
  if (load.idle()) void load.start();
  await load.start();
 };
 for (let i = 0; i < 100; i++, time += 16) await frame();
 assert.equal(calls, 1, 'one attempt while the first pause lasts');
 assert.equal(load.idle(), false);
 time = 3100;
 for (let i = 0; i < 100; i++, time += 16) await frame();
 assert.equal(calls, 2);
 time = 30000;
 for (let i = 0; i < 100; i++, time += 16) await frame();
 assert.equal(calls, 3);
 time = 1e9;
 for (let i = 0; i < 100; i++, time += 16) await frame();
 assert.equal(calls, 3, 'no attempt after the last pause');
 assert.deepEqual(warnings, ['offline 1', 'offline 2', 'offline 3']);
});

test('a load that succeeds runs once and is shared', async () => {
 let calls = 0;
 const load = patientLoad(
  async () => void calls++,
  () => assert.fail()
 );
 assert.equal(load.start(), load.start());
 await load.start();
 assert.equal(load.idle(), false);
 assert.equal(calls, 1);
});

test('fittings that fail half-way leave no obstacle or body behind', () => {
 const g = {furniture: [[1, 2]]},
  group = new Group();
 group.add(new Group());
 const broken = (g, _ground, group) => {
  g.furniture.push([3, 4], [5, 6, 7, 8, 1]);
  group.add(new Group());
  throw Error('half-way');
 };
 for (let attempt = 0; attempt < 3; attempt++) assert.throws(() => placeFittings(broken, g, ground, group), /half-way/);
 assert.deepEqual(g.furniture, [[1, 2]]);
 assert.equal(group.children.length, 1);
});

test('placed fittings take the season like the ground around them', () => {
 const g = {},
  group = new Group(),
  material = new MeshStandardMaterial(),
  earlier = new MeshStandardMaterial();
 group.add(new Mesh(new BoxGeometry(), earlier));
 const show = placeFittings(
  (g, _ground, group) => {
   g.furniture.push([3, 4]);
   group.add(new Mesh(new BoxGeometry(), material));
   return () => {};
  },
  g,
  ground,
  group
 );
 assert.equal(typeof show, 'function');
 assert.deepEqual(g.furniture, [[3, 4]]);
 assert.match(material.customProgramCacheKey(), /:season:/);
 assert.doesNotMatch(earlier.customProgramCacheKey(), /:season:/, 'only what the fittings added');
});

test('both back-to-back benches stand, and a place seat still wins over a mapped bench', () => {
 const seats = furniture => furniture.filter(f => f[4]);
 const near = (f, x, z) => Math.hypot((f[0] + f[2]) / 2 - x, (f[1] + f[3]) / 2 - z) < 0.5;
 const g = {};
 fittings(g, ground, new Group());
 const all = seats(g.furniture);
 for (const [x, z] of [
  [-59.1, 123.9],
  [-60, 123.8]
 ])
  assert.equal(all.filter(f => near(f, x, z)).length, 1, `bench at ${x}, ${z}`);
 // A seat drawn by a place before the fittings load replaces the mapped one.
 const taken = {furniture: [[-59.6, 123.9, -58.6, 123.9, 0.5]]};
 fittings(taken, ground, new Group());
 assert.equal(seats(taken.furniture).length, all.length - 1);
});

test('border blossoms are batched apart and go bare in winter', () => {
 setSeason(undefined, '2026-06-21');
 const group = new Group();
 fittings({}, ground, group);
 const blossoms = [];
 group.traverse(o => {
  if (o.name === 'Court border flowers') blossoms.push(o);
 });
 assert.ok(blossoms.length > 5);
 assert.ok(blossoms.every(o => o.visible && o.parent.name === 'Court fittings'));
 setSeason(undefined, '2026-01-15');
 assert.ok(blossoms.every(o => !o.visible));
 assert.ok(
  blossoms.every(o => o.parent.visible),
  'benches, lamps and mounds stay'
 );
 setSeason(undefined, '2026-06-21');
 assert.ok(blossoms.every(o => o.visible));
});

test('borders are instances of a few shared shapes, not copies', () => {
 const group = new Group();
 fittings({}, ground, group);
 const parts = {};
 let merged = 0;
 group.traverse(o => {
  if (o.name.startsWith('Court border ') && o.isMesh) (parts[o.name] ??= []).push(o);
  // What is left in the merged batches: benches, racks, posts and shrubs.
  else if (o.isMesh) merged += o.geometry.attributes.position.count;
 });
 assert.deepEqual(Object.keys(parts).sort(), [
  'Court border leaves',
  'Court border mounds',
  'Court border petals',
  'Court border pollen'
 ]);
 const count = name => parts[name].reduce((sum, o) => sum + o.count, 0);
 for (const [name, meshes] of Object.entries(parts)) {
  assert.ok(
   meshes.every(o => o.isInstancedMesh && o.instanceColor && o.castShadow),
   name
  );
  assert.equal(new Set(meshes.map(o => o.geometry)).size, 1, name + ' share one shape');
  assert.equal(new Set(meshes.map(o => o.material)).size, 1, name + ' share one finish');
  assert.ok(meshes[0].geometry.attributes.position.count < 2000, name);
  const season =
   name === 'Court border mounds' || name === 'Court border leaves' ? 'Court fittings' : 'Court border flowers';
  assert.ok(
   meshes.every(o => o.parent.name === season),
   name
  );
 }
 // One hedge has mounds only; every other mound carries leaves and blossoms.
 assert.ok(count('Court border mounds') > 800);
 assert.equal(count('Court border leaves'), count('Court border petals'));
 assert.equal(count('Court border leaves'), count('Court border pollen'));
 assert.ok(count('Court border mounds') - count('Court border leaves') < 40);
 assert.ok(merged < 100000, 'merged fittings stay small: ' + merged);
});

test('short grass follows mapped slopes and stays local in all seasons', async () => {
 const {shortGrass} = await server.ssrLoadModule('/src/ground/grass.ts');
 const terrain = {height: (x, z) => 5 + x * 0.1 + z * 0.2};
 const eye = {x: 0, y: 6, z: 0};
 const grass = shortGrass(terrain, false, x => x > 0);
 const {mesh, update} = grass;
 setSeason(undefined, '2026-06-21');
 update(eye, false, 1);
 assert.ok(mesh.visible && mesh.count > 0 && mesh.count <= mesh.instanceMatrix.count);
 const a = mesh.instanceMatrix.array;
 for (let i = 0; i < mesh.count * 16; i += 16) {
  const x = a[i + 12],
   z = a[i + 14];
  assert.ok(x > 0 && Math.hypot(x, z) < 10);
  assert.ok(Math.abs(a[i + 13] - terrain.height(x, z)) < 1e-5);
  assert.ok(Math.abs(a[i + 1] - 0.1 * a[i] - 0.2 * a[i + 2]) < 1e-5);
 }
 const shape = mesh.geometry.attributes.position;
 const tips = new Set();
 for (let i = 0; i < shape.count; i++) {
  assert.ok(shape.getY(i) < 0.14);
  if (shape.getY(i) > 0.06) tips.add(mesh.geometry.attributes.tuft.getX(i));
 }
 assert.ok(tips.size >= 25, 'at least 100 groups per square metre');
 const version = mesh.instanceMatrix.version;
 update({...eye, x: 0.1}, false, 1);
 assert.equal(mesh.instanceMatrix.version, version);
 update({...eye, y: 105}, false, 1);
 assert.equal(mesh.visible, false);
 update(eye, true, 1);
 assert.equal(mesh.visible, false);
 setSeason(undefined, '2026-01-15');
 update(eye, false, 1);
 assert.equal(mesh.visible, false);
 setSeason(undefined, '2026-04-20');
 update(eye, false, 2);
 assert.ok(mesh.visible && mesh.instanceMatrix.version > version);
 const mobile = shortGrass(terrain, true, x => x > 0);
 mobile.update(eye, false, 1);
 assert.ok(mobile.mesh.count > 0 && mobile.mesh.count < mesh.count);
 assert.ok(mobile.mesh.geometry.attributes.position.count < shape.count);
 const camera = new PerspectiveCamera(50, 1, 0.2, 1000);
 camera.position.set(0, 6, 0);
 const all = mesh.count;
 camera.lookAt(5, 5, 0);
 update(eye, false, 2, camera);
 assert.ok(mesh.visible && mesh.count < all);
 camera.lookAt(-5, 6, 0);
 update(eye, false, 2, camera);
 assert.equal(mesh.visible, false, 'no terrain behind the camera is submitted');
 setSeason(undefined, '2026-06-21');
});
