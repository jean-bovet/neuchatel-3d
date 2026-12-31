import type {Passage} from './passages';
import {Color} from 'three';
import type {CameraGround} from '../ground/cameraGround';
import {roadOffsets} from './rail.ts';
import {tunnelMesh} from './tunnelMesh.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors 268434655 → 911155436 → 911155435.
// Include the neighbouring vertices for the mitres at the ribbon joins.
export const sourcePath = (id: number | undefined, i: number) =>
 (id === 268434655 && i >= 25) || (id === 911155435 && i <= 2);
const path = [
 [-1578.21, -217.29],
 [-1576.12, -207.15],
 [-1572.78, -195.86],
 [-1571.02, -196.31],
 [-1555.76, -200.25],
 [-1552.87, -201.07],
 [-1550.905, -208.56],
 [-1548.94, -216.05],
 [-1546.97, -219.97]
];
const offsets = roadOffsets(path, 0.83);
// Fit the swissALTI3D approach levels under the smoothed motorway.
// Rectangular section and ramp grades are estimates (docs/sources.md).
const heights = [0, 95.05, 91.05, 91.05, 90.1, 90.1, 90.06];
const clear = 2.6;
function edge(i: number, w: number, y = heights[i]): Point {
 const [x, z] = path[i],
  [u, v] = offsets[i];
 return [x + w * u, y, z + w * v];
}
const mix = (a: Point, b: Point, t: number): Point => [
 a[0] + (b[0] - a[0]) * t,
 a[1] + (b[1] - a[1]) * t,
 a[2] + (b[2] - a[2]) * t
];

// The slip road stands on a deck with an open east side (author's
// photographs, July 2022). Its edge is a straight line through the mapped
// east end of the crossing, parallel to © OpenStreetMap contributors
// 39752834 between its nodes 33 and 35. The length shown, the depth of the
// recess, the levels and the ribs are estimates (docs/sources.md).
const [ox, oz] = path[4],
 tx = -0.1359,
 tz = -0.9907;
// From south to north: the path has left the lowered bank before its end.
const from = -8.8,
 to = 13.2,
 depth = 2.6,
 apron = 6,
 level = 90,
 mouth = 0.834;
// Metres along the edge, then out from it over the bank.
const local = (x: number, z: number) => [(x - ox) * tx + (z - oz) * tz, (z - oz) * tx - (x - ox) * tz];
const deck = (u: number, d: number, y: number): Point => [ox + u * tx - d * tz, y, oz + u * tz + d * tx];
const raise = (p: Point, y: number): Point => [p[0], y, p[2]];
function lowered(x: number, z: number, margin = 0) {
 const [u, d] = local(x, z);
 return u > from && u < to && d > -depth && d < apron + margin;
}

// The same four half planes clip the ground and select the walking floor.
const spans = [1, 2, 3, 4, 5].map(i => {
 const corners = [edge(i, -1), edge(i + 1, -1), edge(i + 1, 1), edge(i, 1)];
 return corners.map(([x, , z], j) => {
  const [a, , b] = corners[(j + 1) % 4];
  return [x, z, z - b, a - x];
 });
});
export const sourceOpening =
 'if(abs(metres.x+1563.)<16.&&abs(metres.y+202.)<10.){' +
 spans
  .map((planes, i) =>
   i === 2
    ? ''
    : 'if(' +
      planes
       .map(
        ([x, z, u, v]) =>
         `dot(metres-vec2(${x.toFixed(4)},${z.toFixed(4)}),vec2(${u.toFixed(4)},${v.toFixed(4)}))>=-0.001`
       )
       .join('&&') +
      ')discard;'
  )
  .join('') +
 `}{vec2 q=metres-vec2(${ox},${oz});float u=dot(q,vec2(${tx},${tz})),d=dot(q,vec2(${-tz},${tx}));` +
 `if(u>${from}&&u<${to}&&d>0.&&d<${apron}.)discard;}`;

export function sourceFloor(x: number, y: number, z: number) {
 if (Math.abs(x + 1563) > 16 || Math.abs(z + 202.5) > 12) return;
 for (let i = 1; i <= 5; i++) {
  if (!spans[i - 1].every(([a, b, u, v]) => (x - a) * u + (z - b) * v >= -0.001)) continue;
  // Measure from both mitred joints so each turn has one landing height.
  const distance = ([a, b, u, v]: number[]) => ((x - a) * u + (z - b) * v) / Math.hypot(u, v);
  const start = distance(spans[i - 1][3]),
   end = distance(spans[i - 1][1]);
  const t = start / (start + end);
  const h = heights[i] + t * (heights[i + 1] - heights[i]);
  if (i !== 3 || y < h + clear) return h;
 }
 // The lowered bank, and the recess below the deck.
 const [u, d] = local(x, z);
 if (u > from && u < to && d < apron && (d > 0 || (d > -depth && y < level + 3.3))) return level;
}

// The exposed east edge of the deck: fascia, soffit, the low wall at the
// back of the recess, the ribs that lean out from it, and the lowered bank.
function sourceDeck(
 ground: Pick<CameraGround, 'height'>,
 face: Face,
 outer: Point[],
 inner: (w: number, h: number) => Point,
 pathColor: Color,
 grass: Color
) {
 // Kept just dark enough for the shared finish to leave out stone courses.
 const concrete = new Color(0x838783),
  wall = new Color(0x7f7d76),
  earth = new Color(0x4f5c40),
  under = new Color(0x62615c),
  shade = new Color(0x34332f),
  dirt = new Color(0x7c7364);
 const at = (u: number) => deck(u, -0.1, 0);
 const [south, north] = [from, to].map(u => ground.height(at(u)[0], at(u)[2]));
 const top = (u: number) => south + ((north - south) * (u - from)) / (to - from) + 0.15,
  soffit = (u: number) => top(u) - 1.25;
 const span = (d: number, y: (u: number) => number, e: number, z: (u: number) => number, tint: Color) =>
  face(deck(from, d, y(from)), deck(to, d, y(to)), deck(to, e, z(to)), deck(from, e, z(from)), tint);
 const flat = () => level;
 span(0, soffit, 0, top, concrete);
 span(0, top, -0.4, u => top(u) - 0.13, concrete);
 span(0, soffit, -depth, soffit, under);
 span(-depth, flat, 0, flat, dirt);
 span(0, flat, 3, flat, grass);
 for (let k = 0; k < 10; k++)
  face(deck(k * 2.2 + from, 3, level), deck(k * 2.2 + 2.2 + from, 3, level), outer[k + 1], outer[k], grass);
 // Back wall and low wall on each side of the path, and a lintel above it.
 const jambs = [1, -1].map(w => inner(w, 0));
 jambs.forEach((jamb, i) => {
  const e = i ? to : from,
   [u] = local(jamb[0], jamb[2]),
   front = 0.3 - depth;
  face(deck(e, -depth, level), raise(jamb, level), raise(jamb, soffit(u)), deck(e, -depth, soffit(e)), shade);
  face(deck(e, front, level), deck(u, front, level), deck(u, front, level + 1), deck(e, front, level + 1), wall);
  face(deck(e, front, level + 1), deck(u, front, level + 1), raise(jamb, level + 1), deck(e, -depth, level + 1), wall);
  face(deck(u, front, level), raise(jamb, level), raise(jamb, level + 1), deck(u, front, level + 1), wall);
  face(deck(e, -depth, level), deck(e, 0, level), deck(e, 0, soffit(e)), deck(e, -depth, soffit(e)), shade);
  // Close the cut through the old bank at each end.
  const fall = (j: number) => level + (outer[i * 10][1] - level) * Math.max(0, j / 2 - 1);
  for (let k = 0; k < 4; k++) {
   const [a, b] = [k, k + 1].map(j => deck(e, j * 1.5, 0));
   face(
    raise(a, fall(k)),
    raise(b, fall(k + 1)),
    raise(b, ground.height(b[0], b[2])),
    raise(a, k ? ground.height(a[0], a[2]) : top(e)),
    earth
   );
  }
 });
 face(inner(1, clear), inner(-1, clear), raise(jambs[1], soffit(0)), raise(jambs[0], soffit(0)), shade);
 face(inner(-1, 0), inner(1, 0), edge(4, 1), edge(4, -1), pathColor);
 for (const u of [-6.6, -2.2, 2.2, 6.6, 11]) {
  const rib = (side: number, d: number, y: number) => deck(u + side * 0.2, d, y);
  const foot = 0.3 - depth,
   head = soffit(u);
  for (const side of [-1, 1])
   face(
    rib(side, foot, level + 1),
    rib(side, -0.15, head - 0.6),
    rib(side, -0.15, head),
    rib(side, foot, level + 1.6),
    concrete
   );
  face(rib(-1, foot, level + 1), rib(-1, -0.15, head - 0.6), rib(1, -0.15, head - 0.6), rib(1, foot, level + 1), under);
  face(rib(-1, -0.15, head - 0.6), rib(-1, -0.15, head), rib(1, -0.15, head), rib(1, -0.15, head - 0.6), concrete);
 }
}

export function sourcePass(ground: Pick<CameraGround, 'height'>, face: Face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const lining: Face = (a, b, c, d, tint) => {
  const n = positions.length / 3;
  positions.push(...a, ...b, ...c, ...d);
  for (let i = 0; i < 4; i++) colors.push(tint.r, tint.g, tint.b);
  indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
 };
 const stone = new Color(0x9e9689),
  pathColor = new Color(0xb39f82),
  base = new Color(0x575047),
  bank = new Color(0x536644);
 // The bank is flat for 3 m below the deck, then falls to the old ground.
 const outer = Array.from({length: 11}, (_, k) => {
  const p = deck(k * 2.2 + from, apron, 0);
  p[1] = ground.height(p[0], p[2]);
  return p;
 });
 function land(x: number, z: number) {
  if (!lowered(x, z)) return ground.height(x, z);
  const [u, d] = local(x, z);
  const k = Math.min(9, Math.floor((u - from) / 2.2)),
   f = (u - from) / 2.2 - k;
  return level + (outer[k][1] + f * (outer[k + 1][1] - outer[k][1]) - level) * Math.max(0, d / 3 - 1);
 }
 const rim = ([x, , z]: Point, lift = 0.1): Point => [x, land(x, z) + lift, z];
 {
  const a = edge(3, -1, heights[3] + clear),
   b = edge(3, 1, heights[3] + clear);
  face(a, b, rim(b), rim(a), stone);
 }
 // The lining stops at the back wall of the recess.
 const inner = (w: number, h: number) => mix(edge(3, w, heights[3] + h), edge(4, w, heights[4] + h), mouth);
 sourceDeck(ground, face, outer, inner, pathColor, bank);
 for (const [w, h, v, k, color] of [
  [-1, 0, 1, 0, 0x61574b],
  [-1, clear, 1, clear, 0x3d3933],
  ...[-1, 1].flatMap(w => [
   [w, 0, w, 0.22, 0x504a42],
   [w, 0.22, w, clear, 0x847c6e]
  ])
 ])
  lining(edge(3, w, heights[3] + h), edge(3, v, heights[3] + k), inner(v, k), inner(w, h), new Color(color));

 // A camera looking straight up can see past the soffit. Keep a second
 // skin above the 1 m near plane but below the falling road verge.
 const roof = (i: number, w: number) => edge(i, w, i === 3 ? 93.95 : 93.55);
 const end = (w: number) => mix(roof(3, w), roof(4, w), mouth);
 for (const w of [-2, 2])
  lining(edge(3, w, 90), mix(edge(3, w, 90), edge(4, w, 89), mouth), end(w), roof(3, w), new Color(0x675f52));
 lining(roof(3, -2), roof(3, 2), end(2), end(-2), new Color(0x3d3933));

 // Past the last ramp the path lies on the ground. With one side on the
 // lowered bank it stays level with that side, above the old slope.
 function settle(w: number, t: number) {
  const [p, q] = [w, -w].map(v => rim(mix(edge(6, v), edge(7, v, 0), t)));
  return lowered(p[0], p[2], 1.5) || lowered(q[0], q[2], 1.5) ? raise(p, Math.max(p[1], q[1])) : p;
 }
 for (const i of [1, 2, 4, 5, 6]) {
  const count = i === 2 || i === 4 ? 2 : 10;
  function row(w: number, t: number) {
   const p = mix(edge(i, w), edge(i + 1, w, heights[i + 1] ?? 0), t);
   if (i === 6) return settle(w, t);
   if (i === 1) return mix(rim(edge(i, w)), edge(i + 1, w), t);
   if (i === 5 && t > 0.7) p[1] += ((settle(w, 0)[1] - heights[6]) * (t - 0.7)) / 0.3;
   return p;
  }
  for (let j = 0; j < count; j++) {
   const t = j / count,
    u = (j + 1) / count;
   face(row(-1, t), row(1, t), row(1, u), row(-1, u), pathColor);
   if (i === 6 && j > 4) continue;
   for (const w of [-1, 1]) {
    const a = row(w, t),
     b = row(w, u);
    face(a, b, rim(b), rim(a), stone);
    if (i === 6) continue;
    const c = row(w * 2, t),
     d = row(w * 2, u);
    // Close the steep shoulder over the eastern retaining wall. The
    // coarse verge can otherwise fall away behind the masonry at the bend.
    if (i === 4 || (i === 5 && j < 6)) face(rim(a), rim(b), rim(d, 0.04), rim(c, 0.04), bank);
    c[1] -= 1;
    d[1] -= 1;
    face(c, d, rim(d, -0.35), rim(c, -0.35), base);
   }
  }
 }
 return tunnelMesh('Chemin de la Source', positions, colors, indices);
}

export const passage: Passage = {
 floor: [28, sourceFloor],
 opening: [14, sourceOpening],
 gap: [8, (road, i) => sourcePath(road.id, i)],
 draw: [24, sourcePass, 200]
};
