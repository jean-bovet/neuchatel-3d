import {BufferGeometry, Float32BufferAttribute} from 'three';
import {type Kit, type XY, iron} from './shared/kit';

// Origin is the official Bellevaux 52 address. Positive v points into the south yard.
export const yaw = 0.415;
const c = Math.cos(yaw),
 s = Math.sin(yaw);
function world(u: number, v: number): XY {
 return [1742 + c * u + s * v, -1180 - s * u + c * v];
}

export function mailGrounds(k: Kit) {
 // Outside the fine Bellevaux tile. Follow the actual diagonal of each
 // regional terrain cell so even narrow court lines sit on the bank.
 const t = k.g.terrain,
  dx = t.width / (t.columns - 1),
  dz = t.depth / (t.rows - 1);
 function level(u: number, v: number) {
  const [x, z] = world(u, v),
   a = (x - t.minX) / dx,
   b = (z - t.minZ) / dz;
  const i = Math.floor(a),
   j = Math.floor(b),
   p = a - i,
   q = b - j,
   n = j * t.columns + i,
   h = t.heights;
  return (
   (p + q < 1
    ? h[n] * (1 - p - q) + h[n + 1] * p + h[n + t.columns] * q
    : h[n + t.columns + 1] * (p + q - 1) + h[n + 1] * (1 - q) + h[n + t.columns] * (1 - p)) - 429
  );
 }
 const stone = 0xb8b4a9,
  tar = 0x888986,
  paint = 0xffebbd;
 function strip(
  u: number,
  v: number,
  endU: number,
  endV: number,
  width: number,
  color: number,
  lift = 0.085,
  spacing = 1.6
 ) {
  const du = endU - u,
   dv = endV - v,
   length = Math.hypot(du, dv);
  const rows = Math.ceil(length / spacing),
   cols = Math.ceil(width / spacing),
   stride = cols + 1;
  const vertices: number[] = [],
   indices: number[] = [];
  for (let i = 0; i <= rows; i++)
   for (let j = 0; j <= cols; j++) {
    const offset = ((j / cols - 0.5) * width) / length;
    const a = u + (du * i) / rows - dv * offset,
     b = v + (dv * i) / rows + du * offset;
    const [x, z] = world(a, b),
     m = i * stride + j;
    vertices.push(x, level(a, b) + lift, z);
    if (i < rows && j < cols) indices.push(m, m + 1, m + stride, m + stride, m + 1, m + stride + 1);
   }
  const g = new BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  g.computeVertexNormals();
  k.add(g, [0, 0, 0], color);
 }
 // North forecourt and the walk along the access lane to Avenue de Bellevaux.
 strip(0, -23, 0, -2.5, 15, stone);
 strip(-74, -26, -23, -26, 2.2, tar);
 strip(-23, -26, 1, -22, 2.2, tar, 0.12);
 strip(-74, -26, -89, -30, 2.2, tar, 0.11);
 for (const u of [-5.5, 5.5]) {
  strip(u, -20, u, -5, 0.34, tar, 0.12);
  for (const v of [-10, -15]) k.bench(...seat(u, v), yaw + (Math.sign(u) * Math.PI) / 2);
 }
 // Two paved play areas linked across the south elevation and around both ends.
 // The west yard crosses the crest of the wooded bank.
 strip(-47, 28, -5, 28, 20, tar, 0.09, 0.8);
 strip(-5, 23.5, 51, 23.5, 12, tar);
 strip(51, 32.75, 94, 32.75, 13.5, tar);
 strip(47, 29.5, 51, 29.5, 5, tar);
 strip(-65, 23, -47, 23, 3, stone);
 strip(-65, -25, -65, 24, 3, stone, 0.11);
 strip(94, 31, 100, 31, 3, stone);
 strip(99, 31, 99, 15, 3, stone, 0.11);
 strip(99, 15, 103, 15, 3, stone);
 // Games court, boundary lines and goals.
 strip(58, 33, 82, 33, 10, 0x738e85, 0.125);
 for (const v of [28.5, 37.5]) strip(58.5, v, 81.5, v, 0.16, paint, 0.2);
 for (const u of [58.5, 70, 81.5]) strip(u, 28.5, u, 37.5, 0.16, paint, 0.2);
 for (const u of [58.5, 81.5]) {
  const h = level(u, 33);
  k.at(worldPoint(u, 33, h), yaw, () => {
   for (const z of [-1.5, 1.5]) k.box([0, 0.9, z], [0.12, 2.6, 0.12], paint);
   k.box([0, 2.2, 0], [0.12, 0.12, 3.12], paint);
  });
 }
 for (let i = 0; i < 7; i++)
  for (let j = 0; j <= i % 2; j++) {
   const u = -17 + i * 1.25,
    v = 26 + j * 1.3 - (i % 2) * 0.65;
   strip(u, v, u + 1.1, v, 1.1, i % 2 ? 0xdb9454 : paint, 0.13);
  }
 for (const [u, v] of [
  [-40, 35],
  [-25, 35],
  [5, 28],
  [25, 28],
  [42, 28],
  [86, 38]
 ])
  k.bench(...seat(u, v), yaw + Math.PI);
 for (const [u, v] of [
  [-55, 31],
  [-43, 41],
  [-34, 40],
  [-22, 41],
  [-7, 40],
  [2, 34],
  [12, 36],
  [28, 34],
  [40, 35],
  [49, 39],
  [54, 42],
  [85, 43],
  [94, 42],
  [-70, 10],
  [-70, -7],
  [-5, -19],
  [6, -17]
 ])
  k.trees.push([...world(u, v), 1.7 + k.random() * 0.65]);
 for (const u of [-6, -4, 4, 6]) k.post(seat(u, -21), 0.09, 0.09, 1.65, iron);
 function worldPoint(u: number, v: number, y: number): [number, number, number] {
  const [x, z] = world(u, v);
  return [x, y, z];
 }
 function seat(u: number, v: number) {
  return worldPoint(u, v, level(u, v) + 0.1);
 }
}
