import * as T from 'three';
import {type Kit, type P, iron, cream, stone} from './shared/kit';
import {river} from './serrieresGrade';
import {strip} from './shared/ground';
import {usinesJoint} from '../roads/westRoads';

// Chainage increases downstream. Positive offsets point toward the lane.
type Section = {x: number; z: number; y: number; nx: number; nz: number};
function alignment(points: number[][]): Section[] {
 const normals = points.slice(1).map(([x, z], i) => new T.Vector2(points[i][1] - z, x - points[i][0]).normalize());
 return points.map(([x, z, y], i) => {
  const a = normals[i - 1] ?? normals[i],
   b = normals[i] ?? a;
  const n = a
   .clone()
   .add(b)
   .divideScalar(1 + a.dot(b));
  return {x, z, y, nx: n.x, nz: n.y};
 });
}

// Both ends of each pitched slab use the same mitres as their neighbours.
function span(k: Kit, a: Section, b: Section) {
 const length = Math.hypot(a.x - b.x, a.z - b.z);
 function point(t: number, d: number, h = 0): P {
  const mix = (u: number, v: number) => u + t * (v - u);
  return [mix(a.x + d * a.nx, b.x + d * b.nx), mix(a.y, b.y) + h, mix(a.z + d * a.nz, b.z + d * b.nz)];
 }
 function slab(d: number, w: number, top: number, depth: number, color: number, from = 0, to = 1, asphalt?: Kit) {
  const geo = new T.BoxGeometry(),
   p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
   p.setXYZ(i, ...point(p.getX(i) > 0 ? to : from, d + p.getZ(i) * w, top + (p.getY(i) - 0.5) * depth));
  }
  geo.computeVertexNormals();
  if (asphalt) asphalt.add(geo, [0, 0, 0], color, 'asphalt');
  else k.add(geo, [0, 0, 0], color);
 }
 function fence(d: number, h: number, from = 0, to = 1) {
  const count = Math.ceil((length * (to - from)) / 1.85);
  for (let i = 0; i <= count; i++)
   k.box(point(from + ((to - from) * i) / count, d, h + 0.53), [0.084, 1.1, 0.084], iron);
  for (const y of [0.46, 1.05]) k.bar(point(from, d, h + y), point(to, d, h + y), 0.044, iron, 6);
 }
 return {point, slab, fence, length};
}

// Low ripples running across the current. Flat ends keep the surface
// continuous through the two bends. Avoid the pavement material here.
function stream(k: Kit, water: ReturnType<typeof span>) {
 const rows = Math.ceil(water.length * 1.25),
  geo = new T.PlaneGeometry(1, 1, 6, rows);
 const p = geo.attributes.position,
  tint = new T.Color(),
  rgb = new Float32Array(3 * p.count);
 for (let i = 0; i < p.count; i++) {
  const offset = -p.getX(i) * 4.64,
   t = 0.5 - p.getY(i);
  const wave = Math.sin(t * rows * 2.3 + offset * 1.6) + k.random() - 0.5;
  const height = t === 0 || t === 1 ? 0 : wave * 0.033;
  p.setXYZ(i, ...water.point(t, offset, height));
  tint.setHex(0x327973).multiplyScalar((1.15 + 0.18 * wave) * (1 - 0.47 * (offset / 2.32) ** 4));
  tint.toArray(rgb, 3 * i);
 }
 geo.setAttribute('color', new T.BufferAttribute(rgb, 3));
 geo.computeVertexNormals();
 // Ground is retained on phones even when façade detail retires.
 // The aggregate shader masks out non-grey surfaces.
 k.pavement.add(geo, [0, 0, 0], 0xffffff, 'asphalt');
}

function channel(k: Kit) {
 const bed = alignment(river),
  banks = alignment(river.map(([x, z, , y]) => [x, z, y]));
 const paving = k.pavement;
 for (let i = 1; i < bed.length; i++) {
  const water = span(paving, bed[i - 1], bed[i]);
  const quay = span(paving, banks[i - 1], banks[i]);
  const rail = span(k, banks[i - 1], banks[i]);
  stream(k, water);
  for (const side of [-1, 1]) {
   quay.slab(side * 2.6, 0.66, -0.16, 4.6, 0x857865);
   quay.slab(side * 2.6, 0.86, 0.08, 0.25, 0xc6b69a);
   for (let j = 1; j <= 6; j++) rail.slab(side * 2.26, 0.064, -j * 0.53, 0.043, 0x514d42);
   // Leave a skew opening for the service deck at station 14.5.
   if (i === 3) {
    const centre = 14.42 + side * 0.79;
    rail.fence(side * 2.6, 0.08, 0, (centre - 2.15) / rail.length);
    rail.fence(side * 2.6, 0.08, (centre + 2.15) / rail.length, 1);
   } else rail.fence(side * 2.6, 0.08);
  }
  quay.slab(6.75, 7.8, 0, 5, 0x636765, 0, 1, paving);
  quay.slab(3.88, 1.94, 0.07, 0.24, 0xb6a88f);
  quay.slab(4.86, 0.19, 0.086, 0.22, cream);
  quay.slab(-5.4, 5.12, 0, 5, 0xa69782);
  for (const t of [0.17, 0.78]) {
   const [x, y, z] = quay.point(t, 4.52, 0.065);
   k.lamp(x, y, z, 3.35);
  }
 }
 // Between the lane and the façades the street carries on: SWISSIMAGE shows it
 // paved up to the walls and swissALTI3D about 10 cm higher there. Each row is a
 // share of the reach, metres from the channel and the level at the wall. The
 // two yards between the houses run out at the level of the ground.
 [
  [
   [0.4, 15.7, 18.67],
   [0.456, 15.7, 18.655],
   [0.56, 15.5, 18.72],
   [1, 14.75, 18.5]
  ],
  [
   [0, 14.75, 18.5],
   [0.2, 14.7, 18.36],
   [0.345, 14.45, 18.26],
   [0.953, 12.85, 17.87],
   [0.953, 14, 17.72],
   [1, 14, 17.68]
  ],
  [
   [0, 14, 17.68],
   [0.185, 14, 17.5],
   [0.185, 12.63, 17.55],
   [0.488, 11.5, 17.12],
   [0.488, 14, 17.05],
   [0.71, 13.6, 16.86],
   [0.725, 10.65, 16.79]
  ]
 ].forEach((rows, i) => {
  const quay = span(paving, banks[i], banks[i + 1]);
  for (let j = 1; j < rows.length; j++) {
   const [a, b] = [rows[j - 1], rows[j]];
   if (a[0] === b[0]) continue;
   const geo = new T.BoxGeometry(),
    p = geo.attributes.position;
   for (let n = 0; n < p.count; n++) {
    // The inner edge lies just under the edge of the lane.
    const [t, d, y] = p.getX(n) > 0 ? b : a,
     inner = p.getZ(n) < 0,
     [x, h, z] = quay.point(t, inner ? 10.5 : d, -0.004);
    p.setXYZ(n, x, (inner ? h : y) - (p.getY(n) > 0 ? 0 : 3), z);
   }
   geo.computeVertexNormals();
   paving.add(geo, [0, 0, 0], 0x636765, 'asphalt');
  }
 });
 // Dark recesses under the upstream apron and downstream culvert.
 for (const i of [0, 3]) {
  const {x, z, y, nx, nz} = banks[i];
  k.at([x, y, z], Math.atan2(-nz, nx), () => {
   const s = i === 0 ? 1 : -1;
   k.box([0, -2, s * 0.24], [5.24, 4.8, 0.5], 0x253333);
   k.box([0, -0.31, s * 0.31], [5.9, 0.62, 1.12], stone);
   k.box([0, 0.07, s * 0.35], [6.05, 0.16, 1.32], cream);
  });
 }
 // Continue along 158080366 beneath the high road bridge.
 const down = [
  [-1933.44, 837.43, 15],
  [-1921.47, 852.73, 13.93],
  [-1917.69, 857.32, 13.71]
 ];
 // The lane beside the channel ends 10 cm above these estimated levels. The
 // asphalt starts just under its last metre and comes down to them over 8 m.
 const lane = alignment([[-1950, 819.5, 16.39], [-1949.138, 820.433, 16.42], [-1943.711, 826.31, 15.86], ...down]);
 for (let i = 1; i < lane.length; i++) {
  const road = span(paving, lane[i - 1], lane[i]);
  road.slab(0, 7.6, 0, 5, 0x636765, 0, 1, paving);
  if (i > 1) road.slab(-3, 1.68, 0.07, 0.22, 0xb6a88f);
 }
 const wall = alignment([[-1950, 819.5, 16.39], ...down]);
 for (let i = 1; i < wall.length; i++) {
  const parapet = span(paving, wall[i - 1], wall[i]);
  parapet.slab(3.96, 0.52, 1.05, 5, 0x968571);
  parapet.slab(3.96, 0.68, 1.21, 0.18, cream);
 }
 const [x, z] = usinesJoint;
 const start = [
  [x, z, k.height(x, z) + 0.115],
  [-1987.93, 767.94, 18.92]
 ];
 const approach = (end: number[][], draw: (s: ReturnType<typeof span>) => void) => {
  const at = alignment([...start, ...end]);
  for (let i = 1; i < at.length; i++) draw(span(paving, at[i - 1], at[i]));
 };
 // The asphalt ends level with the lane beside the channel. The pavement stops
 // there, in the open, and comes down to the asphalt over its last 1.2 m.
 approach([[-1985, 773, 18.65]], s => s.slab(0, 8.5, 0, 7, 0x636765, 0, 1, paving));
 approach(
  [
   [-1985.601, 771.962, 18.705],
   [-1985, 773, 18.58]
  ],
  s => s.slab(-3.28, 1.85, 0.08, 0.28, 0xb6a88f)
 );
 approach([[-1985, 773, 18.71]], s => {
  s.slab(4.45, 0.64, 1.18, 6, 0x928574);
  s.slab(4.45, 0.8, 1.34, 0.18, cream);
 });
 // Fill the yard across the upstream covered reach.
 span(paving, banks[0], banks[1]).slab(0, 14, -0.04, 5, 0x9e9385, -0.87, 0);
}

function bridges(k: Kit) {
 // OSM 1150178131. The western approach overlaps the footway.
 const service = alignment([
  [-1958.22, 811.18, 16.97],
  [-1949.49, 797.4, 17.19]
 ]);
 const deck = span(k, service[0], service[1]);
 deck.slab(0, 4.14, 0.105, 0.48, 0x89867c, 0.2, 0.81);
 for (const s of [-1, 1]) {
  deck.slab(s * 2, 0.3, 0.22, 0.66, 0xadb1a3, 0.28, 0.71);
  deck.fence(s * 2, 0.22, 0.28, 0.71);
 }
 // Road bridge 40704995 and south footway 1541264841.
 // Match the rendered surface at the surveyed Tivoli approach.
 const east = 26.73 + 0.18;
 const [a, b] = alignment([
  [-1876.32, 826.25, east],
  [-1941.3, 854.79, 27.4]
 ]);
 const road = span(k, a, b);
 road.slab(0, 11.4, -0.05, 1.55, 0xb4aa96);
 road.slab(0, 7.5, 0, 0.18, 0x55585a, 0, 1, k.pavement);
 for (let i = 1; i < 14; i++) road.slab(0, 0.13, 0.016, 0.03, cream, i / 14 - 0.02, i / 14 + 0.02);
 for (const s of [-1, 1]) {
  road.slab(s * 4.75, 2.05, 0.14, 0.42, 0xb9b09e);
  road.slab(s * 5.66, 0.29, 0.26, 1.1, stone);
  road.fence(s * 5.66, 0.26);
 }
 for (const t of [0.07, 0.44, 0.95]) {
  road.slab(0, 10.9, -1.53, 16, 0xa99579, t - 0.023, t + 0.023);
  road.slab(0, 11, -1.45, 1.22, stone, t - 0.034, t + 0.034);
 }
 const [p, q] = alignment([
   [-1862, 819.8, 26.49],
   [-1876.32, 826.25, east]
  ]),
  approach = span(k, p, q);
 approach.slab(0, 11.4, -0.18, 16, 0xa99579);
 approach.slab(0, 7.5, -0.01, 0.2, 0x55585a, 0, 1, k.pavement);
 for (const s of [-1, 1]) approach.slab(s * 4.75, 2.05, 0.14, 0.42, 0xb9b09e);
 // West of the bridge the network draws the road, its pavements and both
 // street mouths (tivoliApproach in westRoads.ts). Only the abutment is
 // built here: a block that stays inside the rounded corners, 5.8 m along
 // on the Battieux side and 13.6 m on the Farel side, and the parapet as
 // far as the first corner.
 const [c, d] = alignment([
   [-1941.3, 854.79, 27.4],
   [-1958.09, 863.52, 27.46]
  ]),
  abutment = span(k, c, d);
 abutment.slab(0, 11.4, -0.18, 16, 0xa99579, 0, 0.3);
 abutment.slab(-0.975, 9.45, -0.18, 16, 0xa99579, 0.3, 0.71);
 abutment.slab(0, 7.5, -0.18, 16, 0xa99579, 0.71, 1);
 abutment.slab(5.66, 0.29, 0.26, 1.1, stone, 0, 0.29);
 abutment.fence(5.66, 0.26, 0, 0.29);
 // The two pavements of Rue Guillaume-Farel start in the open on the raised
 // approach, where the lane between the houses ends. Close their first
 // section with a wall across it, down into the ground. Approximate.
 for (const [x, z, s, depth] of [
  [-1945.77, 881.3, -1, 1.3],
  [-1942.46, 877.21, 1, 4]
 ])
  k.pavement.at([x, 25.65, z], Math.atan2(s * 0.777, s * 0.629), () =>
   k.pavement.box([0.56, -depth / 2, -s * 0.07], [1.12, depth, 0.16], 0x9e998f)
  );
 // Paved forecourt between Rue des Battieux and the annex of the tower,
 // on the ground that annexBed holds at street level. The aerial image
 // there shows the street itself, a few metres off the mapped one.
 strip(k, [-1968.4, 841.3], [-1959.9, 858.9], 6.4, 0x9e998f, 0.06);
}

// North side of the rail viaduct, OSM 169825402 and stair 1104427597.
export function railWalk(k: Kit) {
 const [east, west] = alignment([
  [-1956.22, 730.13, 46.65],
  [-2019.47, 771.27, 46.65]
 ]);
 const path = span(k, east, west);
 path.slab(0, 2.72, 0, 0.4, 0x938b79);
 for (const s of [-1, 1]) path.fence(s * 1.28, 0);
 for (let j = 0; j < 14; j++) {
  const t = (j + 0.5) / 14;
  k.bar(path.point(t, 1, -0.38), path.point(t, -3, -3.7), 0.15, iron);
  k.bar(path.point(t, 1, -0.38), path.point(t, -3, -0.38), 0.16, iron);
 }
 const westEnd = k.height(-2026.31, 762.12) + 0.16;
 const access = alignment([
  [-2019.47, 771.27, 46.65],
  [-2022.26, 766.44, 41.5],
  [-2026.31, 762.12, westEnd]
 ]);
 for (let i = 1; i < access.length; i++) {
  const a = access[i - 1],
   b = access[i],
   steps = span(k, a, b);
  const count = Math.ceil(Math.abs(a.y - b.y) / 0.19);
  for (let j = 0; j < count; j++) {
   const tread = steps.point((j + 0.5) / count, 0, -0.14);
   k.at(tread, Math.atan2(-a.nz, a.nx), () => k.box([0, 0, 0], [2.7, 0.29, steps.length / count + 0.05], stone));
  }
  for (const s of [-1, 1]) {
   steps.fence(s * 1.28, 0);
   steps.slab(s * 1.18, 0.2, -0.18, 0.4, iron);
  }
 }
 const [c, d] = alignment([
  [-1956.22, 730.13, 46.65],
  [-1956.14, 726.46, 46.5]
 ]);
 span(k, c, d).slab(0, 2.72, 0, 5, 0x938b79);
 const [e, f] = alignment([
  [-1956.14, 726.46, 46.5],
  [-1947.89, 722.4, k.height(-1947.89, 722.4) + 0.14]
 ]);
 span(k, e, f).slab(0, 2.72, 0, 5, 0x938b79);
}

export function valley(k: Kit) {
 channel(k);
 bridges(k);
}
