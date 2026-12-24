import * as T from 'three';
import {type Kit, glass, cream, iron, oak, stone} from './shared/kit';
import {front} from './shared/craft';
import {clockHands} from './poste';
import type {Geography} from '../data/geography';
import {walk, sidewalk} from './shared/ground';

// Interpolate the two levels separately. The survey grid smears the
// retaining wall into a grass slope across the lower lane.
export function gradeTerreaux(g: Geography) {
 const t = g.coreTerrain!;
 for (let i = 0; i < t.heights.length; i++) {
  const x = t.minX + ((i % t.columns) * t.width) / (t.columns - 1) - 161.52;
  const z = t.minZ + (Math.floor(i / t.columns) * t.depth) / (t.rows - 1) + 225.73;
  const u = 0.82 * x - 0.573 * z,
   v = -0.573 * x - 0.82 * z;
  const weight = Math.min(1, (u + 3) / 4, (69 - u) / 4, (v + 2) / 2, (16 - v) / 2);
  if (weight <= 0) continue;
  const low = 12.87 + 0.006 * u,
   high = Math.min(17.1, 13.1 + 0.213 * u);
  // Keep the 4 m grid's full interpolation footprint behind the wall.
  t.heights[i] = T.MathUtils.lerp(t.heights[i], 429 + (v < 13.46 ? low : high), weight);
 }
}

const sandstone = 0xc59e6e,
 plinth = 0xc4b9a8;
const cellarAxis = Math.atan2(27.87, -29.05);
export function cellarClock() {
 const clock = clockHands();
 clock.dial.name = 'Caves du Palais · hands';
 clock.dial.rotation.y = cellarAxis;
 clock.dial.scale.set(0.61, 0.61, 1);
 clock.dial.position.set(109.495, 30.84, -261.865);
 return clock;
}
export function caves(k: Kit) {
 sidewalk(k, [94.97, -275.8, 124.02, -247.93], 3.06, 0.34, 0xb9aea0);
 walk(
  k,
  [
   [102, -287],
   [108, -279],
   [115, -271],
   [129, -255],
   [132, -252]
  ],
  10.8,
  0x686768,
  0.36,
  'asphalt',
  0.56
 );
 walk(
  k,
  [
   [108, -279],
   [119, -280],
   [128, -282],
   [139, -283]
  ],
  9.9,
  0x686768,
  0.392,
  'asphalt',
  0.56
 );
 walk(
  k,
  [
   [129, -255],
   [127, -268],
   [127, -272],
   [129, -276],
   [134, -282]
  ],
  10.1,
  0x686768,
  0.421,
  'asphalt',
  0.56
 );
 // The triangular island between the three mapped road centrelines.
 walk(
  k,
  [
   [117, -275],
   [122.6, -269]
  ],
  [6.7, 1.36],
  0xb9ab96,
  0.465,
  'solid',
  0.48
 );
 for (let j = 0; j < 10; j++) {
  const x = 112.54 + j * 0.738,
   z = -265.82 - j * 0.646;
  walk(
   k,
   [
    [x, z],
    [x + 2.03, z + 2.32]
   ],
   0.487,
   0xf0c153,
   0.502,
   'asphalt',
   0.46
  );
  walk(
   k,
   [
    [122.63 + j, -272.31],
    [122.63 + j, -269.32]
   ],
   0.49,
   0xf0c153,
   0.501,
   'asphalt',
   0.46
  );
  walk(
   k,
   [
    [120.73, -275.23 - j],
    [123.82, -275.72 - j]
   ],
   0.49,
   0xf0c153,
   0.5,
   'asphalt',
   0.46
  );
 }
 front(k, [94.97, -275.8], [124.02, -247.93], L => {
  const m = L / 2,
   wall = 0xe1d9c4;
  k.box([m, 21.94, 0.091], [L, 14.96, 0.35], wall);
  for (const h of [25.96, 29.04, 29.37]) k.box([m, h, 0.22], [L + 0.25, 0.19, 0.65], h > 29 ? iron : stone);
  for (const s of [-1, 1]) {
   const u = m + s * 11.94;
   k.box([u, 22.04, 0.32], [11.56, 5.61, 0.075], glass);
   for (let j = 0; j < 7; j++) {
    const x = u + (j - 3) * 1.9;
    grid(k, x, 27.48, 1.17, 1.74, 0.34, 0x564d45);
    k.box([x, 22.03, 0.412], [0.094, 5.56, 0.126], iron);
   }
   for (const [a, b] of [
    [-5.74, -5.22],
    [-5.74, -3.84],
    [-3.22, -3.84],
    [-2.14, -0.33],
    [0.34, -1.38],
    [1.61, 3.55],
    [3.34, 1.28],
    [4.96, 5.77]
   ]) {
    const length = Math.hypot(5.68, b - a);
    k.add(
     new T.BoxGeometry(0.57, length, 0.42).rotateZ(-Math.atan2(s * (b - a), 5.68)),
     [u + (s * (a + b)) / 2, 22.04, 0.542],
     wall
    );
   }
   k.box([m + s * 19.48, 22.48, 0.46], [0.146, 13.93, 0.175], iron);
   for (const y of [20.21, 25.1, 28.89]) k.box([m + s * 19.48, y, 0.46], [0.221, 0.084, 0.22], stone);
  }
  for (const x of [m - 3.17, m, m + 3.17]) for (const y of [23.66, 27.47]) grid(k, x, y, 1.48, 1.78, 0.35, iron);
  k.box([m, 20.03, 0.32], [4.03, 4.81, 0.24], stone);
  k.arch(m, 17.67, 0.48, 2.47, 4.35, false, oak);
  k.add(new T.CircleGeometry(1.14, 28, 0, Math.PI), [m, 20.76, 0.59], glass);
  for (let j = 1; j < 8; j++)
   k.bar(
    [m, 20.76, 0.66],
    [m + 1.13 * Math.cos((j * Math.PI) / 8), 20.76 + 1.13 * Math.sin((j * Math.PI) / 8), 0.66],
    0.024,
    iron
   );
  for (const s of [-1, 1]) {
   for (const h of [18.48, 19.96]) k.box([m + s * 0.59, h, 0.59], [0.92, 1.27, 0.134], 0x563426);
   k.box([m + s * 0.15, 19.34, 0.71], [0.064, 0.41, 0.085], 0xcb9a51);
   k.box([m + s * 3.53, 19.86, 0.38], [0.81, 0.39, 0.174], iron);
  }
  k.box([m, 30.61, 0.066], [9.4, 2.44, 0.49], wall);
  k.box([m, 31.89, 0.19], [9.7, 0.22, 0.81], iron);
  for (const s of [-1, 1]) grid(k, m + s * 3.24, 30.49, 1.04, 1.72, 0.41, iron);
  k.add(new T.CircleGeometry(1.47, 48), [m, 30.84, 0.434], stone);
  k.add(new T.TorusGeometry(1.014, 0.155, 8, 36), [m, 30.84, 0.57], sandstone);
  k.add(new T.CircleGeometry(0.88, 40), [m, 30.84, 0.62], cream);
  for (let j = 0; j < 12; j++) {
   const a = (j * Math.PI) / 6;
   k.add(
    new T.BoxGeometry(0.15, 0.047, 0.043).rotateZ(a),
    [m + 0.744 * Math.cos(a), 30.84 + 0.744 * Math.sin(a), 0.69],
    iron
   );
  }
  for (let j = 0; j < 3; j++) k.box([m, 17.62 - 0.14 * j, 1 + j * 0.34], [4.31, 0.18, 1.64], plinth);
 });
}
function grid(k: Kit, x: number, y: number, w: number, h: number, z: number, colour: number) {
 k.box([x, y, z], [w + 0.32, h + 0.36, 0.29], sandstone);
 k.box([x, y, z + 0.154], [w + 0.08, h + 0.07, 0.062], 0x483e31);
 k.box([x, y, z + 0.191], [w - 0.09, h - 0.12, 0.042], glass, 'pane');
 k.box([x, y, z + 0.24], [0.071, h, 0.062], colour);
 k.box([x, y + h * 0.23, z + 0.241], [w, 0.069, 0.068], colour);
 k.box([x, y - h / 2 - 0.12, z + 0.094], [w + 0.52, 0.166, 0.48], stone);
 k.fine(d => {
  for (const side of [-1, 1]) d.box([x + side * w * 0.25, y, z + 0.237], [0.025, h, 0.033], colour);
  for (let j = -2; j <= 2; j++) d.box([x, y + h * j * 0.154, z + 0.244], [w, 0.029, 0.045], colour);
 });
}
// Entrance and bridge elevations are estimates relative to the two street levels.
function bridge(k: Kit, x: number) {
 const rail = 0x303239;
 k.box([x, 17.12, 6.11], [2.91, 0.31, 12.25], rail);
 k.box([x, 17.31, 6.11], [2.76, 0.079, 12.25], plinth);
 k.box([x, 14.52, 12.27], [17.2, 5.49, 0.49], 0x9d9283);
 k.box([x, 17.23, 12.25], [17.34, 0.24, 0.79], plinth);
 for (const side of [-1, 1]) {
  k.box([x + side * 5, 18.41, 12.24], [7.03, 0.066, 0.08], rail);
  for (let j = 0; j < 16; j++) k.box([x + side * (1.57 + j * 0.452), 17.87, 12.24], [0.046, 1.14, 0.057], rail);
 }
 k.box([x, 19.36, 0.47], [2.69, 4.42, 0.45], stone);
 k.box([x, 19.39, 0.74], [2.19, 4.08, 0.19], 0x362c27);
 for (const s of [-1, 1]) {
  k.box([x + s * 0.525, 19.64, 0.87], [0.85, 3.02, 0.094], glass);
  k.box([x + s * 0.146, 18.87, 0.99], [0.069, 0.74, 0.095], 0xcba968);
  const u = x + s * 1.37;
  k.box([u, 18.44, 6.12], [0.076, 0.085, 12.21], rail);
  k.box([u, 17.59, 6.12], [0.061, 0.06, 12.21], rail);
  for (let j = 0; j <= 48; j++) k.box([u, 17.88, j * 0.253], [0.043, 1.1, j % 4 ? 0.036 : 0.089], rail);
  k.fine(d => {
   for (let j = 0; j < 12; j++)
    d.add(new T.TorusGeometry(0.337, 0.032, 5, 16).rotateY(Math.PI / 2), [u, 18.01, 0.505 + j * 1.01], rail);
   for (const end of [0, 12.16])
    d.add(
     new T.TorusGeometry(2.56, 0.089, 6, 24, Math.PI / 2).rotateZ(end ? Math.PI / 2 : 0).rotateY(Math.PI / 2),
     [u, 14.41, end ? 9.6 : 2.56],
     rail
    );
  });
  k.bar([u, 21.32, 2.46], [u, 22.39, 0.32], 0.046, rail);
 }
 k.box([x, 21.62, 1.36], [3.2, 0.097, 2.51], 0x5f6969);
 for (let j = -3; j <= 3; j++) k.box([x + j * 0.51, 21.7, 1.36], [0.057, 0.123, 2.6], iron);
}
export function terreaux(k: Kit) {
 // Small trees on the planted edge above the lower lane, clear of the bridge.
 for (const u of [19, 27, 35, 56]) {
  k.trees.push([161.52 + 0.82 * u - 0.573 * 17.6, -225.73 - 0.573 * u - 0.82 * 17.6, 1.83]);
 }
 const line = [161.52, -225.73, 215.11, -263.18];
 sidewalk(k, line, 2.16, 0.32, 0xc7bbab);
 walk(
  k,
  [
   [158.72, -229.74],
   [212.31, -267.19]
  ],
  6.28,
  0x807d78,
  0.29,
  'asphalt',
  0.32
 );
 walk(
  k,
  [
   [160.31, -227.46],
   [213.9, -264.91]
  ],
  0.236,
  0xd2c9b7,
  0.337
 );
 front(k, [161.52, -225.73], [215.11, -263.18], L => {
  for (let i = 0; i < 33; i++) {
   const u = (L * (i + 0.5)) / 33,
    h = Math.min(17.13, 13.14 + 0.213 * (L - u));
   k.box([u, (h + 12) / 2, 9.93], [L / 33 + 0.01, h - 12, 4.33], 0xb69e7c);
   k.box([u, h + 0.1, 12.45], [L / 33 + 0.001, 0.21, 9.65], plinth);
   k.box([u, h + 0.24, 7.91], [L / 33 - 0.023, 0.17, 0.64], stone);
   if (Math.abs(u - 17.66) > 1.86) {
    k.post([u, h + 0.79, 7.97], 0.048, 0.048, 1.03, iron, 6);
    for (const y of [0.67, 1.27]) k.box([u, h + y, 7.97], [L / 33, 0.065, 0.075], iron);
   }
  }
 });
 for (const [a, b, c, d, n, entry] of [
  [161.52, -225.73, 195.97, -249.74, 11, 0],
  [195.74, -250.06, 205.84, -257.17, 3, 1],
  [206.08, -256.84, 215.11, -263.18, 3, 0],
  [215.2, -243.77, 169.93, -210.87, 15, 0],
  [216.52, -242.04, 206.5, -235.07, 3, 0]
 ])
  front(k, [a, b], [c, d], w => {
   const top = 31.68;
   k.box([w / 2, (top + 11) / 2, 0.074], [w, top - 11, 0.31], 0xeee4ce);
   k.box([w / 2, 12.23, 0.21], [w, 3.46, 0.33], plinth);
   for (const h of [14.01, 17.26, 21.99, 26.22, 30.12, top - 0.26])
    k.box([w / 2, h, 0.29], [w + 0.12, 0.219, h > 33 ? 0.96 : 0.52], stone);
   for (const x of [0.4, w - 0.4]) {
    k.box([x, (top + 14) / 2, 0.27], [0.92, top - 14, 0.51], sandstone);
    for (let i = 0; i < 16; i++) k.box([x, 14.27 + i * 0.481, 0.55], [0.95, 0.445, 0.19], stone);
    for (const y of [21.82, top - 0.52]) k.box([x, y, 0.43], [1.29, 0.37, 0.69], cream);
   }
   for (let i = 0; i < n; i++) {
    const x = 1.92 + ((w - 3.84) * i) / (n - 1);
    for (const [y, h] of [
     [15.53, 2.43],
     [19.52, 3.44],
     [24.09, 3.24],
     [28.15, 2.92]
    ]) {
     if (entry && i === 1 && y === 19.52) continue;
     grid(k, x, y, 1.62, h, 0.295, 0x938b7e);
     if (y > 21) k.box([x, y + h / 2 + 0.28, 0.48], [2.23, 0.16, 0.49], stone);
    }
   }
   if (entry) bridge(k, w / 2);
  });
}
// Three glazed bays behind the stone returns. The court rises to the
// threshold at about 18.8 m. Dimensions from photos, see docs/places/nature.md.
function museumEntry(k: Kit, w: number) {
 const mid = w / 2,
  frame = 0x51493d;
 k.box([mid, 20.79, 0.32], [w - 0.5, 4.03, 0.22], frame);
 k.box([mid, 18.79, 0.89], [w - 0.6, 0.18, 1.34], plinth);
 for (const i of [-1, 0, 1]) {
  const x = mid + i * 3.48;
  for (const s of [-1, 1]) {
   k.box([x + s * 0.8, 20.15, 0.46], [1.52, 2.56, 0.1], glass);
   k.fine(d => {
    d.box([x + s * 0.8, 19.96, 0.54], [1.51, 0.064, 0.035], cream);
    if (!i) d.box([x + s * 0.18, 19.9, 0.61], [0.043, 0.8, 0.1], stone);
   });
  }
  k.box([x, 22.11, 0.46], [3.14, 1.13, 0.09], glass);
 }
 for (const s of [-1, 1]) {
  k.box([mid + s * 1.74, 20.78, 0.59], [0.32, 3.98, 0.41], stone);
  k.box([mid + s * 4.98, 20.77, 2.21], [0.105, 3.99, 0.105], iron);
 }
 k.box([mid, 22.81, 1.49], [w, 0.18, 2.96], plinth);
 k.box([mid, 22.77, 2.98], [w, 0.1, 0.066], iron);
 k.fine(d => {
  for (let i = -3; i <= 3; i++) d.box([mid + i * 1.64, 22.67, 1.65], [0.06, 0.12, 2.55], iron);
 });
}

function museumGrounds(k: Kit) {
 // Stepped beds descend along the west return towards the lower square.
 const crown = new T.SphereGeometry(1, 8, 7);
 for (const [x, z, h] of [
  [135.14, -267.19, 7.2],
  [136.84, -264.38, 6.8],
  [138.54, -261.57, 6.1]
 ]) {
  const y = k.height(x, z) + 0.25;
  k.at([x, y, z], 0.55, () => {
   k.box([0, 0.12, 0], [1.76, 0.68, 3.24], plinth);
   k.box([0, 0.51, 0], [1.52, 0.24, 3.06], 0x617047);
   k.add(crown, [0, h * 0.47 + 0.53, 0], 0x284933, 'solid', [0.52, h * 0.53, 0.55]);
   k.post([0, h + 0.08, 0], 0.34, 0.015, 1.67, 0x315036, 8);
  });
 }
 // Street exhibits and short bollards leave the central route open.
 for (const side of [-1, 1]) {
  const x = 154.43 + side * 5.1,
   z = -283.38 - side * 3.12,
   y = k.height(x, z) + 0.27;
  k.at([x, y, z], -2.592, () => {
   k.box([0, 1.24, 0], [1.14, 1.68, 0.15], iron);
   k.box([0, 1.24, 0.084], [1.02, 1.56, 0.044], side < 0 ? 0x106453 : 0xa85032);
   k.box([0, 0.22, 0], [0.13, 0.54, 0.12], iron);
   k.fine(d => {
    d.box([0, 1.52, 0.12], [0.75, 0.067, 0.025], cream);
    d.box([0, 1.37, 0.12], [0.52, 0.045, 0.025], cream);
    d.box([0, 0.9, 0.12], [0.018, 0.65, 0.025], cream);
    for (const s of [-1, 1])
     for (let i = 0; i < 3; i++)
      d.add(
       crown,
       [s * 0.124, 0.71 + i * 0.18, 0.12],
       0xd0b967,
       'solid',
       [0.15, 0.059, 0.035],
       new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), s * 0.52)
      );
   });
  });
  for (const u of [2.1, 3.45]) {
   const a = 154.43 + side * 0.854 * u,
    b = -283.38 - side * 0.521 * u;
   k.fine(d => {
    const base = k.height(a, b) + 0.27;
    d.post([a, base + 0.32, b], 0.105, 0.105, 0.7, iron, 8);
    d.post([a, base + 0.55, b], 0.109, 0.109, 0.065, cream, 8);
   });
  }
 }
}

export function nature(k: Kit) {
 museumGrounds(k);
 sidewalk(k, [180.97, -271.03, 157.41, -256.58], 4.26, 0.323, 0xc6b9a4);
 sidewalk(k, [157.41, -256.58, 147.41, -250.42], 4.26, 0.327, 0xc6b9a4);
 walk(
  k,
  [
   [150.53, -245.24],
   [184.12, -265.79]
  ],
  6.3,
  0xb5a589,
  0.263,
  'solid',
  0.49
 );
 walk(
  k,
  [
   [160.06, -243.93],
   [187.19, -260.6]
  ],
  7.34,
  0x778953,
  0.237,
  'asphalt',
  0.53
 );
 walk(
  k,
  [
   [163.01, -246.28],
   [186.96, -260.88]
  ],
  2.52,
  0xc0ae91,
  0.312,
  'solid',
  0.47
 );
 for (const [x, z] of [
  [164.8, -249.8],
  [181.69, -259.99]
 ])
  k.bench(x, k.height(x, z) + 0.28, z, 0.55);
 walk(
  k,
  [
   [139.78, -281.53],
   [170.44, -300.22]
  ],
  3.96,
  0xab9f8a,
  0.265,
  'solid',
  0.55
 );
 walk(
  k,
  [
   [158.66, -276.54],
   [153.36, -285.24]
  ],
  18.76,
  0xa89c8a,
  0.298,
  'solid',
  0.68
 );
 sidewalk(k, [153.64, -273.18, 163.7, -279.3], 2, 0.352, 0xcbbda7);
 for (const wall of [
  [136.02, -271.19, 148.84, -279.04],
  [165, -288.87, 177.79, -296.67]
 ])
  sidewalk(k, wall, 4.15, 0.31, 0xbfb19d);
 // The lower central section on the south side stands forward of the upper wall.
 front(k, [180.97, -271.03], [157.41, -256.58], w => {
  k.box([w / 2, 19.58, 0.12], [w, 10.1, 0.29], 0xd0ac7d);
  for (const y of [15.71, 20.08, 24.52]) k.box([w / 2, y, 0.3], [w, 0.22, 0.7], stone);
  // Roof light between the two surveyed south elevations.
  k.box([w / 2, 24.69, -1.47], [w - 0.38, 0.15, 2.94], glass);
  k.fine(d => {
   for (let i = 0; i <= 14; i++) d.box([0.19 + (i * (w - 0.38)) / 14, 24.79, -1.47], [0.085, 0.086, 3], plinth);
  });
  for (let i = 0; i < 7; i++) for (const h of [17.84, 22.29]) grid(k, (w * (i + 0.5)) / 7, h, 1.57, 2.77, 0.34, iron);
 });
 // Recessed courtyard and separate south wings, ID_6F677A.
 for (const [a, b, c, d, n, door] of [
  [135.12, -270.7, 149.44, -279.45, 3, 0],
  [165, -288.87, 178.69, -297.27, 3, 0],
  [153.64, -273.18, 163.7, -279.3, 3, 1],
  [149.44, -279.45, 153.49, -273.42, 2, 0],
  [168.02, -281.93, 164.6, -287.43, 2, 0],
  [163.36, -279.86, 166.36, -281.71, 1, 0],
  [157.41, -256.58, 147.41, -250.42, 3, 0],
  [178.86, -273.88, 155.78, -259.66, 7, 0],
  [190.93, -277.16, 180.97, -271.03, 3, 0],
  [147.31, -250.6, 135.12, -270.7, 3, 0],
  [178.69, -297.27, 190.93, -277.16, 5, 0]
 ])
  front(k, [a, b], [c, d], w => {
   k.box([w / 2, 24.32, 0.057], [w, 19.16, 0.32], 0xd0ac7d);
   k.box([w / 2, 16.67, 0.21], [w, 4.07, 0.32], plinth);
   for (const h of [18.69, 22.84, 23.23, 32.37, 33.67, 34.01])
    k.box([w / 2, h, 0.27], [w + 0.12, 0.22, h > 33 ? 0.88 : 0.62], stone);
   const west = a === 147.31;
   k.fine(d => {
    for (let j = 0; j < 9; j++)
     for (const x of [0.4, w - 0.4]) d.box([x, 18.89 + j * 0.46, 0.462], [0.8, 0.031, 0.046], 0x896949);
   });
   for (const x of [0.18, w - 0.18]) k.box([x, 26.32, 0.16], [0.94, 14.39, 0.59], sandstone);
   for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n;
    for (const y of [20.78, 25.64, 30.16]) {
     if (door && y === 20.78) continue;
     const pair = west && (i === 1 || y === 20.78);
     const h = y === 20.78 ? 2.61 : 2.93,
      span = pair ? 3.48 : 1.95;
     k.box([x, y, 0.34], [span, h + 0.37, 0.29], sandstone);
     k.box([x, y + h / 2 + 0.22, 0.52], [span + 0.28, 0.16, 0.5], stone);
     k.box([x, y - h / 2 - 0.13, 0.47], [span + 0.18, 0.17, 0.46], stone);
     for (const offset of pair ? [-0.82, 0.82] : [0]) {
      const centre = x + offset,
       width = pair ? 1.31 : 1.55;
      k.box([centre, y, 0.51], [width, h, 0.066], glass, 'pane');
      k.box([centre, y, 0.566], [0.085, h, 0.062], 0x757b79);
      k.box([centre, y + h * 0.26, 0.568], [width, 0.092, 0.067], 0x757b79);
      k.fine(d => {
       for (const s of [-1, 1]) {
        d.box([centre + s * width * 0.49, y, 0.56], [0.056, h, 0.06], iron);
        d.box([centre, y + h * (s * 0.13 - 0.11), 0.56], [width, 0.043, 0.052], iron);
       }
      });
     }
    }
    for (const s of [-1, 1]) k.box([x + s * 0.237, 33.03, 0.29], [0.21, 0.58, 0.15], 0x463d32);
   }
   if (door) museumEntry(k, w);
  });
 front(k, [147.31, -250.6], [135.68, -269.78], () => {
  k.box([7.3, 26.74, 1.01], [1.61, 7.37, 0.061], 0x106453);
  for (const y of [23.05, 30.44]) {
   k.box([7.3, y, 1.01], [1.83, 0.076, 0.08], iron);
   for (const x of [6.61, 7.99]) k.box([x, y, 0.6], [0.065, 0.075, 0.86], iron);
  }
  k.fine(d => {
   const oval = new T.SphereGeometry(1, 7, 5);
   for (let j = 0; j < 5; j++)
    d.add(
     oval,
     [7.3, 24.12 + j * 1.3, 1.06],
     0xd0b967,
     'solid',
     [0.25, 0.37, 0.04],
     new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), j * 0.72)
    );
  });
 });
}
