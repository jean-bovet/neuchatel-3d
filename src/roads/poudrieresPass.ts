import type {Passage} from './passages';
import {Color} from 'three';
import type {CameraGround} from '../ground/cameraGround';
import {tunnelMesh} from './tunnelMesh.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors, 40760704 and 279802166. Stations
// [along, across, level] run from the T outwards, swapping x/z on
// the north arm. The two junction stations bound its open side.
// Approximate section and grades, see docs/places/poudrieresPass.md.
const arms = [
 [
  [-1466.8, 226.8, 65.8],
  [-1491, 222.27, 67.1],
  [-1495, 222, 67.55],
  [-1506, 226.5, 69.05]
 ],
 [
  [-1464, 226.8, 65.8],
  [-1458, 227.07, 65.55],
  [-1446, 227.47, 66.7]
 ],
 [
  [225.5, -1465.4, 65.8],
  [180, -1443.11, 64.45],
  [174, -1443.4, 64.45]
 ]
];
const banks = [
 [-1490, 218, 230, 70.1],
 [-1460, 224, 230, 69.3],
 [182, -1450, -1438, 70.3]
];
const half = 1.3,
 clear = 2.55;
const point = (i: number, a: number, b: number, h: number): Point => (i === 2 ? [b, h, a] : [a, h, b]);
const lift = ([x, y, z]: Point, h: number): Point => [x, y + h, z];

export function poudrieresCut(x: number, z: number) {
 if (x < -1506 || x > -1438 || z < 174 || z >= 230) return false;
 return banks.some(([back, low, high], i) => {
  const a = i === 2 ? z : x,
   b = i === 2 ? x : z,
   end = arms[i].at(-1)![0];
  return a >= Math.min(end, back) && a < Math.max(end, back) && b >= low && b < high;
 });
}

export function poudrieresFloor(x: number, y: number, z: number) {
 if (x < -1506 || x > -1438 || z < 174 || z > 229) return;
 if (x >= -1450 && z < 180 && y < 67) return 64.45;
 if (x >= -1466.8 && x <= -1464 && z >= 225.5 && z <= 228.1 && y < 65.8 + clear) return 65.8;
 for (const [i, rows] of arms.entries()) {
  const a = i === 2 ? z : x,
   b = i === 2 ? x : z;
  for (let j = 1; j < rows.length; j++) {
   const [s, w, h] = rows[j - 1],
    [t, v, k] = rows[j],
    f = (a - s) / (t - s);
   if (f < 0 || f > 1 || Math.abs(b - w - f * (v - w)) > half + 0.001) continue;
   const floor = h + f * (k - h);
   if (y < floor + clear) return floor;
  }
 }
}

export function poudrieresPass(ground: Pick<CameraGround, 'height'>, face: Face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const line: Face = (a, b, c, d, tint) => {
  const j = positions.length / 3;
  positions.push(...a, ...b, ...c, ...d);
  for (let n = 0; n < 4; n++) colors.push(tint.r, tint.g, tint.b);
  indices.push(j, j + 1, j + 2, j, j + 2, j + 3);
 };
 const stone = new Color(0xb8afa0),
  path = new Color(0xb68573),
  bank = new Color(0x898780);
 function bore(i: number, start: number[], end: number[], junction = false) {
  const at = ([a, b, h]: number[], side: number) => point(i, a, b + side * half, h);
  const a = at(start, -1),
   b = at(start, 1),
   c = at(end, 1),
   d = at(end, -1);
  line(a, b, c, d, new Color(0x785a51));
  line(lift(a, clear), lift(b, clear), lift(c, clear), lift(d, clear), new Color(0x49423b));
  // Interpreted inset lights show the grade through the long north run.
  const lamp = (s: number, w: number) =>
   point(
    i,
    start[0] + s * (end[0] - start[0]),
    start[1] + s * (end[1] - start[1]) + w,
    start[2] + s * (end[2] - start[2]) + clear - 0.04
   );
  const count = Math.ceil(Math.abs(start[0] - end[0]) / 8);
  for (let n = 0; n < count; n++) {
   const s = (n + 0.5) / count;
   line(
    lamp(s - 0.08 / count, -0.1),
    lamp(s - 0.08 / count, 0.1),
    lamp(s + 0.08 / count, 0.1),
    lamp(s + 0.08 / count, -0.1),
    new Color(0xffedc2)
   );
  }
  for (const [p, q] of [
   [b, c],
   [a, d]
  ]) {
   if (junction && p === a) continue;
   for (const [h, k, tint] of [
    [0, 0.24, 0x564a43],
    [0.24, 2.3, 0xa09787],
    [2.3, clear, 0x746859]
   ])
    line(lift(p, h), lift(q, h), lift(q, k), lift(p, k), new Color(tint));
  }
 }
 bore(0, arms[0][0], arms[1][0], true);
 // Continue to the mapped bend outside the west cut.
 face([-1506, 69.05, 225.2], [-1506, 69.05, 227.8], [-1512.3, 69.37, 231.7], [-1513.2, 69.37, 229.82], path);
 for (const [i, rows] of arms.entries()) {
  bore(i, rows[0], rows[1]);
  const [back, low, high, crest] = banks[i],
   end = rows.at(-1)![0];
  const rim = (s: number, w: number) => {
   const p = point(i, s, w, 0);
   return lift(p, ground.height(p[0], p[2]));
  };
  const edge = (j: number, side: number, top = false) => {
   const [a, b, h] = rows[j];
   return point(i, a, b + side * half, top && a !== end ? crest : h);
  };
  const left = edge(1, -1, true),
   right = edge(1, 1, true);
  face(lift(edge(1, -1), clear), lift(edge(1, 1), clear), right, left, stone);
  // Stitch the lintel and both returns to each 2 m district edge.
  const middle = Math.round(rows[1][1] / 2) * 2;
  face(left, right, rim(back, middle), left, bank);
  // At the north building the path turns across the service court.
  // Continue the retaining face along the road, not across that turn.
  if (i === 2) {
   const centre: Point = [-1444, 64.45, 177];
   for (const side of [-1, 1]) {
    const w = side < 0 ? low : high,
     p = edge(1, side, true),
     q = edge(1, side);
    const foot: Point = [w, 64.45, 180];
    for (let v = middle; v !== w; v += 2 * side) face(p, rim(back, v), rim(back, v + 2 * side), p, bank);
    face(p, rim(back, w), rim(180, w), p, bank);
    face(p, rim(180, w), foot, q, stone);
    face(centre, q, foot, centre, path);
    // The existing service road is graded above the court to the east.
    // Retain its edge instead of pulling a steep triangle across the exit.
    let a = foot;
    for (let s = 180; s > end; s -= 2) {
     const b: Point = side > 0 && s - 2 > end ? [w, 64.45, s - 2] : rim(s - 2, w);
     face(centre, a, b, centre, path);
     if (side > 0 || s === 180) face(a, rim(s, w), rim(s - 2, w), b, stone);
     a = b;
    }
   }
   face(centre, edge(1, -1), edge(1, 1), centre, path);
   for (let w = low; w < high; w += 2) face(centre, rim(end, w), rim(end, w + 2), centre, path);
   continue;
  }
  for (let j = 2; j < rows.length; j++) {
   face(edge(j - 1, -1), edge(j - 1, 1), edge(j, 1), edge(j, -1), path);
   for (const side of [-1, 1])
    face(edge(j - 1, side), edge(j, side), edge(j, side, true), edge(j - 1, side, true), stone);
  }
  for (const side of [-1, 1]) {
   const w = side < 0 ? low : high;
   let p = edge(1, side, true);
   for (let v = middle; v !== w; v += 2 * side) face(p, rim(back, v), rim(back, v + 2 * side), p, bank);
   const step = Math.sign(end - back) * 2;
   let j = 1;
   for (let s = back; s !== end; s += step) {
    if (j < rows.length - 1 && (s - rows[j + 1][0]) * step >= 0) {
     const q = edge(++j, side, true);
     face(p, q, rim(s, w), p, bank);
     p = q;
    }
    face(p, rim(s, w), rim(s + step, w), p, bank);
   }
   const q = edge(rows.length - 1, side);
   face(p, q, rim(end, w), p, bank);
   for (let v = w; v !== Math.round(rows.at(-1)![1] / 2) * 2; v -= 2 * side)
    face(q, rim(end, v), rim(end, v - 2 * side), q, bank);
  }
  face(
   edge(rows.length - 1, -1),
   edge(rows.length - 1, 1),
   rim(end, Math.round(rows.at(-1)![1] / 2) * 2),
   edge(rows.length - 1, -1),
   path
  );
 }
 return tunnelMesh('Poudrières', positions, colors, indices);
}

export const passage: Passage = {
 floor: [20, poudrieresFloor],
 skip: [5, id => id === 1093026657],
 gap: [5, ({id}, i) => id === 32018399 && i > 1],
 cut: [2, 'vauseyon', poudrieresCut],
 draw: [16, poudrieresPass, 200]
};
