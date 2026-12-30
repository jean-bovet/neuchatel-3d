import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {seasonAppearance, setSeason, turnSeason} from '../../src/ground/season.ts';

function wood() {
 const group = new T.Group();
 for (const [name, count] of [
  ['Deciduous trees', 137],
  ['Vine foliage', 40]
 ]) {
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), count);
  mesh.name = name;
  for (let i = 0; i < count; i++) {
   mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(i * 3.7, 5, i * 1.9));
   mesh.setColorAt(i, new T.Color(0.2, 0.3 + (i % 7) * 0.05, 0.1));
  }
  group.add(mesh);
 }
 return group;
}
const colours = group => group.children.map(mesh => [...mesh.instanceColor.array]);

test('a season that turns little by little ends like one set at once', () => {
 for (const [from, to] of [
  ['2026-04-24', '2026-07-04'],
  ['2026-07-04', '2026-10-23'],
  ['2026-10-23', '2026-01-15'],
  ['2026-01-15', '2026-06-21']
 ]) {
  const slow = wood(),
   quick = wood();
  for (const group of [slow, quick]) setSeason(group, from);
  const step = turnSeason(slow, from, to);
  let steps = 0;
  while (!step(Math.min(1, steps / 30))) assert.ok(++steps < 60, 'it ends');
  assert.ok(steps >= 30);
  const look = seasonAppearance.value.toArray();
  setSeason(quick, to);
  assert.deepEqual(look, seasonAppearance.value.toArray());
  assert.deepEqual(colours(slow), colours(quick));
  slow.children.forEach((mesh, i) => {
   assert.equal(mesh.visible, quick.children[i].visible);
  });
 }
});
