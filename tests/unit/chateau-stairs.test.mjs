import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import * as T from 'three';
import {chateauStairSurface, fitChateauStairs, treadLevel} from '../../src/ground/chateauStairs.ts';

const json = path => JSON.parse(readFileSync(new URL('../../public/data/' + path, import.meta.url), 'utf8'));

test('the fitted Château stairs join at the turn and clear the surveyed house walls and eaves', () => {
 const flight = fitChateauStairs(json('hill.json').flights);
 const upper = flight.get(27358278),
  lower = flight.get(498101388);
 assert.deepEqual(upper.at(-1), lower[0]);
 const ground = chateauStairSurface(flight);
 const manifest = json('buildings-manifest.json');
 const binary = readFileSync(new URL('../../public/data/buildings.bin', import.meta.url));
 const meshes = [];
 for (const b of manifest.buildings.filter(b => /^ID_(1E977585|92D1257E|A52F4B9C|FED5AA95)/.test(b.id))) {
  for (const name of ['walls', 'roofs']) {
   const {firstVertex, vertexCount} = b.meshes[name];
   const offset = manifest.meshes[name].positions.offset + firstVertex * 12;
   const coordinates = Array.from({length: vertexCount * 3}, (_, i) => binary.readFloatLE(offset + i * 4));
   const mesh = new T.Mesh(
    new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(coordinates, 3)),
    new T.MeshBasicMaterial({side: T.DoubleSide})
   );
   mesh.name = b.id;
   meshes.push(mesh);
  }
 }
 for (const [id, rows] of flight) {
  for (let i = 0; i < rows.length - 1; i++) {
   const a = rows[i],
    b = rows[i + 1];
   const level = treadLevel(a, b);
   for (const along of [0.07, 0.25, 0.5, 0.75, 0.93]) {
    const p = a.rampart.clone().lerp(b.rampart, along),
     q = a.houses.clone().lerp(b.houses, along);
    const direction = q.clone().sub(p).setY(0).normalize();
    const width = Math.hypot(q.x - p.x, q.z - p.z);
    assert.ok(width > 1.62);
    const midpoint = p.clone().lerp(q, 0.5);
    assert.equal(ground.floor(midpoint.x, midpoint.z), level);
    const bed = ground.cut(midpoint.x, midpoint.z, level + 1);
    assert.ok(bed <= level - 0.19 && bed >= level - 0.39);
    for (const height of [0.1, 0.36, 0.77, 1.08, 1.2, 1.38, 1.44, 1.58, 1.81, 2.04, 2.27, 2.43, 2.59]) {
     const ray = new T.Raycaster(p.clone().setY(level + height), direction, 0, width);
     assert.equal(ray.intersectObjects(meshes).length, 0, `Flight ${id}, tread ${i}, height ${height}`);
    }
   }
  }
 }
});
