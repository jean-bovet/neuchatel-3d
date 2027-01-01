import assert from 'node:assert/strict';
import test from 'node:test';
import {Group, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry} from 'three';
import {batchFacades} from '../../src/places/shared/facades.ts';

test('Static fronts share one draw while each camera and phone replacement keeps its own selection', () => {
 const city = new Group();
 const material = new MeshStandardMaterial();
 const groups = [-20, -5, 10].map(z => {
  const group = new Group();
  const mesh = new Mesh(new PlaneGeometry().translate(0, 0, z), material);
  mesh.userData.facadeDetail = true;
  group.add(mesh);
  city.add(group);
  return group;
 });
 batchFacades(city, groups);
 const meshes = city.children.filter(o => o.isMesh);
 assert.equal(meshes.length, 1);
 const [mesh] = meshes;
 const camera = new PerspectiveCamera(45, 1, 0.1, 100);
 const shadow = camera.clone();
 shadow.lookAt(0, 0, 1);
 shadow.updateMatrixWorld();
 const draw = () => mesh.onBeforeRender(null, city, camera);
 const depths = () => {
  const {index, attributes, drawRange} = mesh.geometry;
  const result = [];
  for (let i = 0; i < drawRange.count; i += 6) result.push(attributes.position.getZ(index.getX(i)));
  return result;
 };
 draw();
 assert.deepEqual(depths(), [-5, -20]);
 mesh.onBeforeShadow(null, mesh, camera, shadow);
 assert.deepEqual(depths(), [10]);
 mesh.userData.reach = 8;
 draw();
 assert.deepEqual(depths(), [-5]);
 groups[1].visible = false;
 // The third front is within reach but behind the viewer.
 assert.equal(mesh.userData.inReach(camera, 15), false);
 mesh.userData.reach = Infinity;
 draw();
 assert.deepEqual(depths(), [-20]);
 groups[1].visible = true;
 draw();
 assert.deepEqual(depths(), [-5, -20]);
});

test('A still frame sends no index list again while its passes alternate', () => {
 const city = new Group();
 const material = new MeshStandardMaterial();
 const groups = [-20, -5, 10].map(z => {
  const group = new Group();
  const mesh = new Mesh(new PlaneGeometry().translate(0, 0, z), material);
  mesh.userData.facadeDetail = true;
  group.add(mesh);
  return group;
 });
 batchFacades(city, groups);
 const [mesh] = city.children;
 const camera = new PerspectiveCamera(45, 1, 0.1, 100);
 const mirror = camera.clone();
 mirror.position.z = -30;
 mirror.updateMatrixWorld();
 const shadow = camera.clone();
 shadow.lookAt(0, 0, 1);
 shadow.updateMatrixWorld();
 const depths = () => {
  const {index, attributes, drawRange} = mesh.geometry;
  const result = [];
  for (let i = 0; i < drawRange.count; i += 6) result.push(attributes.position.getZ(index.getX(i)));
  return result;
 };
 // One frame: the view, the lake mirror, the shadow, then the normal pass,
 // which looks through the view's camera with a shorter reach.
 const passes = [
  [() => mesh.onBeforeRender(null, city, camera), [-5, -20]],
  [() => mesh.onBeforeRender(null, city, mirror), []],
  [() => mesh.onBeforeShadow(null, mesh, camera, shadow), [10]],
  [
   () => {
    mesh.userData.reach = 8;
    mesh.onBeforeRender(null, city, camera);
    mesh.userData.reach = Infinity;
   },
   [-5]
  ]
 ];
 // The renderer sends a list again whenever its version has grown.
 const sent = new Map();
 const frame = () => {
  let again = 0;
  for (const [pass, expected] of passes) {
   pass();
   assert.deepEqual(depths(), expected);
   const {index} = mesh.geometry;
   if (sent.get(index) !== index.version) again++;
   sent.set(index, index.version);
  }
  return again;
 };
 frame();
 assert.equal(frame(), 0);
 assert.equal(frame(), 0);
 // A real change still reaches the one list it concerns, once.
 mirror.position.z = 0;
 mirror.updateMatrixWorld();
 passes[1][1] = [-5, -20];
 assert.equal(frame(), 1);
 assert.equal(frame(), 0);
 groups[1].visible = false;
 passes[0][1] = passes[1][1] = [-20];
 passes[3][1] = [];
 assert.equal(frame(), 2);
 assert.equal(frame(), 0);
 // The renderer frees a disposed geometry's index and attributes: every
 // pass's list must be among them, or a phone's short-lived fronts leak.
 assert.equal(sent.size, 4);
 mesh.geometry.dispose();
 const freed = new Set([mesh.geometry.index, ...Object.values(mesh.geometry.attributes)]);
 for (const list of sent.keys()) assert.ok(freed.has(list));
});

test('Adding another front does not widen all earlier indices', () => {
 const city = new Group();
 const material = new MeshStandardMaterial();
 const groups = Array.from({length: 4}, () => {
  const group = new Group();
  const mesh = new Mesh(new PlaneGeometry(1, 1, 149, 149), material);
  mesh.userData.facadeDetail = true;
  group.add(mesh);
  return group;
 });
 batchFacades(city, groups);
 assert.equal(city.children.length, 2);
 for (const mesh of city.children) {
  assert.equal(mesh.geometry.attributes.position.count, 45000);
  assert.ok(mesh.geometry.index.array instanceof Uint16Array);
 }
});
