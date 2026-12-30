import type {Passage} from './passages';
import {Color} from 'three';
import type {CameraGround} from '../ground/cameraGround';
import {tunnelMesh} from './tunnelMesh.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, color: Color) => void;

// © OpenStreetMap contributors 32148542 → 387909319 → 150133738.
// s follows the covered walk upstream, w runs across it. La Torpille's
// photos show a suspended walk and stone vault. Dimensions inferred.
const length = Math.hypot(9.65, 19.07),
 u = 19.07 / length,
 v = 9.65 / length;
const at = (s: number, w: number, h: number): Point => [-1480.7 - v * s + u * w, h, 90.95 - u * s - v * w];
const low = 51.1,
 high = 51.45,
 top = 59.65,
 half = 0.78;
const flight = length + 1.6;
const deck = (s: number) => low + ((high - low) * s) / length;
const step = (s: number) => high + (top - high) * Math.min(1, Math.max(0, (s - flight) / (39 - flight)));
const axis = (s: number) => -3.58 + (1.12 * (s - flight)) / (41 - flight);

export const casseBrasCut = (x: number, z: number) =>
 (x >= -1504 && x < -1484 && z >= 56 && z < 76) || (x >= -1488 && x < -1472 && z >= 86 && z < 98);
export const casseBrasPath = (id: number | undefined, i: number) => id === 150133738 || (id === 32148542 && i >= 6);
// Level the last mitre of the path, where the two bank samples differ by 1.4 m.
export const casseBrasJoin = (id: number | undefined, x: number, z: number) =>
 id === 32148542 && Math.abs(x + 1479.46) < 0.84 && Math.abs(z - 97.15) < 0.26 ? 50.87 : undefined;

export function casseBrasFloor(x: number, y: number, z: number) {
 if (x < -1503 || x > -1477 || z < 54 || z > 99) return;
 const s = -(x + 1480.7) * v - (z - 90.95) * u,
  w = (x + 1480.7) * u - (z - 90.95) * v;
 if (s < -0.001) {
  const t = Math.max(0, (-s - 3.1) / 3);
  if (s >= -6.11 && Math.abs(w - (t ? 0.25 - 1.94 * t : -0.08 * s)) < 0.85) return low - 0.23 * t;
 } else if (s < length - 0.03) {
  if (Math.abs(w) < 0.81 && y < deck(s) + 2.65) return deck(s);
 } else if (s <= flight && w >= -4.4 && w <= 0.8 && y < high + 3) return high;
 else if (s <= 41 && Math.abs(w - axis(s)) < 0.81) return step(s);
}

export function casseBrasPass(ground: Pick<CameraGround, 'height'>, face: Face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const lining: Face = (a, b, c, d, tint) => {
  const i = positions.length / 3;
  positions.push(...a, ...b, ...c, ...d);
  for (let j = 0; j < 4; j++) colors.push(tint.r, tint.g, tint.b);
  indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
 };
 const stone = new Color(0x918875),
  bank = new Color(0x425537),
  water = new Color(0x50644c);
 const level = ([x, , z]: Point, h: number): Point => [x, h, z];
 const lift = (p: Point, h: number) => level(p, p[1] + h);
 const mix = (a: Point, b: Point, t: number): Point => [
  a[0] + t * (b[0] - a[0]),
  a[1] + t * (b[1] - a[1]),
  a[2] + t * (b[2] - a[2])
 ];
 const spring = -0.42;
 // Back the crown where the 1 m camera near plane can cut the inner skin.
 function arch(s: number, i: number, r = 3.1) {
  const angle = (i * Math.PI) / 12;
  return at(s, -r * Math.cos(angle), deck(s) + spring + r * Math.sin(angle));
 }
 for (let i = 0; i < 12; i++) {
  lining(arch(0, i), arch(0, i + 1), arch(length, i + 1), arch(length, i), new Color(i % 2 ? 0x696253 : 0x645e52));
  if (i >= 2 && i < 10)
   lining(arch(0, i, 4), arch(0, i + 1, 4), arch(length, i + 1, 4), arch(length, i, 4), new Color(0x615b50));
 }
 for (const i of [0, 12]) {
  const a = arch(0, i),
   b = arch(length, i);
  lining(a, b, level(b, 49.45), level(a, 49), new Color(0x514f41));
 }
 lining(at(0, -3.1, 49), at(0, 3.1, 49), at(length, 3.1, 49.45), at(length, -3.1, 49.45), new Color(0x324037));

 // Give the west return depth behind the turn. A camera on the landing
 // can look past the front face as it turns from the stairs into the arch.
 const back = length - 2;
 for (let i = 0; i < 6; i++) {
  const p = arch(back, i),
   q = arch(back, i + 1);
  face(p, q, level(q, 55.4), level(p, 55.4), stone);
 }
 const outside = at(back, -6.2, 49);
 const jamb = arch(back, 0);
 face(outside, level(jamb, 49), level(jamb, 55.4), level(outside, 55.4), stone);
 const endWall = at(length + 3, -6.2, 49);
 face(outside, endWall, level(endWall, 55.4), level(outside, 55.4), stone);
 face(level(outside, 55.4), at(back, 0, 55.4), at(length, 0, 55.4), at(length, -5.45, 55.4), stone);

 // Join both spandrels and the channel banks to the original 2 m rim.
 const rim = (x: number, z: number): Point => [x, ground.height(x, z), z];
 function fan(a: Point, b: Point, c: Point, tint = bank) {
  face(a, b, c, a, tint);
 }
 for (const s of [0, length]) {
  const north = s > 0,
   z = north ? 76 : 86,
   end = north ? 56 : 98,
   left = north ? -1504 : -1488,
   right = north ? -1484 : -1472;
  const h = north ? 49.45 : 49,
   cap = deck(s) + 4.25;
  const crown = at(s, 0, cap);
  for (let i = 0; i < 12; i++) {
   const a = arch(s, i, 3.48),
    b = arch(s, i + 1, 3.48);
   face(arch(s, i), arch(s, i + 1), b, a, new Color(i % 2 ? 0xbab299 : 0xa59c83));
   face(a, b, level(b, cap), level(a, cap), stone);
  }
  const x0 = north ? -1502 : -1480,
   x1 = north ? -1494 : -1474;
  for (let x = x0; x < x1; x += 2)
   face(level(rim(x, end), h), level(rim(x + 2, end), h), rim(x + 2, end), rim(x, end), bank);
  face(at(s, -3.1, h), at(s, 3.1, h), level(rim(x1, end), h), level(rim(x0, end), h), water);
  for (let x = left; x < right; x += 2) fan(crown, rim(x, z), rim(x + 2, z));
  for (const side of [-1, 1]) {
   const i = side < 0 ? 0 : 12,
    x = side < 0 ? left : right,
    j = side < 0 ? x0 : x1;
   const outer = at(s, side * (north && side < 0 ? 5.45 : 3.9), cap);
   const a = arch(s, i),
    b = arch(s, i, 3.48),
    foot = level(a, h);
   face(a, b, level(b, cap), level(a, cap), stone);
   face(a, b, level(b, h), foot, stone);
   face(level(b, h), level(b, cap), outer, level(outer, h), stone);
   fan(crown, outer, rim(x, z));
   const far = rim(j, end);
   face(level(outer, h), level(far, h), far, outer, bank);
   fan(foot, level(outer, h), level(far, h), water);
   for (let k = Math.min(z, end); k < Math.max(z, end); k += 2) fan(outer, rim(x, k), rim(x, k + 2));
   for (let k = Math.min(x, j); k < Math.max(x, j); k += 2) fan(outer, rim(k, end), rim(k + 2, end));
  }
 }
 // Suspended planks and guard rails, with suspension rods to the vault.
 const iron = new Color(0x818779),
  wood = new Color(0x89715b),
  dark = new Color(0x574536);
 function guard(a: Point, b: Point, covered = false) {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.85);
  // A narrow top face keeps the handrail visible along the direction of travel.
  const edge = (p: Point): Point => [
   p[0] + ((b[2] - a[2]) * 0.03) / n,
   p[1] + 1.165,
   p[2] + ((a[0] - b[0]) * 0.03) / n
  ];
  lining(lift(a, 1.165), lift(b, 1.165), edge(b), edge(a), iron);
  for (const h of [0.12, 0.98, 1.12]) lining(lift(a, h), lift(b, h), lift(b, h + 0.045), lift(a, h + 0.045), iron);
  for (let i = 0; i <= n; i++) {
   const p = mix(a, b, i / n),
    q = mix(a, b, (i + 0.025) / n);
   const h = covered ? 2.62 : 1.16;
   lining(lift(p, -0.08), lift(q, -0.08), lift(q, h), lift(p, h), iron);
   const r: Point = [p[0] + q[2] - p[2], p[1], p[2] + p[0] - q[0]];
   lining(p, r, lift(r, h), lift(p, h), iron);
  }
 }
 const section = (s: number, w: number, h: number) => [at(s, w - half, h), at(s, w + half, h)];
 function walk(a: Point[], b: Point[], n: number, stairs = false, covered = false) {
  for (let i = 0; i < n; i++) {
   const [p, q] = a.map((x, j) => mix(x, b[j], i / n)),
    [r, t] = a.map((x, j) => mix(x, b[j], (i + 1) / n));
   const l = stairs ? level(p, r[1]) : p,
    m = stairs ? level(q, r[1]) : q;
   if (stairs) face(p, q, m, l, dark);
   // Keep the timber legible in the shadow of the gorge at night.
   lining(l, m, t, r, i % 2 ? wood : new Color(0x806853));
  }
  for (const j of [0, 1]) {
   guard(a[j], b[j], covered);
   face(a[j], b[j], lift(b[j], -0.14), lift(a[j], -0.14), dark);
  }
 }
 // The 0.8 m roadOffsets mitre at the last retained footway node.
 walk(
  [
   [-1480.29183, 50.87, 97.40466],
   [-1478.62817, 50.87, 96.89534]
  ],
  section(-3.1, 0.25, low),
  12
 );
 walk(section(-3.1, 0.25, low), section(0, 0, low), 10);
 walk(section(0, 0, low), section(length, 0, high), 72, false, true);
 const corner = (s: number, w: number) => at(s, w, high);
 const left = -3.58 - half,
  right = -3.58 + half;
 lining(corner(length, left), corner(length, half), corner(flight, half), corner(flight, left), wood);
 for (const w of [left, half]) guard(corner(length, w), corner(flight, w));
 guard(corner(length, left), corner(length, -half));
 guard(corner(flight, right), corner(flight, half));
 walk(section(flight, -3.58, high), section(39, axis(39), top), 46, true);
 const [a, b] = section(39, axis(39), top),
  [c, d] = section(40.5, axis(40.5), top);
 face(a, b, d, c, wood);
 return tunnelMesh('Casse-Bras', positions, colors, indices);
}

export const passage: Passage = {
 floor: [19, casseBrasFloor],
 gap: [4, (road, i) => casseBrasPath(road.id, i)],
 cut: [1, 'vauseyon', casseBrasCut],
 join: [1, casseBrasJoin],
 draw: [15, casseBrasPass, 200]
};
