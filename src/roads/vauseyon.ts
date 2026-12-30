import type {Passage} from './passages';
import * as T from 'three';
import {tunnelMesh} from './tunnelMesh.ts';
import type {Geography} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';

// © OpenStreetMap contributors, see docs/sources.md. Sections across
// the carriageways in increasing x: east, north edge, south edge.
// Keep the common chamber out to each gore. Each pair of branches
// starts at a single divider tip, without an end wall across the fork.
const north = [
 [-1443.17, 197.35, 204.49],
 [-1428.62, 196.62, 203.73],
 [-1414.3, 195.1, 202.13]
];
const south = [
 [-1442.54, 204.49, 211.69],
 [-1428.5, 203.73, 210.9],
 [-1412.12, 202.15, 208.8],
 [-1394.27, 198.7, 206.1],
 [-1376.96, 195, 202.5],
 [-1344.56, 186.3, 193.8]
];
// First and last roof stations. A negative start continues a fork.
// The two eastern descents share a cut but only the south one is roofed.
const roads: [number[][], number, number][] = [
 [north, 0, 2],
 [
  [
   [-1456.28, 190.13, 194.33, 70.24],
   [-1432.96, 189.55, 194.95, 69.33],
   [-1414.3, 189.4, 195.1]
  ],
  1,
  2
 ],
 [
  [
   [-1414.3, 189.4, 202.13],
   [-1400.33, 189, 199.6],
   [-1373.12, 186.8, 193.7],
   [-1347.7, 179.5, 186.95],
   [-1301.24, 167.4, 174.7],
   [-1254.79, 154.7, 161.7],
   [-1213.43, 140.3, 148.1],
   [-1189.69, 130.8, 138.55],
   [-1156.44, 113.5, 121.6],
   [-1126.46, 93, 101.5],
   [-1096.96, 73.5, 81.5],
   [-1080.88, 65.5, 73.2],
   [-1063.9, 58.6, 66],
   [-1024.42, 47.5, 54.84],
   [-994.83, 39.82, 47.08, 41.1]
  ],
  -1,
  6
 ],
 [south, 0, 5],
 [
  [
   [-1419.05, 211.02, 215.22, 68.5],
   [-1409.98, 209.6, 214.1, 68.1],
   [-1394.7, 206.5, 212.06, 67],
   [-1344.56, 193.8, 199]
  ],
  2,
  3
 ],
 [
  [
   [-1344.56, 186.3, 199],
   [-1315.63, 179, 189],
   [-1301.67, 176.5, 184.1],
   [-1251.62, 161.9, 169.54],
   [-1213.35, 149.1, 156.94],
   [-1168.94, 129.6, 137.9],
   [-1140.9, 113.55, 122.1],
   [-1104.05, 88.8, 97.3],
   [-1077.27, 73.7, 81.65],
   [-1060.07, 67.2, 74.8],
   [-1011.51, 53, 60.42],
   [-991.17, 47.7, 54.94, 39.3]
  ],
  -1,
  10
 ]
];
// Interpreted grade from LN02 approach samples. Tie down the viaduct
// before the 2 m terrain grid starts blending the roofs into the lanes.
export const deckLevel = (x: number) => 70.05 - (x + 1443) * 0.071;
export function vauseyonApproach(r: Geography['roads'][number]) {
 if (r.id === 39751618 || r.id === 684786148) return {...r, points: r.points.slice(0, r.id === 39751618 ? -2 : 2)};
 if (r.id === 43094161 || r.id === 1343526345) return {...r, points: r.points.slice(1)};
 return r;
}
type Point = [number, number, number];
const spans = roads.flatMap(([rows, start, end]) =>
 rows.slice(1).map(([b, l, r, level], i) => {
  const [a, n, s, h = deckLevel(a)] = rows[i];
  const k = level ?? deckLevel(b);
  return {
   a,
   b,
   n,
   s,
   l,
   r,
   h,
   k,
   covered: i >= start && i < end,
   portal: i === start ? 1 : i + 1 === end && end < rows.length - 1 ? -1 : 0
  };
 })
);
// Omit the eye height to sample only the solid roof over the road.
export function vauseyonFloor(x: number, y: number | undefined, z: number) {
 if (x < -1457 || x > -991 || z < 39 || z > 216) return;
 for (const p of spans) {
  if (x < p.a || x > p.b) continue;
  const t = (x - p.a) / (p.b - p.a),
   h = p.h + (p.k - p.h) * t;
  if (z >= p.n + (p.l - p.n) * t && z <= p.s + (p.r - p.s) * t) {
   if (y === undefined) return p.covered ? h + 5.35 : undefined;
   if (y >= h - 1 && y < h + 4.8) return h;
  }
 }
}
// Cut only below the soffit. Keep the measured ground above the lid.
export const vauseyonOpening =
 'if(metres.x > -1457. && metres.x < -991. && metres.y>39. && metres.y<216.){' +
 spans
  .map(({a, b, n, s, l, r, h, k, covered}) => {
   const f = (x: number) => x.toFixed(4);
   return `if(metres.x>=${f(a)} && metres.x<=${f(b)}){
 vec3 e=mix(vec3(${f(n)},${f(s)},${f(h)}),vec3(${f(l)},${f(r)},${f(k)}),(metres.x - ${f(a)})/${f(b - a)});
 if(metres.y>e.x && metres.y<e.y ${covered ? '&& courtHeight<e.z+4.82' : ''})discard;}`;
  })
  .join('') +
 '}';

// The survey mixes in the lip just before the last viaduct section.
export function viaductBank(x: number, z: number, h: number) {
 return x >= -1454 && x <= -1442 && z >= 196 && z <= 212 ? Math.min(h, deckLevel(x) - 0.22) : h;
}

export function vauseyon(
 ground: Pick<CameraGround, 'height'>,
 face: (a: Point, b: Point, c: Point, d: Point, tint: T.Color) => void
) {
 const vertices: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 for (const {a, b, n, s, l, r, h, k, covered, portal} of spans) {
  function at(end: boolean, u: number, v: number): Point {
   const x = end ? b : a,
    base = end ? k : h,
    z = (end ? (u < 0 ? l : r) : u < 0 ? n : s) - u;
   return [x, v === Infinity ? Math.max(base + 0.83, ground.height(x, z) + 0.25) : base + v, z];
  }
  function strip(u: number, v: number, w: number, q: number, c: number) {
   const i = vertices.length / 3,
    tint = new T.Color(c);
   // Only the lining stays lit at night. Use the shared city material for
   // the open cut, top slab and portal faces.
   if (!covered || v === 5.35) return face(at(false, u, v), at(false, w, q), at(true, w, q), at(true, u, v), tint);
   for (const end of [false, true]) {
    vertices.push(...at(end, u, v), ...at(end, w, q));
    const f = c === 0xffe6b4 ? 1 : portal === (end ? -1 : 1) ? 0.46 : 0.15;
    for (let j = 0; j < 2; j++) colors.push(tint.r * f, tint.g * f, tint.b * f);
   }
   indices.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
  }
  strip(-0.001, 0, 0, 0, 0x676a70);
  for (const side of [-1, 1]) {
   const edge = side < 0 ? -0.001 : 0;
   // The first slip-road footing crosses the Poudrières foot tunnel.
   strip(edge, a === -1456.28 ? -1.5 : -6, edge, 0.68, 0x737570);
   strip(edge, 0.68, edge, covered ? 5.35 : Infinity, covered ? 0xa5a198 : 0x92938e);
   if (covered) strip(side * 0.02, 0.68, side * 0.02, 0.78, 0xede3b8);
   strip(side * 0.43, 0.025, side * 0.56, 0.025, 0xeeeada);
  }
  if (!covered) continue;
  strip(0, 4.8, -0.001, 4.8, 0x53534e);
  strip(-0.001, 5.35, 0, 5.35, 0x73766c);
  strip(-0.84, 4.76, -1, 4.76, 0xffe6b4);
  if (portal) {
   const x = portal > 0 ? a : b,
    y = portal > 0 ? h : k,
    left = portal > 0 ? n : l,
    right = portal > 0 ? s : r;
   const panel = (u: number, v: number, low: number, high: number) =>
    face([x, y + low, u], [x, y + high, u], [x, y + high, v], [x, y + low, v], new T.Color(0x84817a));
   panel(left - 0.28, right + 0.28, 4.8, 5.35);
   for (const z of [left, right]) panel(z - 0.28, z + 0.28, -0.25, 4.8);
  }
 }
 return tunnelMesh('Vauseyon', vertices, colors, indices);
}

export const passage: Passage = {
 floor: [32, vauseyonFloor],
 deck: [1, (x, z) => vauseyonFloor(x, undefined, z)],
 opening: [3, vauseyonOpening],
 approach: [12, vauseyonApproach],
 structure: [5, ({group, ground, face}) => group.add(vauseyon(ground, face))],
 details: {viaduct: viaductBank}
};
