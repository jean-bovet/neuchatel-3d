import * as THREE from 'three';
import type {Sample} from './timing.ts';
import {hallesCorner} from '../streets/crossings.ts';

type Point = [number, number, number];
type Form = 'house' | 'hall' | 'tank' | 'shed' | 'school' | 'gate' | 'mazel';

// Interpreted masses, not parcel boundaries. See docs/history-lost.md for observation windows.
// Local east, south, degrees north of east, length, depth, eaves, rise, first full year, retirement, form.
// Opening evidence matches the shader key: inferred (default), mapped or bounded, documented.
type Volume = [number, number, number, number, number, number, number, number, number, Form, (1 | 2 | 3)?];
const volumes: Volume[] = [
 // See docs/history-1776-buildings.md. Retire inferred rows at the river works.
 [-237, -94, 70, 9, 4, 9, 3, 1775, 1854, 'gate', 2],
 [37, -79, -4, 16, 8, 13, 4, 1775, 1860, 'mazel', 2],
 [20, -78, -7, 17, 10, 11, 4, 1775, 1843, 'house'],
 [20, -42, -6, 21, 6, 10, 3, 1775, 1843, 'house'],
 [19, -33, -6, 22, 10, 12, 4, 1775, 1843, 'house'],
 [...hallesCorner, 11, 4, 1775, 1843, 'house'],
 [27, 57, 66, 8, 3.5, 3, 1.5, 1902, 1912, 'house', 3],
 [470, -48, -57.6, 7, 4, 2.7, 1, 1842, 1890, 'shed', 3],
 [500, -53, 32.4, 28, 6, 3.5, 1.5, 1890, 1956, 'shed', 2],
 [923, -525, 54, 17, 14, 10, 4, 1817, 1930, 'house', 3],
 [937, -514, 24, 11, 7, 5, 2, 1817, 1930, 'house', 3],
 [908, -504, 54, 34, 16, 7, 3.5, 1859, 1930, 'hall', 3],
 [1195, -675, 0, 25, 25, 12, 1, 1901, 1967, 'tank', 2],
 [1233, -715, 0, 16, 16, 10, 1, 1901, 1917, 'tank', 2],
 [1252, -725, 0, 16, 16, 10, 1, 1901, 1917, 'tank', 2],
 [1256, -725, 0, 18, 18, 11, 1, 1918, 1967, 'tank', 2],
 [1243, -678, 25, 31, 12, 6, 2, 1901, 1967, 'shed', 2],
 [1225, -701, -59, 22, 11, 7, 2, 1918, 1967, 'shed', 2],
 [1227, -719, 28, 28, 7, 7, 2, 1935, 1967, 'shed', 2],
 [1363, -851, 5, 56, 16, 15, 6, 1914, 2010, 'school', 3]
];

export function lost(height: Sample, formed: Sample, roof: boolean): THREE.BufferGeometry {
 const positions: number[] = [],
  colors: number[] = [],
  times: number[] = [],
  facades: number[] = [],
  levels: number[] = [];
 for (const [x, z, angle, length, depth, eaves, rise, first, end, form, level = 1] of volumes) {
  if (formed(x, z) > first - 1) continue;
  const base = height(x, z),
   c = Math.cos((angle * Math.PI) / 180),
   s = Math.sin((angle * Math.PI) / 180);
  let openings = form !== 'tank' && form !== 'shed' && form !== 'gate';
  const metal = form === 'tank',
   school = form === 'school',
   shed = form === 'shed';
  const color = new THREE.Color(
   metal ? 0x737978 : roof ? (school ? 0x655d59 : shed ? 0x875747 : 0xa95639) : shed ? 0xb59e82 : 0xead1a0
  );
  function point(u: number, v: number, y: number): Point {
   return [x + c * u + s * v, base + y, z - s * u + c * v];
  }
  function face(...points: Point[]) {
   for (let i = 2; i < points.length; i++) {
    for (const p of [points[0], points[i - 1], points[i]]) {
     positions.push(...p);
     times.push(base, first - 1, first, end);
     levels.push(level);
     colors.push(color.r, color.g, color.b);
     if (!roof) facades.push(openings ? 1 : 0);
    }
   }
  }
  function sides(rim: Point[], bottom: number) {
   for (const [i, a] of rim.entries()) {
    const b = rim[(i + 1) % rim.length];
    face(a, b, [b[0], bottom, b[2]], [a[0], bottom, a[2]]);
   }
  }
  // Carry walls below the lowest corner on sloping terrain.
  function floor(rim: Point[]) {
   return Math.min(base, ...rim.map(([east, , south]) => height(east, south))) - 2;
  }
  function drum(n: number, radius: number, top: number, cap: number, bottom?: number) {
   const rim = Array.from({length: n}, (_, i) => {
    const a = (2 * Math.PI * i) / n;
    return point(radius * Math.cos(a), radius * Math.sin(a), top);
   });
   if (!roof) sides(rim, bottom ?? floor(rim));
   else for (const [i, a] of rim.entries()) face(a, point(0, 0, top + cap), rim[(i + 1) % n]);
  }
  if (metal) {
   drum(20, length / 2, eaves, rise);
   continue;
  }
  function wing(u: number, v: number, w: number, d: number, h: number, pitch: number, bottom?: number) {
   const left = u - w / 2,
    right = u + w / 2,
    a = point(left, v - d / 2, h),
    b = point(right, v - d / 2, h),
    e = point(right, v + d / 2, h),
    f = point(left, v + d / 2, h);
   const hip = form === 'hall' || shed ? 0 : Math.min(w, d) * 0.34;
   const l = point(left + hip, v, h + pitch),
    r = point(right - hip, v, h + pitch);
   if (!roof) sides([a, b, e, f], bottom ?? floor([a, b, e, f]));
   if (roof) {
    face(a, l, r, b);
    face(e, r, l, f);
   }
   const hipped = hip > 0;
   if (roof === hipped) {
    face(b, r, e);
    face(f, l, a);
   }
  }
  if (form === 'gate' || form === 'mazel') {
   // Keep an open passage along the street or downstream under the council rooms.
   const gate = form === 'gate',
    radius = gate ? 2 : 5.5,
    spring = gate ? 3.5 : 1,
    top = spring + (gate ? 2 : 2.5) + 0.2,
    half = length / 2,
    d = depth / 2;
   wing(0, 0, length, depth, eaves, rise, base + top);
   if (roof) continue;
   openings = false;
   for (const side of [-1, 1]) {
    const rim = [side * radius, side * half].flatMap((u, i) => [point(u, i ? d : -d, top), point(u, i ? -d : d, top)]);
    sides(rim, floor(rim));
   }
   for (let i = 0; i < 8; i++) {
    const arch = (j: number, v: number) => {
     const a = (Math.PI * j) / 8;
     return point(radius * Math.cos(a), v, spring + (gate ? 2 : 2.5) * Math.sin(a));
    };
    const a = arch(i, -d),
     b = arch(i + 1, -d),
     c = arch(i + 1, d),
     e = arch(i, d);
    face(a, b, c, e);
    function panel(p: Point, q: Point) {
     face(p, q, [q[0], base + top, q[2]], [p[0], base + top, p[2]]);
    }
    panel(a, b);
    panel(c, e);
   }
   continue;
  }
  wing(0, 0, length, depth, eaves, rise);
  if (school) {
   for (const u of [-22, 0, 22]) wing(u, 0, 10, 18, eaves + 0.4, 4);
   drum(8, 2.5, 26, 5, base + 18);
  }
 }
 const g = new THREE.BufferGeometry();
 g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
 g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
 g.setAttribute('timeline', new THREE.Float32BufferAttribute(times, 4));
 g.setAttribute('sourceLevel', new THREE.Uint8BufferAttribute(levels, 1));
 if (!roof) g.setAttribute('facadeKind', new THREE.Uint8BufferAttribute(facades, 1));
 return g;
}
