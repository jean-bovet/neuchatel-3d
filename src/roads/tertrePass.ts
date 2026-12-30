import type {Passage} from './passages';
import {
 BufferGeometry,
 Color,
 Float32BufferAttribute,
 FrontSide,
 type HemisphereLight,
 type Material,
 Mesh
} from 'three';
import type {CameraGround} from '../ground/cameraGround';
import {tunnelMesh} from './tunnelMesh.ts';

type XY = [number, number];
type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors, ways 1594044814 → 1594044815 → 1594044816.
// The official survey plan gives the 2 m wide outline under the garden of
// Rue du Tertre 6. swissSURFACE3D (2025) gives the levels: 478.0 LN02 at the
// west mouth, 476.97 at the east one, the lawn at 480.44 above them, and the
// lowest points of the east front at 479.4 (docs/places/tertrePass.md).
// Rows from the end of the west path to the foot of the east steps, north
// side first. Rows 1 and 3 are the two mouths, row 2 is the bend.
const north: XY[] = [
  [136.114, -380.467],
  [139.42, -377.88],
  [145.28, -376.54],
  [146.64, -374.32],
  [149.95, -370]
 ],
 south: XY[] = [
  [134.972, -378.825],
  [139.02, -375.92],
  [144.02, -374.76],
  [144.92, -373.26],
  [148, -368.61]
 ];
const floors = [49.72, 49, 48.26, 47.97, 46.19],
 lawn = 51.44,
 soffits = [0, 51.25, 50.6, 50.35];
// Metres from each mouth: four risers down to the west one, ten below the
// east landing. The drops are measured, the count of the steps is inferred.
const reach = [4.6, 5.55],
 west = {first: 0.9, tread: 0.375, rise: 0.18, count: 4},
 east = {first: 1.85, tread: 0.295, rise: 0.177, count: 10};
// Edges of the ground where the steps end, on the 4 m survey grid.
const ends = [
 [50.37, 49.4],
 [46.09, 46.31]
];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const between = ([a, b]: XY, [c, d]: XY, t: number): XY => [mix(a, c, t), mix(b, d, t)];
/** A half plane through a and b, positive to the right when looking south. */
type Plane = [number, number, number, number];
function plane([ax, az]: XY, [bx, bz]: XY): Plane {
 const l = Math.hypot(bx - ax, bz - az);
 return [ax, az, (az - bz) / l, (bx - ax) / l];
}
const off = ([x, z, u, v]: Plane, px: number, pz: number) => (px - x) * u + (pz - z) * v;
function meet(p: Plane, d: number, q: Plane, e = 0): XY {
 // The point d metres beyond p and e metres beyond q.
 const det = p[2] * q[3] - p[3] * q[2],
  a = p[0] * p[2] + p[1] * p[3] + d,
  b = q[0] * q[2] + q[1] * q[3] + e;
 return [(a * q[3] - b * p[3]) / det, (b * p[2] - a * q[2]) / det];
}
// Each side points out of the passage, each row towards the east end.
const sideN = north.slice(1).map((b, i) => plane(b, north[i])),
 sideS = south.slice(1).map((b, i) => plane(south[i], b)),
 rows = north.map((n, i) => plane(n, south[i]).map((v, k) => (k > 1 ? -v : v)) as Plane);
// The surveyed garden walls: along the west path, from the west mouth to the
// southern corner of the garden, and the long south-east front.
const corner: XY = [141.5, -371.2],
 pathWall = sideN[0],
 cornerWall = plane(south[1], corner),
 front = plane(south[3], north[3]);

// Cell between two rows, share of its length and of its width (0 north).
function locate(x: number, z: number) {
 if (x < 134 || x > 151 || z < -382 || z > -368) return;
 for (let i = 0; i < 4; i++) {
  const a = off(rows[i], x, z),
   b = -off(rows[i + 1], x, z),
   n = -off(sideN[i], x, z),
   s = -off(sideS[i], x, z);
  if (a >= 0 && b >= 0 && n >= -0.001 && s >= -0.001) return {i, t: a / (a + b), w: n / (n + s), n, s};
 }
}
// The walking line runs through the middle of every tread. The last metres
// of each approach join the ground the city already has there.
const joins = [2.5, 4.75];
function level(i: number, t: number, w = 0.5) {
 if (i === 1 || i === 2) return mix(floors[i], floors[i + 1], t);
 const k = i ? 1 : 0,
  f = i ? east : west,
  s = reach[k] * (i ? t : 1 - t),
  drop = f.rise * f.count * clamp((s - f.first + f.tread / 2) / (f.count * f.tread));
 return mix(floors[i || 1] + (i ? -drop : drop), mix(...pair(k), w), clamp((s - joins[k]) / (reach[k] - joins[k])));
}
const pair = (i: number) => ends[i] as XY;

export function tertreFloor(x: number, y: number, z: number) {
 const at = locate(x, z);
 if (!at) return;
 const {i, t, w} = at;
 if (i === 0 || i === 3 || y < mix(soffits[i], soffits[i + 1], t)) return level(i, t, w);
}
// The 4 m survey grid rounds the garden walls into a slope, up to 1.8 m
// below the lawn at the mouths. Restore the lawn over the passage, and let
// it fall at 45° to the existing slope behind the wall lines.
const flat = 0.8,
 toe = 2.9;
const spread = (x: number, z: number) =>
 Math.max(off(sideN[1], x, z), off(sideN[2], x, z), Math.min(off(sideS[1], x, z), off(sideS[2], x, z)));
const behind = (x: number, z: number) =>
 off(front, x, z) <= 0 && (off(pathWall, x, z) >= 0 || (off(rows[1], x, z) >= 0 && off(cornerWall, x, z) <= 0));
export function tertreDeck(x: number, z: number) {
 if (x < 134 || x > 153 || z < -384 || z > -369 || !behind(x, z)) return;
 const d = spread(x, z);
 if (d < toe) return lawn - Math.max(0, d - flat);
}

/** True in a square metre that an open approach or a garden wall crosses. */
export function tertreOpen(x: number, z: number) {
 if (x < 133 || x > 153 || z < -384 || z > -367) return false;
 const spots = [-0.6, 0.6].flatMap(u => [-0.6, 0.6].map(v => [x + u, z + v]));
 return spots.some(([u, v]) => [0, 3].includes(locate(u, v)?.i ?? 1) || behind(u, v) !== behind(x, z));
}

// Leave out the slope over the open approaches, and where it would cross the
// passage under the restored lawn.
const glsl = ([x, z, u, v]: Plane, sign = 1) =>
 `dot(metres-vec2(${x.toFixed(3)},${z.toFixed(3)}),vec2(${(sign * u).toFixed(5)},${(sign * v).toFixed(5)}))`;
const quad = (i: number) =>
 `if(${[glsl(rows[i]), glsl(rows[i + 1], -1), glsl(sideN[i], -1), glsl(sideS[i], -1)].map(p => p + '>=0.').join('&&')})discard;`;
const skirt = 1.1;
export const tertreOpening = `if(abs(metres.x-143.)<10.&&abs(metres.y+374.)<8.){${quad(0)}${quad(3)}
float d=max(max(${glsl(sideN[1])},${glsl(sideN[2])}),min(${glsl(sideS[1])},${glsl(sideS[2])}));
if(d<${skirt}&&courtHeight<${(lawn - 0.09).toFixed(2)}-max(0.,d-${flat})&&${glsl(front)}<=0.&&(${glsl(pathWall)}>=0.||${glsl(rows[1])}>=0.&&${glsl(cornerWall)}<=0.))discard;}
`;

/** The mapped landing and steps are drawn here, beyond the east mouth. */
export const tertrePath = (id?: number) => id === 1594044816;
/** The west path stops where its own steps begin. */
export const tertreTail = (id: number | undefined, last: boolean) => (id === 1594044814 && last ? reach[0] : undefined);

// The line d metres outside one side of the passage, from garden wall to
// garden wall, and e metres behind their faces.
const ring = (side: Plane[], wallLine: Plane, d: number, e = 0) => [
  meet(side[1], d, wallLine, wallLine === pathWall ? e : -e),
  meet(side[1], d, side[2], d),
  meet(side[2], d, front, -e)
 ],
 ringN = (d: number, e?: number) => ring(sideN, pathWall, d, e),
 ringS = (d: number, e?: number) => ring(sideS, cornerWall, d, e);

/** The restored lawn, in the material of the ground around it. */
export function tertreBank(material: Material, contact: Material) {
 const positions: number[] = [];
 // Every triangle looks up, whichever way its outline runs.
 const add = (line: XY[], heights: number[]) => {
  for (let i = 2; i < line.length; i++) {
   const [[ax, az], [bx, bz], [cx, cz]] = [line[0], line[i - 1], line[i]],
    up = (bz - az) * (cx - ax) > (bx - ax) * (cz - az);
   for (const k of up ? [0, i - 1, i] : [0, i, i - 1]) positions.push(line[k][0], heights[k], line[k][1]);
  }
 };
 const [n, s, far, low] = [ringN(flat), ringS(flat), ringN(toe), ringS(toe)],
  top = Array(5).fill(lawn);
 add([n[1], north[1], n[0]], top);
 add([n[1], north[1], south[1], s[0], s[1]], top);
 add([n[1], n[2], s[2], s[1]], top);
 const h = lawn - toe + flat;
 for (const i of [0, 1]) {
  add([n[i], far[i], far[i + 1], n[i + 1]], [lawn, h, h, lawn]);
  add([s[i], s[i + 1], low[i + 1], low[i]], [lawn, lawn, h, h]);
 }
 const geometry = new BufferGeometry();
 geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
 geometry.computeVertexNormals();
 const mesh = new Mesh(geometry, material);
 mesh.name = 'Tertre lawn';
 mesh.receiveShadow = true;
 mesh.userData.contactNormals = contact;
 return mesh;
}

// The wall check of the roofs is off while the camera is in a passage. Follow
// every hand-made move in short steps, however long it is: 0.6 m from the
// walls, under the ceiling, in and out through the mouths only. True when the
// camera was moved.
type Eye = {x: number; y: number; z: number};
const apart = 0.6,
 stride = 0.2,
 // Metres outside each mouth where the walls are too high to step over.
 guarded = [3.3, 0, 0, 1.5];
let last: Eye | undefined,
 inside = false;
// The run between two rows, with the distance out from its mouth. The lines
// of the rows cross far from the walk: take the run whose walls are nearest.
function run(x: number, z: number) {
 let best: {i: number; out: number; roof: number; n: number; s: number} | undefined;
 for (let i = 0; i < 4; i++) {
  const a = off(rows[i], x, z),
   b = -off(rows[i + 1], x, z),
   n = off(sideN[i], x, z),
   s = off(sideS[i], x, z);
  if (a < 0 || b < 0 || (best && Math.max(n, s) >= Math.max(best.n, best.s))) continue;
  const t = a / (a + b),
   open = i === 0 || i === 3,
   out = open ? (i ? t * reach[1] : (1 - t) * reach[0]) : 0;
  // Coming in to a mouth, sink below the lintel along a 45° line.
  // A camera at eye height above the lawn already passes over it.
  const roof = open ? Math.min(soffits[i || 1] + out - 0.25, lawn + 1.8) : mix(soffits[i], soffits[i + 1], t) - 0.25;
  best = {i, out, roof, n, s};
 }
 return best;
}
// A camera above this is over the passage or in the open sky, not in it.
const top = ({i, roof}: {i: number; roof: number}) => (i % 3 ? roof + 0.25 : Math.max(roof, soffits[i || 1] + 0.55));
const within = (p: Eye) => {
 const at = run(p.x, p.z);
 return !!at && at.n < 0 && at.s < 0 && p.y < top(at);
};
const clear = (a: Eye, b: Eye) =>
 Math.max(a.x, b.x) < 134 || Math.min(a.x, b.x) > 151 || Math.max(a.z, b.z) < -382 || Math.min(a.z, b.z) > -368;
export function tertreKeep(p: Eye, scripted = false, placed = false) {
 const from = last;
 last = {x: p.x, y: p.y, z: p.z};
 if (!from || scripted || (placed && Math.hypot(p.x - from.x, p.z - from.z) > 5)) {
  inside = within(p);
  return false;
 }
 if (clear(from, p)) {
  inside = false;
  return false;
 }
 const {x, y, z} = p,
  count = Math.max(1, Math.ceil(Math.hypot(x - from.x, z - from.z) / stride)),
  eye = {...from};
 // The lawn may have lifted the camera since.
 if (tertreFloor(from.x, from.y, from.z) === undefined)
  eye.y = Math.max(eye.y, (tertreDeck(from.x, from.z) ?? 0) + 1.8);
 const step = {x: (x - eye.x) / count, y: (y - eye.y) / count, z: (z - eye.z) / count};
 for (let k = 0; k < count; k++) {
  eye.x += step.x;
  eye.y += step.y;
  eye.z += step.z;
  let at = run(eye.x, eye.z);
  if (!inside) {
   if (!within(eye)) continue;
   // Through the lawn or a wall: the hill lifts the camera, as elsewhere.
   if (at!.i % 3) eye.y = lawn + 1.8;
   else inside = true;
   continue;
  }
  if (!at || (at.out > guarded[at.i] && Math.max(at.n, at.s) > 0.02)) {
   // Out in the open: from here on the walls of the houses count again.
   inside = false;
   break;
  }
  if (at.out <= guarded[at.i])
   for (const [[, , u, v], d] of [
    [sideN[at.i], at.n],
    [sideS[at.i], at.s]
   ] as const)
    if (d > -apart) {
     eye.x -= (d + apart) * u;
     eye.z -= (d + apart) * v;
    }
  // The push may lead back under the lintel.
  at = run(eye.x, eye.z) ?? at;
  // A move that climbs steeply towards a mouth is on its way over the garden.
  const [, , u, v] = rows[at.i || 1],
   ahead = (step.x * u + step.z * v) * (at.i ? -1 : 1);
  if (!(at.i % 3) && eye.y > top(at) && ahead <= Math.max(0, 2 * step.y)) {
   // Risen into the open sky over an approach.
   inside = false;
   break;
  }
  eye.y = Math.min(eye.y, at.roof);
 }
 // Leave an unhindered move exactly as it came.
 if (Math.hypot(eye.x - x, eye.y - y, eye.z - z) < 1e-6) return false;
 Object.assign(p, eye);
 last = eye;
 return true;
}

export function tertrePass(ground: Pick<CameraGround, 'height'>, face: Face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const stone = new Color(0xb3aea2),
  cap = new Color(0xc6c2b7),
  paving = new Color(0xaaa59c),
  riser = new Color(0x807b72),
  steel = new Color(0x6f7476);
 const at = ([x, z]: XY, y: number): Point => [x, y, z];
 // Turn a face towards the given direction: the contact shading pass draws
 // front faces only, and would shade a wall with what lies behind it.
 function turned(q: Point[], u: number, h: number, v: number) {
  const [a, b, c, d] = q,
   e = [0, 1, 2].map(k => c[k] - a[k]),
   f = [0, 1, 2].map(k => d[k] - b[k]);
  const dot = (e[1] * f[2] - e[2] * f[1]) * u + (e[2] * f[0] - e[0] * f[2]) * h + (e[0] * f[1] - e[1] * f[0]) * v;
  return dot < 0 ? [d, c, b, a] : q;
 }
 const wall = (q: Point[], u: number, h: number, v: number, tint: Color) => {
  const [a, b, c, d] = turned(q, u, h, v);
  face(a, b, c, d, tint);
 };
 // The lining fades towards the bend, away from both mouths.
 const lining = (q: Point[], u: number, h: number, v: number, tint: number, light = [0.62, 0.62, 0.62, 0.62]) => {
  const n = positions.length / 3,
   c = new Color(tint),
   order = turned(q, u, h, v);
  for (const p of order) {
   const k = light[q.indexOf(p)];
   positions.push(...p);
   colors.push(c.r * k, c.g * k, c.b * k);
  }
  indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
 };

 // The passage: four planes for each of its two straight runs.
 const dim = [1, 1, 0.62, 1];
 for (const i of [1, 2]) {
  const j = i + 1,
   light = [dim[i], dim[j], dim[j], dim[i]],
   flatLight = [dim[i], dim[i], dim[j], dim[j]];
  const across = (y: number[]) => [at(north[i], y[i]), at(south[i], y[i]), at(south[j], y[j]), at(north[j], y[j])];
  lining(across(floors), 0, 1, 0, 0x6d685e, flatLight);
  lining(across(soffits), 0, -1, 0, 0x57534b, flatLight);
  for (const [line, side] of [
   [north, sideN[i]],
   [south, sideS[i]]
  ] as const) {
   const strip = (a: XY, b: XY, lo: number[], hi: number[], tint: number) =>
    lining([at(a, lo[0]), at(b, lo[1]), at(b, hi[1]), at(a, hi[0])], -side[2], 0, -side[3], tint, light);
   const [f, g] = [floors[i], floors[j]];
   strip(line[i], line[j], [f, g], [f + 0.2, g + 0.2], 0x58534a);
   strip(line[i], line[j], [f + 0.2, g + 0.2], [soffits[i], soffits[j]], 0x8b867a);
  }
 }
 // The camera's near plane, 1 m deep, reaches through a wall or the ceiling
 // beside it. A second skin stands behind them, under the restored lawn.
 const under = (d: number) => lawn - 0.005 - Math.max(0, d - flat);
 for (const [side, line] of [
  [sideN, ringN],
  [sideS, ringS]
 ] as const) {
  const depth = [0, flat, skirt],
   edges = depth.map(d => line(d, 0.06));
  for (const i of [0, 1]) {
   const [, , u, v] = side[i + 1];
   lining(
    [
     at(edges[2][i], 47.6),
     at(edges[2][i + 1], 47.6),
     at(edges[2][i + 1], under(skirt)),
     at(edges[2][i], under(skirt))
    ],
    -u,
    0,
    -v,
    0x8b867a
   );
   for (const k of [0, 1])
    lining(
     [
      at(edges[k][i], under(depth[k])),
      at(edges[k][i + 1], under(depth[k])),
      at(edges[k + 1][i + 1], under(depth[k + 1])),
      at(edges[k + 1][i], under(depth[k + 1]))
     ],
     0,
     -1,
     0,
     0x57534b
    );
  }
 }
 for (const i of [1, 2])
  lining(
   [at(north[i], under(0)), at(south[i], under(0)), at(south[i + 1], under(0)), at(north[i + 1], under(0))],
   0,
   -1,
   0,
   0x57534b
  );

 // Garden walls around both mouths, stepping down with the restored lawn.
 function garden(p: Plane, line: XY[], heights: number[], foot: number, sign: number) {
  const [, , u, v] = p;
  for (let i = 1; i < line.length; i++) {
   const [a, b] = [line[i - 1], line[i]],
    [h, k] = [heights[i - 1], heights[i]];
   wall([at(a, foot), at(b, foot), at(b, k), at(a, h)], sign * u, 0, sign * v, stone);
   const back = ([x, z]: XY): XY => [x - sign * u * 0.24, z - sign * v * 0.24];
   wall([at(a, h), at(b, k), at(b, k + 0.1), at(a, h + 0.1)], sign * u, 0, sign * v, cap);
   wall([at(a, h + 0.1), at(b, k + 0.1), at(back(b), k + 0.1), at(back(a), h + 0.1)], 0, 1, 0, cap);
   wall(
    [at(back(a), h - 0.1), at(back(b), k - 0.1), at(back(b), k + 0.1), at(back(a), h + 0.1)],
    -sign * u,
    0,
    -sign * v,
    cap
   );
  }
 }
 for (const [line, side, plan] of [
  [ringN, north, pathWall],
  [ringS, south, cornerWall]
 ] as const)
  for (const k of [0, 2])
   garden(
    k ? front : plan,
    [side[k + 1], line(flat)[k], line(toe)[k]],
    [lawn, lawn, lawn - toe + flat],
    k ? 47.6 : 48.7,
    !k && side === north ? -1 : 1
   );
 garden(rows[1], [north[1], south[1]], [lawn, lawn], soffits[1], -1);
 garden(front, [north[3], south[3]], [lawn, lawn], soffits[3], 1);

 // The survey shows a guard 0.84 m above the lawn along the south-east wall.
 // Its pattern is interpreted.
 const [left, right] = [ringN(flat, 0.12)[2], ringS(flat, 0.12)[2]],
  bar = (a: XY, b: XY, lo: number, hi: number) =>
   wall([at(a, lo), at(b, lo), at(b, hi), at(a, hi)], front[2], 0, front[3], steel);
 for (const y of [51.72, 52.24]) bar(left, right, y, y + 0.05);
 for (let k = 0; k <= 4; k++) bar(between(left, right, k * 0.245), between(left, right, k * 0.245 + 0.02), lawn, 52.26);

 // Both flights of steps, with the retaining walls beside them.
 for (const end of [0, 1]) {
  const i = end ? 3 : 0,
   f = end ? east : west,
   y = floors[end ? 3 : 1],
   sign = end ? -1 : 1,
   [, , u, v] = rows[i ? 3 : 1].map(k => (end ? k : -k));
  // Rows count outwards from the mouth, in metres.
  const edge = (s: number, w: number): XY => {
   const t = end ? s / reach[1] : 1 - s / reach[0];
   return w ? between(south[i], south[i + 1], t) : between(north[i], north[i + 1], t);
  };
  const slab = (a: number, b: number, h: number[], k: number[], tint = paving) =>
   wall([at(edge(a, 0), h[0]), at(edge(a, 1), h[1]), at(edge(b, 1), k[1]), at(edge(b, 0), k[0])], 0, 1, 0, tint);
  let s = 0,
   h = y;
  for (let n = 0; n < f.count; n++) {
   const next = f.first + n * f.tread;
   slab(s, next, [h, h], [h, h]);
   const k = h + sign * f.rise;
   wall(
    [at(edge(next, 0), h), at(edge(next, 1), h), at(edge(next, 1), k), at(edge(next, 0), k)],
    -sign * u,
    0,
    -sign * v,
    riser
   );
   // A dark nosing on the upper edge keeps the steps readable from above.
   const lip = end ? [next - 0.045, h] : [next + 0.045, k];
   slab(next, lip[0], Array(2).fill(lip[1] + 0.004), Array(2).fill(lip[1] + 0.004), riser);
   s = next;
   h = k;
  }
  const join = joins[end],
   last = reach[end];
  slab(s, join, [h, h], [h, h]);
  const row = (n: number) => pair(end).map(e => mix(h, e, n / 6));
  for (let n = 0; n < 6; n++) slab(mix(join, last, n / 6), mix(join, last, (n + 1) / 6), row(n), row(n + 1));
  const surface = (q: number, w: number) =>
   q > join
    ? mix(h, pair(end)[w], (q - join) / (last - join))
    : y + sign * f.rise * Math.max(0, Math.min(f.count, Math.floor((q - f.first) / f.tread + 1.001)));
  // The garden wall stands north of the west path.
  for (const w of end ? [0, 1] : [1]) {
   const [, , a, b] = (w ? sideS : sideN)[i],
    count = Math.ceil(last / 0.37);
   for (let n = 0; n < count; n++) {
    const p = (last * n) / count,
     q = (last * (n + 1)) / count,
     [c, d] = [edge(p, w), edge(q, w)],
     [g, k] = [ground.height(...edge(Math.max(p, 0.06), w)), ground.height(...d)],
     floor = Math.min(surface(p, w), surface(q, w), surface((p + q) / 2, w));
    // A low kerb above the ground, or an edge down to it.
    const top = [Math.max(g, surface(p, w)) + 0.1, Math.max(k, surface(q, w)) + 0.1].map((e, m) =>
     mix(e, m ? k : g, clamp(((m ? q : p) - last + 0.5) / 0.5))
    );
    const back = ([x, z]: XY): XY => [x + a * 0.2, z + b * 0.2];
    wall([at(c, floor - 0.1), at(d, floor - 0.1), at(d, top[1]), at(c, top[0])], -a, 0, -b, stone);
    wall([at(c, top[0]), at(d, top[1]), at(back(d), top[1]), at(back(c), top[0])], 0, 1, 0, cap);
    wall([at(back(c), g - 0.3), at(back(d), k - 0.3), at(back(d), top[1]), at(back(c), top[0])], a, 0, b, stone);
   }
  }
 }

 const mesh = tunnelMesh('Rue du Tertre', positions, colors, indices);
 // Everything faces the walking space, so nothing shows from the lawn above.
 mesh.material.side = FrontSide;
 // The contact shading pass reads the normals of the lining.
 mesh.geometry.computeVertexNormals();
 let sky: HemisphereLight | undefined;
 mesh.onBeforeRender = (_, scene) => {
  sky ??= scene.getObjectByProperty('isHemisphereLight', true) as HemisphereLight | undefined;
  // The sky light falls from 1.1 by day to 0.285 at night. No lamp is
  // known here: by night the lining is as dark and blue as the walls outside.
  const day = clamp(((sky?.intensity ?? 1.1) - 0.285) / 0.815);
  mesh.material.color.setRGB(mix(0.03, 1, day), mix(0.05, 1, day), mix(0.12, 1, day));
 };
 return mesh;
}

export const passage: Passage = {
 floor: [31, tertreFloor],
 keep: [11, (p, _, placed, handY) => tertreKeep(p, handY === undefined, placed)],
 deck: [0, tertreDeck],
 opening: [17, tertreOpening],
 skip: [4, tertrePath],
 draw: [27, tertrePass, 1000],
 details: {extra: tertreBank, tail: tertreTail}
};
