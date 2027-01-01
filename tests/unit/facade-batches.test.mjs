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
