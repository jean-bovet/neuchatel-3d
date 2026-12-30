import type {Passage} from './passages';
import {passageKeep} from './passageOutline.ts';
import {Color} from 'three';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors, way 39664244, names the passage, 1.5 m off
// its bays. The surveyed building shells already leave both covered
// stretches open: these are their wall ends, south side then north side,
// and 9.144 their measured underside (438.14 LN02). Only the lids were missing.
export const corbetsHead = 9.144;
export const corbetsWest: [number, number][] = [
 [-20.71, -106.06],
 [-17.67, -104.98],
 [-12.77, -105.11],
 [-13.04, -106.92],
 [-17.38, -106.81],
 [-21.09, -108.12]
];
export const corbetsEast: [number, number][] = [
 [-1.91, -108.15],
 [3.58, -109.36],
 [3.31, -111.44],
 [-2.18, -110.22]
];
// The raised Rue du Trésor paving starts 1.9 m inside the east bay.
// The camera floor follows what is drawn, 0.28 m above the ground there,
// and comes back down to the street's own floor outside the mouth.
const eastFloor = (x: number) =>
 Math.max(6.08, Math.min(6.35, 6.23 + 0.055 * x)) + 0.28 * Math.max(0, Math.min(1, 2 * x - 2.4, 3.6 - 0.75 * x));

// The camera floor: the bays and the apron in front of each mouth. The roof
// map stops a camera about a metre before a façade, a little more or less with
// its cells, so an apron ends 1.7 m out, where the street is open to it.
const floors = [
 [
  [-22.73, -108.74],
  [-22.93, -108.7],
  [-22.31, -105.36],
  [-21.92, -105.43],
  ...corbetsWest.slice(0, 3),
  [-11.1, -105.46],
  [-11.41, -107.49],
  ...corbetsWest.slice(3)
 ],
 [
  [-3.86, -109.92],
  [-3.61, -108.03],
  ...corbetsEast.slice(0, 2),
  [4.69, -108.6],
  [5.38, -108.69],
  [4.88, -112.55],
  [4.19, -112.46],
  ...corbetsEast.slice(2)
 ]
].map(
 corners => (x: number, z: number) =>
  corners.reduce((odd, [a, b], i) => {
   const [c, d] = corners[(i + 1) % corners.length];
   return b > z !== d > z && x < a + ((z - b) * (c - a)) / (d - b) ? !odd : odd;
  }, false)
);

export function corbetsFloor(x: number, y: number, z: number) {
 // A camera on the roofs above keeps the roofs.
 if (x < -24 || x > 6 || z < -114 || z > -102 || y > corbetsHead - 0.3) return;
 if (floors[0](x, z)) return 5.69 - 0.03 * x;
 if (floors[1](x, z)) return eastFloor(x);
}

export function corbetsPass(face: Face) {
 const plaster = new Color(0xcfcab9),
  wall = new Color(0xaaa594);
 const at = ([x, z]: number[], y = corbetsHead): Point => [x, y, z];
 // The near plane of the camera is a metre away and slices the surveyed
 // side walls of a 2 m bay. Back them 1.3 m further out, inside the houses,
 // under one lid, and close that box a metre above it: the slice then shows
 // wall or ceiling and not the hollow shell.
 // Each end stops 2 cm short of the façade plane it would otherwise share.
 const out = (p: number[], q: number[], m: number[]) => {
  const k = 1.3 / Math.hypot(p[0] - q[0], p[1] - q[1]),
   x = p[0] + k * (p[0] - q[0]),
   z = p[1] + k * (p[1] - q[1]),
   s = 0.02 / Math.hypot(m[0] - x, m[1] - z);
  return [x + s * (m[0] - x), z + s * (m[1] - z)];
 };
 for (const [p, south, north] of [
  [corbetsWest, 0, 5],
  [corbetsWest, 1, 4],
  [corbetsEast, 0, 3]
 ] as const) {
  const m = p === corbetsWest ? [-17.5, -106] : [0.7, -109.8];
  const a = out(p[south], p[north], m),
   b = out(p[south + 1], p[north - 1], m),
   c = out(p[north - 1], p[south + 1], m),
   d = out(p[north], p[south], m);
  face(at(a), at(b), at(c), at(d), plaster);
  const top = corbetsHead + 1;
  face(at(a, top), at(b, top), at(c, top), at(d, top), plaster);
  face(at(a, top), at(b, top), at(b, 5.8), at(a, 5.8), wall);
  face(at(d, top), at(c, top), at(c, 5.8), at(d, 5.8), wall);
 }
 // The court bay beside the stair turret is round-headed in the Commons
 // photograph. Approximate semicircle under the surveyed underside.
 const [a, b] = [corbetsWest[2], corbetsWest[3]],
  radius = Math.hypot(a[0] - b[0], a[1] - b[1]) / 2;
 const arc = (side: number, i: number): Point => {
  const t = 0.5 + (side - 0.5) * Math.cos((i * Math.PI) / 12);
  return [
   a[0] + t * (b[0] - a[0]),
   corbetsHead - radius + radius * Math.sin((i * Math.PI) / 12),
   a[1] + t * (b[1] - a[1])
  ];
 };
 for (const side of [0, 1])
  for (let i = 0; i < 6; i++) face(at(side ? b : a), arc(side, i), arc(side, i + 1), at(side ? b : a), plaster);
}

export const passage: Passage = {
 floor: [8, corbetsFloor],
 keep: [
  7,
  [passageKeep(corbetsWest, [2, 5], () => corbetsHead - 0.3), passageKeep(corbetsEast, [1, 3], () => corbetsHead - 0.3)]
 ],
 structure: [8, ({face}) => corbetsPass(face)]
};
