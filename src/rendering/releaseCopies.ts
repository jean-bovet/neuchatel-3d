import * as THREE from 'three';
import {lessMemory} from '../app/switches';

// Static vertex data is read once, by its upload to the graphics chip. Free
// the page's copy then. Bounds are computed first because culling and boxes
// read them later. Dynamic attributes (bus doors) keep their arrays, and so
// does anything already drawn when it is marked. A lost graphics context
// reloads the page, so nothing is uploaded twice. An empty array of the same
// type stays, so the format and count remain readable.
const marked = new WeakSet<THREE.BufferGeometry>(),
 kept = new WeakSet<object>();
// Arrays that other code reads itself (the ground heights) stay: freeing
// the attribute's reference would save nothing.
export function keepArray(array: object) {
 kept.add(array);
}
function release(this: THREE.BufferAttribute) {
 this.array = new (this.array.constructor as new (length: number) => THREE.TypedArray)(0);
}
// Same bounds as three computes, read straight from the array. The city has
// a million points here, and three makes several calls for each.
function bound(geometry: THREE.BufferGeometry) {
 const {position} = geometry.attributes,
  p = position.array;
 if (
  !(position instanceof THREE.BufferAttribute) ||
  !(p instanceof Float32Array) ||
  position.itemSize !== 3 ||
  geometry.morphAttributes.position
 ) {
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  return;
 }
 let a = Infinity,
  b = a,
  c = a,
  d = -a,
  e = d,
  f = d;
 for (let i = 0; i < p.length; i += 3) {
  const x = p[i],
   y = p[i + 1],
   z = p[i + 2];
  if (x < a) a = x;
  if (x > d) d = x;
  if (y < b) b = y;
  if (y > e) e = y;
  if (z < c) c = z;
  if (z > f) f = z;
 }
 const box = new THREE.Box3(new THREE.Vector3(a, b, c), new THREE.Vector3(d, e, f));
 geometry.boundingBox ??= box;
 if (geometry.boundingSphere) return;
 const {x, y, z} = box.getCenter(new THREE.Vector3());
 let far = 0;
 for (let i = 0; i < p.length; i += 3) far = Math.max(far, (x - p[i]) ** 2 + (y - p[i + 1]) ** 2 + (z - p[i + 2]) ** 2);
 geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), Math.sqrt(far));
}
export function releaseArraysAfterUpload(root: THREE.Object3D) {
 if (!lessMemory) return;
 root.traverse(object => {
  const geometry = (object as THREE.Mesh).geometry;
  if (!geometry?.isBufferGeometry || marked.has(geometry) || !geometry.attributes.position) return;
  marked.add(geometry);
  if (!geometry.boundingBox || !geometry.boundingSphere) bound(geometry);
  for (const attribute of [geometry.index, ...Object.values(geometry.attributes)])
   if (
    attribute instanceof THREE.BufferAttribute &&
    attribute.usage === THREE.StaticDrawUsage &&
    !kept.has(attribute.array)
   )
    attribute.onUpload(release);
 });
}

// Once uploaded, the graphics chip holds the picture: free the decoded photo
// or the canvas. Nothing redraws these textures after their first upload.
// Only the size stays, for reports.
export function releaseImageAfterUpload<T extends THREE.Texture>(texture: T) {
 if (lessMemory)
  texture.onUpdate = () => {
   const image = texture.image as {width: number; height: number; close?(): void};
   texture.image = {width: image.width, height: image.height};
   // A canvas frees its pixels at size zero, a bitmap when closed.
   if (image instanceof HTMLCanvasElement) image.width = image.height = 0;
   else image.close?.();
  };
 return texture;
}
