import * as T from 'three';
import {Kit, type Place, type XY} from './shared/kit';
import type {Geography} from '../data/geography';
import {front} from './shared/craft';
import {walk} from './shared/ground';

// Rue de l'Évole 36 to 50: eight terraced houses of the 1970s in
// exposed-aggregate concrete. See docs/sources.md.
// Simplified upper roof contours from the local swissBUILDINGS3D triangles,
// with the roof height and the surveyed level of the first terrace parapet.
const roofs: [string, number, XY[], number][] = [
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
  ],
  34.0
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
  ],
  28.6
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
  ],
  28.5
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
  ],
  28.8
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
  ],
  42.2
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
  ],
  36.8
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
  ],
  42.1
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
  ],
  36.6
 ]
];

const concrete = 0xa99d84,
 paving = 0x9c9585,
 brown = 0x47362b,
 lawn = 0x6c8345,
 hedge = 0x3f6230;
// Estimates from photographs: storey height, parapet and fascia depths,
// and how far each terrace steps out beyond the one above.
const storey = 2.7,
 parapet = 1.2,
 sill = 0.95,
 fascia = 1.15,
 step = [2.6, 4.3];
// The terraces face the lake, south-east. The hill side is a plain wall.
const lake: XY = [0.6, 0.8];

type Ring = {p: XY[]; n: XY[]; f: number[]};
function ring(points: XY[]): Ring {
 let area = 0;
 for (let i = 0; i < points.length; i++) {
  const [x, z] = points[i],
   [u, v] = points[(i + 1) % points.length];
  area += x * v - u * z;
 }
 const p = area > 0 ? points : [...points].reverse();
 const n = p.map(([x, z], i): XY => {
  const [u, v] = p[(i + 1) % p.length],
   L = Math.hypot(u - x, v - z);
  return [(v - z) / L, (x - u) / L];
 });
 const f = n.map(([x, z]) => Math.min(1, Math.max(0, (x * lake[0] + z * lake[1] + 0.45) / 0.45)));
 return {p, n, f};
}
// Move each edge outwards by its own distance and join the neighbours.
function grow({p, n, f}: Ring, distance: number, all = 0): XY[] {
 return p.map(([x, z], i) => {
  const j = (i + p.length - 1) % p.length;
  const a = f[j] * distance + all,
   b = f[i] * distance + all;
  const det = n[j][0] * n[i][1] - n[j][1] * n[i][0];
  let dx = (n[j][0] * a + n[i][0] * b) / 2,
   dz = (n[j][1] * a + n[i][1] * b) / 2;
  if (Math.abs(det) > 0.2) {
   dx = (a * n[i][1] - b * n[j][1]) / det;
   dz = (b * n[j][0] - a * n[i][0]) / det;
  }
  const reach = Math.hypot(dx, dz),
   most = 1.6 * Math.max(a, b) + 0.01;
  if (reach > most) {
   dx *= most / reach;
   dz *= most / reach;
  }
  return [x + dx, z + dz];
 });
}
function inside([x, z]: XY, p: XY[]) {
 let odd = false;
 for (let i = 0, j = p.length - 1; i < p.length; j = i++)
  if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0])
   odd = !odd;
 return odd;
}
function slab(k: Kit, p: XY[], y: number, color: number, kind: 'solid' | 'asphalt' = 'solid') {
 const shape = new T.Shape(p.map(([x, z]) => new T.Vector2(x, -z)));
 k.add(new T.ShapeGeometry(shape).rotateX(-Math.PI / 2), [0, y, 0], color, kind);
}
// The frame of one edge: x runs along it, z faces outwards.
function edge(k: Kit, p: XY[], i: number, fn: (length: number) => void) {
 front(k, p[i], p[(i + 1) % p.length], fn);
}
const middle = (p: XY[], i: number): XY => {
 const [x, z] = p[i],
  [u, v] = p[(i + 1) % p.length];
 return [(x + u) / 2, (z + v) / 2];
};

// Sliding glazing between solid piers, under the soffit of the floor above.
function bays(k: Kit, L: number, floor: number, head: number) {
 if (L < 2.2) return;
 const count = Math.max(1, Math.round(L / 4.8)),
  pitch = L / count,
  w = Math.min(pitch - 1, 3.7),
  h = head - floor - 0.34;
 for (let i = 0; i < count; i++) {
  const x = (i + 0.5) * pitch,
   y = floor + 0.06 + h / 2,
   draw = k.random();
  k.box([x, y, 0.05], [w, h, 0.07], 0x27323a, draw < 0.3 ? 'pane' : 'glass');
  k.fine(near => {
   near.box([x, head - 0.15, 0.1], [w + 0.12, 0.26, 0.14], brown);
   for (const s of [-1, 0, 1]) near.box([x + (s * w) / 2, y, 0.1], [0.07, h, 0.08], brown);
   // White louvred shutters stand folded beside some bays.
   if (draw > 0.82) near.box([x - w / 2 - 0.38, y, 0.1], [0.7, h, 0.06], 0xe4e2da);
  });
  // A few awnings are out.
  if (draw > 0.55 && draw < 0.68) k.add(new T.BoxGeometry(w, 0.05, 1.7).rotateX(0.3), [x, head - 0.42, 0.88], 0xc9c4b6);
 }
}
// Pairs of windows in the plain walls of the hill and street sides.
function windows(k: Kit, L: number, top: number, ground: number) {
 if (L < 3.6) return;
 const count = Math.round(L / 4.6);
 for (let y = top - 1.05; y > ground + 1.5; y -= storey)
  for (let i = 0; i < count; i++) {
   const x = ((i + 0.5) * L) / count;
   k.box([x, y, 0.04], [1.9, 1.3, 0.06], 0x27323a, k.random() < 0.25 ? 'pane' : 'glass');
   k.fine(near => {
    near.box([x, y, 0.07], [0.07, 1.3, 0.06], brown);
    near.box([x, y + 0.71, 0.07], [2, 0.12, 0.1], brown);
   });
  }
}
// A frameless glass balustrade in its white channel. The finishes have no
// clear glass, so the panels are drawn by their joints and top edge.
function glassRail(k: Kit, L: number, y: number, z: number) {
 k.box([L / 2, y + 0.1, z], [L, 0.2, 0.09], 0xd3d5d1);
 k.fine(near => {
  near.box([L / 2, y + 1.14, z], [L, 0.025, 0.03], 0xb7cbc7);
  const panels = Math.max(1, Math.round(L / 1.5));
  for (let i = 0; i <= panels; i++) near.box([(L * i) / panels, y + 0.67, z], [0.02, 0.94, 0.03], 0xb7cbc7);
 });
}

function house(k: Kit, index: number, rings: Ring[]) {
 const [, H, , T1] = roofs[index],
  r = rings[index];
 const count = r.p.length;
 // Another roof or the hillside at this spot, if it reaches this height.
 const blocked = (at: XY, y: number) =>
  k.height(...at) > y || roofs.some(([, h], j) => j !== index && h > y && inside(at, rings[j].p));
 const timber = index % 3 === 1 ? 0x5a4331 : 0x94734c;
 const garden = H < 38;

 // The roof edge: a deep fascia over a timber soffit.
 const eave = grow(r, 0.55, 0.12);
 slab(k, eave, H - fascia + 0.01, brown);
 for (let i = 0; i < count; i++)
  edge(k, eave, i, L => {
   k.box([L / 2, H - fascia / 2 + 0.03, -0.12], [L + 0.12, fascia + 0.06, 0.24], concrete);
   if (garden) glassRail(k, L, H + 0.06, -0.14);
  });
 // The top floor stands on the surveyed wall line.
 for (let i = 0; i < count; i++)
  edge(k, r.p, i, L => {
   if (r.f[i] > 0.5) bays(k, L, T1 - sill, H - fascia);
   else if (r.f[i] < 0.12) windows(k, L, H - fascia, k.height(...middle(r.p, i)));
  });

 for (let tier = 0; tier < step.length; tier++) {
  const top = T1 - tier * storey,
   floor = top - sill,
   below = floor - storey;
  const band = grow(r, step[tier]),
   wall = grow(r, step[tier] - 0.55);
  const open = r.p.map((_, i) => r.f[i] > 0.12 && !blocked(middle(band, i), top - 1.5));
  if (!open.some(Boolean)) break;
  slab(k, band, floor + 0.03, paving);
  slab(k, band, top - parapet + 0.01, brown);
  for (let i = 0; i < count; i++) {
   if (!open[i]) continue;
   edge(k, band, i, L => {
    k.box([L / 2, top - parapet / 2, -0.11], [L + 0.1, parapet, 0.22], concrete);
    // Two timber rails above the parapet, and what grows over it.
    k.fine(near => {
     for (const y of [0.17, 0.36]) near.box([L / 2, top + y, -0.11], [L, 0.09, 0.05], timber);
     const posts = Math.ceil(L / 1.6);
     for (let j = 0; j <= posts; j++) near.box([(L * j) / posts, top + 0.2, -0.11], [0.04, 0.42, 0.04], brown);
    });
    for (let x = 1.2; x < L - 0.8; x += 2.5) {
     const size = 0.42 + 0.4 * k.random();
     if (k.random() < 0.58)
      k.add(
       new T.IcosahedronGeometry(size).scale(1.25, 0.85, 1),
       [x + k.random(), top + 0.25 * size, -0.55],
       [0x4d6a35, 0x5f7a3c, 0x3f5a33, 0x7b8a4a][Math.floor(k.random() * 4)],
       'leaves'
      );
    }
   });
   // The wall of the floor below, down to its own terrace or to the ground.
   const ground = k.height(...middle(wall, i));
   const last = tier === step.length - 1 || blocked(middle(grow(r, step[tier + 1]), i), top - storey - 1.5);
   const foot = last ? Math.min(below, ground) - 2.5 : below;
   edge(k, wall, i, L => {
    k.box([L / 2, (top - parapet + foot) / 2, -0.13], [L + 0.06, top - parapet - foot, 0.26], concrete);
    if (below > ground - 0.3) bays(k, L, below, top - parapet);
   });
  }
 }
}

// A chimney block with its turning cowls.
function chimney(k: Kit, x: number, y: number, z: number) {
 k.at([x, y, z], 0.64, () => {
  k.box([0, 0.6, 0], [1.5, 1.2, 1], concrete);
  k.fine(near => {
   for (const s of [-0.4, 0.4]) near.post([s, 1.4, 0], 0.17, 0.12, 0.4, 0xb4b8ba, 8);
  });
 });
}
function shrubs(k: Kit, y: number, list: number[][]) {
 for (const [x, z, r] of list)
  k.add(new T.IcosahedronGeometry(r, 1).scale(1, 0.8, 1), [x, y + 0.6 * r, z], r > 1 ? 0x47633a : 0x5d7740, 'leaves');
}

// What stands on the four garden roofs, read off SWISSIMAGE.
function gardens(k: Kit) {
 for (const [, h, p] of roofs) if (h < 38) slab(k, p, h + 0.05, lawn, 'asphalt');
 const low = 31.33,
  high = 36.46;
 // No. 46: a timber play hut, a slide and a bench.
 k.at([-858.5, low, 277.5], 0.64, () => {
  for (const s of [-1, 1]) k.add(new T.BoxGeometry(2.4, 2.7, 0.07).rotateX(-s * 0.47), [0, 1.18, s * 0.62], 0x9a7a52);
  k.box([0, 2.4, 0], [2.5, 0.1, 0.3], 0xc9703a);
  k.box([0, 0.35, 0], [2.3, 0.08, 1.9], 0x8a6c48);
 });
 k.at([-868.5, low, 286], -0.93, () => {
  k.add(new T.BoxGeometry(0.55, 0.06, 3).rotateX(0.5), [0, 0.75, 0.2], 0x4f8a4a);
  k.box([0, 0.75, -1.3], [0.7, 1.5, 0.5], 0x8a6c48);
 });
 k.bench(-872.3, low, 276.8, 2.2);
 k.bench(-856, low, 283.5, -0.93);
 chimney(k, -852.8, low, 285.2);
 chimney(k, -864.6, low, 270.6);
 shrubs(k, low, [
  [-862.5, 286.5, 1.1],
  [-870.8, 280.2, 0.7],
  [-855.2, 271.8, 0.8]
 ]);
 // No. 44: a garden shelter, a table-tennis table and benches.
 k.at([-862, high, 252], 0.64, () => {
  for (const x of [-1.9, 1.9]) for (const z of [-1.5, 1.5]) k.box([x, 1.05, z], [0.14, 2.1, 0.14], brown);
  k.add(new T.CylinderGeometry(0.1, 3.3, 1.1, 4).rotateY(Math.PI / 4), [0, 2.65, 0], 0x5b4334);
 });
 k.at([-877, high, 260.5], 0.64, () => {
  k.box([0, 0.74, 0], [2.74, 0.06, 1.52], 0x596a70);
  k.box([0, 0.37, 0], [1.9, 0.72, 0.08], 0x3c4245);
 });
 k.bench(-872.2, high, 258.2, 0.64);
 k.bench(-867.5, high, 261.6, 0.64);
 chimney(k, -873.3, high, 263.3);
 chimney(k, -858.3, high, 250.6);
 shrubs(k, high, [
  [-869.5, 246.8, 1.2],
  [-879, 255.5, 0.9],
  [-856.5, 246, 0.8]
 ]);
 // No. 42: setts, two roof lights, benches and the brown flue.
 k.at([-836.3, low, 261.3], 0.64, () => {
  k.box([0, 0.08, 0], [8.2, 0.06, 6.4], 0x9d978c);
 });
 for (const [x, z] of [
  [-841, 258],
  [-838.2, 262.2]
 ])
  k.box([x, low + 0.25, z], [1.1, 0.4, 1.1], 0xe6e9ea);
 chimney(k, -835.8, low, 265.2);
 k.bench(-831.2, low, 262.5, -0.93);
 k.post([-843.6, low + 1.3, 262.2], 0.2, 0.2, 2.6, 0x7a5238, 10);
 k.post([-843.6, low + 2.75, 262.2], 0.27, 0.27, 0.3, 0x2f2f30, 10);
 shrubs(k, low, [
  [-832.4, 258, 1.2],
  [-836.8, 255.2, 0.8],
  [-839.5, 266, 0.7]
 ]);
 // No. 38: a lawn with a path, a giant chessboard and tables.
 k.at([-820.3, low, 242.8], 0.64, () => {
  k.box([0, 0.08, 0], [5.6, 0.06, 5], 0x9d978c);
 });
 k.at([-803, low, 233], 0.64, () => {
  k.box([0, 0.08, 0], [3.4, 0.06, 3.4], 0x4c4d4f);
  k.fine(near => {
   for (let i = 0; i < 64; i++)
    if ((i + (i >> 3)) % 2) near.box([((i % 8) - 3.5) * 0.4, 0.1, ((i >> 3) - 3.5) * 0.4], [0.4, 0.05, 0.4], 0xe9e6dc);
  });
 });
 k.box([-814.8, low + 0.4, 245.2], [1.7, 0.75, 1.5], 0xd9d6cc);
 k.bench(-821.6, low, 238, 0.64);
 chimney(k, -798.4, low, 236.2);
 shrubs(k, low, [
  [-814.5, 229.2, 1.3],
  [-817.8, 236.2, 1.1],
  [-810.8, 240.3, 1.2],
  [-803.5, 238.4, 0.8]
 ]);
}

// The four upper roofs carry solar panels (SWISSIMAGE).
function panels(k: Kit) {
 for (const [, h, p] of roofs) {
  if (h < 38) continue;
  slab(k, p, h + 0.05, 0x323f58);
  const u = p.reduce((v, [x]) => v + x, 0) / p.length,
   v = p.reduce((a, [, z]) => a + z, 0) / p.length;
  k.at([u, h + 0.08, v], 0.638, () => {
   const size = p.length > 11 ? 5 : 4;
   for (let i = -size; i <= size; i++)
    for (let j = -2; j <= 2; j++) {
     k.box([i * 1.28, 0, j * 1.76], [1.27, 0.09, 1.75], 0x92949a);
     k.box([i * 1.28, 0.058, j * 1.76], [1.2, 0.055, 1.67], 0x242f46);
    }
  });
  chimney(k, u + 2.2, h, v + 3.4);
 }
}

// Between the houses: the deck over the car park, three light wells with
// their parapets, the clipped hedges and the garden trees. Positions from
// SWISSIMAGE; the extent of the deck is an estimate.
function grounds(k: Kit) {
 const deck: XY[] = [
  [-856.5, 256.8],
  [-851.8, 252.9],
  [-845.3, 256.6],
  [-845.7, 261.3],
  [-849.5, 264.2]
 ];
 slab(k, deck, 31.3, paving);
 slab(k, deck, 30.2, brown);
 for (let i = 0; i < deck.length; i++)
  edge(k, deck, i, L => {
   k.box([L / 2, 30.75, -0.12], [L + 0.1, 1.1, 0.24], concrete);
   if (i > 2) glassRail(k, L, 31.3, -0.14);
  });
 for (const [x, z] of [
  [-853.6, 258.6],
  [-849.6, 261.6],
  [-848.6, 256.6]
 ]) {
  const y = k.height(x, z) - 0.3;
  k.box([x, (30.2 + y) / 2, z], [0.36, 30.2 - y, 0.36], concrete);
 }
 for (const [x, z, a, b] of [
  [-818, 229, 3.4, 2.6],
  [-846.3, 249.3, 2.9, 2.3],
  [-871.7, 241.3, 2.6, 2.3]
 ]) {
  const well: XY[] = [0, 1, 2, 3, 4, 5].map(i => {
   const c = Math.cos((i * Math.PI) / 3) * a,
    s = Math.sin((i * Math.PI) / 3) * b;
   return [x + 0.8 * c + 0.6 * s, z - 0.6 * c + 0.8 * s];
  });
  const y = Math.max(...well.map(q => k.height(...q)));
  slab(k, well, y + 0.1, 0x17191b);
  for (let i = 0; i < 6; i++) edge(k, well, i, L => k.box([L / 2, y - 0.4, 0], [L + 0.2, 2.6, 0.22], concrete));
 }
 for (const [x, z, u, v, w] of [
  [-829, 251, -821, 259, 3],
  [-851, 263.3, -844, 272.7, 3],
  [-854.7, 236.7, -850.3, 244.7, 2.4]
 ]) {
  const L = Math.hypot(u - x, v - z),
   parts = Math.ceil(L / 2.5);
  for (let i = 0; i < parts; i++) {
   const t = (i + 0.5) / parts,
    a = x + t * (u - x),
    b = z + t * (v - z);
   k.at([a, k.height(a, b) + 0.75, b], Math.atan2(z - v, u - x), () =>
    k.box([0, 0, 0], [L / parts + 0.05, 2.3, w], hedge, 'leaves')
   );
  }
 }
 for (const [x, z, r] of [
  [-878.7, 218.7, 3],
  [-876, 237, 2.8],
  [-877.3, 229.3, 2.2],
  [-852.3, 221, 2],
  [-885, 257.5, 2.5],
  [-826.3, 216.7, 2.5],
  [-837.3, 208, 3.4],
  [-844.3, 278.7, 1.7],
  [-891, 260, 2.8]
 ])
  k.trees.push([x, z, r]);
}

// The street side. Metres along the retaining wall from (−829, 271) towards
// the north-east, and out from its face towards the street (SWISSIMAGE).
const street = (t: number, s: number): XY => [-829 + 0.773 * t + 0.635 * s, 271 - 0.635 * t + 0.773 * s];
const wallEnds = [-21, 54.5],
 roadway = 19.72,
 yaw = Math.atan2(0.635, 0.773);
// The street runs level below the wall; the 4 m ground grid drew a bank.
function streetGrade(g: Geography) {
 const t = g.coreTerrain!;
 for (let i = 0; i < t.heights.length; i++) {
  const x = t.minX + ((i % t.columns) * t.width) / (t.columns - 1) + 829;
  const z = t.minZ + (Math.floor(i / t.columns) * t.depth) / (t.rows - 1) - 271;
  const along = 0.773 * x - 0.635 * z,
   out = 0.635 * x + 0.773 * z;
  const blend = Math.min(1, (along - wallEnds[0] + 2) / 4, (wallEnds[1] + 2 - along) / 4);
  if (blend > 0 && out > -4.2 && out < 6.6) t.heights[i] -= blend * Math.max(0, t.heights[i] - 429 - roadway);
 }
}
// The wall holds the garden above the street: stone under Virginia creeper,
// with a clipped hedge along its top.
function streetWall(k: Kit, far = false) {
 for (let t = wallEnds[0]; t < wallEnds[1]; t += 2.5) {
  const length = Math.min(2.5, wallEnds[1] - t),
   m = t + length / 2;
  const top = Math.min(k.height(...street(m, -7.5)), roadway + 3.6) + 0.04,
   h = top - roadway + 0.5;
  const door = m > 49.6 && m < 54;
  const [x, z] = street(m, 0);
  k.at([x, top, z], yaw, () => {
   k.box([0, -h / 2, -2.5], [length + 0.03, h, 5], 0x9a927f);
   k.box([0, 0.02, -2.5], [length + 0.03, 0.05, 5], lawn);
   if (far) return;
   if (!door) k.box([0, -h / 2 + 0.3, 0.07], [length + 0.03, h - 0.5, 0.16], 0x3d5c2d, 'leaves');
   k.box([0, 0.5, -0.65], [length + 0.03, 1.05, 1.1], hedge, 'leaves');
  });
 }
}
function shelter(k: Kit, [x, z]: XY, turn: number, y: number) {
 k.at([x, y, z], yaw + turn, () => {
  for (const s of [-2.6, 0, 2.6]) k.box([s, 1.2, -0.8], [0.08, 2.4, 0.08], 0x4b5054);
  k.box([0, 2.45, -0.1], [5.6, 0.08, 1.9], 0x7f8e90);
  k.box([0, 1.25, -0.8], [5.2, 1.9, 0.03], 0x566a6e, 'glass');
  k.fine(near => {
   near.box([0, 0.45, -0.55], [2.4, 0.06, 0.4], 0x7b6a55);
   near.box([2.75, 2.45, -0.1], [0.08, 0.14, 1.9], 0x4b5054);
   near.box([-2.75, 2.45, -0.1], [0.08, 0.14, 1.9], 0x4b5054);
  });
 });
}
function streetSide(k: Kit) {
 streetWall(k);
 // Asphalt from the wall to the kerb, the light pad of the waste point
 // and five parking bays.
 walk(k, [street(wallEnds[0], 3.1), street(20, 3.1), street(wallEnds[1], 3.1)], 6.4, 0x66676a, 0.07, 'asphalt');
 const [px, pz] = street(40, 3.3);
 k.at([px, roadway + 0.11, pz], yaw, () => {
  k.box([0, 0, 0], [8, 0.05, 5.4], 0xbdb8aa);
  // Five half-buried containers and the clothing bank.
  for (let i = 0; i < 5; i++) {
   k.box([-3 + i * 1.55, 0.72, 1], [1.45, 1.4, 1.5], 0x596067);
   k.fine(near => {
    near.box([-3 + i * 1.55, 1.47, 1], [1.5, 0.12, 1.55], 0x43494f);
    near.box([-3 + i * 1.55, 1.05, 0.23], [0.5, 0.3, 0.04], [0x3f74b5, 0x5b9a4a, 0x8a8f94, 0xd8b13a, 0x7a5b3c][i]);
   });
  }
  k.box([4.9, 0.95, 1.3], [1.1, 1.9, 1], 0xb9bcc0);
 });
 k.fine(near => {
  for (let i = 0; i <= 5; i++) {
   const [x, z] = street(21.2 + i * 2.75, 3.2);
   near.at([x, roadway + 0.1, z], yaw, () => near.box([0, 0, 0], [0.1, 0.02, 5], 0x4f7fc0));
  }
 });
 // The garage door in the wall, painted as a round blue door in 2025. The
 // mural itself is only evoked.
 const [dx, dz] = street(51.8, 0.1);
 k.at([dx, roadway, dz], yaw, () => {
  k.box([0, 1.25, 0], [3.5, 2.5, 0.12], 0xd6b57c);
  k.fine(near => {
   near.add(new T.CylinderGeometry(0.85, 0.85, 0.05, 20).rotateX(Math.PI / 2), [-0.45, 1.15, 0.08], 0x3b78b5);
   near.add(new T.CylinderGeometry(1, 1, 0.04, 20).rotateX(Math.PI / 2), [-0.45, 1.15, 0.065], 0x7a5236);
   near.box([1.2, 1.1, 0.07], [0.8, 2, 0.04], 0x8c6a45);
  });
 });
 // The pine on the bank above the door, about 15 m tall.
 const [tx, tz] = [-789, 231.5],
  ty = k.height(tx, tz);
 k.post([tx, ty + 4, tz], 0.3, 0.2, 8, 0x5a4636, 8);
 for (let i = 0; i < 5; i++)
  k.add(new T.ConeGeometry(3.6 - i * 0.55, 3.6, 9), [tx, ty + 6 + i * 2.1, tz], i % 2 ? 0x2f4a30 : 0x375436, 'leaves');
 // The two bus shelters, one on each side of the street.
 for (const [at, turn] of [
  [street(13.3, 3.4), 0],
  [street(33.5, 18.4), Math.PI]
 ] as [XY, number][])
  shelter(k, at, turn, k.height(...at) + 0.12);
}

export const place: Place = {
 draw: evole,
 far: k => streetWall(k, true),
 grade(g) {
  evoleGrade(g);
  streetGrade(g);
 }
};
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

function evole(k: Kit) {
 const rings = roofs.map(([, , p]) => ring(p));
 for (let i = 0; i < roofs.length; i++) house(k, i, rings);
 gardens(k);
 panels(k);
 grounds(k);
 streetSide(k);
}
