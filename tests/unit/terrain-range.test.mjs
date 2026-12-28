import assert from 'node:assert/strict';
import test from 'node:test';
import {BufferAttribute, BufferGeometry, Mesh, PerspectiveCamera} from 'three';
import {stripOrder, trimTerrain} from '../../src/ground/terrainRange.ts';

// Ribbons of two triangles every four metres, each with its own vertices.
function ribbons(...ways) {
 const xyz = [],
  index = [];
 for (const [x0, x1, z, y] of ways) {
  const steps = Math.round(Math.abs(x1 - x0) / 4),
   first = xyz.length / 3;
  for (let i = 0; i <= steps; i++) {
   const x = x0 + ((x1 - x0) * i) / steps;
   xyz.push(x, y, z - 2, x, y, z + 2);
   const a = first + 2 * i;
   if (i < steps) index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
 }
 const geometry = new BufferGeometry();
 geometry.setAttribute('position', new BufferAttribute(new Float32Array(xyz), 3));
 geometry.setIndex(new BufferAttribute(new Uint32Array(index), 1));
 return geometry;
}
const triangles = ({index: {array}}) =>
 Array.from({length: array.length / 3}, (_, i) => array.slice(3 * i, 3 * i + 3).join());

test('Strips keep every triangle and run from west to east', () => {
 const geometry = ribbons([2000, 0, 0, 0], [0, 2000, 100, 0]),
  before = triangles(geometry);
 stripOrder(geometry);
 const after = triangles(geometry);
 assert.notDeepEqual(after, before);
 assert.deepEqual([...after].sort(), [...before].sort());
 const {array} = geometry.index,
  x = geometry.attributes.position.array;
 let last = 0;
 for (let i = 0; i < array.length; i += 3) {
  const strip = Math.floor(x[3 * array[i]] / 250);
  assert.ok(strip >= last);
  last = strip;
 }
});

test('A ribbon laid over another one across a strip edge stays on top', () => {
 // The first runs westwards, the second eastwards over the same ground.
 const geometry = ribbons([600, 0, 0, 0], [0, 600, 0, 0.01], [600, 0, 1, 0.02]);
 const position = geometry.attributes.position.array,
  before = triangles(geometry);
 stripOrder(geometry);
 const place = new Map(triangles(geometry).map((t, i) => [t, i]));
 const span = t => {
  const x = t.split(',').map(v => position[3 * v]);
  return [Math.min(...x), Math.max(...x)];
 };
 const third = before.length / 3;
 for (let j = third; j < before.length; j++)
  for (let i = 0; i < Math.floor(j / third) * third; i++) {
   const [a, b] = span(before[i]),
    [c, d] = span(before[j]);
   if (a < d && c < b) assert.ok(place.get(before[i]) < place.get(before[j]));
  }
});

test('Only strips outside the view are left out, and only while drawing', () => {
 const ways = Array.from({length: 30}, (_, i) => [i % 2 ? 3000 : 0, i % 2 ? 0 : 3000, 10 * i, 0]);
 const geometry = ribbons(...ways);
 stripOrder(geometry);
 const mesh = new Mesh(geometry);
 trimTerrain(mesh);
 const camera = new PerspectiveCamera(40, 1, 1, 5000);
 camera.position.set(1500, 60, 500);
 camera.lookAt(1500, 0, 150);
 camera.updateMatrixWorld();
 mesh.onBeforeRender(null, null, camera);
 const {start, count} = geometry.drawRange,
  {array} = geometry.index,
  {position} = geometry.attributes;
 assert.ok(count < array.length);
 const clip = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).elements;
 for (let i = 0; i < array.length; i++) {
  if (i >= start && i < start + count) continue;
  const [x, y, z] = [position.getX(array[i]), position.getY(array[i]), position.getZ(array[i])];
  const at = row => clip[row] * x + clip[row + 4] * y + clip[row + 8] * z + clip[row + 12];
  assert.ok(
   Math.abs(at(0)) > at(3) || Math.abs(at(1)) > at(3) || Math.abs(at(2)) > at(3),
   'a visible corner is left out'
  );
 }
 mesh.onAfterRender();
 assert.deepEqual({...geometry.drawRange}, {start: 0, count: Infinity});
});
