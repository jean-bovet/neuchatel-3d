import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {BufferGeometry, Float32BufferAttribute, Mesh, Raycaster, Vector3} from 'three';
import {saarsCut, saarsDeck, saarsFloor, saarsPass} from '../../src/roads/saarsPass.ts';

const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
const way = id => roads.find(r => r.id === id).points;
const [lake, turn] = way(363768361),
 [join, west] = way(363768363);

test('Saars connects the mapped junction and keeps both surface roads above the passage', () => {
 assert.deepEqual(join, turn);
 assert.deepEqual(way(363768362)[0], turn);
 assert.deepEqual(way(743713292)[0], west);
 assert.ok(way(363766834).some(([x, z]) => x === lake[0] && z === lake[1]));
 for (const [x, z] of [west, lake, way(363768362)[1]]) {
  let last = 2.28;
  for (let i = 0; i <= 200; i++) {
   const a = turn[0] + (i / 200) * (x - turn[0]),
    b = turn[1] + (i / 200) * (z - turn[1]);
   if (b < -767.14) break;
   const h = saarsFloor(a, last + 1.8, b);
   assert.ok(h >= last - 1e-6 && h - last < 0.11);
   if (b > -736 && b < -694 && a > 1707.11) assert.equal(saarsFloor(a, 6, b), undefined);
   last = h;
  }
  if (z < -750) assert.ok(last > 14.8);
 }
 assert.equal(saarsFloor(1732.1, 6.2, -697), undefined);
 assert.equal(saarsDeck(1732.1, -697), 6.2);
 assert.equal(saarsFloor(1728, 6.1, -726), undefined);
});

test('Saars grid openings retain the roundabout and catch merged cells', () => {
 assert.ok(saarsCut(1690, -738.57));
 assert.ok(saarsCut(1684, -735.71, 3, 1));
 assert.ok(saarsCut(1721.43, -764.29));
 assert.ok(saarsCut(1730, -695.71));
 assert.ok(!saarsCut(1730, -698.57));
 assert.ok(!saarsCut(1710, -735.71));
 assert.ok(!saarsCut(1727.14, -730));
});

test('Saars gives clear sight through both arms and backs the wall at the turn', () => {
 const points = [];
 const mesh = saarsPass({height: () => 6}, (a, b, c, d) => points.push(...a, ...b, ...c, ...a, ...c, ...d));
 const returns = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(points, 3));
 mesh.add(new Mesh(returns, mesh.material));
 const cast = (p, d, near = 0) =>
  new Raycaster(new Vector3(...p), new Vector3(...d).normalize(), near).intersectObject(mesh, true);
 for (const [x, z, dx, dz, length] of [
  [1707.2, -734.32, 19.53, -1.21, 19],
  [1726.73, -736.8, 6, 42.95, 43]
 ]) {
  for (const side of [-0.8, 0, 0.8]) {
   const a = x + (side * dz) / length,
    b = z - (side * dx) / length;
   assert.ok((cast([a, 4.08, b], [dx, 0, dz], 1)[0]?.distance ?? Infinity) > length);
  }
 }
 for (const [x, z] of [west, turn, [1731, -706], [1714, -734.8]]) {
  for (const dir of [-1, 1])
   assert.ok(Math.abs(cast([x, 4.08, z], [0, dir, 0])[0].point.y - (dir === 1 ? 4.93 : 2.28)) < 0.001);
 }
 for (const slope of [-0.5, 0, 0.5])
  for (const side of [-1, 0, 1]) assert.ok(cast([1727.65, 4.2, -735.53], [1, slope, side], 1).length);
});
