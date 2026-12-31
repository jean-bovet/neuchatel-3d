import * as THREE from 'three';
import type {Sample, Span} from './timing.ts';
import {puryPavilion} from '../../buildings/puryPavilion.ts';
import {type Finish, surface} from './finishes.ts';
import type {Lifted} from './surveyFinishes.ts';
import {hallesCorner} from '../streets/crossings.ts';

type Point = [number, number, number];
type Form = 'house' | 'hall' | 'tank' | 'shed' | 'school' | 'gate' | 'mazel' | 'shelter';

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
 [27, 57, 66, 8, 3.5, 3, 1.5, 1902, 1912, 'shelter', 3],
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

export function lost(
 height: Sample,
 formed: Sample,
 roof: boolean,
 pavilion?: Span,
 lifted?: Lifted
): THREE.BufferGeometry {
 const positions: number[] = [],
  colors: number[] = [],
  times: number[] = [],
  facades: number[] = [],
  levels: number[] = [];
 function emit(
  points: Point[],
  color: THREE.Color,
  span: Span,
  end: number,
  level: number,
  openings: boolean,
  finish: Finish = 'plain'
 ) {
  for (let i = 2; i < points.length; i++)
   for (const p of [points[0], points[i - 1], points[i]]) {
    positions.push(...p);
    times.push(...span, end);
    levels.push(surface(level, finish));
    colors.push(color.r, color.g, color.b);
    if (!roof) facades.push(openings ? 1 : 0);
   }
 }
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
  // Only a surface with a named material takes a finish. See docs/history-finishes.md.
  let finish: Finish = 'plain';
  function face(...points: Point[]) {
   emit(points, color, [base, first - 1, first], end, level, openings, finish);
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
  if (form === 'shelter') {
   // Prince & Béguin waiting room, after INSA fig. 203. Narrow upper lights
   // between two flared roofs. Keep the original estimated outer footprint.
   openings = false;
   const rim = (w: number, d: number, h: number) => [
    point(-w, -d, h),
    point(w, -d, h),
    point(w, d, h),
    point(-w, d, h)
   ];
   const lower = rim(length / 2, depth / 2, eaves),
    upper = rim(3.2, 1.21, 4),
    lights = rim(2.91, 0.86, 3.36);
   if (roof) {
    color.setHex(0x53615c);
    for (const [i, a] of lower.entries()) {
     const j = (i + 1) % 4;
     face(a, lights[i], lights[j], lower[j]);
     face(upper[i], point(0, 0, eaves + rise), upper[j]);
    }
   } else {
    color.setHex(0x43392e);
    sides(lower, base + 2.88);
    sides(upper, base + 3.88);
    color.setHex(0x729090);
    finish = 'glass';
    sides(lights, base + 4);
    // Boarded walls are an estimate, like the openings.
    color.setHex(0x916f4d);
    finish = 'timber';
    const walls = rim(3.16, 1.16, 3);
    sides(walls, floor(walls));
    color.setHex(0x364e52);
    finish = 'glass';
    // End doors and long-side windows share a vertical panel.
    function panel(u: number, v: number, du: number, dv: number, sill: number, top: number) {
     const a = point(u - du, v - dv, sill),
      b = point(u + du, v + dv, sill);
     face(a, b, [b[0], base + top, b[2]], [a[0], base + top, a[2]]);
    }
    for (const sign of [-1, 1]) {
     panel(sign * 3.18, 0, 0, 0.65, 0, 2.59);
     for (let k = -3; k <= 3; k++) panel(0.87 * k, sign * 1.18, 0.36, 0, 0.83, 2.63);
    }
   }
   continue;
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
 // Batch the surviving pavilion trim with the other custom walls. It follows
 // the survey pivot exactly and has no retirement date or residential windows.
 if (!roof && pavilion) {
  const tint = new THREE.Color();
  puryPavilion((colour, finish, ...points) => {
   emit(points, tint.setHex(colour), pavilion, 0, 3, false, finish);
  });
 }
 // Surveyed buildings that name a finish come last, as the survey gives them.
 if (lifted) {
  for (const value of lifted.positions) positions.push(value);
  for (const value of lifted.colors) colors.push(value);
  for (const value of lifted.times) times.push(value);
  for (const value of lifted.levels) levels.push(value);
  if (!roof) for (const value of lifted.facades) facades.push(value);
 }
 const g = new THREE.BufferGeometry();
 g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
 g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
 g.setAttribute('timeline', new THREE.Float32BufferAttribute(times, 4));
 g.setAttribute('sourceLevel', new THREE.Uint8BufferAttribute(levels, 1));
 if (!roof) g.setAttribute('facadeKind', new THREE.Uint8BufferAttribute(facades, 1));
 return g;
}
