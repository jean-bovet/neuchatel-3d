import * as T from 'three';
import {type Kit, type Place, type XY, cream, stone, iron} from './shared/kit';
import {front, sash, basin} from './shared/craft';
import {fountainWater} from './shared/fountain';
import {strip, walk} from './shared/ground';
import type {Geography} from '../data/geography';

const gardenYaw = Math.atan2(0.636, 0.772);
export const place: Place = {draw: dupeyrou, grade: levelDuPeyrou, limestone: true, live: true};
function levelDuPeyrou(g: Geography) {
 for (const id of [221351941, 221351942, 47800796, 1036979086]) g.surfaceAreaIds?.add(id);
 const t = g.coreTerrain;
 if (!t) return;
 for (let j = 0; j < t.rows; j++) {
  const z = t.minZ + (j * t.depth) / (t.rows - 1);
  if (z < -408 || z > -351) continue;
  for (let i = 0; i < t.columns; i++) {
   const x = t.minX + (i * t.width) / (t.columns - 1),
    index = j * t.columns + i;
   const u = Math.abs(0.772 * (x - 382) - 0.636 * (z + 383)),
    v = 0.636 * (x - 382) + 0.772 * (z + 383);
   if (u < 12 || u > 27 || v < -4 || v > 8 || t.waterMask?.[index]) continue;
   t.heights[index] = Math.min(t.heights[index], 429 + 9.55);
  }
 }
}

function gardenSteps(k: Kit) {
 k.at([382, 0, -383], gardenYaw, () => {
  for (const side of [-1, 1]) {
   const block = (u: number, v: number, y: number, w: number, d: number, h: number, c: number) =>
    k.box([side * u, y - h / 2, v], [w, h, d], c);
   block(21.9, -4.1, 14.28, 14.4, 8, 5.6, 0xb09b79);
   block(21.9, -4.1, 14.37, 14.4, 8.1, 0.1, 0xd4c8ad);
   for (let row = 0; row < 12; row++)
    for (let i = 0; i < 11; i++) {
     block(
      15.3 + i * 1.21 + (row % 2) * 0.6,
      -0.08,
      9.92 + row * 0.39,
      1.195,
      0.16,
      0.377,
      [0xc6b08a, 0xcbb891, 0xd1bd97, 0xc3ad89][(row * 11 + i * 3) % 4]
     );
    }
   block(21.9, 0, 14.44, 14.4, 0.56, 0.24, cream);
   for (let i = 0; i <= 56; i++) {
    const u = 15 + i * 0.24;
    if (i % 14 === 0) {
     block(u, 0, 15.36, 0.49, 0.49, 5.9, stone);
     block(u, 0, 15.49, 0.65, 0.65, 0.14, cream);
    } else block(u, 0, 15.3, 0.034, 0.034, 0.87, iron);
   }
   for (const h of [14.58, 15.26, 15.35]) block(21.72, 0, h, 13.5, 0.083, 0.063, iron);
   // Two flights with a square landing at the change in direction.
   block(26, 1.54, 11.81, 2, 2, 3.2, stone);
   block(26, 1.54, 11.91, 2, 2, 0.12, cream);
   for (let flight = 0; flight < 2; flight++)
    for (let i = 0; i < 13; i++) {
     const u = flight ? 26 : 21.25 + i * 0.3,
      v = flight ? 2.69 + i * 0.3 : 1.54;
     const h = flight ? 11.91 + (i + 1) * 0.09 : 9.87 + ((i + 1) * 2.04) / 13;
     block(u, v, h - 0.08, flight ? 2 : 0.3, flight ? 0.3 : 2, h - 9.1, stone);
     block(u, v, h, flight ? 2.04 : 0.33, flight ? 0.33 : 2.04, 0.09, cream);
     for (const s of [-1, 1]) {
      const x = side * (u + (flight ? s * 0.91 : 0)),
       z = v + (flight ? 0 : s * 0.91);
      block(side * x, z, h + 0.86, 0.043, 0.043, 0.9, iron);
      const rise = flight ? 0.045 : 0.0785;
      k.bar(
       [x - (flight ? 0 : side * 0.15), h + 0.86 - rise, z - (flight ? 0.15 : 0)],
       [x + (flight ? 0 : side * 0.15), h + 0.86 + rise, z + (flight ? 0.15 : 0)],
       0.045,
       iron
      );
     }
    }
   block(28.2, 4, 13.08, 2.4, 8, 4.6, stone);
   block(26, 7.22, 13.08, 2, 1.56, 4.6, stone);
   block(28.2, 4, 13.1, 2.44, 8, 0.1, 0xd4c8ad);
   block(27.1, 3.26, 13.25, 0.41, 6.52, 0.21, cream);
   block(27.1, 3.26, 14.06, 0.08, 6.52, 0.07, iron);
   for (let i = 0; i < 26; i++) block(27.1, 0.16 + i * 0.25, 14.05, 0.04, 0.04, 0.82, iron);
   for (let i = 0; i < 19; i++) {
    const v = 8.16 + i * 0.32,
     h = 13.08 - i * 0.166;
    block(27.2, v, h, 4.4, 0.32, h - 8.67, stone);
    block(27.2, v, h + 0.04, 4.46, 0.34, 0.08, cream);
    block(25.1, v, h + 0.91, 0.06, 0.06, 0.91, iron);
    k.bar([side * 25.1, h + 0.99, v - 0.16], [side * 25.1, h + 0.824, v + 0.16], 0.045, iron);
   }
   block(17.96, 0.57, 10.29, 5.44, 1.1, 1.1, stone);
   block(17.96, 0.57, 10.39, 5.55, 1.21, 0.12, cream);
   for (let i = 0; i < 7; i++) k.post([side * (15.7 + i * 0.75), 10.89, 0.55], 0.46, 0.33, 1, 0x435d32, 9, 'leaves');
  }
 });
}

// Generalised OSM garden ways 1151956541–48. Last vertex closes each bed.
const beds: XY[][] = [
 [
  [379.7, -349.8],
  [388.9, -357.3],
  [390.7, -357.5],
  [393.2, -356.2],
  [393.7, -354.7],
  [392.2, -339.2],
  [391.7, -338.3],
  [389.4, -337.9],
  [379.7, -349.8]
 ],
 [
  [385.5, -365.3],
  [370.9, -366.8],
  [367.8, -364.3],
  [377.2, -352.8],
  [386.8, -361.1],
  [386.5, -364.5],
  [385.5, -365.3]
 ],
 [
  [384.4, -376.9],
  [388.5, -371.5],
  [388.5, -370.6],
  [387.3, -368.5],
  [385.9, -367.9],
  [375.0, -369.3],
  [375.0, -370.1],
  [383.5, -377.1],
  [384.4, -376.9]
 ],
 [
  [387.1, -380.1],
  [396.3, -387.6],
  [397.0, -387.3],
  [396.2, -376.9],
  [395.5, -375.4],
  [392.2, -374.6],
  [387.1, -380.1]
 ],
 [
  [400.1, -390.6],
  [403.2, -393.2],
  [412.5, -381.8],
  [403.0, -374.2],
  [399.5, -375.1],
  [398.7, -376.5],
  [400.1, -390.6]
 ],
 [
  [414.9, -378.7],
  [424.4, -367.1],
  [424.6, -366.2],
  [423.8, -365.0],
  [422.9, -364.7],
  [407.2, -366.2],
  [405.9, -367.2],
  [405.5, -369.8],
  [406.2, -371.4],
  [414.9, -378.7]
 ],
 [
  [405.2, -362.9],
  [407.1, -363.6],
  [422.6, -362.2],
  [423.4, -361.9],
  [424.2, -360.4],
  [423.6, -359.2],
  [418.4, -355.0],
  [413.8, -354.1],
  [409.9, -352.7],
  [404.4, -359.2],
  [404.1, -361.2],
  [405.2, -362.9]
 ],
 [
  [396.4, -355.3],
  [396.8, -356.4],
  [398.2, -357.1],
  [401.1, -356.5],
  [406.5, -349.9],
  [404.2, -346.2],
  [402.8, -342.2],
  [396.8, -337.4],
  [395.5, -337.9],
  [394.9, -339.3],
  [396.4, -355.3]
 ]
];
function garden(k: Kit) {
 gardenSteps(k);
 const gravel = 0xd8cbb4;
 strip(k, [383, -381], [410, -348], 49, gravel, 0.24);
 // Follow the two garden flanks and bend around the southern gate.
 const west: XY[] = [
  [357, -373],
  [360, -364],
  [383, -335],
  [389, -329],
  [394, -328],
  [399, -331],
  [409, -339]
 ];
 const east: XY[] = [
  [405, -399],
  [411, -393],
  [430, -369],
  [431, -363],
  [429, -358],
  [419, -350]
 ];
 // The street at the east bend stands up to half a metre above the ground.
 for (const [path, lift] of [
  [west, 0.28],
  [east, 0.5]
 ] as const) {
  walk(k, path, 3.5, 0xb5aa94, lift);
  walk(k, path, 2.92, 0xcfc3aa, lift + 0.023);
 }
 for (const [a, b, c, d] of [
  [361, -365, 386, -334],
  [405, -397, 428, -369]
 ]) {
  const length = Math.hypot(c - a, d - b),
   n = Math.ceil(length / 0.94);
  for (let i = 0; i < n; i++) {
   const x = a + ((c - a) * (i + 0.5)) / n,
    z = b + ((d - b) * (i + 0.5)) / n;
   k.at([x, k.height(x, z), z], Math.atan2(b - d, c - a), () => {
    k.box([0, 0.04, 0], [length / n + 0.01, 0.66, 0.48], 0xa48f76);
    k.box([0, 0.4, 0], [length / n - 0.013, 0.093, 0.57], cream);
   });
  }
 }
 for (const [a, b, c, d] of [
  [362.3, -364.8, 387.7, -332.8],
  [404.2, -398.2, 428, -368.6],
  [394.5, -331, 409.4, -341.5],
  [418.1, -349, 428.6, -358]
 ]) {
  const length = Math.hypot(c - a, d - b),
   n = Math.ceil(length / 2);
  for (let i = 0; i < n; i++) {
   const x = a + ((c - a) * (i + 0.5)) / n,
    z = b + ((d - b) * (i + 0.5)) / n;
   k.at([x, k.height(x, z), z], Math.atan2(b - d, c - a), () => {
    k.box([0, 0.32, 0], [length / n + 0.03, 1.68, 0.53], stone);
    k.box([0, 1.21, 0], [length / n + 0.036, 0.19, 0.72], cream);
    k.box([0, 1.55, 0], [length / n + 0.055, 0.65, 0.47], 0x415d32, 'leaves');
   });
  }
 }
 for (const [x, z] of [
  [363, -376],
  [360, -369],
  [375, -338],
  [382, -330],
  [414, -393],
  [426, -382],
  [435, -373],
  [436, -352],
  [431, -346]
 ])
  k.trees.push([x, z, 3.2]);
 for (const bed of beds) {
  const pts = bed.slice(1).map(([x, z]) => new T.Vector2(x, z));
  const mid = pts.reduce((a, p) => a.add(p), new T.Vector2()).divideScalar(pts.length);
  for (let i = 0; i < pts.length; i++) {
   const a = pts[i],
    b = pts[(i + 1) % pts.length];
   const len = a.distanceTo(b),
    count = Math.ceil(len / 0.85);
   for (let j = 0; j < count; j++) {
    const p = a.clone().lerp(b, (j + 0.5) / count),
     x = p.x,
     z = p.y;
    k.at([x, k.height(x, z) + 0.46, z], Math.atan2(a.y - b.y, b.x - a.x), () => {
     k.box([0, 0, 0], [len / count + 0.1, 0.56, 0.49], k.random() > 0.5 ? 0x4e672d : 0x516b31, 'leaves');
    });
    if (j % 2 === 0) {
     const q = p.clone().lerp(mid, 0.17 + 0.09 * k.random());
     const bloom = k.random() > 0.45 ? 0xab364b : 0xf4b646;
     for (let t = 0; t < 6; t++) {
      const dx = q.x + 0.37 * Math.cos(t),
       dz = q.y + 0.37 * Math.sin(t);
      const h = k.height(dx, dz);
      k.add(new T.IcosahedronGeometry(0.247), [dx, h + 0.46, dz], 0x405e33, 'leaves');
      k.add(
       new T.IcosahedronGeometry(0.115 + k.random() * 0.055),
       [dx, h + 0.66, dz],
       t === 2 ? cream : bloom,
       'leaves'
      );
     }
    }
   }
  }
  const shape = new T.ShapeGeometry(new T.Shape(pts)).rotateX(Math.PI / 2);
  const p = shape.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, k.height(p.getX(i), p.getZ(i)) + 0.34);
  shape.computeVertexNormals();
  k.add(shape, [0, 0, 0], 0x678139, 'leaves');
  const closest = pts.reduce((a, b) =>
   a.distanceTo(new T.Vector2(396, -366)) < b.distanceTo(new T.Vector2(396, -366)) ? a : b
  );
  const {x, y: z} = closest.clone().lerp(mid, 0.29);
  const base = k.height(x, z);
  for (let tier = 0; tier < 3; tier++) {
   const r = 1 - 0.23 * tier;
   k.add(new T.SphereGeometry(r, 12, 7).scale(1, 0.72, 1), [x, base + 0.88 + tier * 0.74, z], 0x36552f, 'leaves');
  }
 }
 const x = 396,
  z = -366,
  y = k.height(x, z) + 0.33;
 basin(k, x, z, y, 4.45, 48);
 k.post([x, y + 1, z], 0.84, 0.68, 0.86, stone);
 k.post([x, y + 1.44, z], 0.779, 0.778, 0.117, 0xd1bd94, 32);
 k.post([x, y + 1.548, z], 0.495, 0.452, 0.11, 0x46594b, 24);
 for (let i = 0; i < 8; i++)
  k.at([x, y, z], (i * Math.PI) / 4, () => {
   k.bar([0.56, 1.26, 0], [0.84, 1.386, 0], 0.062, 0x496157);
   k.bar([0.777, 1.36, 0], [0.829, 1.382, 0], 0.081, 0x918361);
  });
 for (let i = 0; i < 48; i++)
  k.at([x, y, z], ((i + 0.5) * Math.PI) / 24, () => {
   k.box([0, 0.707, 4.409], [0.564, 0.131, 0.225], i % 3 ? cream : 0xdec79e);
   k.box([0, 0.377, 4.445], [0.565, 0.46, 0.074], i % 3 ? 0xb59e78 : 0xae966f);
  });
 k.details.push(
  fountainWater({
   origin: [x, y + 0.716, z],
   radius: 4.321,
   sides: 48,
   count: 8,
   yaw: 0,
   start: 0.836,
   reach: 3,
   height: 0.67,
   lift: 0.467,
   thickness: 0.037
  })
 );
 k.at([x, y + 1.593, z], 0.661, () => bather(k));
 strip(k, [400.9, -360.5], [415.5, -342.3], 3.2, gravel, 0.32);
 walk(
  k,
  [
   [422.9, -347.5],
   [414.1, -344.3],
   [410.6, -335.5]
  ],
  3.7,
  gravel,
  0.34
 );
 front(k, [419.4, -343.3], [413.3, -339], L => k.at([L / 2, 7.39, 0], 0, () => gardenGate(k)));
}

function gardenGate(k: Kit) {
 const pale = 0xe6decc,
  shadow = 0xc4b9a5;
 // Flagstones give way to a short run of steps down to the crossing.
 for (let i = 0; i < 13; i++) {
  const h = -0.132 * Math.max(0, i - 8);
  k.box([0, h - 0.54, -2.86 + i * 0.61], [11.6, 1, 0.615], 0xb4a78d);
  for (let j = 0; j < 10; j++)
   k.box(
    [(j - 4.5) * 1.16, h, -2.86 + i * 0.61],
    [1.148, 0.082, 0.603],
    [0xd2c7b3, 0xded4c0, 0xd8cebd][(j * 5 + i) % 3]
   );
 }
 for (const s of [-1, 1]) {
  k.box([s * 5.1, 0.5, 0], [3.1, 1.64, 0.52], stone);
  k.box([s * 5.1, 1.36, 0], [3.13, 0.15, 0.64], cream);
  for (let i = 0; i < 5; i++) k.box([s * 5.68, 0.08 - 0.132 * i, 2.02 + i * 0.61], [0.35, 0.36, 0.613], stone);
  k.at([s * 3.24, 0, 0.74], -s * 0.55, () => {
   k.box([0, 0.71, 0], [1.15, 1.53, 2.49], stone);
   k.box([0, 0.23, 0], [1.31, 0.35, 2.65], 0xbda47f);
   for (const h of [0.44, 1.39, 1.55]) k.box([0, h, 0], [1.29, 0.124, 2.64], cream);
   k.box([0, 0.92, 1.26], [0.91, 0.7, 0.05], 0xb79d77);
   k.box([0, 0.92, 1.3], [0.79, 0.59, 0.05], 0xdcc498);
   k.box([0, 1.67, 0], [1.16, 0.15, 2.54], shadow);
   const sculpt = (x: number, y: number, z: number, w: number, h: number, d: number, color = pale) =>
    k.add(new T.SphereGeometry(1, 10, 7), [x, 1.73 + y, z], color, 'solid', [w, h, d]);
   sculpt(0, 0.37, -0.27, 0.412, 0.32, 0.852);
   sculpt(0, 0.54, 0.356, 0.375, 0.492, 0.356);
   for (const sign of [-1, 1]) {
    sculpt(sign * 0.288, 0.254, -0.683, 0.22, 0.265, 0.406);
    sculpt(sign * 0.318, 0.138, -0.417, 0.146, 0.138, 0.418);
    sculpt(sign * 0.22, 0.207, 0.616, 0.132, 0.157, 0.496);
    sculpt(sign * 0.22, 0.124, 1.018, 0.169, 0.115, 0.179);
    for (let toe = -1; toe <= 1; toe++) sculpt(sign * 0.22 + toe * 0.086, 0.091, 1.138, 0.053, 0.071, 0.088);
   }
   k.post([0, 2.69, 0.38], 0.203, 0.142, 0.442, pale);
   k.at([0, 2.96, 0.4], s * 0.25, () => {
    k.add(new T.SphereGeometry(1, 12, 9), [0, 0, 0], pale, 'solid', [0.223, 0.301, 0.238]);
    k.add(new T.SphereGeometry(1, 12, 8), [0, 0.098, -0.078], shadow, 'solid', [0.258, 0.272, 0.245]);
    for (const side of [-1, 1])
     for (let i = 0; i < 5; i++)
      k.add(new T.SphereGeometry(0.104, 7, 5), [side * (0.196 + 0.019 * i), 0.127 - i * 0.104, -0.075], shadow);
    k.post([0, 0.31, -0.04], 0.22, 0.16, 0.135, pale, 10);
    k.bar([0, 0.05, 0.216], [0, -0.067, 0.269], 0.038, pale);
    for (const side of [-1, 1]) k.bar([side * 0.05, 0.037, 0.227], [side * 0.135, 0.05, 0.19], 0.022, shadow);
   });
  });
  // Open leaves on the garden side leave the fountain on axis.
  k.at([s * 2.313, 0, 0.61], -s * 1.15, () => {
   for (let i = 0; i <= 12; i++) {
    const x = -s * i * 0.19,
     h = 2.49 + 0.31 * (1 - Math.cos((i * Math.PI) / 12));
    k.post([x, h / 2 + 0.09, 0], i % 12 ? 0.021 : 0.047, 0.023, h, iron, 6);
    k.post([x, h + 0.18, 0], 0.055, 0.001, 0.17, 0xb89552, 6);
    if (i < 12) k.add(new T.TorusGeometry(0.088, 0.013, 4, 10), [x - s * 0.095, 0.51, 0], iron);
   }
   for (const h of [0.18, 0.392, 0.62, 2.35, 2.49]) k.box([-s * 1.14, h, 0], [2.32, 0.058, 0.078], iron);
  });
 }
}
function diningTable(k: Kit, u: number) {
 k.at([u, 10.14, 2.5], 0, () => {
  const fabric = 0xf4e9d4,
   wood = 0x795137;
  k.post([0, 1.48, 0], 0.042, 0.035, 3.08, wood);
  k.post([0, 2.63, 0], 1.93, 0.075, 0.63, fabric, 12);
  k.post([0, 2.254, 0], 1.93, 1.93, 0.13, cream, 12);
  k.post([0, 2.997, 0], 0.078, 0.057, 0.16, wood);
  for (let i = 0; i < 12; i++)
   k.at([0, 0, 0], (Math.PI * i) / 6, () => {
    k.bar([0, 2.901, 0], [0, 2.311, 1.926], 0.018, 0xbfa888);
    k.bar([0, 1.973, 0], [0, 2.567, 1.07], 0.015, wood);
   });
  k.post([0, 0.046, 0], 0.32, 0.287, 0.092, iron);
  k.post([0, 0.43, 0], 0.095, 0.066, 0.68, iron);
  k.post([0, 0.756, 0], 0.62, 0.62, 0.078, fabric, 20);
  for (let i = 0; i < 4; i++)
   k.at([0, 0, 0.001], (i * Math.PI) / 2 + 0.43, () => {
    k.post([0, 0.81, 0.41], 0.124, 0.143, 0.03, 0xffffff);
    k.post([0.155, 0.872, 0.266], 0.039, 0.051, 0.15, 0x9faeab, 7);
    k.box([0, 0.453, 0.91], [0.48, 0.084, 0.455], 0x687665);
    for (const x of [-0.2, 0.2]) {
     k.bar([x, 0, 0.664], [x, 0.453, 0.736], 0.023, wood);
     k.bar([x, 0, 1.148], [x, 0.46, 1.077], 0.023, wood);
     k.bar([x, 0.46, 1.077], [x, 0.932, 1.167], 0.024, wood);
    }
    for (let j = 0; j < 3; j++) k.box([0, 0.697 + j * 0.091, 1.124 + j * 0.017], [0.441, 0.074, 0.038], wood);
   });
 });
}

function terraceDoors(k: Kit, u: number) {
 const frame = 0x405550;
 k.box([u, 11.64, 0.234], [2.18, 3.05, 0.28], stone);
 k.box([u, 11.61, 0.38], [1.88, 2.94, 0.08], frame);
 for (const s of [-1, 1]) {
  k.box([u + s * 1.021, 11.53, 0.387], [0.149, 2.78, 0.151], cream);
  k.box([u + s * 0.451, 11.793, 0.435], [0.815, 2.304, 0.053], 0x31404b, 'pane');
  k.box([u + s * 0.451, 10.382, 0.449], [0.71, 0.265, 0.054], 0x56695e);
  k.box([u + s * 0.451, 11.793, 0.48], [0.033, 2.306, 0.049], cream);
  for (let i = 1; i <= 4; i++) k.box([u + s * 0.451, 10.64 + 0.46 * i, 0.48], [0.814, 0.044, 0.054], cream);
  k.bar([u + s * 0.099, 11.09, 0.518], [u + s * 0.099, 11.391, 0.518], 0.024, 0xdab46d);
 }
 k.box([u, 13.019, 0.438], [2.32, 0.171, 0.293], cream);
}

function dupeyrou(k: Kit) {
 garden(k);
 for (const [a, b, c, d, central] of [
  [377.5, -380.1, 369.9, -373.7, 0],
  [386.1, -386.6, 377.8, -379.8, 1],
  [393.5, -393.2, 385.8, -386.9, 0]
 ]) {
  front(k, [a, b], [c, d], L => {
   k.box([L / 2, 9.727, 2.07], [L, 0.797, 4.86], 0xb7a587);
   for (let i = 0; i < 10; i++)
    for (let j = 0; j < 7; j++)
     k.box(
      [((i + 0.5) * L) / 10, 10.121, 0.32 + 0.64 * j],
      [L / 10 - 0.01, 0.038, 0.631],
      [0xddcfb5, 0xe3d5bb, 0xd8cbb5][(i + j * 2) % 3]
     );
   for (let i = 0; i < 2; i++) k.box([L / 2, 9.794 - 0.144 * i, 4.646 + 0.349 * i], [L, 0.397, 0.351], cream);
   k.box([L / 2, 17, 0], [L, 14.55, 0.2], 0xf1dfbd);
   for (const h of [10.3, 13.3, 19.56, 20, 23.91, 24.38]) k.box([L / 2, h, 0.19], [L + 0.15, 0.26, 0.58], stone);
   for (const u of [0.36, L - 0.36]) {
    k.box([u, 16.46, 0.25], [0.62, 6.14, 0.54], stone);
    for (const h of [13.54, 19.18]) k.box([u, h, 0.33], [0.88, 0.49, 0.71], cream);
    k.box([u, 22, 0.19], [0.54, 3.7, 0.36], stone);
    for (let h = 20.4; h < 24; h += 0.47) k.box([u, h, 0.39], [0.61, 0.42, 0.13], cream);
   }
   for (let i = 0; i < 3; i++) {
    const u = L / 2 + ((i - 1) * (L - 3.54)) / 2;
    sash(k, u, 21.93, 0.16, 1.31, 1.97);
    k.box([u, 23.14, 0.32], [1.85, 0.17, 0.33], cream);
    k.box([u, 23.03, 0.36], [0.32, 0.43, 0.37], stone);
    if (central) {
     k.arch(u, 13.47, 0.27, 2.04, 5.18);
     k.box([u, 15.6, 0.33], [0.088, 4.23, 0.12], cream);
     for (const h of [15.46, 17.52]) k.box([u, h, 0.34], [2, 0.13, 0.17], cream);
     for (let j = -2; j <= 2; j++) {
      const t = (j * Math.PI) / 6;
      k.bar([u, 17.52, 0.48], [u + 0.94 * Math.sin(t), 17.52 + 0.94 * Math.cos(t), 0.48], 0.032, cream);
     }
     k.box([u, 18.79, 0.49], [0.41, 0.59, 0.33], stone);
    } else {
     sash(k, u, 16.19, 0.16, 1.48, 4.02);
     k.add(new T.TorusGeometry(0.88, 0.113, 6, 18, Math.PI).scale(1, 0.39, 1), [u, 18.19, 0.33], stone);
     k.box([u, 18.52, 0.39], [0.34, 0.51, 0.28], stone);
    }
    for (const side of [-1, 1]) {
     k.box([u + side * 0.34, 16, 0.48], [0.033, 3.83, 0.049], cream);
     for (const y of [14.77, 16.41]) k.box([u, y, 0.49], [central ? 2 : 1.47, 0.039, 0.052], cream);
    }
    if (central) terraceDoors(k, u);
    else sash(k, u, 11.62, 0.19, 1.41, 2.39);
   }
   if (central) {
    for (const s of [-1, 1])
     for (const r of [1.73, 4.78]) {
      const x = L / 2 + s * r;
      k.post([x, 10.489, 1.11], 0.279, 0.386, 0.698, 0xa87350);
      k.post([x, 10.803, 1.11], 0.413, 0.413, 0.122, 0xd29a70);
      k.post([x, 11.053, 1.11], 0.063, 0.059, 0.45, 0x694a35);
      k.add(new T.SphereGeometry(0.433, 12, 8), [x, 11.54, 1.11], 0x405b31, 'leaves');
      k.post([x, 12.043, 0.622], 0.135, 0.176, 0.39, 0xffe7bb, 6, 'lamp');
      k.post([x, 12.294, 0.622], 0.236, 0.065, 0.134, iron, 6);
      k.bar([x, 12.42, 0.622], [x, 12.42, 0.18], 0.032, iron);
     }
    k.box([L / 2, 13.35, 0.72], [L, 0.34, 1.77], cream);
    for (let i = 0.2; i < L; i += 0.24) k.post([i, 13.99, 1.55], 0.033, 0.03, 1, iron, 6);
    k.box([L / 2, 14.48, 1.55], [L, 0.07, 0.08], iron);
    for (let u = 0.56; u < L - 0.3; u += 0.72) k.add(new T.TorusGeometry(0.29, 0.027, 5, 12), [u, 14, 1.6], iron);
    const m = L / 2;
    for (let j = -11; j <= 11; j++) k.post([m + j * 0.423, 24.93, 0.28], 0.117, 0.079, 1, stone, 8);
    k.box([m, 25.43, 0.3], [10.15, 0.19, 0.45], cream);
    k.box([m, 25, 0.26], [2.66, 1.16, 0.54], stone);
    for (const s of [-1, 1]) {
     for (const u of [m + s * 4.96, m + s * 1.47]) {
      k.box([u, 25, 0.32], [0.51, 1.14, 0.57], stone);
      k.add(new T.SphereGeometry(0.34, 9, 6), [u, 25.64, 0.35], cream);
     }
     k.post([m + s * 1.7, 16.53, 0.47], 0.256, 0.215, 5.77, stone, 12);
     k.add(new T.SphereGeometry(0.67, 10, 7).scale(1, 1.31, 0.46), [m + s * 0.58, 25.51, 0.45], stone);
     for (let j = 0; j < 5; j++)
      k.add(
       new T.SphereGeometry(0.22, 8, 6).scale(1, 1.6, 0.72),
       [m + s * (0.7 + j * 0.31), 25.4 - j * 0.12, 0.3],
       cream
      );
    }
    k.add(new T.TorusGeometry(0.62, 0.13, 8, 24).scale(0.83, 1, 1), [m, 25.51, 0.47], cream);
    k.add(new T.SphereGeometry(0.54, 14, 8).scale(0.86, 1, 0.4), [m, 25.51, 0.34], 0xad9063);
   } else {
    k.box([L / 2, 26.51, -3.33], [0.91, 4.54, 1.04], cream);
    k.box([L / 2, 28.79, -3.33], [1.12, 0.23, 1.26], stone);
    for (const s of [-1, 1]) k.post([L / 2 + s * 0.234, 29.09, -3.33], 0.164, 0.155, 0.51, iron, 8);
    k.summer(terrace => {
     for (const u of [2.4, L - 2.4]) diningTable(terrace, u);
    });
    k.add(new T.TorusGeometry(0.69, 0.18, 8, 24), [L / 2, 25.37, -0.37], stone);
    k.add(new T.CircleGeometry(0.63, 20), [L / 2, 25.37, -0.38], iron);
   }
  });
 }
 for (const [x, z] of [
  [370, -366],
  [404, -392],
  [393, -335],
  [425, -361]
 ])
  k.lamp(x, k.height(x, z) + 0.25, z);
}

// An original, simplified bronze figure. The weight rests on the back leg.
function bather(k: Kit) {
 const bronze = 0x3f5b50,
  dark = 0x30463f,
  light = 0x577368;
 function oval(x: number, y: number, z: number, w: number, h: number, d: number, c = bronze, roll = 0) {
  k.add(new T.SphereGeometry(1, 14, 10).scale(w, h, d).rotateZ(roll), [x, y, z], c);
 }
 function limb(a: [number, number, number], b: [number, number, number], r: number, s: number) {
  k.bar(a, b, r, bronze, 12, s);
 }
 for (const side of [-1, 1]) {
  const x = side * 0.108,
   z = side < 0 ? 0.127 : -0.067;
  oval(x, 0.052, z + 0.051, 0.073, 0.061, 0.148);
  limb([x, 0.072, z], [x, 0.308, z + 0.032], 0.051, 0.085);
  limb([x, 0.308, z + 0.032], [x, 0.539, z + 0.091], 0.085, 0.078);
  oval(x, 0.537, z + 0.091, 0.084, 0.103, 0.087);
  limb([x, 0.54, z + 0.091], [x + 0.039, 0.938, -0.023], 0.083, 0.139);
 }
 oval(0.044, 0.95, -0.015, 0.241, 0.225, 0.187);
 oval(0.017, 1.143, 0.003, 0.188, 0.29, 0.148, bronze, -0.112);
 oval(-0.027, 1.354, 0.023, 0.247, 0.237, 0.172, bronze, 0.162);
 limb([-0.028, 1.459, 0.023], [-0.077, 1.634, 0.089], 0.092, 0.081);
 oval(-0.092, 1.715, 0.112, 0.126, 0.164, 0.144, light, -0.24);
 oval(-0.083, 1.78, 0.059, 0.137, 0.142, 0.141, dark);
 oval(-0.045, 1.776, -0.067, 0.089, 0.083, 0.072, dark);
 oval(-0.141, 1.692, 0.234, 0.026, 0.04, 0.025, light);
 for (const side of [-1, 1]) {
  const x = -0.032 + side * 0.204,
   elbow = side * 0.365;
  const h = side === 1 ? 1.31 : 1.193;
  oval(x, 1.424, 0.024, 0.096, 0.108, 0.104);
  limb([x, 1.429, 0.024], [elbow, h, 0.191], 0.079, 0.057);
  oval(elbow, h, 0.191, 0.061, 0.065, 0.061);
  limb([elbow, h, 0.191], [side * 0.076, 1.328, 0.271], 0.058, 0.039);
  oval(side * 0.051, 1.337, 0.268, 0.079, 0.041, 0.049, light, side * 0.22);
 }
}
