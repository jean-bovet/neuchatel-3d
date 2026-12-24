import {BufferAttribute, type BufferGeometry} from 'three';

// Convert only final, static attributes. Positions, procedural wall normals
// and editable survey colours stay in their original formats.
export function packColors<T extends Float32Array>(values: T) {
 const packed = new Uint16Array(values.length);
 for (let i = 0; i < values.length; i++) {
  const v = values[i];
  // Some highlights exceed white. Preserve the entire attribute in that case.
  if (!(v >= 0 && v <= 1)) return values;
  packed[i] = Math.round(v * 65535);
 }
 return packed;
}

// Keep the same Float32 rounding boundary for generated and baked normals.
export function normalComponent(v: number) {
 return Math.round(Math.fround(v) * 32767);
}

export function packNormals(values: Float32Array) {
 const packed = new Int16Array(values.length);
 for (let i = 0; i < values.length; i++) packed[i] = normalComponent(values[i]);
 return packed;
}

// Same arithmetic and rounding as computeVertexNormals on indexed shapes,
// without an accessor call for each of a million corners.
export function floatNormals(geo: BufferGeometry) {
 const p = geo.attributes.position.array,
  index = geo.index!.array;
 const n = new Float32Array(p.length);
 for (let i = 0; i < index.length; i += 3) {
  const a = 3 * index[i],
   b = 3 * index[i + 1],
   c = 3 * index[i + 2];
  const x = p[b],
   y = p[b + 1],
   z = p[b + 2];
  const cx = p[c] - x,
   cy = p[c + 1] - y,
   cz = p[c + 2] - z,
   ax = p[a] - x,
   ay = p[a + 1] - y,
   az = p[a + 2] - z;
  for (let j = i; j < i + 3; j++) {
   const k = 3 * index[j];
   n[k] += cy * az - cz * ay;
   n[k + 1] += cz * ax - cx * az;
   n[k + 2] += cx * ay - cy * ax;
  }
 }
 for (let i = 0; i < n.length; i += 3) {
  const scale = 1 / (Math.sqrt(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2]) || 1);
  for (let j = i; j < i + 3; j++) n[j] *= scale;
 }
 geo.setAttribute('normal', new BufferAttribute(n, 3));
 return n;
}

export function smoothNormals(geo: BufferGeometry) {
 geo.setAttribute('normal', new BufferAttribute(packNormals(floatNormals(geo)), 3, true));
}
