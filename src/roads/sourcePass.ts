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
 '}';

export function sourceFloor(x: number, y: number, z: number) {
 if (Math.abs(x + 1563) > 16 || Math.abs(z + 202) > 10) return;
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
 const rim = ([x, , z]: Point, lift = 0.1): Point => [x, ground.height(x, z) + lift, z];
 for (const i of [3, 4]) {
  const a = edge(i, -1, heights[i] + clear),
   b = edge(i, 1, heights[i] + clear);
  face(a, b, rim(b), rim(a), stone);
 }
 for (const [w, h, v, k, color] of [
  [-1, 0, 1, 0, 0x61574b],
  [-1, clear, 1, clear, 0x3d3933],
  ...[-1, 1].flatMap(w => [
   [w, 0, w, 0.22, 0x504a42],
   [w, 0.22, w, clear, 0x847c6e]
  ])
 ])
  lining(
   edge(3, w, heights[3] + h),
   edge(3, v, heights[3] + k),
   edge(4, v, heights[4] + k),
   edge(4, w, heights[4] + h),
   new Color(color)
  );

 // A camera looking straight up can see past the soffit. Keep a second
 // skin above the 1 m near plane but below the falling road verge.
 const roof = (i: number, w: number) => edge(i, w, i === 3 ? 93.95 : 93.55);
 for (const w of [-2, 2]) lining(edge(3, w, 90), edge(4, w, 89), roof(4, w), roof(3, w), new Color(0x675f52));
 lining(roof(3, -2), roof(3, 2), roof(4, 2), roof(4, -2), new Color(0x3d3933));

 for (const i of [1, 2, 4, 5, 6]) {
  const count = i === 2 || i === 4 ? 2 : 10;
  function row(w: number, t: number) {
   const p = mix(edge(i, w), edge(i + 1, w, heights[i + 1] ?? 0), t);
   if (i === 6) return rim(p);
   if (i === 1) return mix(rim(edge(i, w)), edge(i + 1, w), t);
   if (i === 5 && t > 0.7) p[1] += ((rim(edge(6, w))[1] - heights[6]) * (t - 0.7)) / 0.3;
   return p;
  }
  for (let j = 0; j < count; j++) {
   const t = j / count,
    u = (j + 1) / count;
   face(row(-1, t), row(1, t), row(1, u), row(-1, u), pathColor);
   if (i === 6) continue;
   for (const w of [-1, 1]) {
    const a = row(w, t),
     b = row(w, u);
    face(a, b, rim(b), rim(a), stone);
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
