import * as T from 'three';
import type {CameraGround} from '../ground/cameraGround';
import {type Kit, type P, iron, oak} from '../places/shared/kit';

type Piece = 'swing' | 'seesaw' | 'net' | 'frame';
type Playground = {
 name: string;
 // Centre in city metres, yaw in degrees. Outline dimensions in local metres.
 position: P;
 outline: [number, number];
 lift: number;
 color: number;
 pieces: [Piece, number, number, number][];
 court?: [number, number, number, number, number];
};

// Estimated from SWISSIMAGE and the author's photographs. See docs/notes/playgrounds.md.
export const playgrounds: Playground[] = [
 {
  name: 'Playground · Jardin anglais',
  position: [601, -376.65, -16],
  outline: [12, 5.6],
  lift: 0.21,
  color: 0xd6ac76,
  pieces: [
   ['swing', -3.6, 0, 0],
   ['net', 0.55, 0, 0],
   ['seesaw', 4, 0, 90]
  ]
 },
 {
  name: 'Playground · Boine',
  position: [47, -377.8, -21],
  outline: [26, 5.8],
  lift: 0.08,
  color: 0xdacbb1,
  pieces: [
   ['frame', -10, 0, 35],
   ['swing', -4, 0, 0],
   ['frame', 5, 0, 0],
   ['frame', 9, 0, 90]
  ],
  court: [40, -363, -17, 28, 15]
 }
];

const steel = 0x96a5a3,
 blue = 0x16799a,
 green = 0x8baf57;
const radians = Math.PI / 180;

export function playground(k: Kit, ground: Pick<CameraGround, 'height'>, site: Playground) {
 const {
  position: [x, z, yaw],
  lift
 } = site;
 const c = Math.cos(yaw * radians),
  s = Math.sin(yaw * radians);
 // Subdivide both the paint and the playing surface to follow the terrain.
 function pad(a: number, b: number, angle: number, w: number, d: number, court = false) {
  const u = Math.cos(angle * radians),
   v = Math.sin(angle * radians);
  const point = (i: number, j: number, h = 0): P => {
   const X = a + i * u + j * v,
    Z = b - i * v + j * u;
   return [X, ground.height(X, Z) + lift + h, Z];
  };
  function patch(i: number, j: number, width: number, depth: number, paint = false) {
   const geo = new T.PlaneGeometry(width, depth, Math.ceil(width / 0.8), Math.ceil(depth / 0.8)).rotateX(-Math.PI / 2);
   const p = geo.attributes.position;
   for (let n = 0; n < p.count; n++) p.setXYZ(n, ...point(i + p.getX(n), j + p.getZ(n), paint ? 0.048 : 0));
   geo.computeVertexNormals();
   k.add(geo, [0, 0, 0], paint ? 0xfff2cf : court ? 0xb45043 : site.color);
  }
  patch(0, 0, w, d);
  if (court) {
   const circle = new T.RingGeometry(1.75, 1.84, 32).rotateX(-Math.PI / 2);
   const p = circle.attributes.position;
   for (let n = 0; n < p.count; n++) p.setXYZ(n, ...point(p.getX(n), p.getZ(n), 0.05));
   circle.computeVertexNormals();
   k.add(circle, [0, 0, 0], 0xfff2cf);
   patch(0, 0, 0.09, d - 1, true);
   for (const side of [-1, 1]) {
    patch(0, (side * (d - 1)) / 2, w - 1, 0.09, true);
    patch((side * (w - 1)) / 2, 0, 0.09, d - 1, true);
    patch(side * (w / 2 - 5), 0, 0.09, 4, true);
    for (const end of [-2, 2]) patch(side * (w / 2 - 2.75), end, 4.5, 0.09, true);
   }
  } else {
   for (const side of [-1, 1]) {
    for (let i = -w / 2; i < w / 2; i++)
     k.bar(point(i, (side * d) / 2), point(Math.min(w / 2, i + 1), (side * d) / 2), 0.075, oak, 4);
    for (let j = -d / 2; j < d / 2; j++)
     k.bar(point((side * w) / 2, j), point((side * w) / 2, Math.min(d / 2, j + 1)), 0.075, oak, 4);
   }
  }
 }
 pad(x, z, yaw, ...site.outline);
 if (site.court) pad(...site.court, true);
 for (const [kind, i, j, turn] of site.pieces) {
  const a = x + i * c + j * s,
   b = z - i * s + j * c,
   angle = (yaw + turn) * radians;
  const u = Math.cos(angle),
   v = Math.sin(angle);
  const y = ground.height(a, b) + lift;
  const foot = (m: number, n: number): P => [
   m,
   ground.height(a + m * u + n * v, b - m * v + n * u) + lift - y - 0.08,
   n
  ];
  // Resident avoidance only. Neither the pad nor the low edging forms a wall.
  const half = kind === 'net' ? 0 : kind === 'seesaw' ? 2 : 1.45;
  (k.g.furniture ??= []).push([
   a - half * u,
   b + half * v,
   a + half * u,
   b - half * v,
   0,
   kind === 'net' ? 1.85 : kind === 'seesaw' ? 0.55 : 1.05
  ]);
  k.at([a, y, b], angle, () => {
   const sides = [-1, 1];
   if (kind === 'swing') {
    k.bar([-1.85, 2.55, 0], [1.85, 2.55, 0], 0.09, steel);
    for (const t of sides) {
     for (const r of sides) {
      k.bar(foot(t * 1.62, r * 1.13), [t * 1.62, 2.55, 0], 0.075, steel);
      k.bar([t * 0.75 + r * 0.32, 2.55, 0], [t * 0.75 + r * 0.24, 0.55, 0], 0.016, iron, 4);
     }
     k.box([t * 0.75, 0.54, 0], [0.56, 0.075, 0.28], blue);
    }
   } else if (kind === 'seesaw') {
    k.box([0, 0.78, 0], [4.5, 0.16, 0.28], oak);
    k.bar([0, 0.78, -0.3], [0, 0.78, 0.3], 0.1, blue);
    for (const t of sides) {
     for (const r of sides) k.bar(foot(t * 0.4, r * 0.22), [0, 0.79, r * 0.22], 0.08, oak);
     k.box([t * 1.92, 0.89, 0], [0.47, 0.06, 0.32], 0xcb9553);
     k.add(new T.TorusGeometry(0.18, 0.035, 5, 12), [t * 1.53, 1.03, 0], blue);
     k.box([t * 1.96, 0.59, 0], [0.22, 0.21, 0.26], iron);
    }
   } else if (kind === 'frame') {
    for (const t of sides) {
     for (const r of sides) {
      const m = t * 1.5,
       n = r * 0.65;
      k.bar(foot(m, n), [m, 2, n], 0.072, steel);
      for (const h of [0.45, 1.85]) k.post([m, h, n], 0.11, 0.11, 0.13, green, 6);
      k.bar([m, 1.85, n], [0, 1.55, n], 0.025, iron, 5);
      k.bar([m, 0.45, n], [0, 0.29, n], 0.032, iron, 5);
     }
     k.bar([t * 1.5, 1.85, -0.65], [t * 1.5, 1.85, 0.65], 0.046, steel);
    }
    for (let m = -1.25; m < 1.4; m += 0.5) k.box([m, 0.29 + Math.abs(m) * 0.107, 0], [0.34, 0.075, 1.36], oak);
    for (let m = -1; m <= 1; m++)
     for (const t of sides)
      k.bar([m, 0.29 + Math.abs(m) * 0.107, t * 0.65], [m, 1.55 + Math.abs(m) * 0.2, t * 0.65], 0.02, iron, 4);
   } else {
    // Three stacked rope hoops suspended from a tripod.
    for (let n = 0; n < 3; n++) {
     const p = (n * 2 * Math.PI) / 3;
     k.bar(foot(1.9 * Math.cos(p), 1.9 * Math.sin(p)), [0, 3.65, 0], 0.062, steel);
     k.add(new T.TorusGeometry(1.06 - n * 0.17, 0.062, 5, 16).rotateX(Math.PI / 2), [0, 0.45 + n * 1.14, 0], blue);
    }
    for (let n = 0; n < 10; n++) {
     const p = (n * Math.PI) / 5;
     const rope = (r: number, h: number): P => [r * Math.cos(p), h, r * Math.sin(p)];
     k.bar(rope(1.06, 0.45), rope(0.72, 2.73), 0.021, iron, 4);
     k.bar(rope(0.72, 2.73), [0, 3.65, 0], 0.02, iron, 4);
    }
   }
  });
 }
}
