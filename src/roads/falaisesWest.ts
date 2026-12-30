import type {Passage} from './passages';
import * as T from 'three';
import type {Geography} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';
import {a5Floor, a5Lining, a5Path, clearance} from './tunnelOuest.ts';
import {roadOffsets} from './rail.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: T.Color) => void;

// © OpenStreetMap contributors. Way 43145605 is stations 2–4.
// Inferred grade between exposed swissALTI3D samples, relative to 429 m.
const axis = [
 [2018.72, -803.58, 0.39],
 [2034.17, -816.7, 0.7],
 [2047.76, -830.15, 0.9],
 [2058.65, -841.55, 1.06],
 [2067.54, -853.38, 1.2],
 [2079.97, -871.62, 1.42],
 [2086.44, -882.53, 1.6]
];
const path = a5Path(axis);
// Meet the two remaining network ribbons along their own end normals.
for (const [i, x, z] of [
 [0, 2007.72, -795.23],
 [6, 2093.01, -895.34]
]) {
 const [a, h, b] = path[i]();
 const [u, v] = roadOffsets(i ? [axis[i], [x, z]] : [[x, z], axis[i]], 1)[0];
 path[i] = (w = 0, lift = 0) => [a + u * w, h + lift, b + v * w];
}
// The southwest lip runs obliquely along the upper ramp.
const normal = path[2];
path[2] = (u = 0, h = 0) => {
 const [x, y, z] = normal(u, h);
 return [x + 0.4 * u, y, z - 0.42 * u];
};
const width = (i: number) => (i === 0 || i === 6 ? 3.5 : 5);

// The coarse grid sags into the cutting. Carry the existing upper
// ribbon and its camera over it at the swissALTI3D centre heights.
const ramp = [
 [2040.62, -835.11, 8.42],
 [2045.96, -835.75, 8.42],
 [2052.33, -836.88, 8.47],
 [2059.19, -838.96, 8.42],
 [2065.51, -841.31, 8.28],
 [2071.43, -844.11, 8.16],
 [2076.17, -846.94, 7.92]
];
const upper = a5Path(ramp);
export function falaisesDeck(x: number, z: number) {
 if (x < 2039 || x > 2078 || z < -850 || z > -832) return;
 return a5Floor(upper, x, 8, z, 2.1);
}

export function falaisesApproach(r: Geography['roads'][number]) {
 if (r.id === 32520977) return {...r, rim: [0, 0, 0, 0, 0, ...ramp.map(p => p[2])]};
 if (r.id === 24641558) return {...r, points: r.points.slice(0, -2)};
 if (r.id === 43145606) return {...r, points: r.points.slice(2)};
 return r;
}

// Share the exact tapered sides with the camera so it cannot drop
// through the bank beside a network join.
const trenches = [0, 1, 4, 5].map(i => {
 const corners = [path[i](-width(i)), path[i](width(i)), path[i + 1](width(i + 1)), path[i + 1](-width(i + 1))];
 return corners.map(([x, , z], j) => {
  const [a, , b] = corners[(j + 1) % 4];
  return [x, z, b - z, x - a];
 });
});
export function falaisesFloor(x: number, y: number, z: number) {
 if (x < 2015 || x > 2090 || z < -885 || z > -800 || y > 6.45) return;
 if (
  (x < 2042 || x > 2072) &&
  !trenches.some(edges => edges.every(([a, b, u, v]) => (x - a) * u + (z - b) * v >= -0.001))
 )
  return;
 return a5Floor(path, x, y, z);
}

// Cut only the exposed trenches. Keep the terrain and upper road over the lining.
export const falaisesOpening =
 'if(metres.x>2015.&&metres.x<2090.&&metres.y> -885.&&metres.y< -800.){' +
 trenches
  .map(edges => {
   return (
    'if(' + edges.map(([x, z, u, v]) => `dot(metres-vec2(${x},${z}),vec2(${u},${v}))> -0.001`).join('&&') + ') discard;'
   );
  })
  .join('') +
 '}';

export function falaises(ground: Pick<CameraGround, 'height'>, face: Face) {
 const lining = a5Lining('Falaises'),
  stone = new T.Color(0x888781),
  trim = new T.Color(0xcac8bf),
  paint = new T.Color(0xe0dfd3),
  road = new T.Color(0x626565);
 lining.line(path.slice(2, 5));
 function at(i: number, u: number, h = 0) {
  const p = path[i]((u * width(i)) / 5, h);
  if (!i || i === 6) {
   const [x, , z] = path[i](Math.sign(u) * 3.5);
   const [a, , b] = path[i]();
   p[1] = T.MathUtils.lerp(ground.height(a, b), ground.height(x, z), Math.abs(u) / 5) + 0.115 + h;
  }
  return p;
 }
 const top = (i: number, u: number) => {
  const p = at(i, u);
  p[1] = Math.max(p[1] + 0.45, ground.height(p[0], p[2]) + 0.35);
  return p;
 };
 for (let i = 0; i < 6; i++) {
  const inside = i === 2 || i === 3;
  if (!inside)
   for (const s of [-1, 1]) {
    const u = s * 5;
    face(at(i, 0), at(i, u), at(i + 1, u), at(i + 1, 0), road);
    face(at(i, u, -0.3), at(i + 1, u, -0.3), top(i + 1, u), top(i, u), stone);
    face(
     at(i, 4 * s - 0.07, 0.02),
     at(i, 4 * s + 0.07, 0.02),
     at(i + 1, 4 * s + 0.07, 0.02),
     at(i + 1, 4 * s - 0.07, 0.02),
     paint
    );
   }
  // Approximate two-lane centre dashes.
  for (const t of [0.15, 0.65]) {
   const corner = (u: number, f: number): Point => {
    const p = at(i, u, 0.025),
     q = at(i + 1, u, 0.025);
    return [p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1]), p[2] + f * (q[2] - p[2])];
   };
   const a = corner(-0.07, t),
    b = corner(0.07, t),
    c = corner(0.07, t + 0.2),
    d = corner(-0.07, t + 0.2);
   if (inside) lining.panel(a, b, c, d, 0xb4b29e);
   else face(a, b, c, d, paint);
  }
 }
 // Approximate concrete sections. SWISSIMAGE shows the curved northeast
 // rim in plan only. Project its canopy out along the cutting walls.
 for (const i of [2, 4]) {
  const rim = (u: number, h: number): Point => {
   const p = path[i](u, h);
   const d = i === 2 ? 0 : 0.13 * u * u;
   return [p[0] + 0.56 * d, p[1], p[2] - 0.83 * d];
  };
  for (let u = -5; u < 5; u++) {
   const v = u + 1;
   const crest = (w: number) => rim(w, top(i, w)[1] - axis[i][2]);
   if (i === 4) {
    face(path[i](u, clearance), path[i](v, clearance), rim(v, clearance), rim(u, clearance), stone);
    face(top(i, u), top(i, v), crest(v), crest(u), trim);
   }
   face(rim(u, clearance), rim(v, clearance), rim(v, clearance + 0.36), rim(u, clearance + 0.36), trim);
   face(rim(u, clearance + 0.36), rim(v, clearance + 0.36), crest(v), crest(u), stone);
   face(crest(u), crest(v), rim(v, crest(v)[1] - axis[i][2] + 0.28), rim(u, crest(u)[1] - axis[i][2] + 0.28), trim);
  }
 }
 return lining.mesh();
}

export const passage: Passage = {
 floor: [36, falaisesFloor],
 minimum: [2, falaisesDeck],
 opening: [10, falaisesOpening],
 approach: [11, falaisesApproach],
 draw: [29, falaises, 400]
};
