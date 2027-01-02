import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {cutWindowOpenings} from '../../src/buildings/windowOpenings.ts';

test('a recessed window cuts its wall across the survey triangulation and leaves the next wall solid', () => {
 const shell = new T.BufferGeometry()
  .setAttribute(
   'position',
   new T.Float32BufferAttribute([-2, -2, 0, 2, -2, 0, 2, 2, 0, -2, 2, 0, -2, -2, -2, 2, -2, -2, 2, 2, -2, -2, 2, -2], 3)
  )
  .setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
 const face = {p0: [0, 0, 0], tangent: [1, 0, 0], normal: [0, 0, 1]};
 const ring = [
  [-0.5, -1],
  [0.5, -1],
  [0.5, 0.5],
  [0, 1],
  [-0.5, 0.5]
 ].map(p => new T.Vector2(...p));
 cutWindowOpenings(shell, [{face, ring}]);
 const mesh = new T.Mesh(shell, new T.MeshBasicMaterial({side: T.DoubleSide}));
 const east = new T.Vector3(0, 0, -1);
 const facesAt = (x, y) => new T.Raycaster(new T.Vector3(x, y, 1), east).intersectObject(mesh).map(hit => hit.point.z);
 assert.deepEqual(facesAt(0, 0.3), [-2]);
 assert.deepEqual(facesAt(0.42, 0.83), [0, -2]);
 assert.deepEqual(facesAt(1.1, 0.33), [0, -2]);
});
