import type {Passage} from './passages';
import {Color} from 'three';
import type {CameraGround} from '../ground/cameraGround';
import type {Section} from './rail';
import {tunnelMesh} from './tunnelMesh.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors 119830289 → 119830284 → 119830283.
// Replace the four coarse cells at the bend. Keep the last path segment.
export const hippCut = (x: number, z: number) => x >= 2250 && x < 2290 && z >= -1530 && z < -1490;
export const hippPath = (id: number | undefined, leg: number) => id === 119830289 || (id === 119830283 && leg <= 2);

// Suppress the sloping ballast skirts at both edges of the bore only.
export const hippBridge = (x: number, z: number) => Math.abs(x - 2267) < 4 && Math.abs(z + 1501) < 5;

// Carry each lifted shoulder back into the bank. Split at the two
// jambs in path coordinates, independently on either side of the skew.
export function hippAbutments(a: Section, b: Section, face: Face) {
 if (!hippBridge(a.x, a.z) && !hippBridge(b.x, b.z)) return;
 const stone = new Color(0x938877);
 for (const side of [-1, 1]) {
  const edge = (p: Section): Point => [
   p.x + side * p.nx,
   hippBridge(p.x, p.z) ? p.y - 0.05 : (side > 0 ? p.left : p.right) + 0.065,
   p.z + side * p.nz
  ];
  const across = ([x, , z]: Point) => (x - 2269.5) * 0.776624 - (z + 1498.16) * 0.629965;
  const p = edge(a),
   q = edge(b);
  const u = across(p),
   v = across(q);
  const at = (t: number): Point => [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1]), p[2] + t * (q[2] - p[2])];
  const cuts = [-1.01, 1.01]
   .map(w => (w - u) / (v - u))
   .filter(t => t > 0 && t < 1)
   .sort((a, b) => a - b);
  let left = p;
  for (const t of [...cuts, 1]) {
   const right = at(t);
   const h = Math.abs(across(left) + across(right)) < 2.02 ? 32.4 : 28;
   face(left, right, [right[0], h, right[2]], [left[0], h, left[2]], stone);
   left = right;
  }
 }
}
export function hippDeck(x: number, z: number) {
 if (hippBridge(x, z) && Math.abs((x - 2267.72) * 0.719 + (z + 1501.55) * 0.695) <= 1.78)
  return 33.37 - (x - 2267.72) * 0.049;
}

// Cross sections looking uphill, mitred at the turn. swissALTI3D levels
// minus 429. The last section meets the existing 1.36 m trail ribbon.
const rows: [Point, Point][] = [
 [
  [2270.65, 29.09, -1495.1],
  [2272.2, 29.09, -1496.36]
 ],
 [
  [2268.723, 29.4, -1497.53],
  [2270.277, 29.4, -1498.79]
 ],
 [
  [2264.943, 29.6, -1502.19],
  [2266.497, 29.6, -1503.45]
 ],
 [
  [2262.18, 29.6, -1506],
  [2264.82, 29.6, -1505.76]
 ],
 [
  [2266.5, 30.12, -1510],
  [2267.9, 30.12, -1508.6]
 ],
 [
  [2270, 30.6, -1513.33],
  [2271.4, 30.6, -1511.93]
 ],
 [
  [2286.0035, 33.0385, -1528.2857],
  [2286.9765, 32.5606, -1527.3343]
 ]
];
const clear = 2.65;
const raise = ([x, y, z]: Point, h: number): Point => [x, y + h, z];

// Interpolate the very same triangles as the walking surface, including
// the inside corner. A camera on the rail must keep the upper floor.
function onFace(x: number, z: number, a: Point, b: Point, c: Point) {
 const u = b[0] - a[0],
  v = b[2] - a[2],
  p = c[0] - a[0],
  q = c[2] - a[2];
 const det = u * q - v * p;
 const s = ((x - a[0]) * q - (z - a[2]) * p) / det;
 const t = ((z - a[2]) * u - (x - a[0]) * v) / det;
 if (s >= -0.001 && t >= -0.001 && s + t <= 1.001) return a[1] + s * (b[1] - a[1]) + t * (c[1] - a[1]);
}

export function hippFloor(x: number, y: number, z: number) {
 if (!hippCut(x, z)) return;
 for (let i = 1; i < rows.length; i++) {
  const [a, b] = rows[i - 1],
   [d, c] = rows[i];
  const h = onFace(x, z, a, b, c) ?? onFace(x, z, a, c, d);
  if (h !== undefined && (i !== 2 || y < h + clear)) return h;
 }
}

export function hippPass(ground: Pick<CameraGround, 'height'>, face: Face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const lining: Face = (a, b, c, d, tint) => {
  const n = positions.length / 3;
  positions.push(...a, ...b, ...c, ...d);
  for (let i = 0; i < 4; i++) colors.push(tint.r, tint.g, tint.b);
  indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
 };
 const stone = new Color(0xa39a89),
  path = new Color(0xbab2a4),
  grass = new Color(0x506c46);
 const rim = (x: number, z: number): Point => [x, ground.height(x, z), z];
 const top = rows.map((pair, i) =>
  pair.map((p, side): Point => {
   if (!i || i === 6) return p;
   if (i <= 3) return [p[0], 33.2, p[2]];
   return side ? raise(p, 1.5) : rim(p[0], p[2]);
  })
 );
 for (let i = 1; i < rows.length; i++) {
  const [a, b] = rows[i - 1],
   [d, c] = rows[i];
  const [l, r] = top[i - 1],
   [m, n] = top[i];
  if (i === 2) {
   lining(a, b, c, d, new Color(0x61594d));
   lining(raise(a, clear), raise(b, clear), raise(c, clear), raise(d, clear), new Color(0x37342e));
   face(l, r, n, m, stone);
   for (const j of [1, 2]) {
    const [p, q] = rows[j];
    face(raise(p, clear), raise(q, clear), top[j][1], top[j][0], stone);
   }
  } else face(a, b, c, d, path);
  for (const [p, q, u, v] of [
   [a, d, l, m],
   [b, c, r, n]
  ]) {
   if (i === 2) {
    lining(p, q, raise(q, 0.25), raise(p, 0.25), new Color(0x47443e));
    lining(raise(p, 0.25), raise(q, 0.25), raise(q, clear), raise(p, clear), new Color(0x827867));
    // Back the lining beyond the camera's metre-long near plane. The
    // returns belong outside the clear width even at a grazing angle.
    const side = p === a ? -1 : 1;
    const back = ([x, , z]: Point, y: number): Point => [x + side * 1.09, y, z - side * 0.882];
    const j = back(p, 32.55),
     k = back(q, 32.55);
    face(u, j, k, v, stone);
    face(j, k, back(q, 28), back(p, 28), stone);
    face(u, j, back(p, 28), raise(p, 28 - p[1]), stone);
    face(v, k, back(q, 28), raise(q, 28 - q[1]), stone);
   } else face(p, q, v, u, stone);
  }
 }
 // Join every 20 m rim vertex. Preserve the diagonal under the road
 // above the north bank by splitting at x=2270 and z=-1510.
 const fan = (p: Point, ...edge: Point[]) => {
  for (let i = 1; i < edge.length; i++) face(p, edge[i - 1], edge[i], p, grass);
 };
 const w = rim(2250, -1510),
  s = rim(2270, -1490),
  e = rim(2290, -1510),
  n = rim(2270, -1530);
 // Vertical returns keep the fill out of both streets. Follow the
 // original terrain on the outer faces of the retaining walls.
 const base = top.map((pair, i) => pair.map(p => (i && i < 6 ? rim(p[0], p[2]) : p)));
 for (let j = 0; j < 2; j++) {
  for (let i = 1; i <= (j ? 6 : 4); i++) {
   face(base[i - 1][j], base[i][j], top[i][j], top[i - 1][j], stone);
  }
 }
 const [start, south, north, turn, low, high, end] = base;
 const sw = rim(2250, -1490);
 fan(w, sw, turn[0], low[0]);
 fan(sw, s, south[0], north[0], turn[0]);
 fan(s, south[0], start[0], start[1], e, rim(2290, -1490));
 const centre = rim(2270, -1510);
 fan(e, start[1], south[1], centre, end[1], rim(2290, -1530));
 fan(centre, south[1], north[1], turn[1], low[1], high[1], end[1]);
 fan(n, rim(2290, -1530), end[1], end[0], high[0], low[0], w, rim(2250, -1530));
 return tunnelMesh('Matthias-Hipp', positions, colors, indices);
}

export const passage: Passage = {
 floor: [24, hippFloor],
 minimum: [0, hippDeck],
 gap: [3, (road, i) => hippPath(road.id, i)],
 cut: [3, 'outer', hippCut],
 draw: [20, hippPass, 200],
 details: {bridge: hippBridge, abutments: hippAbutments}
};
