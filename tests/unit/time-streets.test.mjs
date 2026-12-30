import test from 'node:test';
import assert from 'node:assert/strict';
import {createStreets} from '../../src/history/streets/streets.ts';
import {inPort, port} from '../../src/history/streets/network.ts';

const terrain = {minX: -50, minZ: -50, width: 100, depth: 100};
const height = (x, z) => 4 + x * 0.02 + z * 0.04;
const formed = x => (Math.abs(x) < 5 ? 2100 : x > 5 ? 1965 : 1900);
const points = [
 [-20, 0],
 [20, 0]
];
const plants = {
 trees: [
  [-16, 20],
  [0, 0],
  [-25, 10]
 ],
 survey: [[0, 15, 4], [1], [2], [15, 10, 12, 3]],
 conifers: '1000'
};
const build = (g, phone = false) => createStreets({terrain, roads: [], ...g}, height, formed, phone, undefined, plants);

test('port trace uses LV95 rotation and local historical registration', async () => {
 assert.deepEqual(port([0, 0]), [120, -15]);
 const [x, z] = port([149, 101]);
 assert.ok(Math.abs(x - 299.95) < 0.1 && Math.abs(z + 9.55) < 0.1);
 assert.ok(inPort(x, z) > 0);
 const layer = await build({terrain: {minX: 110, minZ: -350, width: 660, depth: 650}});
 const {surface, timing} = layer.roads.children[0].geometry.attributes;
 assert.ok(surface.count > 100);
 for (let i = 0; i < surface.count; i++) {
  assert.equal(surface.getW(i), -1);
  assert.equal(timing.getY(i), 1);
 }
 layer.dispose();
});

test('roads and rails respect dry land, omit tunnels and motorways, and follow grade', async () => {
 const layer = await build({
  roads: [
   {kind: 'primary', points},
   {kind: 'motorway', points},
   {kind: 'motorway_link', points},
   {kind: 'secondary', points, tunnel: 'yes'}
  ],
  railFeatures: [{points, tunnel: 'yes'}, {points: points.map(([x]) => [x, 20])}]
 });
 const {
  index,
  attributes: {position, surface, timing}
 } = layer.roads.children[0].geometry;
 assert.deepEqual(new Set(Array.from(index.array, i => surface.getW(i))), new Set([0, 2]));
 for (let i = 0; i < index.count; i += 3) {
  const tri = Array.from(index.array.slice(i, i + 3));
  const side = Math.sign(position.getX(tri[0]));
  for (const j of tri) {
   const x = position.getX(j),
    z = position.getZ(j);
   assert.ok(x * side >= 5);
   assert.equal(timing.getX(j), formed(x));
   assert.ok(Math.abs(position.getY(j) - height(x, z) - (surface.getW(j) === 2 ? 0.115 : 0.065)) < 0.001);
  }
 }
 layer.dispose();
});

test('mapped bridge spans the water only after its approaches emerge', async () => {
 const layer = await build({roads: [{kind: 'tertiary', points, bridge: 'yes'}]}, true);
 const {
  index,
  attributes: {position, timing}
 } = layer.roads.children[0].geometry;
 assert.ok(Array.from(index.array).some(i => Math.abs(position.getX(i)) < 5));
 for (const i of index.array) assert.equal(timing.getX(i), 1965);
 layer.dispose();
});

test('survey and mapped trunks share a reversible clock with roads and shadows', async () => {
 const layer = await build({roads: [{kind: 'primary', points}]});
 const trees = layer.vegetation.children;
 assert.equal(
  trees.reduce((n, m) => n + m.count, 0),
  3
 );
 for (const mesh of trees) {
  for (let i = 0; i < mesh.count; i++) {
   const [x, y, z] = mesh.instanceMatrix.array.slice(16 * i + 12, 16 * i + 15);
   assert.ok(Math.abs(height(x, z) - y) < 0.001);
   assert.ok(mesh.geometry.attributes.life.getX(i) >= formed(x) || formed(x) === 1900);
  }
 }
 const clocks = [layer.roads.children[0].material, trees[0].material, trees[0].customDepthMaterial].map(material => {
  const shader = {uniforms: {}, vertexShader: '', fragmentShader: ''};
  material.onBeforeCompile(shader);
  return shader.uniforms.streetYear;
 });
 for (const year of [1946, 1965.125, 2023, 1965.125, 1946]) {
  layer.update(year);
  assert.ok(clocks.every(c => c.value === year));
 }
 let disposed = 0;
 for (const mesh of trees) mesh.addEventListener('dispose', () => disposed++);
 layer.dispose();
 assert.equal(disposed, trees.length);
});

test('abandoned entry stops before loading the vegetation pack', async () => {
 await assert.rejects(createStreets({terrain}, height, formed, false, AbortSignal.abort()), {name: 'AbortError'});
});

test('rail follows the displayed triangle even where the finer survey drops below it', async () => {
 const layer = await createStreets(
  {
   terrain,
   coreTerrain: terrain,
   roads: [],
   railFeatures: [
    {
     points: [
      [0, 0],
      [10, 0]
     ]
    }
   ]
  },
  (x, z) => (x % 5 === 0 && z % 5 === 0 ? 32 : 27),
  () => 1900,
  false,
  undefined,
  {trees: []}
 );
 const {position} = layer.roads.children[0].geometry.attributes;
 assert.ok(position.count > 3);
 for (let i = 0; i < position.count; i++) assert.ok(Math.abs(position.getY(i) - 32.115) < 0.001);
 layer.dispose();
});
