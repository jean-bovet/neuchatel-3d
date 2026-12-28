import {Box3, Frustum, Matrix4, Vector3, type BufferGeometry, type Mesh} from 'three';

// Terrain indices follow survey rows, and the street network's follow
// stripOrder below. Trim only complete runs at either end of the draw,
// keeping the original triangle order, normals and draw count.
// Each camera (including the lake mirror) gets its own range. Picking and
// shadow passes still see the complete geometry outside the draw callbacks.
export function trimTerrain(mesh: Mesh) {
 const geometry = mesh.geometry,
  index = geometry.index;
 const stride = 3 * 2048;
 if (!index || index.count <= stride) return;
 const xyz = geometry.attributes.position.array,
  corners = index.array;
 const boxes: Box3[] = [];
 for (let i = 0; i < corners.length; i += stride) {
  const end = Math.min(corners.length, i + stride);
  let a = Infinity,
   b = a,
   c = a,
   d = -a,
   e = d,
   f = d;
  for (let j = i; j < end; j++) {
   const k = 3 * corners[j],
    x = xyz[k],
    y = xyz[k + 1],
    z = xyz[k + 2];
   if (x < a) a = x;
   if (x > d) d = x;
   if (y < b) b = y;
   if (y > e) e = y;
   if (z < c) c = z;
   if (z > f) f = z;
  }
  boxes.push(new Box3(new Vector3(a, b, c), new Vector3(d, e, f)).expandByScalar(0.01));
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

// Streets are built way by way, all over the city. Draw them in strips from
// west to east instead, like the outer terrain, so trimTerrain can leave out
// the strips beside the view. Where two ribbons overlap, the later one must
// stay later, or a different surface would show. A triangle therefore never
// goes to a strip before that of an earlier ribbon in the same 8 m cell.
// Call this after computing normals: their rounding follows the order.
// There is room for 64 strips and a million ribbons.
export function stripOrder(geometry: BufferGeometry, strip = 250, cell = 8) {
 const xyz = geometry.attributes.position.array,
  index = geometry.index!,
  from = index.array,
  count = from.length / 3;
 let west = Infinity,
  east = -west,
  north = west,
  south = east;
 for (let i = 0; i < xyz.length; i += 3) {
  const x = xyz[i],
   z = xyz[i + 2];
  if (x < west) west = x;
  if (x > east) east = x;
  if (z < north) north = z;
  if (z > south) south = z;
 }
 const columns = Math.floor((east - west) / cell) + 1,
  cells = columns * (Math.floor((south - north) / cell) + 1);
 // For each cell, the last ribbon in it (from bit 12), the last strip used
 // by earlier ribbons (from bit 6) and the last one used by this ribbon.
 const latest = new Uint32Array(cells);
 const strips = new Uint8Array(count),
  starts = new Uint32Array(Math.floor((east - west) / strip) + 2);
 const toCell = 1 / cell,
  toStrip = 1 / strip;
 let ribbon = 0,
  top = -1;
 for (let t = 0, i = 0; t < count; t++, i += 3) {
  const a = from[i],
   b = from[i + 1],
   c = from[i + 2];
  // A ribbon ends where the next triangle shares no earlier vertex.
  if (a > top && b > top && c > top) ribbon += 4096;
  if (a > top) top = a;
  if (b > top) top = b;
  if (c > top) top = c;
  const x = xyz[3 * a],
   z = xyz[3 * a + 2],
   bx = xyz[3 * b],
   bz = xyz[3 * b + 2],
   cx = xyz[3 * c],
   cz = xyz[3 * c + 2];
  let x0 = x,
   x1 = x,
   z0 = z,
   z1 = z;
  if (bx < x0) x0 = bx;
  else if (bx > x1) x1 = bx;
  if (cx < x0) x0 = cx;
  else if (cx > x1) x1 = cx;
  if (bz < z0) z0 = bz;
  else if (bz > z1) z1 = bz;
  if (cz < z0) z0 = cz;
  else if (cz > z1) z1 = cz;
  // Offsets from the corner are positive, so | 0 rounds down.
  const left = ((x0 - west) * toCell) | 0,
   wide = (((x1 - west) * toCell) | 0) - left,
   low = (((z0 - north) * toCell) | 0) * columns + left,
   high = (((z1 - north) * toCell) | 0) * columns + left;
  let s = ((x - west) * toStrip) | 0;
  for (let row = low; row <= high; row += columns)
   for (let k = row; k <= row + wide; k++) {
    let v = latest[k];
    if (v - (v & 4095) !== ribbon) {
     const e = (v >> 6) & 63,
      l = v & 63;
     latest[k] = v = ribbon + (e > l ? e : l) * 64;
    }
    const e = (v >> 6) & 63;
    if (e > s) s = e;
   }
  for (let row = low; row <= high; row += columns)
   for (let k = row; k <= row + wide; k++) {
    const l = latest[k] & 63;
    if (s > l) latest[k] += s - l;
   }
  strips[t] = s;
  starts[s + 1]++;
 }
 for (let s = 1; s < starts.length; s++) starts[s] += starts[s - 1];
 const to = from.slice();
 for (let t = 0, i = 0; t < count; t++, i += 3) {
  const at = 3 * starts[strips[t]]++;
  to[at] = from[i];
  to[at + 1] = from[i + 1];
  to[at + 2] = from[i + 2];
 }
 index.array = to;
}
