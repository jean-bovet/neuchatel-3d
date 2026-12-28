import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {seasonName, seasonAppearance, seasonalSurface, setSeason, autumnLeaves} from '../../src/ground/season.ts';

test('calendar selector and seasonal uniforms track representative dates', () => {
 for (const [date, name, axis] of [
  ['2026-04-20', 'spring', 'x'],
  ['2026-06-21', 'summer', null],
  ['2026-10-23', 'autumn', 'y'],
  ['2026-01-15', 'winter', 'z']
 ]) {
  assert.equal(seasonName(date), name);
  setSeason(undefined, date);
  if (axis) assert.ok(seasonAppearance.value[axis] > 0.65);
  else assert.equal(seasonAppearance.value.length(), 0);
 }
});

test('winter removes deciduous foliage but not conifers; summer restores colours', () => {
 const group = new T.Group();
 const geometry = new T.BoxGeometry(),
  material = new T.MeshStandardMaterial();
 const trees = ['Deciduous trees', 'Conifers', 'Terrace foliage', 'Garden flowers'].map(name => {
  const mesh = new T.InstancedMesh(geometry, material, 1);
  mesh.name = name;
  mesh.setColorAt(0, new T.Color(0x526b28));
  group.add(mesh);
  return mesh;
 });
 const initial = [...trees[0].instanceColor.array];
 setSeason(group, '2026-10-23');
 assert.notDeepEqual([...trees[0].instanceColor.array], initial);
 assert.deepEqual([...trees[1].instanceColor.array], initial);
 setSeason(group, '2026-01-15');
 assert.deepEqual(
  trees.map(tree => tree.visible),
  [false, true, false, false]
 );
 setSeason(group, '2026-06-21');
 assert.ok(trees.every(tree => tree.visible));
 assert.deepEqual([...trees[0].instanceColor.array], initial);
});

test('seasonal surface wraps existing shader hooks once and skips transparency', () => {
 const group = new T.Group(),
  material = new T.MeshStandardMaterial();
 let calls = 0;
 material.onBeforeCompile = () => calls++;
 const glass = new T.MeshStandardMaterial({transparent: true});
 group.add(new T.Mesh(new T.BoxGeometry(), material), new T.Mesh(new T.BoxGeometry(), glass));
 const previous = glass.onBeforeCompile;
 seasonalSurface(group);
 seasonalSurface(group);
 const shader = {...T.ShaderLib.standard, uniforms: {}};
 material.onBeforeCompile(shader);
 assert.equal(calls, 1);
 assert.equal(shader.uniforms.seasonAppearance, seasonAppearance);
 assert.match(shader.fragmentShader, /normal_fragment_maps>\s+if\(dot\(seasonAppearance/);
 assert.equal(glass.onBeforeCompile, previous);
});

test('spring blooms and autumn drifts follow calendar; evergreens stay visible', () => {
 const group = new T.Group();
 const names = [
  'Spring wildflowers',
  'Spring flower stems',
  'Spring shrub blossoms',
  'Autumn leaf piles',
  'Terrace leaf blades',
  'Conifers'
 ];
 for (const name of names) {
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial(), 1);
  mesh.name = name;
  mesh.setColorAt(0, new T.Color(0x779938));
  group.add(mesh);
 }
 const active = () => group.children.map(mesh => mesh.visible);
 setSeason(group, '2026-04-20');
 assert.deepEqual(active(), [true, true, true, false, true, true]);
 setSeason(group, '2026-06-21');
 assert.deepEqual(active(), [false, false, false, false, true, true]);
 setSeason(group, '2026-10-23');
 assert.deepEqual(active(), [false, false, false, true, true, true]);
 setSeason(group, '2026-01-15');
 assert.deepEqual(active(), [false, false, false, false, false, true]);
});

// The actual flowering and fruit batches use vertex colors instead of
// instanceColor. They still need to follow the calendar.
test('detailed flowers and fruit are visible in spring without instance colours', () => {
 const group = new T.Group();
 for (const name of ['Spring wildflowers', 'Spring apples', 'Spring oranges']) {
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial(), 1);
  mesh.name = name;
  group.add(mesh);
 }
 setSeason(group, '2026-04-20');
 assert.ok(group.children.every(mesh => mesh.visible));
 for (const date of ['2026-06-21', '2026-10-23', '2026-01-15']) {
  setSeason(group, date);
  assert.ok(group.children.every(mesh => !mesh.visible));
 }
});

test('every deciduous emitter has leaves at city scale; shedding density and speed vary locally', () => {
 const vegetation = new T.Group();
 vegetation.userData.leafEmitters = [
  [0, 20, 0, 6, 2],
  [30, 24, 25, 13, 5],
  [1800, 50, -1500, 19, 6]
 ];
 const falling = autumnLeaves(vegetation),
  camera = new T.PerspectiveCamera();
 assert.equal(falling.userData.emitterCount, 3);
 assert.equal(falling.children.length, 2);
 setSeason(undefined, '2026-10-23');
 camera.position.set(10, 25, 10);
 falling.update(camera, 0.1);
 assert.equal(falling.visible, true);
 const near = falling.children[0].geometry,
  far = falling.children[1].geometry;
 assert.ok(near.instanceCount > 6);
 assert.equal(far.instanceCount, 3);
 const motions = near.attributes.leafMotion.array;
 assert.notEqual(motions[1], motions[5]);
 camera.position.set(1800, 50, -1500);
 falling.update(camera, 0.1);
 assert.ok(far.instanceCount > 3);
 setSeason(undefined, '2026-01-15');
 falling.update(camera, 0.1);
 assert.equal(falling.visible, false);
});
