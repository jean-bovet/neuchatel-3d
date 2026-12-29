import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {
 autumnLeaves,
 defaultDate,
 seasonAppearance,
 seasonName,
 seasonalSurface,
 setSeason,
 snowfall,
 winterBare
} from '../../src/ground/season.ts';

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

test('the season label follows the snow and the leaves, not the calendar month', () => {
 for (const [date, name] of [
  ['2026-03-05', 'winter'], // full snow in the first days of March
  ['2026-03-14', 'winter'],
  ['2026-03-20', 'spring'],
  ['2026-05-10', 'spring'],
  ['2026-05-25', 'summer'],
  ['2026-09-10', 'summer'], // the leaves have barely turned
  ['2026-10-01', 'autumn'],
  ['2026-11-05', 'autumn'],
  ['2026-11-25', 'winter'], // snow over the last autumn colour
  ['2026-12-05', 'winter'],
  ['2026-02-20', 'winter']
 ]) {
  assert.equal(seasonName(date), name, date);
  setSeason(undefined, date);
  const {x: spring, y: fall, z: bare} = seasonAppearance.value;
  // The label never contradicts what is drawn.
  assert.equal(name === 'winter', bare > 0.5, date + ' snow');
  if (name === 'summer') assert.ok(Math.max(spring, fall, bare) < 0.5, date + ' summer');
  if (name === 'spring') assert.ok(spring > fall && bare <= 0.5, date + ' spring');
  if (name === 'autumn') assert.ok(fall > spring && bare <= 0.5, date + ' autumn');
 }
});

test('an empty date is the default date for the label and for the scene', () => {
 assert.equal(defaultDate, '2026-06-21');
 assert.equal(seasonName(''), 'summer');
 setSeason(undefined, '2026-01-15');
 setSeason(undefined, '');
 assert.equal(seasonAppearance.value.length(), 0);
});

test('falling leaves are lit, hide with the vegetation and hold still without time', () => {
 const vegetation = new T.Group();
 vegetation.userData.leafEmitters = [[0, 20, 0, 6, 2]];
 const falling = autumnLeaves(vegetation),
  camera = new T.PerspectiveCamera();
 const {material, geometry} = falling.children[0];
 // An unlit material kept its full colour at night.
 assert.ok(!material.isMeshBasicMaterial, 'the leaves take the light of the sun and the sky');
 assert.equal(material.type, 'MeshLambertMaterial');
 assert.equal(geometry.attributes.normal.count, geometry.attributes.position.count);
 setSeason(undefined, '2026-10-23');
 falling.update(camera, 0.1);
 assert.equal(falling.visible, true);
 falling.update(camera, 0.1, false);
 assert.equal(falling.visible, false, 'hidden with the vegetation layer');
 falling.update(camera, 0.1, true);
 assert.equal(falling.visible, true);
 const shader = {uniforms: {}, vertexShader: '#include <begin_vertex>'};
 material.onBeforeCompile(shader);
 const clock = shader.uniforms.leafClock.value;
 falling.update(camera, 0);
 assert.equal(shader.uniforms.leafClock.value, clock, 'no time, no fall');
 falling.update(camera, 0.1);
 assert.ok(shader.uniforms.leafClock.value > clock);
});

test('snow holds still without time and stays in the air while the view travels', () => {
 const gradient = {addColorStop() {}};
 globalThis.document = {
  createElement: () => ({getContext: () => ({createRadialGradient: () => gradient, fillRect() {}})})
 };
 let snow;
 try {
  snow = snowfall();
 } finally {
  delete globalThis.document;
 }
 const camera = new T.PerspectiveCamera(),
  attribute = snow.geometry.attributes.position;
 setSeason(undefined, '2026-06-21');
 snow.update(camera, 0.1);
 assert.equal(snow.visible, false);
 setSeason(undefined, '2026-01-15');
 camera.position.set(10, 20, 30);
 snow.update(camera, 0);
 assert.equal(snow.visible, true);
 const version = attribute.version,
  still = [...attribute.array];
 snow.update(camera, 0);
 assert.equal(attribute.version, version, 'nothing to upload at rest');
 assert.deepEqual([...attribute.array], still);
 // A flake keeps its place in the world, or re-enters on the far side.
 const world = i => [0, 1, 2].map(k => attribute.array[i * 3 + k] + snow.position.getComponent(k));
 const before = world(7);
 camera.position.set(13, 21, 28);
 snow.update(camera, 0);
 const after = world(7);
 for (const [k, period] of [100, 70, 100].entries()) {
  const shift = Math.abs(after[k] - before[k]) % period;
  assert.ok(Math.min(shift, period - shift) < 1e-3, 'axis ' + k);
 }
 for (let i = 0; i < attribute.count; i++) {
  assert.ok(
   Math.abs(attribute.getX(i)) <= 50 && Math.abs(attribute.getY(i)) <= 35 && Math.abs(attribute.getZ(i)) <= 50
  );
 }
 snow.update(camera, 0.1);
 assert.notDeepEqual([...attribute.array], still, 'time makes it fall');
});

test('flower borders registered later are bare in winter and return in spring', () => {
 setSeason(undefined, '2026-01-15');
 const late = winterBare(new T.Group());
 assert.equal(late.visible, false, 'a border that loads in winter starts bare');
 setSeason(undefined, '2026-04-20');
 assert.equal(late.visible, true);
 const early = winterBare(new T.Group());
 assert.equal(early.visible, true);
 setSeason(undefined, '2026-12-20');
 assert.deepEqual([late.visible, early.visible], [false, false]);
 setSeason(undefined, '2026-06-21');
 assert.deepEqual([late.visible, early.visible], [true, true]);
});
