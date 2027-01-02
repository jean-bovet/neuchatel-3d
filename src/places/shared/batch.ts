import * as T from 'three';
import {packColors, normalComponent} from '../../rendering/vertexStorage';

// Retain one template per repeated shape. Each item needs only a transform and
// a colour until it is written into the final GPU buffers for this material.
interface Piece {
 shape: T.BufferGeometry;
 matrix: T.Matrix4;
 color: number;
}
export const unitBox = new T.BoxGeometry();
const cylinders = new Map<number, T.CylinderGeometry>();
export function cylinder(sides: number) {
 let shape = cylinders.get(sides);
 if (!shape) {
  shape = new T.CylinderGeometry(1, 1, 1, sides);
  cylinders.set(sides, shape);
 }
 return shape;
}

export class Batch {
 readonly pieces: Piece[] = [];
 private vertices = 0;
 get vertexCount() {
  return this.vertices;
 }
 private indices = 0;
 add(shape: T.BufferGeometry, matrix: T.Matrix4, color: number) {
  this.vertices += shape.attributes.position.count;
  this.indices += shape.index?.count ?? shape.attributes.position.count;
  this.pieces.push({shape, matrix, color});
 }
 build() {
  if (!this.vertices) return;
  const geometry = new T.BufferGeometry();
  const position = new T.BufferAttribute(new Float32Array(this.vertices * 3), 3);
  const normals = new Int16Array(this.vertices * 3),
   tints = new Float32Array(this.vertices * 3);
  const colors = new T.BufferAttribute(tints, 3);
  const index = new T.BufferAttribute(
   this.vertices >= 65535 ? new Uint32Array(this.indices) : new Uint16Array(this.indices),
   1
  );
  const v = new T.Vector3(),
   n = new T.Matrix3(),
   rgb = new T.Color();
  let first = 0,
   next = 0;
  for (const {shape, matrix, color} of this.pieces) {
   const p = shape.getAttribute('position'),
    norm = shape.getAttribute('normal'),
    tint = shape.getAttribute('color');
   rgb.setHex(color);
   n.getNormalMatrix(matrix);
   for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(matrix);
    position.setXYZ(first + i, v.x, v.y, v.z);
    v.fromBufferAttribute(norm, i).applyNormalMatrix(n);
    const k = (first + i) * 3;
    normals[k] = normalComponent(v.x);
    normals[k + 1] = normalComponent(v.y);
    normals[k + 2] = normalComponent(v.z);
    if (tint) colors.setXYZ(first + i, tint.getX(i), tint.getY(i), tint.getZ(i));
    else colors.setXYZ(first + i, rgb.r, rgb.g, rgb.b);
   }
   const order = shape.index;
   if (order) for (let i = 0; i < order.count; i++) index.setX(next++, first + order.getX(i));
   else for (let i = 0; i < p.count; i++) index.setX(next++, first + i);
   first += p.count;
  }
  geometry.setIndex(index);
  geometry.setAttribute('position', position);
  geometry.setAttribute('normal', new T.BufferAttribute(normals, 3, true));
  const color = packColors(tints);
  geometry.setAttribute('color', new T.BufferAttribute(color, 3, color instanceof Uint16Array));
  return geometry;
 }
}
