import {Kit, type XY, stone, cream, iron, oak, glass} from './shared/kit';
import {front, sash} from './shared/craft';
import {surface} from './jardin-place';
import {walk} from './shared/ground';
import {hopitalAxis as axis} from '../roads/centralRoads';
import * as T from 'three';

// On the mapped approach, 1.5 m past its last point 187.24, −173.46:
// just east of the crossing bars, which stay on the junction asphalt.
const mouth: XY = [188.64, -173.99];

const lime = [0xe4c794, 0xdcc3a4, 0xcaba93, 0xf0d9b0, 0xbec3ac];
const shutters = [0x40594a, 0x6a4740, 0x364b55, 0x495844, 0x55463d];
type Wall = [number, number, number, number, number, number, number, number];
// Individual wall planes, street level, eaves, number of bays and colour.
function residence(k: Kit, [a, b, c, d, base, top, n, id]: Wall, garden = false) {
 front(k, [a, b], [c, d], L => {
  const width = L / n,
   step = (top - base) / 4;
  k.box([L / 2, (base + top) / 2 - 0.41, 0.05], [L, top - base + 0.82, 0.16], lime[id]);
  for (const h of [base + 0.28, base + step, top - 0.33]) k.box([L / 2, h, 0.19], [L, 0.18, 0.37], cream);
  for (const x of [0.22, L - 0.22])
   for (let i = 0; i < Math.floor((top - base) / 0.58); i++) {
    k.box([x, base + 0.29 + i * 0.58, 0.17], [i % 2 === 0 ? 0.43 : 0.32, 0.552, 0.14], stone);
   }
  for (let j = 0; j < n; j++) {
   const x = width * (j + 0.5);
   const entrance = j === Math.floor((n - 1) / 2) && width > 2.49;
   for (let i = 0; i < 4; i++) {
    const h = base + i * step;
    if (i === 0 && entrance) {
     k.arch(x, h, 0.27, 1.91, step - 0.19, false, oak);
     for (const s of [-1, 1]) {
      k.box([x + s * 0.455, h + 1.23, 0.32], [0.85, 2.4, 0.095], 0x59382a);
      for (const v of [0.59, 1.74]) k.box([x + s * 0.455, h + v, 0.39], [0.64, 0.85, 0.063], v < 1 ? oak : glass);
      k.box([x + s * 0.13, h + 1.11, 0.47], [0.055, 0.39, 0.072], 0xb38c4c);
     }
     k.box([x, h + 0.02, 0.51], [2.12, 0.17, 0.83], cream);
     continue;
    }
    const shutter = i > 0 && width > 2.54 ? shutters[id] : 0;
    const w = width < 2.6 ? 0.94 : 1.08;
    sash(k, x, h + step * 0.515, 0.15, w, step * 0.58, shutter);
    k.box([x, h + step * 0.84, 0.25], [w + 0.4, 0.137, 0.25], cream);
    if (i === 1 && entrance) {
     k.box([x, h + 0.34, 0.62], [2.08, 0.19, 1.08], stone);
     for (const s of [-1, 1]) {
      k.bar([x + s * 0.89, h - 0.19, 0.27], [x + s * 0.89, h + 0.27, 1], 0.085, stone);
      k.box([x + s * 0.966, h + 1.32, 0.69], [0.063, 0.069, 0.96], iron);
     }
     k.box([x, h + 1.32, 1.15], [2, 0.068, 0.075], iron);
     for (let r = -6; r <= 6; r++) k.box([x + r * 0.16, h + 0.86, 1.15], [0.03, 0.92, 0.04], iron);
    }
    if (!i && !garden) {
     for (let r = -2; r <= 2; r++) k.box([x + r * 0.19, h + step * 0.4, 0.43], [0.028, step * 0.39, 0.031], iron);
     for (const v of [0.24, 0.58]) k.box([x, h + step * v, 0.426], [w + 0.09, 0.042, 0.071], iron);
    }
   }
  }
 });
}
// The car park south of the approach, inside and around the service loop
// (way 39607624). SWISSIMAGE © swisstopo (3 px/m) shows one asphalt surface
// with parked cars where the loop used to enclose a paved island. The outline
// is the loop widened by 3.6 m, stopped at the footway tip of the junction
// and short of the fountain.
// The bay lines are an estimate: the image shows the cars, not the paint.
function forecourt(k: Kit, dx: number, dz: number) {
 const length = Math.hypot(dx, dz),
  ux = dx / length,
  uz = dz / length;
 const ring = [
  [189.58, -171.5],
  [205.27, -177.46],
  [208.8, -175.4],
  [211, -169.4],
  [209.4, -162],
  [196.3, -157.8],
  [190, -158.5],
  [189.3, -163.4]
 ].map(([x, z]) => new T.Vector2(x, z));
 // Meet the rising approach along its south edge, then ease down to the ground.
 const level = (x: number, z: number) => {
  const a = x - mouth[0],
   b = z - mouth[1];
  const t = T.MathUtils.clamp((a * ux + b * uz) / length, 0, 1),
   south = b * ux - a * uz - 2.66;
  return k.height(x, z) + T.MathUtils.lerp(0.04 + 0.28 * t, 0.15, T.MathUtils.smoothstep(south, 0, 6));
 };
 // Share the vertices: the ground file is close to its size limit.
 function mesh(
  color: number,
  lift: number,
  fill: (corner: (x: number, z: number) => number, face: (...i: number[]) => void) => void
 ) {
  const coords: number[] = [],
   index: number[] = [],
   ids = new Map<string, number>();
  fill(
   (x, z) => {
    const key = x.toFixed(2) + ' ' + z.toFixed(2);
    if (!ids.has(key)) {
     ids.set(key, coords.length / 3);
     coords.push(x, level(x, z) + lift, z);
    }
    return ids.get(key)!;
   },
   (...i) => index.push(...i)
  );
  const geo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  k.pavement.add(geo, [0, 0, 0], color, 'asphalt');
 }
 mesh(0x656668, 0, (corner, face) => {
  function triangle(a: T.Vector2, b: T.Vector2, c: T.Vector2) {
   const ab = a.distanceToSquared(b),
    bc = b.distanceToSquared(c),
    ca = c.distanceToSquared(a);
   if (Math.max(ab, bc, ca) > 16) {
    if (bc > ab && bc >= ca) return triangle(b, c, a);
    if (ca > ab && ca > bc) return triangle(c, a, b);
    const m = a.clone().lerp(b, 0.5);
    triangle(a, m, c);
    triangle(m, b, c);
    return;
   }
   face(corner(a.x, a.y), corner(b.x, b.y), corner(c.x, c.y));
  }
  for (const [i, j, m] of T.ShapeUtils.triangulateShape(ring, [])) triangle(ring[i], ring[m], ring[j]);
 });
 // Two rows of four bays on a spine parallel to the approach, 0.12 m lines.
 mesh(0xe6e1d1, 0.03, (corner, face) => {
  const at = (u: number, v: number) => corner(197.6 + u * ux - v * uz, -169.6 + u * uz + v * ux);
  const line = (u: number, v: number, w: number, h: number) =>
   face(at(u, v), at(u, v + h), at(u + w, v), at(u + w, v), at(u, v + h), at(u + w, v + h));
  for (const u of [-5, 0]) line(u, -0.06, 5, 0.12);
  for (let u = -5; u <= 5; u += 2.5) for (const v of [-4.4, 0]) line(u - 0.06, v, 0.12, 4.4);
 });
}
export function hopital(k: Kit) {
 const walls: Wall[] = [
  [272.14, -217.8, 255.85, -208.86, 6.87, 21.4, 6, 0],
  [283.69, -224.28, 272.14, -217.8, 6.67, 21.51, 4, 3],
  [293.29, -229.7, 283.69, -224.28, 6.58, 21.22, 4, 1],
  [298.93, -233.03, 293.29, -229.7, 6.49, 21.24, 2, 1],
  [308.43, -238.88, 300.03, -233.72, 6.43, 21.26, 3, 1],
  [273.12, -207.01, 279.57, -210.7, 6.78, 19.57, 3, 4],
  [279.57, -210.7, 284.53, -213.53, 6.66, 19.67, 2, 2],
  [284.38, -213.79, 292.32, -218.38, 6.62, 19.45, 3, 2],
  [292.48, -218.12, 297.61, -221.03, 6.52, 19.73, 2, 2],
  [301.98, -223.4, 312.89, -229.96, 6.44, 20.89, 4, 3],
  [320.94, -234.44, 334.56, -242.21, 6.13, 21.14, 5, 0]
 ];
 for (const wall of walls) residence(k, wall);
 // The service loop meets this short approach at both ends. Keep the
 // mouths open, including the mapped crossing at the Hôtel-de-Ville end.
 // SWISSIMAGE shows plain junction asphalt up to the east kerb of Rue de
 // l'Hôtel-de-Ville, with the crossing just beyond it. The junction sheet
 // (hotelrue-place.ts) carries both. Start past the crossing, at the
 // level of the junction, and rise to the raised carriageway before the
 // footways begin. The 4 cm lift and the length of the rise are estimates.
 // From the junction's grey to the Faubourg's: no edge at the start.
 const dx = axis[0][0] - mouth[0],
  dz = axis[0][1] - mouth[1],
  across = 5.32 / Math.hypot(dx, dz);
 [0x636669, 0x646668, 0x656668].forEach((colour, part) => {
  const g = new T.PlaneGeometry(1, 1, 6, 5),
   p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
   const t = (p.getX(i) + 0.5 + part) / 3,
    s = p.getY(i) * across;
   const x = mouth[0] + t * dx + s * dz,
    z = mouth[1] + t * dz - s * dx;
   p.setXYZ(i, x, k.height(x, z) + 0.04 + 0.28 * t, z);
  }
  g.computeVertexNormals();
  k.pavement.add(g, [0, 0, 0], colour, 'asphalt');
 });
 forecourt(k, dx, dz);
 walk(k, axis, 11.4, 0xbfb29d, 0.25, 'asphalt');
 // Continue the two mapped access roads across the wide paving.
 walk(k, [axis[4], [337.7, -242.42]], 5.9, 0x646668, 0.31, 'asphalt');
 walk(k, [axis[5], [340.01, -259.12]], 3.4, 0x646668, 0.31, 'asphalt');
 walk(k, axis, 5.75, 0xe3d5b9, 0.29, 'asphalt');
 walk(k, axis, 5.32, 0x686868, 0.32, 'asphalt');
 for (const [x, z] of [
  [245, -201],
  [264, -211.6],
  [282, -222],
  [302, -233.3],
  [323, -246],
  [340, -256]
 ]) {
  k.lamp(x, k.height(x, z) + 0.23, z, 3.5);
 }
}

function fence(k: Kit, a: XY, b: XY) {
 front(k, a, b, L => {
  const count = Math.ceil(L / 2.45),
   w = L / count;
  for (let i = 0; i < count; i++) {
   const t = (i + 0.5) / count,
    x = t * L,
    y = k.height(b[0] + t * (a[0] - b[0]), b[1] + t * (a[1] - b[1]));
   k.box([x, y + 0.24, 0], [w + 0.01, 0.73, 0.39], stone);
   k.box([x, y + 0.63, 0], [w, 0.11, 0.5], cream);
   k.box([x - w / 2, y + 0.97, 0], [0.22, 1.35, 0.31], stone);
   for (const h of [0.78, 1.53]) k.box([x, y + h, 0], [w, 0.058, 0.054], iron);
   for (let j = 1; j < 11; j++) k.box([x + (j / 11 - 0.5) * w, y + 1.17, 0], [0.033, 0.94, 0.033], iron);
  }
 });
}

export function faubourglac(k: Kit) {
 residence(k, [284.18, -189.99, 267.98, -180.89, 6.71, 19.29, 5, 3], true);
 residence(k, [306.58, -205.31, 289.73, -195.54, 6.72, 19.93, 6, 0], true);
 surface(
  k,
  [
   [279, -149],
   [305, -164],
   [328, -178],
   [311, -208],
   [306, -205],
   [289, -195],
   [290, -194],
   [284, -190],
   [286, -186],
   [271, -177],
   [265, -174]
  ],
  0.12,
  0x778d46,
  false,
  true
 );
 walk(
  k,
  [
   [293, -156],
   [293, -157],
   [289, -164],
   [280, -179],
   [276, -186]
  ],
  1.96,
  0xc7b993,
  0.23,
  'asphalt'
 );
 walk(
  k,
  [
   [289, -164],
   [297, -168],
   [288, -184],
   [280, -179],
   [271, -174],
   [280, -159],
   [289, -164]
  ],
  1.26,
  0xc5b48e,
  0.24,
  'asphalt'
 );
 walk(
  k,
  [
   [308, -166],
   [295, -193],
   [308, -201]
  ],
  1.65,
  0xcdbea0,
  0.25,
  'asphalt'
 );
 walk(
  k,
  [
   [308, -201],
   [321, -178],
   [306, -170]
  ],
  1.24,
  0xc5b48e,
  0.24,
  'asphalt'
 );
 for (const [a, b] of [
  [
   [310, -168],
   [325, -176]
  ],
  [
   [298, -191],
   [306, -196]
  ],
  [
   [267, -172],
   [275, -158]
  ]
 ] as [XY, XY][]) {
  front(k, a, b, L => {
   const count = Math.ceil(L / 0.63);
   for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count,
     y = k.height(b[0] + t * (a[0] - b[0]), b[1] + t * (a[1] - b[1]));
    k.box(
     [L * t, y + 0.47, 0],
     [L / count + 0.01, 0.74 + 0.08 * k.random(), 0.78],
     i % 3 ? 0x50652d : 0x536a34,
     'leaves'
    );
   }
  });
 }
 for (const [x, z] of [
  [314, -175],
  [316, -176.3],
  [318, -177.6]
 ]) {
  surface(
   k,
   [
    [x - 0.93, z - 0.12],
    [x + 0.18, z - 0.84],
    [x + 0.88, z + 0.1],
    [x - 0.17, z + 0.86]
   ],
   0.19,
   0xa53949,
   true
  );
 }
 for (const [a, b] of [
  [
   [279, -149],
   [291.5, -156.2]
  ],
  [
   [294, -157.6],
   [305, -164]
  ],
  [
   [305, -164],
   [328, -178]
  ],
  [
   [305, -164],
   [290, -194]
  ]
 ] as [XY, XY][])
  fence(k, a, b);
 for (const [x, z, r] of [
  [273, -167, 3.7],
  [300, -165, 3.25],
  [307, -175, 4.37],
  [318, -181, 2.38],
  [306, -198, 2.92],
  [292, -180, 1.94]
 ]) {
  k.trees.push([x, z, r]);
 }
 for (const [x, z] of [
  [281, -173],
  [286, -176],
  [302, -187],
  [305, -188]
 ]) {
  k.bench(x, k.height(x, z) + 0.12, z, 0.51);
 }
}
