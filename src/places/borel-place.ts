import * as T from 'three';
import {Kit, type Place, iron, type XY} from './shared/kit';
import type {Geography} from '../data/geography';

// West to east along the shared path, then along the water line.
const path: XY[] = [
 [-326.3, 61.9],
 [-315.9, 58.9],
 [-306.7, 56.5],
 [-295.6, 54.4],
 [-286.4, 53],
 [-277.2, 51.8],
 [-256.4, 49.4],
 [-243.6, 47.8],
 [-233.6, 47],
 [-222.6, 46.9],
 [-210.7, 47.5],
 [-198.3, 49.1],
 [-185.1, 51.6],
 [-170.6, 55.7],
 [-156.3, 61],
 [-142.8, 66.9],
 [-131.4, 72.8],
 [-117.4, 80.7]
];
const edge: XY[] = [
 [-327, 68.5],
 [-314.7, 66],
 [-294.1, 62.2],
 [-265.6, 57.5],
 [-248.7, 54.5],
 [-233.2, 54.2],
 [-216.2, 54.3],
 [-196, 56.7],
 [-177.9, 61.9],
 [-156.9, 69.7],
 [-131.9, 81.8],
 [-97.8, 104.5]
];
export function along(line: XY[], x: number) {
 const i =
  x >= line[line.length - 1][0]
   ? line.length - 1
   : Math.max(
      1,
      line.findIndex(p => p[0] >= x)
     );
 const [a, b] = line[i - 1],
  [c, d] = line[i];
 return b + ((d - b) * (x - a)) / (c - a);
}
// swissALTI3D 2021 (2 m) puts the promenade at 431.0 m LN02 west of x = −150,
// rising to 431.7 m at −119. Stay 15 to 20 cm above it to clear the ground grid.
const top = (x: number) => 2.2 + 0.75 * T.MathUtils.smoothstep(x, -148, -112);
const wall = (x: number) => along(path, x) - 5.38;

// The four-metre raster smooths two terraces into a slope. Cut the lower
// terrace back under its retaining wall and keep the mapped lake cells.
export const place: Place = {draw: borel, grade: levelBorel};
function levelBorel(g: Geography) {
 g.surfaceAreaIds?.add(36771201);
 const t = g.coreTerrain;
 if (!t) return;
 for (let j = 0; j < t.rows; j++) {
  const z = t.minZ + (j * t.depth) / (t.rows - 1);
  if (z < 35 || z > 92) continue;
  for (let i = 0; i < t.columns; i++) {
   const x = t.minX + (i * t.width) / (t.columns - 1),
    index = j * t.columns + i;
   if (x < -339 || x > -105 || t.waterMask?.[index]) continue;
   const d = z - along(path, x);
   if (d < -9.4 || d > 10) continue;
   const level = top(x) - 0.24 - Math.max(0, d - 1) * 0.43;
   const taper = T.MathUtils.smoothstep(Math.max(-326 - x, x + 118), 4, 14);
   t.heights[index] = T.MathUtils.lerp(Math.min(t.heights[index], 429 + level), t.heights[index], taper);
  }
 }
}

// Baie de l'Évole. Way 36771201 bends south here, so the path cannot
// be represented as a function of eastings. Pair its centre with the
// break of slope and the submerged edge (swissALTI3D and mapped water).
function bay(k: Kit) {
 const sections = [
  [-336, 65.7, -335, 69, -334, 73],
  [-346.32, 70.36, -344, 73.6, -341, 77],
  [-351.3, 73.85, -348.7, 77.1, -345, 81],
  [-356.27, 77.91, -353.25, 81, -349, 85],
  [-360.65, 82.54, -357.1, 85, -352, 89],
  [-364.03, 86.83, -360.3, 89.2, -354, 93],
  [-367, 91.45, -363.3, 93.4, -356, 98],
  [-371.01, 99.17, -367.5, 100.6, -358, 104],
  [-373.49, 105.6, -370, 106.7, -359, 110],
  [-375.4, 112.67, -371.9, 113.5, -362, 116],
  [-376.46, 119.08, -373, 119.5, -364, 122],
  [-376.99, 127.4, -373.5, 127.5, -367, 128],
  [-376.79, 133.17, -373, 133, -368, 133],
  [-375.59, 144.94, -372, 144.5, -366, 144],
  [-375, 148, -371, 148, -365, 148]
 ];
 const rows = sections.map(([x, z, a, b, c, d], i) => {
  const h = i === sections.length - 1 ? 1.95 : 2.25;
  const point = (t: number, y: number) => [x + (a - x) * t, y, z + (b - z) * t];
  const shelf = i >= 5 && i <= 11;
  const t = shelf ? 0.29 : 0.7;
  return [
   point(-0.7, h - 0.02),
   point(0.9, h),
   point(1, h + 0.035),
   [a + (c - a) * t, shelf ? 0.94 : 0.56, b + (d - b) * t],
   [c, -0.35, d]
  ];
 });
 // Lay bands continuously round the bend. The pale gravel widens opposite
 // the seats and narrows again at the depot. Rock sizes are illustrative.
 const rock = new T.IcosahedronGeometry(1, 0);
 for (const [j, colour] of [0xa19a8d, 0xc2b8a4, 0x938673, 0xb4a691].entries()) {
  const vertices: number[] = [],
   indices: number[] = [];
  for (const [i, row] of rows.entries()) {
   vertices.push(...row[j], ...row[j + 1]);
   if (!i) continue;
   const n = 2 * i;
   indices.push(n - 2, n, n - 1, n, n + 1, n - 1);
   if (j !== 2) continue;
   for (let s = 0; s < 31; s++) {
    const u = s / 31,
     v = 0.51 + 0.41 * Math.sin(s * 8 + i);
    const p = (axis: number) => {
     const at = (r: number) => T.MathUtils.lerp(rows[r][j][axis], rows[r][j + 1][axis], v);
     return T.MathUtils.lerp(at(i - 1), at(i), u);
    };
    const r = (i < 6 || i > 11 ? 0.54 : 0.29) * (1 + 0.36 * Math.cos(s * 3 + i));
    k.add(rock, [p(0), p(1), p(2)], s % 3 ? 0x867d6f : 0xafa38e, 'solid', [r, r * 0.73, r * 1.25]);
   }
  }
  const geo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  (j === 0 ? k.pavement : k).add(geo, [0, 0, 0], colour);
 }
}

function borel(k: Kit) {
 bay(k);
 const pavement = k.pavement;
 type Section = (x: number) => XY;
 function band(a: Section, b: Section, color: number, ground = false) {
  const points: number[] = [],
   index: number[] = [];
  for (let x = -326; x <= -118; x++) {
   const [z, y] = a(x),
    [v, h] = b(x),
    i = points.length / 3;
   points.push(x, y, z, x, h, v);
   if (i) index.push(i - 2, i - 1, i, i, i - 1, i + 1);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  (ground ? pavement : k).add(geo, [0, 0, 0], color);
 }
 const section =
  (offset: number, h = 0): Section =>
  x => [along(path, x) + offset, top(x) + h];
 const coping: Section = x => [wall(x), 4.97];
 const water: Section = x => [along(edge, x) + 0.53, -0.32];
 band(x => [wall(x) - 6, 4.79], coping, 0x938876);
 band(coping, section(-5.38, -0.36), 0x94897a);
 band(section(-5.38), section(2.4), 0xb7b0a2, true);
 band(section(2.4), section(2.73, 0.04), 0xd5cbb5);
 band(section(2.73, 0.04), water, 0x9a9281);
 // Tie both ends back to the rendered ground without an abrupt open edge.
 for (const [start, direction] of [
  [-326, -1],
  [-118, 1]
 ]) {
  const profile = [
   [-11.38, 4.79],
   [-5.38, 4.97],
   [-5.38, top(start)],
   [-1, top(start)],
   [2.4, top(start)],
   [2.73, top(start) + 0.04],
   [along(edge, start) + 0.53 - along(path, start), -0.32]
  ];
  for (let j = 0; j < profile.length - 1; j++) {
   const vertices: number[] = [],
    indices: number[] = [];
   for (let i = 0; i <= 12; i++) {
    const x = start + direction * i,
     blend = T.MathUtils.smoothstep(i, 4, 14);
    for (const [v, h] of profile.slice(j, j + 2)) {
     const z = along(path, x) + v;
     vertices.push(x, Math.max(T.MathUtils.lerp(h, k.height(x, z) + 0.17, blend), k.height(x, z) + 0.135), z);
    }
    const a = i * 2;
    if (i) indices.push(a - 2, a - 1, a, a, a - 1, a + 1);
   }
   const geo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
   geo.setIndex(direction === 1 ? indices : indices.reverse());
   geo.computeVertexNormals();
   k.add(geo, [0, 0, 0], j === 0 || j === 1 || j === 5 ? 0x978f7e : 0xb7b0a2);
  }
 }
 for (let x = -326; x < -118; x++) {
  const z = along(path, x),
   next = along(path, x + 1);
  k.bar([x, 5.01, z - 5.38], [x + 1, 5.01, next - 5.38], 0.119, 0xd6c8ab, 6);
  k.bar([x, 5.92, z - 5.38], [x + 1, 5.92, next - 5.38], 0.038, iron, 6);
  k.bar([x, 5.52, z - 5.38], [x + 1, 5.52, next - 5.38], 0.023, iron, 5);
  if (x % 2 === 0) k.post([x, 5.48, z - 5.38], 0.032, 0.032, 1, iron, 6);
  if (x % 3 === 0) k.post([x, (top(x) + 4.97) / 2, z - 5.35], 0.079, 0.079, 4.97 - top(x), 0xa69d8b, 5);
 }
 const stones = [0x847c71, 0xbeb5a3, 0x696963, 0x9c998d, 0xa7a197, 0x807e72];
 const rock = new T.IcosahedronGeometry(1, 0);
 for (let x = -338; x < -106; x += 0.48) {
  const beach = x >= -196 && x <= -156;
  const z = along(path, x) + 2.73,
   w = along(edge, x) + 0.53 - z;
  for (let j = 0; j < 9; j++) {
   const t = (j + k.random()) / 9,
    r = beach ? 0.087 + k.random() * 0.118 : 0.19 + 0.27 * k.random();
   const y = Math.max(T.MathUtils.lerp(top(x) + 0.04, -0.32, t), k.height(x, z + w * t) + 0.065);
   k.at([x + 0.36 * k.random(), y, z + w * t], k.random() * Math.PI, () => {
    k.add(
     rock,
     [0, 0, 0],
     beach ? [0xab9f8b, 0xbcb5a8, 0x938977][j % 3] : stones[Math.floor(k.random() * stones.length)],
     'solid',
     [r * 1.25, r * 0.78, r]
    );
   });
  }
 }
 for (const x of [
  -307.5, -304.7, -299.8, -296.8, -277.9, -275.2, -270.3, -267.3, -248.5, -245.4, -240.6, -237.2, -218.9, -215.8,
  -210.7, -207.8, -189.5, -186.7, -181.8, -178.9, -160.9, -158.5, -153.7, -151
 ]) {
  const angle = Math.atan2(along(path, x - 1) - along(path, x + 1), 2);
  k.bench(x, top(x), along(path, x) - 4.01, angle);
 }
 for (const [x, z] of [
  [-316.9, 55.2],
  [-287.5, 49.6],
  [-257.3, 45.6],
  [-228, 43.3],
  [-198.3, 45.8],
  [-169.1, 52.6],
  [-141.9, 63.7]
 ]) {
  k.post([x, top(x) + 0.013, z], 1.32, 1.31, 0.042, 0x685647, 16);
  k.tree(x, z, 3.1, 0.47, 1);
 }
 for (const x of [-310, -281, -251, -222, -192, -162, -133]) k.lamp(x, top(x), along(path, x) - 4.75, 3.62);
}
