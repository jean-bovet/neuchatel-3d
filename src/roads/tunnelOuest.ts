import type {Passage} from './passages';
import * as T from 'three';
import {tunnelMesh} from './tunnelMesh.ts';
import type {Geography} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';

type Point = [number, number, number];
export const clearance = 4.85;

// Input stations [east, south, deck]. Positive offsets go to the right
// looking along the path. At a shared end reuse the same section function.
export function a5Path(nodes: number[][]) {
 return nodes.map(([x, z, h], i) => {
  const [a, b] = nodes[i - 1] ?? nodes[i],
   [c, d] = nodes[i + 1] ?? nodes[i],
   k = Math.hypot(c - a, d - b);
  return (u = 0, lift = 0): Point => [x + ((b - d) * u) / k, h + lift, z + ((c - a) * u) / k];
 });
}
type Path = ReturnType<typeof a5Path>;

export function a5Floor(path: Path, x: number, y: number, z: number, width = 5) {
 for (let i = 1; i < path.length; i++) {
  const [a, h, b] = path[i - 1](),
   [c, k, d] = path[i](),
   dx = c - a,
   dz = d - b,
   cross = (x - a) * dz - (z - b) * dx;
  if (cross * cross >= width * width * (dx * dx + dz * dz)) continue;
  // Test the actual end sections. Perpendicular projections onto
  // successive chords leave a wedge without a floor on each bend.
  const [u, , v] = path[i - 1](1),
   [p, , q] = path[i](1);
  const start = (x - a) * (v - b) - (z - b) * (u - a),
   end = (c - x) * (q - d) - (d - z) * (p - c);
  if (start < -1e-6 || end < -1e-6) continue;
  const level = h + ((k - h) * start) / (start + end);
  if (y >= level - 1 && y < level + clearance) return level;
 }
}

// The same sections define the deck, soffit and ramp openings.
export function a5Lining(name: string) {
 const vertices: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 function panel(a: Point, b: Point, c: Point, d: Point, tint: number) {
  const i = vertices.length / 3,
   color = new T.Color(tint);
  for (const p of [a, b, c, d]) {
   vertices.push(...p);
   colors.push(color.r, color.g, color.b);
  }
  indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
 }
 function line(path: Path, width = 5, opening = (_i: number) => 0) {
  for (let i = 1; i < path.length; i++) {
   const a = path[i - 1],
    b = path[i];
   function strip(u: number, v: number, h: number, k: number, tint: number) {
    panel(a(u, h), a(v, k), b(v, k), b(u, h), tint);
   }
   strip(-width, width, 0, 0, 0x343538);
   strip(width, -width, clearance, clearance, 0x242426);
   for (const s of [-1, 1]) {
    if (opening(i) === s) continue;
    const u = s * width;
    strip(u, u, s > 0 ? 0 : clearance, s > 0 ? clearance : 0, 0x666461);
    strip(u - s - 0.07, u - s + 0.07, 0.02, 0.02, 0xb4b29e);
    strip(u - s - 0.08, u - s + 0.08, 4.8, 4.8, 0xffe2a6);
   }
  }
 }
 return {line, panel, mesh: () => tunnelMesh(name, vertices, colors, indices)};
}

// © OpenStreetMap contributors. Westbound 487824341, 31993679,
// 4719212, 487967720 and eastbound 1343526356/55/54 in increasing x.
// Approximate grades join the swissALTI3D approaches to the buried fork.
const west = a5Path([
 [-1533.06, 882.78, -2.35],
 [-1472.18, 805.03, -0.95],
 [-1424, 742.41, 1.55],
 [-1403.7, 716.03, 2.4],
 [-1369.98, 666.57, 4],
 [-1348.67, 632.55, 5],
 [-1329.64, 597.26, 6.2],
 [-1310.87, 556.86, 7.5],
 [-1290.72, 508.98, 9],
 [-1256.14, 426.99, 11.5],
 [-1229.33, 371.54, 13.2],
 [-1211.66, 340.82, 14.2],
 [-1180.4, 291.79, 15.8],
 [-1152.13, 253.69, 17.1],
 [-1123.5, 219.6, 18.3],
 [-1094.34, 187.84, 19.5],
 [-1052.7, 147.05, 21],
 [-996.9, 92.75, 22.7],
 [-942.47, 43.02, 24.2],
 [-892.21, -1.86, 25.4],
 [-854.98, -35.02, 26.2],
 [-837.09, -50.55, 26.6],
 [-819.03, -63.95, 27],
 [-792.44, -82.11, 27.5],
 [-757.61, -103.1, 28],
 [-727.28, -119.55, 28.5],
 [-642.04, -166.6, 28.5]
]);
const east = a5Path([
 [-1332.62, 638.63, 4.9],
 [-1311.81, 604.67, 6.1],
 [-1291.41, 568.21, 7.3],
 [-1265.25, 516.26, 9],
 [-1226.81, 435.73, 11.5],
 [-1199.58, 381.1, 13.2],
 [-1174.11, 337.13, 14.6],
 [-1150.74, 301.24, 15.8],
 [-1130.14, 272.39, 16.8],
 [-1101.63, 238.2, 18],
 [-1071, 204.89, 19.2],
 [-1035.98, 168.04, 20.6],
 [-978.34, 108.1, 22.5],
 [-943.7, 72.87, 23.6],
 [-900.49, 27.86, 24.5],
 [-880.02, 6.66, 24.5],
 [-862, -10.72, 24.5],
 [-848.97, -23.28, 25.1],
 [-828.74, -40.08, 26.1],
 [-809.52, -55.81, 26.6],
 [-786.49, -72.15, 27.1],
 [-756.79, -90.8, 27.8],
 [-720.93, -110.94, 28.3],
 [-690.22, -126.54, 28.5],
 [-621.19, -161.11, 28.5]
]);

// Open wall sections, in increasing x. The last two also join Tunnel Est.
export const ouestJunctions = [east.slice(14, 17), west.slice(-2), east.slice(-2)];

// 37323416 diverges inside the west tube. Finish the fork at the
// cut edge of its wall instead of overlapping two strips of asphalt.
const slip = a5Path([
 [-1465.73, 763.32, 1.15],
 [-1456.7, 756.83, 1.27],
 [-1444.13, 747.32, 1.43],
 [-1432, 737.93, 1.55]
]);
const fork = [...slip, west[3]];
const mouths = [west, east, slip].map((path, i) => {
 const at = path[0],
  [x, y, z] = at(),
  [a, , b] = at(1),
  dx = b - z,
  dz = x - a,
  width = i === 2 ? 3.3 : 5,
  length = [66, 20, 16][i];
 const point = (d: number, u: number, h: number): Point => [x + d * dx - u * dz, h, z + d * dz + u * dx];
 const rows =
  i === 0
   ? [
      [-66, -0.7],
      [-40, -1.75],
      [-20, -2.12]
     ]
   : i === 1
     ? [
        [-20, 4.65],
        [-8, 4.83]
       ]
     : [
        [-16, 2],
        [-8, 1.6]
       ];
 const approach = rows.map(
  ([d, h]) =>
   (u = 0, lift = 0) =>
    point(d, u, h + lift)
 );
 approach.push(at);
 return {x, y, z, dx, dz, width, length, point, approach, distances: [...rows.map(r => r[0]), 0]};
});

export function ouestApproach(road: Geography['roads'][number]) {
 const i = [35534914, 1343526362, 1343526361].indexOf(road.id!);
 if (i < 0) return road;
 const {length, point} = mouths[i];
 const plan = (d: number) => {
  const [x, , z] = point(d, 0, 0);
  return [x, z];
 };
 const seam = [plan(-length), plan(-length - 3)];
 return {
  ...road,
  points: i === 1 ? [...road.points.slice(0, -1), ...seam.reverse()] : [...seam, ...road.points.slice(i === 0 ? 5 : 2)]
 };
}

// Keep the narrow planted lid independent of the open lanes beside it.
// Their 20 m terrain samples interpolate right through the covered road.
export function ouestLid(x: number, z: number, h: number) {
 if (x < -1477 || x > -1399 || z < 712 || z > 809) return h;
 const u = 0.79256 * (x + 1472.18) + 0.60979 * (z - 805.03);
 const d = 0.60979 * (x + 1472.18) - 0.79256 * (z - 805.03);
 return Math.abs(u) < 5 && d >= 0 && d < 112.3 ? Math.max(h, 4.45 + 0.03 * d) : h;
}

// The reflector reaches past the buried low point. Only remove terrain
// below the roof behind each portal, keeping streets and planting above.
export function ouestOpening(water = false) {
 return (
  (water
   ? ''
   : `{vec2 a=metres-vec2(-1472.18,805.03);
 float b=dot(a,vec2(.60979,-.79256));
 if(b>0.&&b<112.3&&abs(dot(a,vec2(.79256,.60979)))<5.&&courtHeight<4.2+.03*b)discard;}`) +
  mouths
   .slice(0, water ? 1 : 3)
   .map(
    ({x, y, z, dx, dz, width, length}) =>
     `{vec2 v=${water ? 'p' : 'metres'}-vec2(${x},${z}),t=vec2(${dx.toFixed(7)},${dz.toFixed(7)});
  float d=dot(v,t);
  if(d>-${water ? 96 : length}.&&d<${water ? 165 : 20}.&&abs(dot(v,vec2(-t.y,t.x)))<${width.toFixed(1)}
  ${water ? '' : '&&(d<0.||courtHeight<' + (y + clearance + 0.36).toFixed(2) + ')'})discard;}`
   )
   .join('')
 );
}

export function ouestFloor(x: number, y: number, z: number) {
 if (x < -1580 || x > -615 || z < -175 || z > 940 || y > 34) return;
 for (const {approach, width} of mouths) {
  const h = a5Floor(approach, x, y, z, width);
  if (h !== undefined) return h;
 }
 return a5Floor(west, x, y, z) ?? a5Floor(east, x, y, z) ?? a5Floor(fork, x, y, z, 3.3);
}

type Face = (a: Point, b: Point, c: Point, d: Point, tint: T.Color) => void;
export function tunnelOuest(ground: CameraGround, face: Face) {
 const lining = a5Lining('Tunnel Ouest');
 lining.line(west, 5, i => (i === west.length - 1 || i === 3 ? -1 : 0));
 lining.line(east, 5, i => (i === 15 || i === 16 || i === east.length - 1 ? 1 : 0));
 lining.line(slip, 3.3);
 const a = slip.at(-1)!,
  b = west[2],
  c = west[3];
 for (const h of [0, clearance]) lining.panel(a(-3.3, h), a(3.3, h), b(-5, h), c(-5, h), h ? 0x242426 : 0x343538);
 for (const [s, end] of [
  [-3.3, c],
  [3.3, b]
 ] as const)
  lining.panel(a(s), end(-5), end(-5, clearance), a(s, clearance), 0x666461);

 const stone = new T.Color(0x777770),
  asphalt = new T.Color(0x606265),
  paint = new T.Color(0xe7e5d7),
  cap = new T.Color(0xb4b1a6),
  grass = new T.Color(0x556041);
 const lid = (d: number, u: number, h = 0): Point => [
  -1472.18 + 0.60979 * d + 0.79256 * u,
  4.45 + 0.03 * d + h,
  805.03 - 0.79256 * d + 0.60979 * u
 ];
 face(lid(0, -5), lid(0, 5), lid(112.3, 5), lid(112.3, -5), grass);
 for (const u of [-5, 5]) {
  const stop = u < 0 ? 79 : 112.3;
  face(lid(0, u, -6), lid(stop, u, -6), lid(stop, u), lid(0, u), stone);
 }
 mouths.forEach(({y, width, point, approach, length, distances}, i) => {
  const top = y + clearance,
   depth = [18, 5, 15][i];
  const rim = (d: number, u: number) => {
   const [x, , z] = point(d, u, 0);
   return ground.height(x, z);
  };
  const back = (u: number) => point(depth, u, Math.max(top + 0.4, rim(depth, u) - 0.15));
  const lip = (u: number, h: number) => point(i === 1 ? -1.2 * (1 - (u / width) ** 2) : -0.4, u, top + h);
  for (let j = 0; j < 4; j++) {
   const u = width * (j / 2 - 1),
    v = u + width / 2;
   face(point(0, u, top), point(0, v, top), lip(v, 0), lip(u, 0), stone);
   face(lip(u, 0), lip(v, 0), lip(v, 0.94), lip(u, 0.94), cap);
   face(lip(u, 0.94), lip(v, 0.94), back(v), back(u), grass);
  }
  for (const s of [-1, 1]) {
   const u = s * width;
   face(lip(u, 0), lip(u, 0.94), back(u), point(depth, u, top), stone);
  }
  const lane = i === 2 ? 2.1 : 3.5;
  const join = (u = 0, h = 0) => point(-length, u, rim(-length, Math.max(-lane, Math.min(lane, u))) + 0.115 + h);
  for (let j = 1; j < approach.length; j++) {
   const from = j === 1 ? join : approach[j - 1],
    to = approach[j];
   const d = distances[j - 1],
    e = distances[j];
   if (i !== 2) {
    const dash = (r: number, u: number) => point(r, u, from()[1] + ((to()[1] - from()[1]) * (r - d)) / (e - d) + 0.03);
    for (let t = Math.ceil(d / 10) * 10; t < e; t += 10) {
     const end = Math.min(t + 3, e);
     face(dash(t, -0.08), dash(t, 0.08), dash(end, 0.08), dash(end, -0.08), paint);
    }
   }
   for (const s of [-1, 1]) {
    const u = s * width,
     v = s * lane;
    face(from(0), from(v), to(v), to(0), asphalt);
    face(from(v), from(u), to(u), to(v), stone);
    if (j === 1) face(from(v), from(u), from(u, -1), from(v, -1), stone);
    const stripe = v - s * 0.28;
    face(from(stripe, 0.025), from(stripe + s * 0.14, 0.025), to(stripe + s * 0.14, 0.025), to(stripe, 0.025), paint);
    const wall = (r: number, p: Point) =>
     point(r, u, Math.max(rim(r, u) + 0.28, p[1] + 0.8, r === 0 ? top + 0.94 : -4));
    const l = wall(d, from(u)),
     r = wall(e, to(u));
    face(from(u, -0.25), to(u, -0.25), r, l, stone);
    face(l, r, point(e, u + s * 0.28, r[1]), point(d, u + s * 0.28, l[1]), cap);
   }
  }
 });
 return lining.mesh();
}

export const passage: Passage = {
 floor: [34, ouestFloor],
 opening: [5, ouestOpening],
 approach: [9, ouestApproach],
 surface: [0, [1343526363]],
 draw: [1, tunnelOuest, 550],
 details: {lid: ouestLid}
};
