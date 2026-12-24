import {Box3, Frustum, Matrix4, Vector3, type Mesh} from 'three';

// Terrain indices follow survey rows. Trim only complete runs at either end
// of the draw, keeping the original triangle order, normals and draw count.
// Each camera (including the lake mirror) gets its own range. Picking and
// shadow passes still see the complete geometry outside the draw callbacks.
export function trimTerrain(mesh: Mesh) {
 const geometry = mesh.geometry,
  index = geometry.index;
 const stride = 3 * 2048;
 if (!index || index.count <= stride) return;
 const xyz = geometry.attributes.position.array,
  vertex = new Vector3();
 const boxes: Box3[] = [];
 for (let i = 0; i < index.count; i += stride) {
  const box = new Box3(),
   end = Math.min(index.count, i + stride);
  for (let j = i; j < end; j++) box.expandByPoint(vertex.fromArray(xyz, 3 * index.array[j]));
  boxes.push(box.expandByScalar(0.01));
 }
 const projection = new Matrix4(),
  frustum = new Frustum();
 mesh.onBeforeRender = (_renderer, _scene, camera) => {
  projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld);
  frustum.setFromProjectionMatrix(projection, camera.coordinateSystem, camera.reversedDepth);
  let first = 0,
   last = boxes.length - 1;
  while (first <= last && !frustum.intersectsBox(boxes[first])) first++;
  while (last > first && !frustum.intersectsBox(boxes[last])) last--;
  geometry.setDrawRange(first * stride, (last - first + 1) * stride);
 };
 mesh.onAfterRender = () => geometry.setDrawRange(0, Infinity);
}
