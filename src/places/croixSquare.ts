import * as T from 'three';
import {type Kit, type P, type XY, cream, glass, iron, oak} from './shared/kit';
import {front} from './shared/craft';
import {croixLevel, wallEnd, wallLine} from './croixLevels';

// Fronts and fittings read from free photographs (2008 to 2026, listed in
// docs/sources.md) on the surveyed walls. Window sizes, ornaments and the
// colours are interpreted.
const lift = 0.29,
 setts = 0x7b5f56,
 pale = 0xbbb3a3,
 yellow = 0xc8a873,
 rust = 0x9a4a3e,
 gold = 0xd9a83a;

/** A flat outline, split until it follows both levels. */
function sheet(k: Kit, outline: XY[], high: boolean) {
 const flat = new T.ShapeGeometry(new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)))),
  p = flat.attributes.position,
  out: number[] = [];
 const split = (t: XY[]) => {
  const long = [0, 1, 2].map(i => Math.hypot(t[i][0] - t[(i + 1) % 3][0], t[i][1] - t[(i + 1) % 3][1])),
   i = long.indexOf(Math.max(...long));
  if (long[i] < 1.5) {
   for (const [x, z] of t) {
    // Meet the existing Trésor and Moulins paving over the last two metres.
    const edge = high ? z + 144.7 + (x + 2.4) * (3.6 / 6.23) : -127.9 - (x - 1.2) * (1.5 / 7.2) - z;
    const y = croixLevel(x, z, high) + lift;
    const blend = x < (high ? -2.4 : 1.2) ? 0 : Math.max(0, Math.min(1, 1 - edge / 2));
    out.push(x, y + blend * (k.height(x, z) + 0.276 - y), z);
   }
   return;
  }
  const a = t[i],
   b = t[(i + 1) % 3],
   c = t[(i + 2) % 3],
   m: XY = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  split([a, m, c]);
  split([m, b, c]);
 };
 for (let i = 0; i < flat.index!.count; i += 3)
  split([0, 1, 2].map(j => [p.getX(flat.index!.getX(i + j)), -p.getY(flat.index!.getX(i + j))]));
 const g = new T.BufferGeometry();
 g.setAttribute('position', new T.Float32BufferAttribute(out, 3));
 g.setIndex(Array.from({length: out.length / 3}, (_, i) => i));
 g.computeVertexNormals();
 k.pavement.add(g, [0, 0, 0], setts);
}
/** A strip between two lines of points. */
function ribbon(k: Kit, a: P[], b: P[], color: number) {
 const points: number[] = [],
  index: number[] = [];
 a.forEach((p, i) => {
  points.push(...p, ...b[i]);
  if (i) index.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
 });
 const g = new T.BufferGeometry().setIndex(index);
 g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
 g.computeVertexNormals();
 k.add(g, [0, 0, 0], color);
}
/** An outline standing on its own ground, such as a terrace or a basin. */
function slab(k: Kit, outline: XY[], y: number, h: number, color: number, hole?: XY[]) {
 const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)));
 if (hole) shape.holes.push(new T.Path(hole.map(([x, z]) => new T.Vector2(x, -z))));
 k.add(new T.ExtrudeGeometry(shape, {depth: h, bevelEnabled: false}).rotateX(-Math.PI / 2), [0, y, 0], color);
}
function railing(k: Kit, a: P, b: P, wave = false) {
 const L = Math.hypot(b[0] - a[0], b[2] - a[2]),
  n = Math.ceil(L / 0.15);
 for (const h of [0.12, 0.95]) k.bar([a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], 0.025, iron, 4);
 k.fine(f => {
  for (let i = 0; i <= n; i++) {
   const [x, y, z] = a.map((v, j) => v + ((b[j] - v) * i) / n);
   if (i % 10 === 0 || i === n) f.box([x, y + 0.5, z], [0.05, 1, 0.05], iron);
   else if (!wave || i % 2) f.box([x, y + 0.53, z], [0.018, 0.84, 0.018], iron);
   else
    for (const s of [0, 1, 2, 3])
     f.bar(
      [x + (s % 2 ? 0.03 : -0.03), y + 0.12 + s * 0.21, z],
      [x + (s % 2 ? -0.03 : 0.03), y + 0.33 + s * 0.21, z],
      0.011,
      iron,
      4
     );
  }
 });
}

// Cream rays fan out from the inner foot of each red hotel shutter.
const rays = (() => {
 const shape: T.Shape[] = [];
 const edge = (a: number): [number, number] => {
  const c = Math.cos(a),
   s = Math.sin(a),
   r = Math.min(c ? 1 / Math.abs(c) : 9, s ? 1 / Math.abs(s) : 9);
  return [c * r, s * r];
 };
 for (let i = 0; i < 6; i++) {
  const a = ((i + 0.25) * Math.PI) / 12,
   b = a + Math.PI / 24;
  shape.push(new T.Shape([new T.Vector2(0.03, 0.03), new T.Vector2(...edge(a)), new T.Vector2(...edge(b))]));
 }
 return new T.ShapeGeometry(shape);
})();

function opening(
 k: Kit,
 x: number,
 y: number,
 w: number,
 h: number,
 trim: number,
 shutter = 0,
 sun = false,
 closed = false
) {
 k.box([x, y, 0.17], [w + 0.3, h + 0.3, 0.12], trim);
 k.box([x, y - h / 2 - 0.13, 0.24], [w + 0.4, 0.12, 0.26], trim);
 if (closed) k.box([x, y, 0.26], [w, h, 0.07], shutter);
 else {
  k.box([x, y, 0.215], [w, h, 0.05], glass, k.random() > 0.62 ? 'pane' : 'solid');
  k.box([x, y, 0.25], [0.07, h, 0.04], cream);
  k.box([x, y + h * 0.2, 0.25], [w, 0.05, 0.04], cream);
  k.fine(f => {
   for (const s of [-1, 1]) f.box([x + s * (w / 2 - 0.03), y, 0.25], [0.06, h, 0.04], cream);
   f.box([x, y - h * 0.17, 0.25], [w, 0.03, 0.035], cream);
  });
 }
 if (!shutter || closed) return;
 for (const s of [-1, 1]) {
  const u = x + s * (w * 0.75 + 0.17);
  k.box([u, y, 0.24], [w / 2, h, 0.06], shutter);
  if (sun) k.add(rays, [u - (s * w) / 4, y - h / 2, 0.274], 0xe6d6b0, 'solid', [(s * w) / 2, h, 1]);
  else
   k.fine(f => {
    for (let i = 0; i < 9; i++) f.box([u, y + (h * (i - 4)) / 9.6, 0.275], [w * 0.4, 0.035, 0.03], shutter);
   });
 }
}
interface House {
 a: XY;
 b: XY;
 /** Foot of the wall and eaves. */
 base: number;
 top: number;
 /** Window rows: middle height and window height. */
 rows: XY[];
 bays: number;
 wall: number;
 trim: number;
 shutter: number;
 width?: number;
 sun?: boolean;
 /** Floor bands and corner stones. */
 bands?: number[];
 closed?: number[];
}
function house(k: Kit, h: House, ground?: (L: number, pitch: number) => void) {
 front(k, h.a, h.b, L => {
  const pitch = L / h.bays,
   w = h.width ?? 1.05;
  k.box([L / 2, (h.base + h.top) / 2 - 0.3, 0.05], [L, h.top - h.base + 0.6, 0.14], h.wall);
  for (const y of h.bands ?? []) k.box([L / 2, y, 0.16], [L, 0.2, 0.16], h.trim);
  for (const x of [0.2, L - 0.2]) k.box([x, (h.base + h.top) / 2, 0.13], [0.4, h.top - h.base, 0.08], h.trim);
  k.box([L / 2, h.top - 0.12, 0.3], [L, 0.24, 0.46], h.trim);
  h.rows.forEach(([y, t], r) => {
   for (let i = 0; i < h.bays; i++)
    opening(k, (i + 0.5) * pitch, y, w, t, h.trim, h.shutter, h.sun, h.closed?.includes(r * 10 + i));
  });
  ground?.(L, pitch);
 });
}
/** An arched shop opening, its foot on a street that may slope. */
function arcade(k: Kit, x: number, y: number, w: number, h: number, trim: number, fill: number = glass) {
 k.box([x, y + h / 2 + 0.05, 0.15], [w + 0.5, h + 0.5, 0.1], trim);
 k.arch(x, y, 0.215, w, h, false, fill);
 if (fill === glass)
  k.fine(f => {
   f.box([x, y + h / 2, 0.24], [0.07, h - 0.1, 0.05], oak);
   f.box([x, y + h - w / 2, 0.24], [w, 0.07, 0.05], oak);
   f.box([x, y + 0.2, 0.24], [w, 0.4, 0.06], oak);
  });
}
/** A round-headed canvas blind. */
function blind(k: Kit, x: number, y: number, w: number, color: number) {
 k.add(new T.SphereGeometry(w / 2, 14, 6, 0, Math.PI, 0, Math.PI / 2).scale(1, 0.78, 0.8), [x, y, 0.2], color);
}

export const banneretWall: [XY, XY] = [
 [-11, -125.2],
 [-3.9, -127.1]
];
function fronts(k: Kit) {
 // The hotel behind the fountain, its street side and its low shop wing.
 const sunny = {trim: yellow, wall: 0xe8dcbc, shutter: rust, sun: true};
 const rows: XY[] = [
  [14.75, 1.65],
  [17.45, 1.6],
  [20.05, 1.35]
 ];
 const bands = [10.75, 13.45, 13.75, 16.2, 16.5, 18.8, 19.1];
 house(
  k,
  {a: [-22, -134.8], b: [-19.6, -127.8], base: 10.4, top: 21.4, rows, bays: 3, width: 1.12, bands, ...sunny},
  (L, u) => {
   for (let i = 0; i < 3; i++) opening(k, (i + 0.5) * u, 11.95, 1.2, 2.2, yellow);
   for (let i = 0; i <= 3; i++) k.box([Math.min(L - 0.1, Math.max(0.1, i * u)), 16, 0.13], [0.16, 10.6, 0.07], yellow);
  }
 );
 house(
  k,
  {
   a: [-31.2, -131.5],
   b: [-22.6, -134.6],
   base: 10.6,
   top: 22.3,
   rows: rows.slice(0, 3),
   bays: 3,
   bands: bands.slice(1),
   ...sunny
  },
  (_, u) => {
   for (let i = 0; i < 3; i++) opening(k, (i + 0.5) * u, 12.6 + (2 - i) * 0.25, 1, 1.4, yellow);
  }
 );
 house(k, {
  a: [-20.2, -126.9],
  b: [-26.4, -123.7],
  base: 7.3,
  top: 21.7,
  rows: [[11.9, 1.6], ...rows],
  bays: 2,
  bands: bands.slice(1),
  ...sunny
 });
 // Dormers on the steep lower slope of its roof.
 front(k, [-22.4, -134.1], [-20.1, -127.3], L => {
  for (const s of [-1, 0, 1])
   k.at([L / 2 + s * 1.95, 22.75, -0.75], 0, () => {
    k.box([0, 0, 0], [1.25, 1.35, 1.6], 0x4a3a33);
    k.box([0, 0, 0.82], [0.95, 1.1, 0.06], cream);
    for (const d of [-1, 1]) k.box([d * 0.22, 0, 0.86], [0.38, 0.95, 0.04], glass);
    k.box([0, 0.75, 0.05], [1.5, 0.16, 1.85], 0x4a3a33);
   });
 });
 const wing = 0xb1aa9b;
 front(k, [-20, -135.4], [-18, -130], L => {
  k.box([L / 2, 9.1, 0.03], [L, 3.5, 0.1], wing);
  for (const [x, w] of [
   [1.35, 1.75],
   [3.7, 2.1]
  ]) {
   k.box([x, 9.05, 0.09], [w, 2.15, 0.06], oak);
   k.box([x, 9.05, 0.13], [w - 0.2, 1.95, 0.05], glass, 'pane');
   k.box([x, 9.05, 0.16], [0.07, 1.95, 0.04], oak);
  }
  k.box([L / 2, 10.72, 0.08], [L + 0.1, 0.22, 0.34], pale);
  railing(k, [0, 10.83, 0.1], [L, 10.83, 0.1]);
  // Climbing roses along the terrace.
  for (let i = 0; i < 16; i++) {
   const x = 0.3 + (i * (L - 0.6)) / 15,
    r = 0.24 + 0.16 * k.random(),
    h = 11.35 + 0.3 * k.random();
   k.summer(s => s.add(new T.IcosahedronGeometry(r, 1), [x, h, 0.22], i % 3 ? 0x4c6b35 : 0x5d7c3f, 'leaves'));
   k.fine(f =>
    f.summer(s => {
     for (let j = 0; j < 3; j++)
      s.add(new T.IcosahedronGeometry(0.06), [x + 0.5 * s.random() - 0.25, 11.2 + 0.6 * s.random(), 0.5], 0xf0dcd4);
    })
   );
  }
 });
 front(k, [-18, -130], [-20.2, -126.9], L => {
  k.box([L / 2, 9.1, 0.03], [L, 3.5, 0.1], wing);
  k.box([L / 2, 8.9, 0.09], [1.5, 2.3, 0.06], oak);
  k.box([L / 2, 8.9, 0.13], [1.25, 2.1, 0.05], glass);
  k.box([L / 2, 10.72, 0.08], [L + 0.1, 0.22, 0.34], pale);
  railing(k, [0, 10.83, 0.1], [L, 10.83, 0.1]);
 });
 slab(
  k,
  [
   [-22, -134.8],
   [-20, -135.4],
   [-18, -130],
   [-20.2, -126.9]
  ],
  10.9,
  0.12,
  0x7d6f60
 );
 for (const z of [-132.4, -130]) {
  const x = -20 - (z + 131) * 0.36;
  k.summer(s => {
   s.post([x, 12, z], 0.03, 0.03, 2.5, oak, 6);
   s.post([x, 13.15, z], 1.15, 0.08, 0.42, 0xb3222b, 10);
  });
 }
 // The vertical sign above Rue du Château.
 front(k, [-22.6, -134.6], [-20, -135.4], L => {
  k.box([L - 0.35, 17, 0.95], [0.1, 4.2, 0.85], 0x6d1f33);
  for (const y of [15.2, 18.8]) k.box([L - 0.35, y, 0.5], [0.04, 0.05, 1], iron);
 });

 // North side, from the tower down to the corner of Rue des Moulins.
 const grey = 0xa9a9a0;
 house(
  k,
  {
   a: [-17, -142.8],
   b: [-27.8, -138],
   base: 9.6,
   top: 24.9,
   rows: [
    [15.7, 1.65],
    [18.35, 1.6],
    [20.9, 1.5],
    [23.3, 1.15]
   ],
   bays: 6,
   width: 0.95,
   wall: 0xe3cfa2,
   trim: yellow,
   shutter: grey,
   bands: [14.2],
   closed: [33]
  },
  (_, u) => {
   for (let i = 0; i < 6; i++) {
    const x = (i + 0.5) * u,
     y = croixLevel(-27.8 + x * 0.914, -140, true) + lift;
    arcade(k, x, y, 1.45, Math.min(2.7, 13.9 - y), yellow, i === 1 ? 0x5c3423 : glass);
   }
  }
 );
 house(
  k,
  {
   a: [-11.3, -143.2],
   b: [-17, -142.8],
   base: 8.8,
   top: 24.8,
   rows: [
    [14.1, 1.7],
    [17.2, 1.7],
    [20.2, 1.6],
    [23, 1.3]
   ],
   bays: 2,
   width: 1.25,
   wall: 0xefe6d2,
   trim: yellow,
   shutter: 0xb0634a
  },
  (_, u) => {
   arcade(k, u / 2, 9.85, 1.7, 2.6, yellow, 0x8c3a26);
   arcade(k, u * 1.5, 9.35, 2, 2.9, yellow);
   blind(k, u * 1.5, 11.2, 2.2, 0xcdb078);
  }
 );
 const corner = {top: 21.75, wall: 0xb4b1a9, trim: yellow, shutter: 0xe3e0d6};
 const high: XY[] = [
  [13.9, 2],
  [17, 1.9],
  [20, 1.5]
 ];
 house(
  k,
  {a: [-2.4, -144.7], b: [-11.3, -143.2], base: 7.4, rows: high, bays: 4, bands: [12.4, 15.5], closed: [3], ...corner},
  L => {
   k.box([L / 2, 9.6, 0.13], [L, 4.6, 0.08], pale);
   for (const [i, x] of [1.75, 4.45, 7.15].entries()) {
    const y = croixLevel(-11.3 + x, -143, true) + lift + (i === 1 ? 0 : 0.35);
    arcade(k, x, y, i === 1 ? 1.35 : 1.75, 11.75 - y, yellow, glass);
    blind(k, x, 11, i === 1 ? 1.5 : 1.95, i === 1 ? 0x2c3a52 : 0x34549a);
   }
  }
 );
 house(
  k,
  {a: [-4.14, -151.96], b: [-2.38, -144.7], base: 7, rows: high, bays: 3, bands: [12.4, 15.5], ...corner},
  (L, u) => {
   k.box([L / 2, 9.5, 0.13], [L, 4.6, 0.08], pale);
   for (let i = 0; i < 3; i++) arcade(k, (i + 0.5) * u, 7.6, 1.6, 3.4, yellow, i === 2 ? oak : glass);
  }
 );
 // East side of the crossing: cream walls with grey-green shutters.
 const east = {
  top: 19.4,
  rows: [
   [12.5, 1.75],
   [15.4, 1.7],
   [18, 1.35]
  ] as XY[],
  wall: 0xeadfc0,
  trim: yellow,
  shutter: 0x9fac9f,
  bands: [10.85]
 };
 const shops = (n: number) => (L: number, _u: number) => {
  for (let i = 0; i < n; i++) {
   const x = ((i + 0.5) * L) / n,
    w = L / n - 0.75;
   k.box([x, 8.95, 0.16], [w + 0.3, 3.1, 0.1], i % 2 ? 0x33414a : 0x5a3c2c);
   k.box([x, 9, 0.225], [w, 2.75, 0.05], glass, i % 2 ? 'solid' : 'pane');
   k.box([x, 7.65, 0.24], [w, 0.4, 0.12], pale);
  }
 };
 house(k, {a: [6.1, -140], b: [17, -143], base: 6.8, bays: 5, ...east}, shops(4));
 house(k, {a: [7.05, -134.5], b: [5.44, -139.7], base: 6.8, bays: 2, ...east}, shops(2));

 // South side. Red-shuttered house on its own terrace.
 house(
  k,
  {
   a: [-21.2, -122.6],
   b: [-11.1, -125.7],
   base: 7,
   top: 22.4,
   rows: [
    [14.4, 1.75],
    [17.6, 1.7],
    [20.6, 1.4]
   ],
   bays: 4,
   wall: 0xefe2ba,
   trim: yellow,
   shutter: 0xb5776a
  },
  L => {
   k.box([L / 2, 10.9, 0.1], [L, 3.6, 0.1], yellow);
   for (const [x, w] of [
    [2.9, 4],
    [7.6, 3.2]
   ]) {
    k.box([x, 10.6, 0.17], [w, 2.6, 0.08], 0x3d2c24);
    k.box([x, 10.6, 0.22], [w - 0.2, 2.4, 0.05], glass, 'pane');
    k.box([x, 10.6, 0.25], [0.08, 2.4, 0.04], 0x3d2c24);
   }
   k.add(new T.BoxGeometry(5, 0.07, 1.4).rotateX(0.3), [2.9, 12.1, 0.8], 0xe9dfc6);
   k.box([2.9, 11.78, 1.46], [5, 0.22, 0.05], 0xe9dfc6);
  }
 );
 banneretFront(k);
 bookbinder(k);
}

// Hôtel du Banneret, 1609: stepped Renaissance windows under shell pediments.
function banneretFront(k: Kit) {
 const wall = 0xdcc07f,
  carved = 0xb99a62,
  frame = 0x5d4a40;
 front(k, ...banneretWall, L => {
  const floor = 8.62;
  k.box([L / 2, 13.8, 0.05], [L, 13.7, 0.14], wall);
  k.fine(f => {
   for (let r = 0; r < 25; r++)
    for (let x = r % 2 ? 0.1 : 0.7; x < L - 1; x += 1.3 + 0.5 * f.random())
     f.box(
      [x + 0.55, floor + 0.3 + r * 0.47, 0.123],
      [1.05, 0.43, 0.012],
      [0xd6b877, 0xe0c689, 0xd2b26f][Math.floor(3 * f.random())]
     );
  });
  for (const y of [12.75, 15.75, 18.85]) k.box([L / 2, y, 0.17], [L, 0.14, 0.2], carved);
  k.box([L / 2, 20.6, 0.28], [L, 0.24, 0.5], carved);
  k.bar([L - 0.08, 8.6, 0.2], [L - 0.08, 20.5, 0.2], 0.05, iron, 6);
  const pediment = (x: number, y: number, w: number, h: number) => {
   k.add(
    new T.ShapeGeometry(new T.Shape([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), new T.Vector2(0, h)])),
    [x, y, 0.2],
    wall
   );
   for (const s of [-1, 1]) k.bar([x + (s * w) / 2, y, 0.25], [x, y + h, 0.25], 0.055, carved, 5);
   k.box([x, y, 0.24], [w, 0.09, 0.2], carved);
   k.fine(f => {
    for (let i = 1; i < 8; i++) {
     const a = (i * Math.PI) / 8;
     f.bar(
      [x, y + 0.06, 0.22],
      [x + 0.62 * h * Math.cos(a), y + 0.06 + 0.62 * h * Math.sin(a), 0.22],
      0.022,
      carved,
      4
     );
    }
   });
  };
  // Windows as groups of narrow lights between stone mullions.
  const lights = (x: number, y: number, n: number, w: number, h: number, cross = false) => {
   k.box([x, y, 0.15], [n * w + 0.28, h + 0.28, 0.1], carved);
   k.box([x, y, 0.21], [n * w, h, 0.04], glass, 'pane');
   for (let i = 0; i <= n; i++) k.box([x + (i - n / 2) * w, y, 0.23], [0.12, h, 0.1], carved);
   if (cross) k.box([x, y + h * 0.14, 0.23], [n * w, 0.12, 0.1], carved);
   k.fine(f => {
    for (let i = 0; i < n; i++)
     for (const s of [-1, 1]) f.box([x + (i + 0.5 - n / 2) * w + s * (w / 2 - 0.1), y, 0.235], [0.05, h, 0.03], frame);
    for (const t of [-0.3, -0.08, 0.3]) f.box([x, y + h * t, 0.232], [n * w, 0.03, 0.02], cream);
   });
  };
  lights(2.05, 13.65, 3, 0.62, 1.3);
  lights(4.2, 13.65, 3, 0.62, 1.3);
  lights(5.75, 13.65, 1, 0.7, 1.3);
  k.box([3.75, 14.6, 0.18], [5.35, 0.34, 0.14], carved);
  k.fine(f => {
   for (let i = 0; i < 24; i++) f.add(new T.IcosahedronGeometry(0.075), [1.25 + i * 0.217, 14.6, 0.26], wall);
  });
  pediment(2.05, 14.82, 2.2, 0.62);
  pediment(4.25, 14.82, 2.2, 0.62);
  pediment(5.8, 14.82, 0.95, 0.48);
  lights(3.75, 17.05, 4, 0.64, 1.75, true);
  k.box([3.75, 18.25, 0.18], [3, 0.3, 0.14], carved);
  k.box([3.75, 18.45, 0.24], [3.3, 0.1, 0.24], carved);
  lights(2.9, 19.7, 2, 0.55, 0.95);
  lights(5.1, 19.7, 2, 0.55, 0.95);
  // Broad basket arch and the carved door.
  const arch = new T.Shape();
  arch.absellipse(0, 0, 1.8, 1.25, 0, Math.PI, false);
  arch.lineTo(-1.8, -1.2);
  arch.lineTo(1.8, -1.2);
  k.add(new T.ShapeGeometry(arch, 16), [2.75, floor + 1.25, 0.15], glass, 'pane');
  k.add(
   new T.TubeGeometry(
    new T.CatmullRomCurve3(
     arch
      .getPoints(16)
      .slice(0, 17)
      .map(p => new T.Vector3(p.x, p.y, 0))
    ),
    24,
    0.09,
    6
   ),
   [2.75, floor + 1.25, 0.17],
   carved
  );
  for (const x of [-0.9, 0, 0.9]) k.box([2.75 + x, floor + 1.15, 0.18], [0.07, 2.1, 0.05], 0x4c2a22);
  k.box([2.75, floor + 1.3, 0.18], [3.5, 0.08, 0.05], 0x4c2a22);
  k.box([6.15, floor + 1.45, 0.15], [1.5, 2.9, 0.1], carved);
  k.box([6.15, floor + 1.05, 0.21], [1, 2.1, 0.06], 0x4c2618);
  k.fine(f => {
   for (const s of [-1, 1])
    for (const y of [0.5, 1.5]) f.box([6.15 + s * 0.23, floor + y, 0.25], [0.34, 0.75, 0.03], 0x5d3122);
  });
  pediment(6.15, floor + 2.95, 1.55, 0.6);
  // Flower boxes on the terrace rail and the wrought sign.
  k.bar([L - 0.35, 14.2, 0.2], [L - 0.35, 14.2, 1.3], 0.025, iron, 5);
  k.box([L - 0.35, 13.75, 0.95], [0.04, 0.6, 0.5], iron);
 });
}
// The narrow house on the corner of Rue du Trésor, its painted shopfront
// raised on a terrace above vaulted cellars.
function bookbinder(k: Kit) {
 const paint = 0xd9cdc4,
  floor = 9.5;
 front(k, [-3.9, -127.1], [1.2, -127.9], L => {
  k.box([L / 2, 12.2, 0.05], [L, 11, 0.12], 0xdabd82);
  k.box([L / 2, 17.6, 0.25], [L, 0.22, 0.5], yellow);
  opening(k, L / 2, 15.7, 1.2, 1.7, yellow, 0xe9e4da);
  k.box([L / 2, floor + 1.75, 0.16], [4.3, 3.5, 0.12], paint);
  for (const s of [-1, 1]) {
   k.box([L / 2 + s * 1.75, floor + 1.65, 0.26], [0.55, 3.3, 0.12], 0xe7ded5);
   k.box([L / 2 + s * 0.95, floor + 1.55, 0.24], [0.8, 2.3, 0.05], glass, 'pane');
  }
  k.box([L / 2, floor + 1.35, 0.25], [0.95, 2.7, 0.08], 0xc3b4aa);
  k.box([L / 2, floor + 3.45, 0.3], [4.6, 0.3, 0.3], 0xe7ded5);
  const gable = new T.Shape([new T.Vector2(-2.3, 0), new T.Vector2(2.3, 0), new T.Vector2(0, 0.8)]);
  k.add(new T.ExtrudeGeometry(gable, {depth: 0.2, bevelEnabled: false}), [L / 2, floor + 3.6, 0.15], paint);
  for (const s of [-1, 1]) k.bar([L / 2 + s * 2.35, floor + 3.6, 0.35], [L / 2, floor + 4.45, 0.35], 0.07, 0xe7ded5, 5);
  // Terrace, cellar arch and the steps down to the restaurant.
  k.box([2.4, (7 + floor) / 2, 1.15], [4.6, floor - 7, 2.2], 0xb39c74);
  k.box([2.4, floor - 0.06, 1.2], [4.75, 0.14, 2.35], pale);
  k.arch(1.3, 7.5, 2.27, 1.1, 1.5, false, 0x2d2521);
  for (let i = 0; i < 6; i++) {
   const h = floor - (i + 1) * 0.235;
   k.box([4.85 + i * 0.3, (h + 7) / 2, 1.45], [0.32, h - 7, 1.5], pale);
  }
  railing(k, [0.1, floor, 2.25], [4.65, floor, 2.25]);
  railing(k, [0.1, floor, 0.3], [0.1, floor, 2.25]);
  railing(k, [4.7, floor, 2.2], [6.5, floor - 1.4, 2.2]);
 });
}

// The banneret by Laurent Perroud, 1581: basin, pedestal, column and knight.
export const basinAt: P = [-14.94, 8.04, -134.85];
export const basinYaw = 0.218;
export const waterOutline: XY[] = rounded(2.6, 1.32, 0.75);
/** A trough: square at the wall, rounded towards the square. */
function rounded(a: number, b: number, r: number): XY[] {
 const p: XY[] = [
  [-a, -b],
  [a, -b]
 ];
 for (const [x, s] of [
  [a - r, 0],
  [r - a, Math.PI / 2]
 ])
  for (let i = 0; i <= 6; i++) {
   const t = s + (i * Math.PI) / 12;
   p.push([x + r * Math.cos(t), b - r + r * Math.sin(t)]);
  }
 return p;
}
function fountain(k: Kit) {
 const chalk = 0xb3ab9b;
 k.at(basinAt, basinYaw, () => {
  slab(k, rounded(2.85, 1.6, 0.95), -0.35, 1.42, chalk, waterOutline);
  slab(k, rounded(2.92, 1.67, 1), 1.04, 0.09, 0x544a40, rounded(2.62, 1.35, 0.76));
  slab(k, rounded(2.9, 1.65, 0.98), 1.12, 0.1, chalk, waterOutline);
  slab(k, waterOutline, -0.2, 0.5, 0x5e6a55);
  k.fine(f => {
   for (const x of [-1.75, 0, 1.75]) f.box([x, 0.5, 1.61], [1.45, 0.62, 0.03], 0xbcb4a4);
  });
  // Granite step and bollards on the square's side.
  k.box([-0.9, 0.02, 2], [3.9, 0.3, 0.85], 0xb1a99b);
  for (const x of [-2.75, -0.9, 0.95]) {
   k.post([x, 0.42, 2.55], 0.21, 0.17, 0.95, chalk, 12);
   k.add(new T.SphereGeometry(0.17, 12, 6, 0, 2 * Math.PI, 0, Math.PI / 2), [x, 0.89, 2.55], chalk);
  }
  // Small second trough beside the wall.
  k.box([3.75, 0.3, -1.05], [1.5, 1, 1], chalk);
  k.box([3.75, 0.81, -1.05], [1.2, 0.02, 0.7], 0x3f5347);
  // Pedestal and the single iron spout.
  k.box([0.1, 1.1, 0], [0.98, 2.7, 0.98], 0xa9a292);
  k.box([0.1, 2.5, 0], [1.2, 0.14, 1.2], 0x9b968a);
  k.box([0.1, 2.62, 0], [1.34, 0.14, 1.34], 0xaaa598);
  k.bar([0.1, 1.72, 0.45], [0.1, 1.72, 1.02], 0.045, iron, 8);
  k.bar([0.1, 1.72, 0.98], [0.1, 1.6, 1.04], 0.04, iron, 8);
  k.add(new T.SphereGeometry(0.13, 10, 8), [0.1, 1.78, 0.55], iron);
  k.box([0.1, 1.24, 0.78], [1.6, 0.22, 0.28], 0x4e6268);
  k.summer(s => {
   for (let i = 0; i < 9; i++)
    s.add(
     new T.IcosahedronGeometry(0.13),
     [-0.6 + i * 0.175, 1.42, 0.78],
     i % 3 ? 0x5a7a3c : 0xb8323a,
     i % 3 ? 'leaves' : 'solid'
    );
  });
 });
 const [x, y, z] = basinAt;
 k.at([x + 0.1, y + 2.69, z], Math.PI / 2 - 0.12, () => column(k));
}
function column(k: Kit) {
 const red = 0x8f3a30,
  steel = 0xb0a99b,
  dark = 0x3b3330,
  leaf = 0xc2964a;
 k.box([0, 0.17, 0], [0.86, 0.34, 0.86], red);
 // Turned profiles: gilded foot, painted shaft and the bell of the capital.
 const turn = (points: [number, number][], color: number) =>
  k.add(
   new T.LatheGeometry(
    points.map(([r, y]) => new T.Vector2(r, y)),
    16
   ),
   [0, 0, 0],
   color
  );
 turn(
  [
   [0.4, 0.34],
   [0.4, 0.46],
   [0.31, 0.52],
   [0.34, 0.74],
   [0.27, 1.12],
   [0.29, 1.16],
   [0.25, 1.2]
  ],
  leaf
 );
 turn(
  [
   [0.25, 1.2],
   [0.235, 2.12]
  ],
  0xb9b1a0
 );
 turn(
  [
   [0.235, 2.12],
   [0.3, 2.16],
   [0.3, 2.21],
   [0.24, 2.25],
   [0.27, 2.42],
   [0.42, 2.6]
  ],
  red
 );
 k.post([0, 2.66, 0], 0.5, 0.52, 0.12, red, 8);
 k.post([0, 2.76, 0], 0.47, 0.4, 0.1, steel, 10);
 for (let i = 0; i < 8; i++)
  k.at([0, 0, 0], (i * Math.PI) / 4, () => {
   // Leaves lie against the foot and curl under the capital.
   k.fine(f => {
    f.add(new T.SphereGeometry(0.13, 8, 7).scale(0.75, 2.3, 0.4), [0, 0.82, 0.29], i % 2 ? leaf : red);
    f.add(new T.SphereGeometry(0.1, 8, 7).scale(0.8, 1.7, 0.5).rotateX(0.5), [0, 2.4, 0.31], leaf);
    f.add(new T.SphereGeometry(0.05, 7, 5), [0, 2.54, 0.42], i % 2 ? leaf : steel);
    f.bar([0, 1.2, 0.245], [0, 2.12, 0.232], 0.022, i % 2 ? red : leaf, 5);
    f.add(new T.TorusGeometry(0.1, 0.022, 5, 8, Math.PI).rotateX(Math.PI), [0, 2.06, 0.25], i % 2 ? leaf : dark);
   });
  });
 k.add(new T.SphereGeometry(0.17, 12, 8).scale(1, 1.25, 0.3), [0, 1.68, 0.25], gold);
 k.add(new T.SphereGeometry(0.07, 8, 6).scale(1, 1.5, 0.3), [0, 1.67, 0.3], dark);
 for (const s of [-1, 1]) k.bar([s * 0.04, 1.7, 0.31], [s * 0.12, 1.78, 0.29], 0.024, dark, 5);
 // The knight, about 1.9 m, right hand on the banner and left on the sword.
 k.at([0, 2.8, 0], 0, () => {
  for (const [s, hose] of [
   [-1, 0x24523f],
   [1, 0xc23b2a]
  ]) {
   k.add(new T.SphereGeometry(0.075, 9, 6).scale(0.8, 0.7, 1.7), [s * 0.17, 0.05, 0.07], dark);
   k.bar([s * 0.165, 0.06, 0], [s * 0.15, 0.32, 0], 0.052, hose, 10, 0.078);
   k.bar([s * 0.15, 0.32, 0], [s * 0.145, 0.52, 0.02], 0.078, hose, 10, 0.066);
   k.add(new T.SphereGeometry(0.078, 10, 7), [s * 0.145, 0.53, 0.03], steel);
   k.bar([s * 0.145, 0.52, 0.02], [s * 0.1, 0.92, 0], 0.085, steel, 10, 0.125);
   k.fine(f => {
    for (let i = 0; i < 4; i++)
     f.post([s * (0.14 - i * 0.01), 0.6 + i * 0.08, 0.01], 0.1 + i * 0.01, 0.092 + i * 0.01, 0.02, 0x878e95, 10);
   });
   // Shoulder, upper arm.
   k.add(new T.SphereGeometry(0.1, 10, 8).scale(1, 0.85, 1.05), [s * 0.235, 1.42, 0], steel);
   k.add(new T.SphereGeometry(0.06, 8, 6).scale(1.1, 0.7, 1), [s * 0.235, 1.485, 0.02], leaf);
   k.bar([s * 0.25, 1.4, 0], [s * 0.37, 1.16, -0.03], 0.072, steel, 9, 0.062);
   k.add(new T.SphereGeometry(0.068, 9, 6), [s * 0.37, 1.15, -0.03], steel);
  }
  k.bar([-0.37, 1.15, -0.03], [-0.36, 1.2, 0.24], 0.06, steel, 9, 0.045);
  k.add(new T.SphereGeometry(0.055, 8, 6), [-0.36, 1.21, 0.27], 0xd9a47c);
  k.bar([0.37, 1.15, -0.03], [0.24, 1, 0.14], 0.06, steel, 9, 0.045);
  k.add(new T.SphereGeometry(0.055, 8, 6), [0.22, 0.99, 0.16], 0xd9a47c);
  // Tassets, belt and the gilded breastplate.
  k.post([0, 0.92, 0], 0.235, 0.17, 0.22, steel, 14);
  k.post([0, 1.03, 0], 0.178, 0.178, 0.035, leaf, 14);
  k.add(new T.SphereGeometry(0.22, 14, 10).scale(1, 1.18, 0.78), [0, 1.26, 0], steel);
  k.add(new T.SphereGeometry(0.14, 12, 8).scale(1, 0.95, 0.45), [0, 1.31, 0.122], leaf);
  k.fine(f => {
   for (let i = -3; i <= 3; i++) f.bar([0, 1.12, 0.185], [i * 0.05, 1.4, 0.155], 0.009, 0xf0d27a, 4);
  });
  k.post([0, 1.5, 0], 0.09, 0.075, 0.1, steel, 10);
  // Head, dark beard and the plumed hat.
  k.add(new T.SphereGeometry(0.105, 12, 9).scale(0.92, 1.18, 1), [0, 1.65, 0.01], 0xd9a47c);
  k.add(new T.SphereGeometry(0.085, 10, 7).scale(0.95, 1.15, 0.8), [0, 1.585, 0.055], 0x33241c);
  k.add(new T.SphereGeometry(0.108, 10, 7).scale(1, 1.05, 0.85), [0, 1.66, -0.035], 0x33241c);
  k.add(new T.SphereGeometry(0.02, 6, 5), [0, 1.655, 0.115], 0xd9a47c);
  k.fine(f => {
   for (const s of [-1, 1]) f.add(new T.SphereGeometry(0.012, 6, 5), [s * 0.036, 1.69, 0.106], dark);
  });
  k.post([0, 1.75, 0], 0.19, 0.17, 0.03, 0x5c5b57, 14);
  k.add(new T.SphereGeometry(0.115, 12, 7).scale(1, 0.85, 1), [0, 1.78, 0], 0x5c5b57);
  k.add(new T.SphereGeometry(0.07, 8, 6).scale(0.6, 0.8, 1.3), [0.1, 1.78, -0.08], red);
  // Sword, banner pole with its metal flag, and the small gilded bear.
  k.bar([0.3, 1.06, 0.16], [0.44, 0.34, -0.34], 0.017, dark, 6, 0.01);
  k.bar([0.2, 1.02, 0.12], [0.34, 1.02, 0.22], 0.014, gold, 5);
  k.bar([-0.37, 0.02, 0.28], [-0.37, 2.75, 0.28], 0.017, dark, 6);
  k.add(new T.ConeGeometry(0.035, 0.16, 6), [-0.37, 2.83, 0.28], steel);
  k.box([-0.37, 2.44, 0.05], [0.025, 0.46, 0.42], 0xd8b34a);
  k.box([-0.37, 2.44, 0.05], [0.035, 0.26, 0.08], dark);
  k.box([-0.37, 2.48, 0.05], [0.035, 0.08, 0.28], dark);
  k.add(new T.SphereGeometry(0.12, 9, 7).scale(0.9, 1.5, 0.9), [0.14, 0.24, -0.24], gold);
  k.add(new T.SphereGeometry(0.095, 9, 7), [0.16, 0.48, -0.2], gold);
  k.add(new T.SphereGeometry(0.05, 7, 5), [0.18, 0.46, -0.11], gold);
  for (const s of [-1, 1]) k.add(new T.SphereGeometry(0.03, 6, 4), [0.16 + s * 0.07, 0.56, -0.21], gold);
 });
}

function paving(k: Kit) {
 const end: XY = [wallEnd, wallLine(wallEnd)],
  // Both sheets meet again under the end stone of the wall.
  join: XY = [wallEnd + 0.25, wallLine(wallEnd + 0.25)],
  far: XY = [6.4, -140.6];
 sheet(
  k,
  [
   [-36, -136],
   [-33.2, -135.9],
   [-28.2, -140.5],
   [-27.8, -138],
   [-17, -142.8],
   [-11.3, -143.2],
   [-2.4, -144.7],
   [3.83, -148.3],
   [4.2, -149.4],
   far,
   join,
   end,
   [-20, -135.4],
   [-22.6, -134.6],
   [-31.2, -131.5],
   [-36, -129.6]
  ],
  true
 );
 sheet(
  k,
  [
   [-20, -135.4],
   end,
   join,
   far,
   [7.05, -134.5],
   [8.4, -129.4],
   [1.2, -127.9],
   [-3.9, -127.1],
   [-11, -125.2],
   [-21.2, -122.6],
   [-23, -121.6],
   [-26, -123.9],
   [-20.2, -126.9],
   [-18, -130]
  ],
  false
 );
 // Wall and coping between the two levels, higher towards the hotel.
 const xs = Array.from({length: 11}, (_, i) => -20 + (i * (wallEnd + 20)) / 10),
  foot = (dz: number, y: (x: number) => number): P[] => xs.map(x => [x, y(x), wallLine(x) + dz]),
  crest = (x: number) => croixLevel(x, -141, true) + lift + 0.22;
 const face = 0xaaa28f;
 ribbon(
  k,
  foot(0.14, crest),
  foot(0.14, () => 7.4),
  face
 );
 ribbon(
  k,
  foot(-0.2, () => 7.6),
  foot(-0.2, crest),
  face
 );
 ribbon(k, foot(-0.27, crest), foot(0.22, crest), pale);
 ribbon(
  k,
  foot(0.22, crest),
  foot(0.22, x => crest(x) - 0.16),
  pale
 );
 const [a, b] = [xs[0] + 0.2, wallEnd - 0.1];
 k.at([wallEnd + 0.05, crest(wallEnd) - 0.5, wallLine(wallEnd)], basinYaw, () =>
  k.box([0, 0, 0], [0.5, 1.35, 0.6], pale)
 );
 for (let i = 0; i < 4; i++) {
  const u = a + ((b - a) * i) / 4,
   v = a + ((b - a) * (i + 1)) / 4;
  railing(k, [u, crest(u), wallLine(u)], [v, crest(v), wallLine(v)], true);
 }
 // Terraces in front of the south side, with their steps.
 const granite = 0xaaa49a;
 slab(
  k,
  [
   [-20.6, -122.9],
   [-16.1, -127.8],
   [-12.2, -129.2],
   [-11.05, -125.6]
  ],
  7,
  2.05,
  0xb7ab93
 );
 slab(
  k,
  [
   [-20.7, -122.9],
   [-16.1, -127.95],
   [-12, -129.35],
   [-10.95, -125.6]
  ],
  9.02,
  0.1,
  pale
 );
 railing(k, [-20.4, 9.12, -123.3], [-16.1, 9.12, -127.8]);
 railing(k, [-16.1, 9.12, -127.8], [-12.2, 9.12, -129.2]);
 front(k, ...banneretWall, L => {
  for (let i = 0; i < 3; i++)
   k.box([L / 2 + 0.7, 8.54 - i * 0.17 - 0.75, 1.15 + i * 0.17], [L - 1.4, 1.5, 2.3 + i * 0.34], granite);
  railing(k, [1.75, 8.54, 2.15], [4.6, 8.54, 2.15]);
  for (const x of [2.1, 3.2, 4.3]) {
   k.box([x, 9.3, 2.3], [0.85, 0.2, 0.26], cream);
   k.summer(s => {
    for (let j = 0; j < 4; j++)
     s.add(
      new T.IcosahedronGeometry(0.13),
      [x - 0.3 + j * 0.2, 9.46, 2.3],
      j % 2 ? 0x5a7a3c : 0xb0607c,
      j % 2 ? 'leaves' : 'solid'
     );
   });
  }
 });
}

/** A round table and its chairs, without a parasol. */
function tables(k: Kit) {
 for (const [x, z] of [
  [-10.2, -135.3],
  [-8.4, -134.2],
  [-10.6, -133.1],
  [-8, -132],
  [-10.4, -131]
 ])
  k.at([x, croixLevel(x, z, false) + lift, z], 0.4 + x, () => {
   k.summer(t => {
    t.box([0, 0.74, 0], [0.75, 0.04, 0.75], 0xeeeae0);
    t.post([0, 0.37, 0], 0.04, 0.04, 0.74, iron, 6);
   });
   k.fine(near =>
    near.summer(f => {
     f.post([0, 0.02, 0], 0.24, 0.24, 0.04, iron, 8);
     for (let i = 0; i < 4; i++)
      f.at([0, 0, 0], (i * Math.PI) / 2, () => {
       f.box([0, 0.45, 0.72], [0.42, 0.04, 0.42], 0x3a3433);
       f.box([0, 0.72, 0.92], [0.42, 0.3, 0.035], 0x3a3433);
       for (const s of [-0.18, 0.18]) for (const d of [0.54, 0.91]) f.box([s, 0.23, d], [0.03, 0.45, 0.03], iron);
      });
    })
   );
  });
}
/** Lanterns on wires between the houses. */
function lanterns(k: Kit) {
 for (const [a, b, t] of [
  [[-13, 18.6, -125.4], [-9, 18.4, -143.4], 0.42],
  [[-3.6, 17.2, -127.4], [-20.5, 18.8, -130.4], 0.55],
  [[5.6, 17.4, -138.5], [-2.6, 17.6, -145], 0.5]
 ] as [P, P, number][]) {
  const p = a.map((v, i) => v + (b[i] - v) * t) as P;
  p[1] -= 0.7;
  k.bar(a, p, 0.012, iron, 4);
  k.bar(p, b, 0.012, iron, 4);
  const [x, y, z] = p;
  k.post([x, y - 0.2, z], 0.02, 0.02, 0.4, iron, 5);
  k.post([x, y - 0.48, z], 0.3, 0.07, 0.24, iron, 6);
  k.post([x, y - 0.88, z], 0.15, 0.27, 0.56, 0xffe7bb, 6, 'lamp');
  k.post([x, y - 1.18, z], 0.08, 0.17, 0.08, iron, 6);
 }
}
export function croixSquare(k: Kit) {
 paving(k);
 fountain(k);
 fronts(k);
 tables(k);
 lanterns(k);
 k.lamp(-5.2, 8, -129.9, 3.6);
}

/** Carved and painted names: the restaurant and the hotel sign. */
export function croixSigns() {
 const canvas = document.createElement('canvas');
 canvas.width = canvas.height = 256;
 const c = canvas.getContext('2d')!;
 c.textAlign = 'center';
 c.textBaseline = 'middle';
 c.fillStyle = '#6b5636';
 c.font = 'bold 34px Georgia, serif';
 c.fillText('RESTAURANT', 128, 28, 250);
 c.fillText('DU BANNERET', 128, 72, 250);
 c.fillStyle = '#f3e6cf';
 c.font = 'bold 30px Georgia, serif';
 [...'HÔTEL'].forEach((letter, i) => c.fillText(letter, 40, 118 + i * 29));
 const map = new T.CanvasTexture(canvas);
 map.colorSpace = T.SRGBColorSpace;
 map.anisotropy = 8;
 const pos: number[] = [],
  uv: number[] = [],
  idx: number[] = [];
 const face = (o: P, u: P, v: P, [s, t, w, h]: number[]) => {
  const n = pos.length / 3;
  for (const [i, j] of [
   [-1, -1],
   [1, -1],
   [-1, 1],
   [1, 1]
  ]) {
   pos.push(...o.map((q, m) => q + i * u[m] + j * v[m]));
   uv.push(s + (w * (i + 1)) / 2, t + (h * (j + 1)) / 2);
  }
  idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
 };
 const along = ([a, b]: [XY, XY], x: number, y: number, z: number): [P, P] => {
  const L = Math.hypot(a[0] - b[0], a[1] - b[1]),
   dx = (a[0] - b[0]) / L,
   dz = (a[1] - b[1]) / L;
  return [
   [b[0] + dx * x - dz * z, y, b[1] + dz * x + dx * z],
   [dx, 0, dz]
  ];
 };
 const [o, d] = along(banneretWall, 3, 12.1, 0.14);
 face(o, [d[0] * 1.35, 0, d[2] * 1.35], [0, 0.45, 0], [0, 0.645, 1, 0.355]);
 for (const s of [-1, 1]) {
  const [p, q] = along(
   [
    [-22.6, -134.6],
    [-20, -135.4]
   ],
   2.72 - 0.35 + s * 0.06,
   17.1,
   0.95
  );
  face(p, [q[2] * s * 0.36, 0, -q[0] * s * 0.36], [0, 1.8, 0], [0.02, 0.01, 0.27, 0.6]);
 }
 const g = new T.BufferGeometry().setIndex(idx);
 g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
 g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
 g.computeVertexNormals();
 // The hotel sign already has two outward faces. Use the shop lettering shader.
 const mesh = new T.Mesh(g, new T.MeshStandardMaterial({map, alphaTest: 0.35}));
 mesh.name = 'Croix-du-Marché names';
 return mesh;
}
