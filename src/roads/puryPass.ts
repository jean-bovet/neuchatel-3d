import type {Passage} from './passages';
import {Color, ShapeUtils, Vector2} from 'three';
import type {CameraGround} from '../ground/cameraGround';
import type {TerrainGrid} from '../data/geography';
import {tunnelMesh} from './tunnelMesh.ts';
type XY = [number, number];
type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, c0: Color) => void;

// © OpenStreetMap contributors 1125449171, 1149141496, 26203787 and 1126010591.
// SWISSIMAGE gives the exposed outlines. The fork widths and soffit are
// estimates. swissALTI3D at (2,114) is 431.03 LN02, road above ~434.
const floor = 1.95,
 roof = 4.35;
// North branch, refitted to the measured ground. The 0.5 m swissALTI3D
// raster falls evenly from 434.34 at the head to 432.27 at the portal (9 %),
// where the swissTLM3D underpass axis 828EF614 reads 432.41. The same grade
// reaches the shared floor 14.6 m inside, at that axis's vertex (26.32, 89.92):
// the break is placed there. The planted mound over the portal tops out at
// 435.15, which leaves the 2.4 m headroom and a 0.48 m cover. The level of
// the break, the parallel soffit and the cover's thickness are estimates.
const lip = 3.27,
 covered = 14.63,
 cover = 0.48;
const bore: XY[] = [
 [-61, 104.55],
 [7.6, 110.5],
 [21.4, 98.9],
 [31.4, 76.15],
 [34.16, 77.41],
 [24.2, 100.2],
 [25.6, 111.38],
 [22.72, 111.76],
 [21.45, 103],
 [9.15, 113.25],
 [5.5, 117],
 [3.22, 114.92],
 [4.95, 113.25],
 [-61.82, 107.59]
];
const along = (a: XY, b: XY, d: number): XY => {
 const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
 return [a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l];
};
// West and east ends of the break, then the covered incline up to the portal.
const brink = [along(bore[3], bore[2], covered), along(bore[4], bore[5], covered)];
const incline: XY[] = [brink[0], bore[3], bore[4], brink[1]];
// Floor of the covered incline: `lip` at the portal, `floor` at the break.
function sloped(x: number, z: number) {
 const p = (bore[3][0] + bore[4][0]) / 2,
  q = (bore[3][1] + bore[4][1]) / 2,
  u = (brink[0][0] + brink[1][0]) / 2 - p,
  v = (brink[0][1] + brink[1][1]) / 2 - q;
 const t = ((x - p) * u + (z - q) * v) / (u * u + v * v);
 return lip + (floor - lip) * Math.max(0, Math.min(t, 1));
}
// The north incline stops at the portal's level, the others at the floor.
const base = (run: number) => (run === 1 ? lip : floor);
// The open landing lies south of the west corridor, split at its reflex corner.
const foot: XY[] = [
 [-1.95, 113.1],
 [0.33, 115.32],
 [2.25, 116.3],
 [4.54, 118.48]
];
// Lower and upper sides of each run, the graded ground at its top and
// estimated risers.
const runs: [XY, XY, XY, XY, number, number][] = [
 [bore[0], bore[13], [-68.05, 101.56], [-69.27, 104.46], 4.8, 17],
 [bore[3], bore[4], [41.1, 55.5], [43.86, 56.76], 5.3, 0],
 [bore[6], bore[7], [24.2, 121.43], [21.32, 121.05], 4.92, 0],
 [foot[0], foot[1], [-7.64, 119.05], [-5.36, 121.27], 5, 19],
 [foot[2], foot[3], [-18.54, 137.7], [-16.25, 139.88], 4.94, 0]
];
// Convex openings. Only these differ from the ground around them.
const wells: XY[][] = [
 ...runs.map(([a, b, c, d]) => [a, b, d, c]),
 [bore[10], bore[11], foot[0], foot[1], foot[2]],
 [bore[10], foot[2], foot[3]]
];
// The pavement around the portal lies below its soffit for the first 4 m of
// the cover: the ground is left out there too, under the portal's own top.
const porch: XY[] = [bore[3], bore[4], along(bore[4], bore[5], 4), along(bore[3], bore[2], 4)];
export const puryPaths = [1125449170, 35681674, 35681672, 1149141498, 1149141499, 35681663];
// The square's footway starts at the top of the north incline.
export const puryPath = (id: number | undefined, i: number) => id === 35678894 && i <= 4;
// The ground shader leaves each opening out and keeps everything around it.
export const puryOpening =
 'if(abs(metres.x+14.)<60.&&abs(metres.y-98.)<44.){' +
 [...wells, porch]
  .map(w => {
   const [[a, b], [c, d], [e, f]] = w,
    s = Math.sign((c - a) * (f - b) - (d - b) * (e - a));
   return (
    'if(' +
    w
     .map(([x, z], i) => {
      const [u, v] = w[(i + 1) % w.length];
      return `dot(metres-vec2(${x},${z}),vec2(${(s * (z - v)).toFixed(3)},${(s * (u - x)).toFixed(3)}))>=0.`;
     })
     .join('&&') +
    ')discard;'
   );
  })
  .join('') +
 '}';
// swissALTI3D measures the sunken approaches themselves. Restore the local
// pavement level at each sunken terrain point within 3 m of an opening.
export function gradePury(t: TerrainGrid) {
 const near = [-3, -1, 1, 3];
 for (let x = -74; x < 50; x += 4)
  for (let z = 54; z < 146; z += 4)
   if (near.some(u => near.some(v => puryOpen(x + u, z + v)))) {
    const i = (x - t.minX) / 4 + ((z - t.minZ) / 4) * t.columns;
    if (t.heights[i] < 433.75) t.heights[i] = x < -50 ? 433.8 : x > 28 ? 434.2 : 434;
   }
}
function inside(ring: XY[], x: number, z: number) {
 let hit = false;
 for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
  const [a, b] = ring[i],
   [c, d] = ring[j];
  if (b > z !== d > z && x < a + ((z - b) * (c - a)) / (d - b)) hit = !hit;
 }
 return hit;
}
export function puryFloor(x: number, y: number, z: number) {
 if (x < -70 || x > 45 || z < 54 || z > 141) return;
 for (const [i, [a, b, c, d, h]] of runs.entries()) {
  // Measure along the axis between the middles of both ends.
  const p = (a[0] + b[0]) / 2,
   q = (a[1] + b[1]) / 2,
   u = (c[0] + d[0]) / 2 - p,
   v = (c[1] + d[1]) / 2 - q;
  const t = ((x - p) * u + (z - q) * v) / (u * u + v * v);
  if (inside(wells[i], x, z)) return base(i) + (h - base(i)) * Math.max(0, Math.min(t, 1));
 }
 if (inside(incline, x, z)) {
  const h = sloped(x, z);
  return y < h + roof - floor ? h : undefined;
 }
 if (wells.slice(5).some(w => inside(w, x, z)) || (y < roof && inside(bore, x, z))) return floor;
}
// Open to the sky, for detail scattered on the ground.
export const puryOpen = (x: number, z: number) => puryFloor(x, 9, z) !== undefined;
// A mast foot stops on the slab above the corridor.
export const purySlab = (p: Point): Point =>
 inside(bore, p[0], p[2]) ? [p[0], sloped(p[0], p[2]) + roof - floor + 0.2, p[2]] : p;
export function puryPass(ground: Pick<CameraGround, 'height'>, face: Face) {
 const vertices: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const line: Face = (a, b, c, d, t) => {
  const i = vertices.length / 3;
  vertices.push(...a, ...b, ...c, ...d);
  for (let j = 0; j < 4; j++) colors.push(t.r, t.g, t.b);
  indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
 };
 const stone = new Color(0xbab5aa),
  nose = new Color(0x756f66);
 const at = ([x, z]: XY, y: number): Point => [x, y, z];
 const top = (p: XY) => at(p, ground.height(...p));
 // The level corridor ends at the break. The incline beyond it is one quad.
 const level = [...bore.slice(0, 3), ...brink, ...bore.slice(5)];
 const tints = [
  [floor, 0x77736c],
  [roof, 0x484640]
 ];
 for (const [a, b, c] of ShapeUtils.triangulateShape(
  level.map(([x, z]) => new Vector2(x, z)),
  []
 ))
  for (const [h, tint] of tints)
   line(at(level[a], h), at(level[b], h), at(level[c], h), at(level[a], h), new Color(tint));
 for (const [h, tint] of tints)
  line(at(brink[0], h), at(bore[3], h + lip - floor), at(bore[4], h + lip - floor), at(brink[1], h), new Color(tint));
 for (const w of wells.slice(5))
  for (let i = 2; i < w.length; i++)
   face(at(w[0], floor), at(w[i - 1], floor), at(w[i], floor), at(w[0], floor), stone);
 bore.forEach((a, i) => {
  if ([3, 6, 10, 13].includes(i)) return;
  const b = bore[i + 1],
   rise = lip - floor;
  // Both walls of the north branch climb with the incline past the break.
  const parts: [XY, XY, number, number][] =
   i === 2
    ? [
       [a, brink[0], 0, 0],
       [brink[0], b, 0, rise]
      ]
    : i === 4
      ? [
         [a, brink[1], rise, 0],
         [brink[1], b, 0, 0]
        ]
      : [[a, b, 0, 0]];
  for (const [p, q, u, v] of parts)
   for (const [lo, hi, tint] of [
    [floor, 2.2, 0x756f66],
    [2.2, 4.05, 0xa39b89],
    [4.05, roof, 0x797265]
   ])
    line(at(p, lo + u), at(q, lo + v), at(q, hi + v), at(p, hi + u), new Color(tint));
 });
 // The portal stands above the pavement and runs back into the mound: its
 // front, its top and both flanks over the first metres of the cover.
 // Its flanks stand 0.2 m outside the lining. The top is tinted as planting.
 const hood = (k: number) => {
  const h = lip + roof - floor + cover - ((lip - floor) * k) / covered;
  const [a, b] = [along(bore[3], bore[2], k), along(bore[4], bore[5], k)];
  return [along(a, b, -0.2), along(b, a, -0.2)].map(p => at(p, h));
 };
 const [west, east] = hood(0),
  soffit = lip + roof - floor,
  down = (p: Point, y = p[1] - 1.4): Point => [p[0], y, p[2]];
 face(down(west, soffit), down(east, soffit), east, west, nose);
 // Jambs between each flank and the opening.
 face(down(west), at(bore[3], west[1] - 1.4), at(bore[3], soffit), down(west, soffit), nose);
 face(down(east), at(bore[4], east[1] - 1.4), at(bore[4], soffit), down(east, soffit), nose);
 for (let k = 0; k < 6; k++) {
  const [a, b] = hood(k),
   [c, d] = hood(k + 1);
  face(a, b, d, c, new Color(0x4d6238));
  for (const [p, q] of [
   [a, c],
   [b, d]
  ])
   face(down(p), down(q), q, p, nose);
 }
 // Retaining walls follow the ground, split where they cross its triangles.
 wells.forEach((w, n) =>
  w.forEach((a, i) => {
   const b = w[(i + 1) % w.length];
   // The north portal has its own front, drawn above.
   if ((n < 5 && i === 2) || (n === 1 && !i) || wells.some(q => q !== w && q.includes(a) && q.includes(b))) return;
   const cuts = [0, 1];
   for (const [u, v] of [
    [a[0], b[0]],
    [a[1], b[1]],
    [a[0] + a[1] + 2, b[0] + b[1] + 2]
   ])
    for (let k = Math.ceil((Math.min(u, v) - 2) / 4) * 4 + 2; k < Math.max(u, v); k += 4) cuts.push((k - u) / (v - u));
   const points = cuts.sort((u, v) => u - v).map((t): XY => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
   const low = bore.includes(a) && bore.includes(b) ? roof : floor;
   for (let j = 1; j < points.length; j++) {
    const p = top(points[j - 1]),
     q = top(points[j]);
    face(at(points[j - 1], low), at(points[j], low), q, p, stone);
    face(p, q, [q[0], q[1] + 0.22, q[2]], [p[0], p[1] + 0.22, p[2]], nose);
   }
  })
 );
 for (const [run, [a, b, c, d, , n]] of runs.entries()) {
  const count = n || 1,
   low = base(run);
  const step = (p: XY, q: XY, i: number, y: number): Point => [
   p[0] + ((q[0] - p[0]) * i) / count,
   y,
   p[1] + ((q[1] - p[1]) * i) / count
  ];
  // Each side climbs to the ground at its own upper corner.
  const rise = (q: XY, i: number) => low + ((ground.height(...q) - low) * i) / count;
  for (let i = 0; i < count; i++) {
   const l = step(a, c, i, rise(c, n ? i + 1 : i)),
    r = step(b, d, i, rise(d, n ? i + 1 : i));
   if (n) face(step(a, c, i, rise(c, i)), step(b, d, i, rise(d, i)), r, l, nose);
   face(l, r, step(b, d, i + 1, rise(d, i + 1)), step(a, c, i + 1, rise(c, i + 1)), stone);
  }
 }
 return tunnelMesh('Place Pury', vertices, colors, indices);
}

export const passage: Passage = {
 floor: [13, puryFloor],
 opening: [18, puryOpening],
 gap: [1, (road, i) => puryPath(road.id, i)],
 surface: [3, puryPaths],
 draw: [9, puryPass, 240]
};
