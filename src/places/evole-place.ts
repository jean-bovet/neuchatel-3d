import * as T from 'three';
import {Kit, type Place, cream, iron, type XY} from './shared/kit';
import type {Geography} from '../data/geography';
import {front} from './shared/craft';
import {walk} from './shared/ground';

// Simplified upper roof contours from the local swissBUILDINGS3D triangles.
const roofs: [string, number, XY[]][] = [
 [
  'A7E2E4',
  36.41,
  [
   [-856.81, 240.96],
   [-866.1, 239.72],
   [-881.48, 251.21],
   [-882.49, 260.27],
   [-878.48, 265.64],
   [-871.41, 266.29],
   [-853.8, 253.14],
   [-852.91, 246.18]
  ]
 ],
 [
  'C609B7',
  31.28,
  [
   [-856.52, 266.79],
   [-860.67, 265.93],
   [-874.18, 276.37],
   [-874.62, 280.17],
   [-868.11, 288.61],
   [-859.98, 289.64],
   [-851.47, 283.07],
   [-850.12, 275.07]
  ]
 ],
 [
  '1AD7C9',
  31.28,
  [
   [-845.28, 256.64],
   [-845.96, 260.7],
   [-840.85, 267.74],
   [-834.9, 268.39],
   [-828.97, 264.09],
   [-828.22, 258.16],
   [-833.21, 251.29],
   [-837.35, 250.88]
  ]
 ],
 [
  '2DCE24',
  31.28,
  [
   [-807.72, 224.17],
   [-823.38, 235.94],
   [-824.29, 242.93],
   [-819.39, 249.46],
   [-814.34, 250.1],
   [-796.06, 236.35],
   [-795.45, 231.68],
   [-800.49, 224.98]
  ]
 ],
 [
  'DD62AC',
  44.81,
  [
   [-904.82, 238.2],
   [-905.36, 242.05],
   [-898.93, 250.65],
   [-890.56, 251.82],
   [-881.89, 245.34],
   [-880.73, 237.05],
   [-887.16, 228.45],
   [-891.05, 227.91],
   [-895.81, 231.47],
   [-896.11, 233.6],
   [-897.85, 234.9],
   [-900, 234.6]
  ]
 ],
 [
  'DFB3DB',
  39.15,
  [
   [-837.46, 215.7],
   [-842.23, 219.21],
   [-842.39, 221.06],
   [-844.58, 222.67],
   [-846.47, 222.32],
   [-851.18, 225.79],
   [-851.57, 229.31],
   [-844.89, 238.4],
   [-837.43, 239.43],
   [-828.23, 232.66],
   [-827.36, 224.97],
   [-833.89, 216.08]
  ]
 ],
 [
  '11A6F6',
  44.62,
  [
   [-869.42, 217.7],
   [-871.61, 219.32],
   [-872.9, 218.71],
   [-875.31, 220.49],
   [-875.86, 224.49],
   [-870.55, 231.68],
   [-864.91, 232.36],
   [-859.03, 228.02],
   [-858.09, 222.04],
   [-863.39, 214.86],
   [-866.84, 214.24],
   [-869.28, 216.04]
  ]
 ],
 [
  'D1D33A',
  39.26,
  [
   [-815.03, 203.4],
   [-815.36, 205.29],
   [-817.35, 206.59],
   [-819.01, 206.26],
   [-821.43, 208.05],
   [-821.71, 211.39],
   [-816.21, 218.8],
   [-810.53, 219.76],
   [-804.69, 215.42],
   [-803.78, 209.61],
   [-809.12, 202.42],
   [-812.76, 201.81]
  ]
 ]
];

export const place: Place = {draw: evole, grade: evoleGrade};
function evoleGrade(g: Geography) {
 const t = g.coreTerrain!;
 for (let i = 0; i < t.heights.length; i++) {
  const x = t.minX + ((i % t.columns) * t.width) / (t.columns - 1) + 862.6;
  const z = t.minZ + (Math.floor(i / t.columns) * t.depth) / (t.rows - 1) - 259.7;
  const along = 0.801 * x - 0.599 * z,
   depth = 0.599 * x + 0.801 * z;
  const blend = Math.min(1, (14 - Math.abs(along)) / 4, (5 - Math.abs(depth)) / 3);
  if (blend > 0) {
   const h = t.heights[i];
   t.heights[i] = h - blend * Math.min(1.4, Math.max(0, h - 429 - 27.4));
  }
 }
}

function deck(k: Kit, p: XY[], h: number, pv: boolean) {
 const shape = new T.Shape(p.map(([x, z]) => new T.Vector2(x, -z)));
 k.add(new T.ShapeGeometry(shape).rotateX(-Math.PI / 2), [0, h + 0.05, 0], pv ? 0x323f58 : 0x708544);
 for (let i = 0; i < p.length; i++) {
  front(k, p[i], p[(i + 1) % p.length], L => {
   k.box([L / 2, h, 0.01], [L + 0.07, 0.27, 0.36], cream);
   k.box([L / 2, h + 0.88, 0], [L, 0.054, 0.053], iron);
   const n = Math.ceil(L / 1.55);
   for (let j = 0; j < n; j++) k.post([(L * j) / n, h + 0.46, 0], 0.031, 0.031, 0.88, iron, 6);
  });
 }
 const u = p.reduce((v, [x]) => v + x, 0) / p.length,
  v = p.reduce((a, [, z]) => a + z, 0) / p.length;
 if (pv) {
  k.at([u, h + 0.08, v], 0.638, () => {
   const size = p.length > 11 ? 5 : 4;
   for (let i = -size; i <= size; i++)
    for (let j = -2; j <= 2; j++) {
     k.box([i * 1.28, 0, j * 1.76], [1.27, 0.09, 1.75], 0x92949a);
     k.box([i * 1.28, 0.058, j * 1.76], [1.2, 0.055, 1.67], 0x242f46);
    }
  });
 } else {
  k.at([u + (u < -860 ? 1 : -1), h + 0.13, v + (h > 34 ? 1.6 : -0.5)], 0.638, () => {
   k.box([0, 0, -2.3], [4.8, 0.16, 2.35], 0xb7aa93);
   if (h > 34) {
    k.post([0, 0.65, -2.35], 0.07, 0.07, 1.27, iron);
    k.post([0, 1.32, -2.35], 1.32, 0.1, 0.52, cream, 10);
   }
   for (const side of [-1, 1]) {
    k.box([side * 2.8, 0.25, -2.3], [0.68, 0.55, 2.27], 0x9a7157);
    for (let i = 0; i < 3; i++)
     k.add(new T.IcosahedronGeometry(0.46, 1), [side * 2.8, 0.67, -3 + i * 0.72], 0x486338, 'leaves');
   }
  });
  for (let i = 0; i < 4; i++) {
   const a = p[i],
    b = p[(i + 1) % p.length];
   const x = (a[0] + b[0]) * 0.36 + u * 0.28,
    z = (a[1] + b[1]) * 0.36 + v * 0.28;
   // Three overlapping shrubs use fewer triangles than one subdivided ball.
   const r = 0.56 + k.random() * 0.58;
   for (const s of [-1, 0, 1]) {
    const t = s * 0.076;
    const size = r * (s === 0 ? 1 : 0.68);
    k.add(
     new T.IcosahedronGeometry(size).scale(1.13, 0.72, 0.94),
     [x + t * (b[0] - a[0]), h + 0.37 * size, z + t * (b[1] - a[1])],
     s === 0 ? 0x506833 : s < 0 ? 0x748043 : 0x405736,
     'leaves'
    );
   }
  }
 }
}

function terraces(k: Kit) {
 const path: XY[] = [
  [-888, 253],
  [-885, 263],
  [-881, 268],
  [-874, 270],
  [-866, 265],
  [-863, 265],
  [-856, 260],
  [-855, 257],
  [-851, 254],
  [-850, 249]
 ];
 const east: XY[] = [
  [-862, 265],
  [-854, 264],
  [-850, 271],
  [-845, 278]
 ];
 const walls: XY[][] = [
  [
   [-886, 265],
   [-881, 271],
   [-874, 272],
   [-867, 267],
   [-863, 267]
  ],
  [
   [-860, 267],
   [-855, 266],
   [-851, 273],
   [-848, 278]
  ],
  [
   [-858, 263],
   [-852, 262],
   [-848, 269],
   [-841, 277]
  ],
  [
   [-852, 256],
   [-848, 253],
   [-847, 248]
  ]
 ];
 walk(k, path, 2.12, 0xbfb6a1, 0.235, 'solid', 0.32);
 walk(k, east, 1.78, 0xafa897, 0.225, 'solid', 0.32);
 walk(
  k,
  [
   [-851, 267],
   [-847, 272],
   [-843, 278]
  ],
  5.1,
  0x556e37,
  0.107,
  'asphalt',
  0.32
 );
 walk(
  k,
  [
   [-858, 263],
   [-852, 260],
   [-847, 258]
  ],
  3.3,
  0x708350,
  0.11,
  'asphalt',
  0.32
 );
 for (const edge of walls) {
  for (let i = 1; i < edge.length; i++) {
   const [x, z] = edge[i - 1],
    [u, v] = edge[i];
   const length = Math.hypot(u - x, v - z),
    steps = Math.ceil(length / 0.79);
   for (let j = 0; j < steps; j++) {
    const t = (j + 0.5) / steps,
     a = x + t * (u - x),
     b = z + t * (v - z);
    const y = k.height(a, b),
     dx = (u - x) / (2 * steps),
     dz = (v - z) / (2 * steps);
    const drop = y - Math.min(y, k.height(a - dx, b - dz), k.height(a + dx, b + dz));
    k.at([a, y, b], Math.atan2(z - v, u - x), () => {
     // Extend the footing downhill without changing the coping height.
     k.box([0, -0.29 - drop / 2, 0], [length / steps + 0.02, 1.39 + drop, 0.36], 0x8a8274);
     k.box([0, 0.43, 0], [length / steps - 0.008, 0.13, 0.49], 0xd1c5ae);
     const growth = 0.5 + 0.5 * Math.sin(a * 1.9 + b * 0.44);
     const shrub = new T.IcosahedronGeometry(0.53).scale(1.19, 0.68 + 0.48 * growth, 0.88);
     k.add(shrub, [0, 0.59 + 0.12 * growth, 0], growth > 0.53 ? 0x476035 : 0x61763e, 'leaves');
    });
   }
  }
 }
}

function evole(k: Kit) {
 terraces(k);
 for (const [id, h, p] of roofs) deck(k, p, h, h > 38);
 // Survey A7E2E4. The two lower storeys project beyond the top floor.
 for (const [a, b, c, d, n, first, end] of [
  [-854.1, 252.5, -859.1, 256.3, 2, 0, 3],
  [-867.1, 262.3, -872.1, 266, 2, 0, 3],
  [-859.4, 258.7, -864.6, 262.6, 3, 0, 2],
  [-859.2, 257.2, -866.2, 262.4, 3, 2, 3],
  [-859.1, 256.3, -859.4, 258.7, 1, 0, 2],
  [-864.6, 262.6, -867.1, 262.3, 1, 0, 2]
 ])
  front(k, [a, b], [c, d], L => {
   const levels = [28.17, 31.02, 33.98, 36.37],
    pitch = L / n,
    w = pitch - 0.48;
   for (const y of levels.slice(first, end + 1)) k.box([L / 2, y, 0.06], [L, 0.18, 0.45], cream);
   for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * pitch;
    for (let i = first; i < end; i++) {
     const h = levels[i + 1] - levels[i],
      y = levels[i] + h / 2;
     k.box([x, y, 0.09], [pitch, h - 0.12, 0.27], 0xe0d9c8);
     k.box([x, y, 0.246], [w, h - 0.56, 0.08], 0x31404b, k.random() < 0.33 ? 'pane' : 'solid');
     for (const s of [-1, 0, 1]) k.box([x + (s * w) / 2, y, 0.31], [0.066, h - 0.51, 0.09], cream);
     k.box([x, y + 0.24 * h, 0.31], [w, 0.06, 0.09], cream);
     k.box([x, levels[i] + 0.24, 0.34], [w + 0.16, 0.12, 0.34], cream);
     if (i === 1 && j === 1)
      for (let r = 0; r < 6; r++) k.box([x, levels[i + 1] - 0.29 - r * 0.105, 0.39], [w, 0.092, 0.09], 0xbeb5a0);
    }
   }
  });
 for (const [x, z] of [
  [-880, 271],
  [-869, 268],
  [-854, 257],
  [-846, 251],
  [-844, 243],
  [-886, 273]
 ]) {
  k.post([x, k.height(x, z) + 0.53, z], 0.115, 0.096, 1.06, iron);
  k.post([x, k.height(x, z) + 1.08, z], 0.099, 0.099, 0.16, cream, 8, 'lamp');
 }
 for (const [x, z, r] of [
  [-886, 248, 1.82],
  [-882, 242, 2.11],
  [-879, 231, 2.51],
  [-875, 237, 1.83],
  [-891, 260, 2.8],
  [-884, 272, 2.51],
  [-853, 265, 1.75],
  [-847, 244, 1.9],
  [-840, 275, 1.66],
  [-827, 245, 1.8]
 ])
  k.trees.push([x, z, r]);
}
