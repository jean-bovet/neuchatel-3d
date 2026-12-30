import type {Passage} from './passages';
import {Color} from 'three';
import type {CameraGround} from '../ground/cameraGround';
import {tunnelMesh} from './tunnelMesh.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors. Ways 363768363 and 363768361 meet
// the steps (363768362) at one landing. swissALTI3D gives 431.3 m
// west, 431.2 m lakeside and 443.7 m on Rue des Saars. SWISSIMAGE
// locates the trench. The lining, clear width and flights are inferred.
const cell = 20 / 7;
const west = [1690, -730 - 3 * cell, 1710, -730],
 north = [1710 + 2 * cell, -770 + cell, 1730, -750 + 5 * cell],
 south = [1730 - cell, -690 - 2 * cell, 1730 + 3 * cell, -690];
const cuts = [west, north, south];
export function saarsCut(x: number, z: number, w = 1, h = 1) {
 if (x > 1740 || x + w * cell < 1689) return false;
 return cuts.some(([a, b, c, d]) => x < c - 0.01 && x + w * cell > a + 0.01 && z < d - 0.01 && z + h * cell > b + 0.01);
}

// The outer 20 m grid falls from the roundabout straight to the lake.
// Keep the service road on the surveyed shelf (435.2 m LN02).
export const saarsBank = {
 way: 363766834,
 minX: 1710,
 minZ: -710,
 width: 40,
 depth: 20,
 columns: 15,
 rows: 8,
 shape(x: number, z: number, h: number) {
  if (z > -693 && Math.abs(x - 1733) < 5) return 2.2;
  return Math.max(h, saarsDeck(x, z) ?? h);
 }
};

// Support the last metre of the downhill shoulder where the coarse
// triangles already fall towards the lower cycleway.
export function saarsDeck(x: number, z: number) {
 if (x > 1710 && x < 1750 && z > -710 && z < -690)
  return Math.min(
   6.2,
   5.84 + (x - 1710) * 0.018,
   3.6 + (x - 1710) * 0.4,
   2.2 + (1750 - x) * 0.4,
   6.2 - 1.45 * (z + 693.8 + 0.28 * (x - 1732)),
   2.2 + (-690 - z) * 1.45
  );
}

const base = 2.28,
 roof = 4.93,
 width = 1.45;
const centre = 1726.73,
 junction = -735.53;
const nose = junction - width,
 tail = junction + width,
 side = centre - width;
const westAxis = (x: number) => -734.32 - (x - 1707.11) * (x < 1707.11 ? 0.051 : 1.21 / (side - 1707.11));
const axis = (z: number) => centre + (z < nose ? (z - nose) * 0.29 : z > tail ? (z - tail) * 0.148 : 0);
const lake = -693.85,
 top = north[1];
const westHeight = (x: number) => base + Math.max(0, 1707.11 - x) * 0.127;
const southHeight = (z: number) => base + Math.max(0, z - lake) * 0.02;
// The uphill edge of the cycleway crosses the foot of the retaining
// wall. Keep its full width on the lower level across the opening.
export function saarsCycle(x: number, h: number) {
 return Math.min(h, 2.2 + Math.max(0, Math.abs(x - 1733) - 3) * 0.45);
}
const run = (-741 - top) / 4,
 rise = (14.83 - base) / 4;
function stepHeight(z: number) {
 const s = Math.max(0, -741 - z) / run;
 return base + rise * (Math.floor(s) + Math.min(1, ((s % 1) * run) / (run - 0.92)));
}

export function saarsFloor(x: number, y: number, z: number) {
 if (x < 1684 || x > 1736 || z < top || z > -690 || y < base - 1) return;
 if (x <= side && Math.abs(z - westAxis(x)) <= width && (x < 1707.11 || y < roof)) return westHeight(x);
 if (Math.abs(x - axis(z)) <= width && (z < nose || z > lake || y < roof))
  return z < nose ? stepHeight(z) : southHeight(z);
}

export function saarsPass(ground: Pick<CameraGround, 'height'>, face: Face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const stone = new Color(0xa79f92),
  path = new Color(0xbdb6a8),
  bank = new Color(0x647454);
 const lining: Face = (a, b, c, d, tint) => {
  const i = positions.length / 3;
  positions.push(...a, ...b, ...c, ...d);
  for (let j = 0; j < 4; j++) colors.push(tint.r, tint.g, tint.b);
  indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
 };
 const level = ([x, , z]: Point, h: number): Point => [x, h, z];
 const wall = (a: Point, b: Point, h: number, k = h) => face(a, b, level(b, k), level(a, h), stone);
 const cross = (x: number, w: number, h: number): Point => [x, h, westAxis(x) + w];
 const along = (z: number, w: number, h: number): Point => [axis(z) + w, h, z];
 for (const [at, start, end] of [
  [cross, 1707.11, side],
  [along, nose, tail],
  [along, tail, lake]
 ] as const) {
  const strip = (w: number, h: number, q: number, k: number, c: number) =>
   lining(at(start, w, h), at(start, q, k), at(end, q, k), at(end, w, h), new Color(c));
  strip(-width, base, width, base, 0x605c55);
  strip(-width, roof, width, roof, 0x393632);
  for (const w of [-width, width]) {
   if (start === nose && w < 0) continue;
   strip(w, base, w, base + 0.25, 0x514e47);
   strip(w, base + 0.25, w, roof, 0x938975);
   // A second skin catches the camera's 1 m near plane by the wall.
   const back = w * 2;
   const to = at === cross ? end - 1 : end === lake ? end - 1.75 : end;
   lining(
    at(start, back, base - 1),
    at(start, back, start === 1707.11 ? roof : roof + 0.62),
    at(to, back, end === lake ? roof : roof + 0.62),
    at(to, back, base - 1),
    new Color(0x827968)
   );
  }
 }

 const rim = (x: number, z: number): Point => [x, ground.height(x, z), z];
 // Stitch each trench to the original grid on all four sides. The
 // near edge of the cut carries the lintel, the far edge the path.
 for (const box of cuts) {
  const [x, z, u, v] = box,
   horizontal = box === west,
   stair = box === north;
  const at = horizontal ? cross : along;
  const start = horizontal ? 1707.11 : stair ? nose : lake;
  const end = horizontal ? x : stair ? z : v;
  const height = horizontal ? westHeight : stair ? stepHeight : southHeight;
  const cap = horizontal ? 5.52 : stair ? 6.38 : 5.96;
  const across = (s: number, t: number) => (horizontal ? rim(s, t) : rim(t, s));
  const low = horizontal ? z : x,
   high = horizontal ? v : u,
   near = horizontal ? u : stair ? v : z;
  const fan = (a: Point, b: Point, c: Point) => face(a, b, c, a, bank);
  const left = at(start, -width, cap),
   right = at(start, width, cap);
  wall(level(left, roof), level(right, roof), cap);
  fan(left, right, across(near, high));
  for (let t = low; t < high - 0.01; t += cell) fan(left, across(near, t), across(near, t + cell));
  for (const w of [-width, width]) {
   const a = at(start, w, cap),
    b = at(end, w, height(end)),
    edge = w < 0 ? low : high;
   wall(level(a, base), level(b, base), cap, b[1]);
   // Back the return below the bank as far as the first landing.
   const outer = w * 2,
    stop = stair ? -742 : horizontal ? 1701 : -691;
   wall(at(start, outer, base - 1), at(stop, outer, base - 1), stair ? cap - 0.2 : 4.22, stair ? cap : height(stop));
   const sign = Math.sign(end - near);
   for (let s = near; sign * (end - s) > 0.01; s += sign * cell) fan(a, across(s, edge), across(s + sign * cell, edge));
   fan(a, b, across(end, edge));
  }
  const l = at(end, -width, height(end)),
   r = at(end, width, height(end));
  fan(l, r, across(end, high));
  for (let t = low; t < high - 0.01; t += cell) fan(l, across(end, t), across(end, t + cell));
  const pave = (s: number, t: number, h = height(s), k = height(t)) =>
   face(at(s, -width, h), at(s, width, h), at(t, width, k), at(t, -width, k), path);
  if (stair) {
   pave(start, -741);
   for (let j = 0; j < 4; j++) {
    const from = -741 - j * run,
     depth = (run - 0.92) / 18;
    for (let i = 0; i < 18; i++) {
     const s = from - i * depth,
      h = base + rise * (j + i / 18);
     wall(at(s, -width, h), at(s, width, h), h + rise / 18);
     const k = h + rise / 18;
     face(at(s, -width, k), at(s, width, k), at(s - 0.035, width, k), at(s - 0.035, -width, k), stone);
     pave(s - 0.035, s - depth, k, k);
    }
    pave(from - run + 0.92, from - run);
   }
  } else pave(start, end);
  if (horizontal) pave(end, 1684.56, height(end), ground.height(1684.56, -733.18) + 0.1);
  else if (stair) pave(end, -767.83, height(end), 14.88);
 }
 return tunnelMesh('Saars', positions, colors, indices);
}

export const passage: Passage = {
 floor: [21, saarsFloor],
 gap: [0, ({id}, i) => i === 1 && (id === 363768362 || id === 743713292)],
 deck: [5, saarsDeck],
 portal: [1, ({open, minZ}) => open && minZ >= -770 && minZ <= -710, saarsCut],
 draw: [17, saarsPass, 200],
 details: {cycle: (id, x, h) => (id === 363766834 ? saarsCycle(x, h) : h)}
};
