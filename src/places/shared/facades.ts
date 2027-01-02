import {
 DynamicDrawUsage,
 Frustum,
 Matrix4,
 Mesh,
 Vector3,
 type BufferAttribute,
 type Camera,
 type Material,
 type Object3D
} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Kit vertices are already in world space. Only the index list changes
// between views. Keep the original per-front bounds for the mirror, shadow
// camera and half-resolution normal pass, even after merging the vertices.
// Each pass keeps its own index list: one shared list was rewritten by every
// pass and sent to the graphics chip again on every frame, even a still one.
export function batchFacades(buildings: Object3D, groups: Object3D[]) {
 // Never widen a whole batch's indices for the next front. Keep the
 // original mesh boundaries so each front can still be culled separately.
 const finishes = new Map<Material, {meshes: Mesh[]; vertices: number}>();
 const batches: Mesh[][] = [];
 for (const group of groups)
  for (const mesh of group.children) {
   if (!(mesh instanceof Mesh) || !mesh.userData.facadeDetail) continue;
   const count = mesh.geometry.attributes.position.count;
   let page = finishes.get(mesh.material);
   if (!page || page.vertices + count >= 65535) {
    page = {meshes: [], vertices: 0};
    finishes.set(mesh.material, page);
    batches.push(page.meshes);
   }
   page.meshes.push(mesh);
   page.vertices += count;
  }
 const projection = new Matrix4(),
  frustum = new Frustum(),
  center = new Vector3();
 for (const meshes of batches) {
  if (meshes.length < 2) continue;
  const geometry = mergeGeometries(meshes.map(mesh => mesh.geometry));
  // Extended colours use float attributes and cannot join compact ones.
  if (!geometry) continue;
  // The merged order stays as the source of every pass's list.
  const index = geometry.index!.setUsage(DynamicDrawUsage);
  const lists = new Map<object, BufferAttribute>();
  // The renderer frees the list in use and the attributes: hand it every list.
  geometry.addEventListener('dispose', () => Object.assign(geometry.attributes, [...lists.values()]));
  let start = 0;
  const parts = meshes.map(mesh => {
   const group = mesh.parent!;
   group.remove(mesh);
   const source = mesh.geometry;
   if (!source.boundingSphere) source.computeBoundingSphere();
   const end = start + source.index!.count;
   const part = {
    group,
    sphere: source.boundingSphere!,
    indices: index.array.subarray(start, end),
    starts: new WeakMap<BufferAttribute, number>(),
    depth: 0
   };
   start = end;
   return part;
  });
  const batch = meshes[0];
  batch.geometry = geometry;
  batch.userData.fronts = meshes.map(mesh => mesh.name);
  // Every list stays on the graphics chip: the memory checks count them all.
  batch.userData.indexLists = lists;
  function updateFrustum(camera: Camera) {
   projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
   frustum.setFromProjectionMatrix(projection, camera.coordinateSystem, camera.reversedDepth);
  }
  function visible(part: (typeof parts)[number], camera: Camera, reach: number) {
   return (
    part.group.visible && frustum.intersectsSphere(part.sphere) && part.sphere.distanceToPoint(camera.position) <= reach
   );
  }
  batch.userData.inReach = (camera: Camera, reach: number) => {
   updateFrustum(camera);
   return parts.some(part => visible(part, camera, reach));
  };
  batch.name = 'Shared fronts ' + batch.name.split(' ').pop();
  buildings.add(batch);
  function select(camera: Camera, reach = Infinity) {
   updateFrustum(camera);
   // The normal pass looks through the view's camera with a shorter reach.
   const pass = reach < Infinity ? lists : camera;
   let list = lists.get(pass);
   if (!list) lists.set(pass, (list = index.clone()));
   geometry.index = list;
   // Match Three's opaque front-to-back order at coincident trim edges.
   for (const part of parts) {
    part.depth = visible(part, camera, reach) ? center.copy(part.sphere.center).applyMatrix4(projection).z : Infinity;
   }
   parts.sort((a, b) => a.depth - b.depth);
   let count = 0;
   for (const part of parts) {
    if (part.depth === Infinity) {
     part.starts.delete(list);
     continue;
    }
    if (part.starts.get(list) !== count) {
     list.array.set(part.indices, count);
     list.addUpdateRange(count, part.indices.length);
     list.needsUpdate = true;
     part.starts.set(list, count);
    }
    count += part.indices.length;
   }
   geometry.setDrawRange(0, count);
  }
  batch.onBeforeRender = (_renderer, _scene, camera) => select(camera, batch.userData.reach);
  batch.onBeforeShadow = (_renderer, _object, _camera, shadowCamera) => select(shadowCamera);
 }
}
