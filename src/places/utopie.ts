import * as T from 'three';
import {type Kit, type XY, iron, cream} from './shared/kit';
import {front} from './shared/craft';
import type {Geography} from '../data/geography';

const steel = 0x39444a,
 concrete = 0xbdb9ac;
// Top of the embankment from the 0.5 m swissALTI3D grid.
const edge: XY[] = [
 [-63.6, 125],
 [-66.3, 150],
 [-69.3, 171],
 [-68.8, 180],
 [-66, 185],
 [-62, 188.6],
 [-56.5, 191.2],
 [-48, 191.6],
 [30, 186.6]
];
// The last two corners turn along the railing at the pier entrance.
const apron: XY[] = [
 [30, 186.6],
 [60, 184.6],
 [85, 182.9],
 [101, 181.9],
 [104.68, 187.55],
 [110.39, 185.68]
];
// Kerb of the north lawn, traced on the aerial image and the same grid.
const north: XY[] = [
 [-20, 132.8],
 [-22.5, 135.2],
 [-25.5, 138.3],
 [-28.4, 141.2],
 [-30, 139.6],
 [-32.5, 138.1],
 [-36, 136.6],
 [-39.5, 135.1],
 [-44, 134.1],
 [-49.5, 133.1],
 [-55.6, 132.7],
 [-55.8, 126],
 [-56.3, 123.3]
];
const beds: XY[][] = [
 [
  [-39.3, 178.5],
  [-39.4, 179.3],
  [-40.0, 179.3],
  [-40.9, 179.8],
  [-41.2, 180.9],
  [-40.9, 182.0],
  [-40.0, 182.5],
  [-39.0, 182.5],
  [-38.9, 183.0],
  [-14.8, 181.3],
  [-14.9, 180.5],
  [-14.0, 180.4],
  [-13.3, 179.7],
  [-13.1, 178.9],
  [-14.1, 177.4],
  [-15.3, 177.4],
  [-15.3, 176.7],
  [-39.3, 178.5]
 ],
 [
  [-24.9, 150.8],
  [-23.7, 150.8],
  [-20.3, 155.3],
  [-17.5, 160.9],
  [-15.6, 166.1],
  [-14.7, 171.9],
  [-15.3, 172.1],
  [-15.5, 172.8],
  [-39.8, 174.7],
  [-40.0, 174.3],
  [-40.9, 173.9],
  [-41.2, 171.9],
  [-42.1, 170.1],
  [-41.7, 169.2],
  [-41.8, 168.4],
  [-24.9, 150.8]
 ],
 [
  [-50.3, 163.8],
  [-47.7, 164.7],
  [-47.1, 164.2],
  [-46.0, 164.4],
  [-29.1, 146.8],
  [-29.1, 145.6],
  [-34.2, 142.1],
  [-40.1, 139.4],
  [-46.7, 137.7],
  [-47.0, 138.3],
  [-47.8, 138.5],
  [-50.9, 162.7],
  [-50.3, 163.8]
 ],
 [
  [-55.4, 137.5],
  [-56.2, 137.5],
  [-59.5, 161.2],
  [-58.8, 161.3],
  [-58.8, 162.5],
  [-58.5, 163.0],
  [-57.8, 163.5],
  [-56.8, 163.6],
  [-56.1, 163.3],
  [-55.7, 161.9],
  [-54.8, 162.0],
  [-51.7, 138.0],
  [-52.3, 137.9],
  [-52.3, 136.7],
  [-53.5, 135.7],
  [-55.1, 136.3],
  [-55.4, 137.5]
 ],
 [
  [-52.9, 167.8],
  [-50.2, 168.3],
  [-47.6, 169.9],
  [-46.6, 170.9],
  [-45.3, 173.6],
  [-45.0, 177.0],
  [-46.3, 180.2],
  [-48.5, 182.4],
  [-51.2, 183.6],
  [-54.3, 183.8],
  [-57.4, 182.7],
  [-59.7, 180.6],
  [-61.0, 177.5],
  [-61.0, 174.2],
  [-59.9, 171.4],
  [-57.6, 169.0],
  [-54.5, 167.8],
  [-52.9, 167.8]
 ],
 [
  [-19.2, 149.5],
  [-11.9, 142.2],
  [-10.7, 141.7],
  [-8.4, 141.5],
  [-2.6, 142.3],
  [-7.2, 177.1],
  [-4.0, 177.5],
  [-4.2, 180.4],
  [-9.7, 180.8],
  [-10.5, 171.2],
  [-11.7, 164.6],
  [-14.3, 157.5],
  [-19.2, 149.5]
 ]
];

// Keep the shoreline mask and blend the back of the embankment into the paths.
export function gradeEsplanade(g: Geography) {
 const t = g.coreTerrain!;
 for (let i = 0; i < t.heights.length; i++) {
  const x = t.minX + ((i % t.columns) * t.width) / (t.columns - 1);
  const z = t.minZ + (Math.floor(i / t.columns) * t.depth) / (t.rows - 1);
  if (x < -83 || x > 117 || z < 120 || z > 207 || t.waterMask?.[i]) continue;
  const inside = Math.min((x + 74) / 6, (116 - x) / 7, (z - 166) / 9, (198 - 0.055 * x - z) / 5);
  if (inside > 0) t.heights[i] = T.MathUtils.lerp(t.heights[i], 433.97, Math.min(1, inside));
  // The lawns rise up to 0.4 m above the paths, and the north one into a
  // mound. Hold the ground under the paving, the drawn lawns and the first
  // metres of the north lawn, so that none of it comes through.
  if (x > -67 && x < -1 && z > (x < -53 ? 124 : 128) && z < 176) t.heights[i] = Math.min(t.heights[i], 433.97);
  if (x >= 30 && z > 184 - (x - 30) * 0.067)
   t.heights[i] = Math.min(t.heights[i], 433.96 - (z - 184 + (x - 30) * 0.067) * 0.3);
  for (let j = 1; j < edge.length; j++) {
   const [a, b] = edge[j - 1],
    [c, d] = edge[j],
    L = Math.hypot(c - a, d - b);
   const along = ((x - a) * (c - a) + (z - b) * (d - b)) / L;
   const out = ((z - b) * (c - a) - (x - a) * (d - b)) / L;
   if (out > 0 && out < 12 && along >= -2 && along <= L + 2) t.heights[i] = Math.min(t.heights[i], 433.3 - out * 0.71);
  }
 }
 for (const id of [40703845, 1188051651, 1188051652, 35681667, 39442824, 56129664, 334759487, 1471939399])
  g.surfaceAreaIds?.add(id);
}

// Utopie: the cantilever projects beyond a short stone pier. Local +Z is lakeward.
export function utopie(k: Kit) {
 k.at([112.2, 0, 186.4], Math.atan2(14.2, 43.3), () => {
  k.box([0, 1.96, 7.47], [2.96, 5.27, 17.18], 0x827e72);
  for (const d of [-1, 1]) {
   k.box([d * 1.09, 4.83, 7.58], [0.79, 0.73, 15.52], concrete);
   for (let i = 0; i < 16; i++) k.box([d * 1.09, 5.211, i + 0.32], [0.81, 0.066, 0.957], cream);
  }
  // Descend from the esplanade into the cut in the old mole.
  for (let i = 0; i < 47; i++)
   k.box([0, 4.628 + Math.max(0, 6 - i) * 0.081, i * 0.283], [1.43, 0.137, 0.274], 0x8f8779);
  for (let i = 0; i < 7; i++) k.box([0, 4.77 + i * 0.17, 13.37 + i * 0.323], [1.405, 0.19, 0.33], concrete);
  const start = 15.46,
   length = 30,
   end = start + length;
  k.box([0, 5.61, (start + end) / 2], [2.98, 0.53, length], steel);
  // The deck balances on a transverse bearing at the tip, leaving daylight
  // over the stonework on both sides of the pivot.
  const pivot = start + length / 2;
  k.box([0, 1.92, 23.36], [2.61, 5.12, 14.8], 0x706c64);
  for (let j = 0; j < 8; j++) {
   const n = j % 2 ? 11 : 12,
    w = 14.8 / n;
   for (let i = 0; i < n; i++)
    k.box(
     [0, 0.24 + j * 0.552, 15.96 + (i + 0.5) * w],
     [2.66, 0.533, w - 0.023],
     j < 2 ? 0x64665c : (i + 2 * j) % 3 ? 0x978f81 : 0xaaa28e
    );
  }
  k.box([0, 4.58, 23.36], [2.89, 0.29, 14.83], concrete);
  k.box([0, 4.87, pivot], [2.73, 0.31, 0.6], iron);
  k.bar([-1.49, 5.18, pivot], [1.49, 5.18, pivot], 0.202, 0x815c42, 12);
  for (let i = 0; i < 166; i++)
   k.box(
    [0, 5.912, start + ((i + 0.5) * length) / 166],
    [2.82, 0.108, length / 166 - 0.011],
    k.random() > 0.5 ? 0xb2997b : 0xaa9075
   );
  for (const d of [-1, 1]) {
   for (const h of [5.98, 7.14]) k.box([d * 1.443, h, (start + end) / 2], [0.084, 0.091, length + 0.12], steel);
   for (let i = 0; i <= 200; i++) k.box([d * 1.443, 6.56, start + (i * length) / 200], [0.038, 1.18, 0.024], iron);
   // Short returns beside the head of the stairs.
   k.bar([d * 0.73, 7.14, start], [d * 1.443, 7.14, start], 0.036, steel);
   for (let j = 0; j < 5; j++) k.box([d * (0.73 + j * 0.143), 6.56, start], [0.028, 1.18, 0.034], steel);
   k.box([d * 1.34, 5.431, 35.93], [0.144, 0.24, 19.26], steel);
   k.bar([d * 1.39, 5.58, 16.2], [d * 2.61, 5.58, 16.2], 0.099, steel);
   for (const u of [-0.55, 0.55]) k.bar([d * 2.61, 5.58, 16.2], [d * 2.84, 4.76, 16.2 + u], 0.039, iron);
   k.add(new T.BoxGeometry(1.24, 1.86, 1.76).rotateZ(d * 0.29), [d * 2.84, 3.82, 16.2], 0x767566);
   for (const u of [-0.57, 0.57])
    k.add(new T.BoxGeometry(1.32, 1.91, 0.113).rotateZ(d * 0.29), [d * 2.84, 3.82, 16.2 + u], steel);
  }
  for (let i = 0; i <= 16; i++) k.post([(i - 8) * 0.18, 6.56, end], 0.018, 0.018, 1.18, iron, 6);
  k.box([0, 7.14, end], [2.99, 0.095, 0.09], steel);
  k.box([0, 5.98, end], [2.99, 0.09, 0.09], steel);
  for (let j = 0; j < 8; j++) k.box([0, 6.192, 39.77 + 0.18 * j], [0.45, 0.476, 0.153], 0x67513d);
  // Lookout parapet and orientation table. Keep the central passage open.
  k.box([-4.5, 2.29, -2.41], [6, 5.62, 3.07], 0x88857b);
  k.box([-4.5, 5.14, -2.41], [6, 0.1, 3.07], concrete);
  k.box([2.04, 4.68, 1.58], [1.2, 0.64, 4.96], 0x908d83);
  for (const d of [-1, 1]) {
   const span = d < 0 ? 6 : 1.2;
   k.box([d * (1.5 + span / 2), 5.16, -1.25], [span, 0.18, 0.62], concrete);
   k.box([d * (1.5 + span / 2), 6.29, -1.25], [span, 0.054, 0.055], iron);
   for (let i = 0; i <= span / 0.3; i++) {
    const x = d * (1.5 + i * 0.3);
    k.box([x, 5.77, -1.25], [0.026, 1.05, 0.026], iron);
    if (i < span / 0.3)
     for (const s of [-1, 1])
      for (const side of [0, 0.3])
       k.bar([x + d * side, 5.77, -1.25], [x + d * 0.15, 5.77 + s * 0.16, -1.25], 0.014, iron, 4);
   }
  }
  k.box([-3.58, 5.31, -2.19], [2.1, 0.28, 1.05], concrete);
  for (const x of [-4, -3.16]) k.post([x, 5.81, -2.19], 0.21, 0.18, 0.75, concrete);
  k.box([-3.58, 6.24, -2.19], [1.87, 0.14, 0.86], cream);
  k.box([-3.58, 6.33, -2.19], [1.91, 0.05, 0.89], steel);
 });
}

function lawn(k: Kit, points: XY[], height: number, colour: number) {
 const shape = new T.ShapeGeometry(new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z))));
 shape.rotateX(-Math.PI / 2);
 k.pavement.add(shape, [0, height, 0], colour);
}
// Flat stone kerb, about 0.45 m wide in photographs.
function kerb(k: Kit, points: XY[]) {
 for (let i = 1; i < points.length; i++)
  front(k, points[i - 1], points[i], L => k.box([L / 2, 5.23, 0], [L + 0.3, 0.13, 0.46], 0xc9c6bb));
}
function within(p: XY[], x: number, z: number) {
 let hit = false;
 for (let i = 0, j = p.length - 1; i < p.length; j = i++)
  if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0])
   hit = !hit;
 return hit;
}
function bank(k: Kit, a: XY, b: XY) {
 front(k, a, b, L => {
  k.box([L / 2, 2.14, 0], [L + 0.08, 5.46, 1.21], 0x797971);
  k.box([L / 2, 5.03, 0], [L + 0.13, 0.289, 1.44], concrete);
  for (let i = 0; i < L; i += 1.39)
   for (let j = 0; j < 6; j++) {
    const stone = new T.DodecahedronGeometry(0.8 + k.random() * 0.53)
     .scale(1, 0.72, 1.23)
     .rotateY(k.random() * 3)
     .rotateX(k.random() * 0.38);
    k.add(
     stone,
     [i + k.random() * 0.66, 3.67 - j * 0.712 + k.random() * 0.37, j * 1.38 + 1],
     k.random() > 0.5 ? 0x867c6a : 0x9c9484
    );
   }
 });
}
// Surveyed toe of the paving, then a shelf of pale gravel down to the water.
// Course spacing and the buried part of the beach are estimates.
function beach(k: Kit) {
 const toe: XY[] = [
  [30, 197],
  [60, 195.6],
  [85, 193.6],
  [101, 191.9],
  [106, 191.5],
  [112.4, 191.5]
 ];
 const shore: XY[] = [
  [30, 203],
  [60, 201],
  [85, 198],
  [101, 201],
  [108, 202],
  [115.9, 202]
 ];
 const strip = (a: XY[], b: XY[], high: number, low: number, colour: number) => {
  const vertices: number[] = [],
   indices: number[] = [];
  for (let i = 0; i < a.length; i++) {
   vertices.push(a[i][0], high, a[i][1], b[i][0], low, b[i][1]);
   const j = i * 2;
   if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
  }
  const geo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  k.add(geo, [0, 0, 0], colour);
 };
 const row = (t: number): XY[] =>
  apron.map(([x, z], i) => [T.MathUtils.lerp(x, toe[i][0], t), T.MathUtils.lerp(z, toe[i][1], t)]);
 for (let i = 0; i < 22; i++) {
  const y = 5.18 - i * 0.13;
  strip(row(i / 22), row((i + 0.92) / 22), y, y - 0.12, [0x908b81, 0x928e85, 0x89867e][i % 3]);
  strip(row((i + 0.92) / 22), row((i + 1) / 22), y - 0.12, y - 0.13, 0x746f67);
 }
 strip(toe, toe, 2.32, 1.12, 0x827d72);
 strip(toe, shore, 1.12, -0.16, 0xb3a58b);
 // The riprap continues below the paving, thinning out before the beach.
 const rock = new T.IcosahedronGeometry(1, 0);
 for (let i = 0; i < 100; i++) {
  const t = i / 100,
   x = 30 + 61 * t,
   z = 197 - 3.7 * t;
  for (let j = 0; j < 3; j++) {
   const r = (0.54 + 0.23 * Math.sin(i * 17 + j)) * Math.min(1, (1 - t) * 9);
   k.add(
    rock,
    [x + j * 0.13, 1.66 - j * 0.56, z + 0.36 + j * 1.22 + 0.31 * Math.cos(i + j)],
    (i + j) % 3 ? 0x80796a : 0x978e7e,
    'solid',
    [r, r, r * 1.6]
   );
  }
 }
}

export function esplanade(k: Kit) {
 // Step around the top of the Place Pury lake incline.
 const top: XY[] = [
  [108, 175],
  [0, 175],
  [1, 131],
  [-9.39, 133.04],
  [-16.25, 140.09],
  [-18.75, 137.7],
  [-18, 135]
 ];
 lawn(k, [...edge, ...apron.slice(1), [113.25, 184.74], ...top, ...north], 5.18, 0xb8b2a6);
 beach(k);
 kerb(k, north);
 for (let i = 1; i < edge.length; i++) bank(k, edge[i], edge[i - 1]);
 // Fill the wedges where successive stretches of riprap change direction.
 for (let i = 1; i < edge.length - 1; i++) {
  const [x, z] = edge[i],
   [a, b] = edge[i - 1],
   [c, d] = edge[i + 1];
  const from = Math.atan2(z - b, x - a),
   to = Math.atan2(d - z, c - x);
  for (let n = 1; n <= 8; n++) {
   const count = Math.ceil(Math.abs(to - from) * n) + 1;
   for (let j = 0; j <= count; j++) {
    const t = from + ((to - from) * j) / count;
    k.add(
     new T.DodecahedronGeometry(1.09).rotateY(t + j),
     [x - n * Math.sin(t), 4.13 - n * 0.486, z + n * Math.cos(t)],
     j % 2 ? 0x998e7b : 0x867c6a
    );
   }
  }
 }
 for (const poly of beds) {
  lawn(k, poly, 5.243, 0x6b894a);
  kerb(k, poly);
 }
 // Flower bands in arcs with taller plants, placed by eye from the aerial
 // image and photographs: centre, radius and the lawn that holds each.
 for (const [x, z, r, bed] of [
  [-53, 175.7, 5.4, 4],
  [-30.8, 167.5, 8.6, 1],
  [-30.8, 167.5, 12.6, 0],
  [-46.3, 153.3, 9.6, 2],
  [-46.3, 153.3, 13, 3]
 ]) {
  const n = Math.round(r * 14);
  for (let j = 0; j < n; j++) {
   const a = (j / n) * Math.PI * 2,
    d = r + (j % 2 ? 0.22 : -0.22),
    p = x + Math.sin(a) * d,
    q = z + Math.cos(a) * d;
   if (![0, 1, 2, 3, 4].every(s => within(beds[bed], p + (s % 2) * (s - 2), q + ((s + 1) % 2) * (s - 2) * 0.5)))
    continue;
   k.add(new T.IcosahedronGeometry(0.38).scale(1, 0.7, 1), [p, 5.4, q], j % 3 ? 0xd9463a : 0xdd6a9c, 'leaves');
   if (j % 6 === 0) k.post([p, 5.85, q], 0.16, 0.03, 1.1, 0x5f8f45, 5, 'leaves');
  }
 }
 // Flowerbeds at the centroids visible in the aerial image.
 for (const [x, z, r] of [
  [-52.8, 175.7, 1.9],
  [-46.4, 153.1, 2.34],
  [-34.6, 146.2, 2.26],
  [-34.2, 165.5, 2.41],
  [-27.4, 170.7, 2.07],
  [-22.8, 157.1, 2.39]
 ]) {
  k.post([x, 5.28, z], r, r, 0.131, 0x894f3a, 24);
  for (let j = 1; j <= 62; j++) {
   const a = j * 2.4,
    d = r * 0.94 * Math.sqrt(j / 62);
   k.add(
    new T.IcosahedronGeometry(0.295).scale(1, 0.83, 1),
    [x + Math.sin(a) * d, 5.392, z + Math.cos(a) * d],
    j % 3 ? 0xd95743 : 0xefac60,
    'leaves'
   );
  }
 }
 // Column of stacked stone courses. Height and section estimated from photographs.
 for (let i = 0; i < 20; i++)
  k.box(
   [-53 + Math.sin(i * 2.3) * 0.03, 5.43 + i * 0.37, 175.7],
   [i > 17 ? 0.3 : 0.6, 0.36, 0.5],
   i % 3 ? 0x7c8479 : 0x6f776d
  );
 for (let i = 0; i < 12; i++) {
  const x = 1 + i * 8.26,
   z = 181 - i * 0.437;
  k.bench(x, 5.2, z, 0.054);
  if (i % 2 === 0) k.lamp(x + 2.73, 5.18, z - 1.26, 4.04);
 }
 // Seats between the planters, inferred from the aerial image.
 for (let i = 0; i < 4; i++) {
  k.bench(-46.2 + i * 8.67, 5.2, 188.3 - i * 0.67, 0.077);
  k.bench(-61.5 - i * 1.3, 5.2, 140.4 + i * 9.43, -1.708);
 }
 for (let i = 0; i < 9; i++) k.tree(4 + i * 10.3, 179.6 - i * 0.57, i < 5 ? 2.35 : 3.18, 0.73);
 for (const [x, z] of [
  [-63, 180],
  [-50, 185],
  [-25, 184],
  [-13, 183],
  [-14, 158],
  [-52, 133]
 ])
  k.lamp(x, 5.18, z, 3.76);
}
