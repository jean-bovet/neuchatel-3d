import {Color} from 'three';
import type {Sample} from './timing.ts';

// Along the tracks or touchline, towards the lake, above the local pivot.
// Dimensions and phase evidence in docs/history-venues.md.
type Point = [number, number, number];

export function venues(
 height: Sample,
 formed: Sample,
 roof: boolean,
 positions: number[],
 colors: number[],
 times: number[],
 facades: number[]
) {
 const tint = new Color();
 function frame(x: number, z: number, angle: number, opening: number, end: number) {
  if (formed(x, z) > Math.min(1946, opening - 1)) return;
  const base = height(x, z);
  const c = Math.cos(angle),
   s = Math.sin(angle);
  let year = opening;
  function face(color: number, ...points: Point[]) {
   tint.setHex(color);
   for (let i = 2; i < points.length; i++) {
    for (const [u, v, h] of [points[0], points[i - 1], points[i]]) {
     positions.push(x + c * u + s * v, base + h, z - s * u + c * v);
     colors.push(tint.r, tint.g, tint.b);
     times.push(base, year - 1, year, end);
     if (!roof) facades.push(0);
    }
   }
  }
  function slab(u: number, v: number, w: number, d: number, h: number, color: number, bottom?: number) {
   const l = u - w / 2,
    r = u + w / 2,
    n = v - d / 2,
    f = v + d / 2;
   const corners: Point[] = [
    [l, n, h],
    [l, f, h],
    [r, f, h],
    [r, n, h]
   ];
   if (roof) face(color, ...corners);
   else if (bottom !== undefined) {
    for (const [i, a] of corners.entries()) {
     const b = corners[(i + 1) % 4];
     face(color, a, b, [b[0], b[1], bottom], [a[0], a[1], bottom]);
    }
   }
  }
  const dark = 0x474544,
   stone = 0xc1ac8b,
   ivory = 0xffedc6;
  if (opening < 1900) {
   const late = opening === 1883;
   const wall = late ? 0xc6aa81 : 0xf2d4a1,
    tile = late ? 0x76574d : 0x9c5038;
   // Shared foundation. Clear the transverse canopy west of the hall.
   function hall(u: number, w: number, d: number, h: number, bays: number, gable = false) {
    const l = u - w / 2,
     r = u + w / 2,
     v = d / 2;
    slab(u, 0, w, d, h, wall, -1.5);
    const peak = h + (gable ? 3 : 2.1);
    for (const k of [-1, 1]) {
     if (roof) {
      if (gable) face(tile, [u, -v, peak], [u, v, peak], [u + (k * w) / 2, v, h], [u + (k * w) / 2, -v, h]);
      else {
       face(tile, [l, k * v, h], [r, k * v, h], [r - 3, 0, peak], [l + 3, 0, peak]);
       const edge = u + (k * w) / 2;
       face(tile, [edge, -v, h], [edge, v, h], [edge - k * 3, 0, peak]);
      }
     } else {
      if (gable) face(wall, [l, k * v, h], [r, k * v, h], [u, k * v, peak]);
      for (let i = 0; i < bays; i++) {
       const a = l + ((i + 0.5) * w) / bays;
       for (const y of h > 7 ? [1, 6] : [1]) {
        const b = k * (v + 0.06);
        face(0x38434a, [a - 0.82, b, y], [a + 0.82, b, y], [a + 0.82, b, y + 2.6], [a - 0.82, b, y + 2.6]);
       }
      }
     }
     slab(u, k * v, w, 0.35, h, ivory, h - 0.38);
    }
   }
   hall(0, late ? 18 : 12, late ? 18 : 14, late ? 11 : 9, late ? 5 : 3, !late);
   for (const k of [-1, 1]) {
    if (late) {
     hall(k * 20, 22, 14, 6, 6);
     hall(k * 38.5, 15, 17, 10, 4);
     slab(k * 27.5, 10, 37, 4.8, 4.6, dark, 4.3);
     for (let i = 12; i < 46; i += 6) slab(k * i, 12, 0.22, 0.22, 4.3, dark, 0);
    } else hall(k * 17.5, 23, 15, 5, 6);
    slab(k * (late ? 5 : 3), 0, 0.95, 1.35, late ? 14 : 12, stone, 9);
   }
   const front = late ? 9 : 7;
   slab(0, front + 1, 10, 2.3, 4.5, dark, 4.2);
   for (const i of [-1, 0, 1]) slab(i * (late ? 3.6 : 4), front + 0.1, 2, 0.3, 4.2, 0x573b27, 0);
   if (late && !roof) {
    function arch(radius: number, level: number, depth: number, color: number, steps: number) {
     const point = (a: number): Point => [radius * Math.cos(a), depth, level + radius * Math.sin(a)];
     for (let i = 0; i < steps; i++)
      face(color, [0, depth, level], point((i * Math.PI) / 12), point(((i + 1) * Math.PI) / 12));
    }
    arch(4, 10.9, 9.2, stone, 12);
    arch(1.5, 12.1, 9.3, dark, 24);
    arch(1.28, 12.1, 9.4, ivory, 24);
   }
   if (late) {
    slab(0, 9.5, 0.16, 0.14, 13.15, dark, 12);
    slab(0.36, 9.5, 0.8, 0.14, 12.16, dark, 12);
   }
   slab(0, -10, late ? 106 : 70, 3, 0.48, stone, -1);
   if (late) {
    year = 1924;
    slab(0, -12.4, 106, 1.8, 0.48, stone, -1);
   }
   return;
  }

  // The current terrain includes a raised playing deck. Close the exposed
  // west edge of the older field instead of bending it down over that lip.
  const modern = opening === 2007;
  const turf = modern ? 14.5 - base : 0.7;
  const chalk = 0xfffbe5;
  slab(0, 0, 114, 75, turf, 0x65874a, modern ? undefined : -11);
  for (let i = -5; i <= 5; i += 2) slab(i * 9.5, 0, 9.5, 74.9, turf + 0.025, 0x6e9051);
  function line(u: number, v: number, w: number, d: number) {
   slab(u, v, w, d, turf + 0.09, chalk);
  }
  line(0, 0, 0.32, 68);
  for (const k of [-1, 1]) {
   line(0, k * 34, 105, 0.32);
   line(k * 52.5, 0, 0.32, 68);
   for (const [depth, width] of [
    [16.5, 40.32],
    [5.5, 18.32]
   ]) {
    line(k * (52.5 - depth), 0, 0.32, width);
    for (const j of [-1, 1]) line(k * (52.5 - depth / 2), (j * width) / 2, depth, 0.32);
   }
   for (const j of [-1, 1]) slab(k * 52.5, j * 3.66, 0.22, 0.22, turf + 2.44, chalk, turf);
   slab(k * 52.5, 0, 0.22, 7.54, turf + 2.64, chalk, turf + 2.44);
  }
  if (roof) {
   const arc = (i: number, r: number): Point => [
    r * Math.cos((i * Math.PI) / 16),
    r * Math.sin((i * Math.PI) / 16),
    turf + 0.09
   ];
   for (let i = 0; i < 32; i++) face(chalk, arc(i, 9), arc(i, 9.3), arc(i + 1, 9.3), arc(i + 1, 9));
  }
  if (modern) return;
  // Raked banks with a central aisle, then a separate upper stand.
  const concrete = 0xa49786;
  for (const k of [-1, 1]) {
   for (let i = 0; i < 7; i++) {
    const h = 1 + i * 0.42;
    slab(k * 23.5, 38 + i, 45, 1, h, concrete, -11);
    slab(k * 12, -38 - i, 23, 1, h, 0x966b49, -11);
   }
   slab(k * 23.5, 37.6, 45, 0.22, 1.6, ivory, 0.7);
  }
  function canopy(mid: number, w: number, v: number, h: number) {
   slab(mid, v, w, 10, h, 0x9e5d46, h - 0.42);
   slab(mid, v - Math.sign(v) * 5, w, 0.2, h - 0.42, ivory, h - 1);
   for (let u = mid - w / 2 + 1; u < mid + w / 2; u += 8) {
    slab(u, v - 4, 0.32, 0.32, h - 0.42, dark, -11);
    slab(u, v + 4, 0.32, 0.32, h - 0.42, dark, -11);
   }
  }
  slab(0, -46, 47, 3, 6, stone, -11);
  canopy(0, 50, -42, 7);
  year = 1978;
  for (const k of [-1, 1]) {
   // Approximate the later length at the lighting upgrade. The ends of
   // the original canopy stay in place between the two extensions.
   canopy(k * 35, 20, -42, 7);
   slab(k * 34, -46, 21, 3, 6, stone, -11);
   for (let i = 0; i < 7; i++) slab(k * 34, -38 - i, 20, 1, 1 + i * 0.42, 0x87443b, -11);
   const a = k * 50;
   slab(a, -44, 0.82, 0.82, 33, dark, -11);
   // Three rings of fifteen lamps around the crown.
   if (!roof)
    for (let i = 0; i < 15; i++) {
     const point = (angle: number, h: number): Point => [a + 2.5 * Math.cos(angle), -44 + 2.5 * Math.sin(angle), h];
     const b = (i * 2 * Math.PI) / 15;
     face(dark, [a, -44, 32], point(b, 33), point(b + 0.42, 33));
     for (let j = 0; j < 3; j++) {
      const h = 32.45 + j * 0.7;
      face(ivory, point(b, h), point(b + 0.32, h), point(b + 0.32, h + 0.5), point(b, h + 0.5));
     }
    }
  }
  year = 1986;
  slab(0, 50, 89, 4, 8, concrete, -11);
  for (let i = 0; i < 8; i++) slab(0, 43 + i, 89, 1, 5.4 + i * 0.48, 0x983b33, 4.9);
  slab(0, 42.4, 89, 0.25, 5.6, ivory, 4.8);
  canopy(0, 90, 47, 12);
 }
 frame(558, -693, (26 * Math.PI) / 180, 1859, 1883);
 frame(558, -693, (26 * Math.PI) / 180, 1883, 1936);
 frame(1168, -513, (22 * Math.PI) / 180, 1924, 2005);
 frame(1188.1, -520.4, Math.atan2(0.4, 0.9165), 2007, 0);
}
