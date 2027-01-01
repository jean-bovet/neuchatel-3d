import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {PlaneGeometry} from 'three';
import {bounded, documented, illustrative, routeEvidence} from '../../src/history/streets/evidence.ts';
import {createStreets} from '../../src/history/streets/streets.ts';

const g = JSON.parse(readFileSync(new URL('../../public/data/geography.json', import.meta.url)));

test('only individual documented spans qualify, never their approaches or a line opening', () => {
 const ids = level => g.roads.filter(w => routeEvidence(w) === level).map(w => w.id);
 assert.deepEqual(
  ids(documented).sort((a, b) => a - b),
  // Two dated spans and the Pommier ramp of 1776.
  [40703845, 233136626, 1195121292]
 );
 for (const id of [1188051651, 1188051652, 948721160, 1007350546, 27179607, 30616625, 27351501, 26480453])
  assert.equal(routeEvidence(g.roads.find(w => w.id === id)), illustrative);
 for (const id of [1349177644, 39750461, 170086731, 27350417, 56129645])
  assert.equal(routeEvidence(g.roads.find(w => w.id === id)), bounded);
 for (const id of [32030607, 35536176, 33900010, 35545992, 32113624])
  assert.equal(routeEvidence({kind: 'rail', id}), bounded);
 assert.equal(routeEvidence({kind: 'rail'}), illustrative);
 assert.equal(routeEvidence({kind: 'service'}), illustrative);
 assert.equal(routeEvidence({kind: 'path', name: "Passerelle de l'Utopie"}), bounded);
 assert.equal(routeEvidence({kind: 'residential'}, 2013), bounded);
 assert.equal(routeEvidence({kind: 'residential'}, 1769), bounded);
 assert.equal(routeEvidence({kind: 'residential', name: 'Rue du Musée'}), illustrative);
});

test('both resolutions carry a constant level per triangle, including clipped routes, with uniform-only updates', async () => {
 const ground = new PlaneGeometry(40, 40).rotateX(-Math.PI / 2).translate(1126, 6, -437);
 const terrain = {minX: -100, minZ: -1000, width: 1500, depth: 1300};
 const roads = g.roads.filter(w => [56129645, 26699583, 40703845, 27350417].includes(w.id));
 const railFeatures = g.railFeatures.filter(w => w.id === 1219093732);
 for (const phone of [false, true]) {
  const layer = await createStreets(
   {terrain, roads, railFeatures},
   () => 6,
   () => 1700,
   phone,
   undefined,
   {trees: []},
   ground
  );
  const [mesh] = layer.roads.children;
  const {geometry, material} = mesh;
  const {routeLevel, position, timing, surface, opened} = geometry.attributes;
  assert.equal(routeLevel.count, position.count);
  assert.equal(routeLevel.array.BYTES_PER_ELEMENT, 1);
  const levels = new Set();
  const index = geometry.index.array;
  for (let i = 0; i < index.length; i += 3) {
   const j = index[i],
    level = routeLevel.getX(j);
   assert.equal(routeLevel.getX(index[i + 1]), level);
   assert.equal(routeLevel.getX(index[i + 2]), level);
   levels.add([surface.getW(j), timing.getY(j), opened.getX(j) + 1768, level].join('/'));
  }
  for (const expected of ['0/-2005/1946/1', '1/-1865/1812/0', '1/-1865/1769/1', '1/0/1991/2', '2/0/1859/1'])
   assert.ok(levels.has(expected), expected);
  const shader = {uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: '#include <color_fragment>'};
  material.onBeforeCompile(shader);
  const {showEvidence, streetYear, keyColors} = shader.uniforms;
  assert.deepEqual(
   keyColors.value.map(c => c.getHex()),
   [0xcb99df, 0xf2bc61, 0x64d5da]
  );
  assert.equal(showEvidence.value, false);
  assert.ok(mesh.receiveShadow);
  const version = material.version;
  for (const active of [true, false, true]) {
   layer.update(1905, active);
   assert.equal(showEvidence.value, active);
   assert.equal(streetYear.value, 1905);
   assert.deepEqual(layer.roads.children, [mesh]);
   assert.equal(mesh.geometry, geometry);
   assert.equal(mesh.material, material);
   assert.equal(material.version, version);
   assert.equal(geometry.attributes.routeLevel, routeLevel);
  }
  layer.dispose();
 }
 ground.dispose();
});
