import type {Geography, TerrainGrid} from '../data/geography';
import {trackGrade} from '../moving/funicularRoute.ts';

// The outer 20 m grid tilts streets on a slope and can miss their level by
// metres. A road with a grade holds surveyed heights in one or more runs: the
// distance along the way where the run starts, the first height in
// decimetres, then the step to each next one, ten metres on.
type Run = Pick<TerrainGrid, 'minX' | 'minZ' | 'width' | 'depth' | 'columns' | 'rows'>;
const fade = 3.4;
// The gardens above Chemin-Vieux meet the lane at its level, 3 m over Rue
// Martenet. No mapped way runs along them. The lane itself stands on the wall.
const terrace = {
 kind: 'path',
 points: [
  [-1626.6, 755.8],
  [-1597.6, 722.9],
  [-1587.4, 712.6]
 ],
 shelf: 1.8,
 grade: [[0, 224, 0, 0, 0, -2, -7, -3]]
};
let cells: Record<number, number[]> = {}; // Nine numbers for each leg in reach.
// Squares that hold a level strip under a metre wide, the top of a wall.
const walled = new Set<number>();
// Squares of the outer grid, which starts at (-2990, -2490).
const gradeCell = (x: number, z: number) => Math.floor((x + 2990) / 20) + 300 * Math.floor((z + 2490) / 20);

const corner = (k: number) => [(k % 300) * 20 - 2990, Math.floor(k / 300) * 20 - 2490];

export function indexGrades(roads: Geography['roads']) {
 cells = Array(75000);
 walled.clear();
 // A copy of the map saved by an earlier version holds a single run.
 let chain = 0;
 for (const {points, grade = [], kind, shelf} of [...roads, trackGrade, terrace]) {
  let run = 0;
  for (const [start, ...steps] of typeof grade[0] === 'number' ? [grade as unknown as number[]] : grade) {
   let h = 0;
   chain += 1e5; // Distances along one run stay apart from every other's.
   // One shelf for the whole way, or one for each run.
   const walked = /path|foot|cycle|steps/.test(kind),
    level = (typeof shelf === 'object' ? shelf[run++] : shelf) ?? (walked ? 3.4 : 5.6),
    reach = level + fade + 0.1;
   const levels = steps.map(d => (h += d) / 10);
   const dist = [0];
   points.forEach(([x, z], i) => {
    if (i) dist.push(dist[i - 1] + Math.hypot(x - points[i - 1][0], z - points[i - 1][1]));
   });
   const end = Math.min(dist.at(-1)!, start + 10 * (levels.length - 1));
   const stops = [
    ...dist.filter(d => d > start && d < end),
    ...levels.map((_, i) => Math.min(end, start + 10 * i))
   ].sort((a, b) => a - b);
   const at = (d: number) => {
    const i = Math.max(
      1,
      dist.findIndex(v => v >= d)
     ),
     t = (d - dist[i - 1]) / (dist[i] - dist[i - 1] || 1);
    const j = Math.min(levels.length - 2, Math.floor((d - start) / 10)),
     from = start + 10 * j;
    const u = (d - from) / (Math.min(end, from + 10) - from || 1);
    const [x, z] = points[i - 1],
     [a, b] = points[i];
    return [x + t * (a - x), z + t * (b - z), levels[j] + u * (levels[j + 1] - levels[j])];
   };
   for (let i = 1; i < stops.length; i++) {
    const [x, z, a] = at(stops[i - 1]),
     [u, v, b] = at(stops[i]),
     dx = u - x,
     dz = v - z,
     l = dx * dx + dz * dz;
    if (l < 1e-4) continue;
    const leg = [x, z, dx, dz, l, a, b - a, level, walked ? chain + stops[i - 1] : -1];
    // Every square the street can reshape, tested once a metre.
    const [west, north] = corner(gradeCell(Math.min(x, u) - reach, Math.min(z, v) - reach));
    for (let c = west; c < Math.max(x, u) + reach; c += 20)
     for (let d = Math.max(north, -2490); d < Math.max(z, v) + reach; d += 20) {
      for (let t = 0; t <= 1; t += 0.1)
       if (
        Math.max(c - x - t * dx, 0, x + t * dx - c - 20) ** 2 + Math.max(d - z - t * dz, 0, z + t * dz - d - 20) ** 2 <
        reach * reach
       ) {
        (cells[gradeCell(c, d)] ??= []).push(...leg);
        if (level < 1) walled.add(gradeCell(c, d));
        break;
       }
     }
   }
  }
 }
}

export const hasGrade = (x: number, z: number) => gradeCell(x, z) in cells;
export function refineCell(x: number, z: number) {
 cells[gradeCell(x, z)] ??= [];
}
export const hasWall = (x: number, z: number) => walled.has(gradeCell(x, z));
// Level for 5.6 m on either side, or 3.4 m along paths and steps, then back
// to the ground over 3.4 m. Where streets meet, the nearest one decides. Beside a street over two metres
// lower the drop moves up to the retaining wall, clear of the lower kerb. A strip under a metre wide is
// the top of such a wall: the ground nearer to it than to the lower street keeps its level. On
// paths and steps a run's own continuation is not that lower street: it is
// as far along the run as in a straight line, where the arm of a hairpin or
// the leg past a sharp corner is farther along.
// Distance, level, half width, leg and place along it of each, kept between calls.
const near: number[] = [];
export const unit = (v: number) => Math.max(0, Math.min(1, v));
export function graded(x: number, z: number, h: number) {
 const legs = cells[gradeCell(x, z)];
 if (!legs) return h;
 let sum = 0,
  level = 0,
  most = 0,
  low = Infinity,
  n = 0,
  from = 0,
  edge = Infinity,
  top = 0,
  ledge = 0;
 for (let i = 0; i < legs.length; i += 9) {
  const dx = legs[i + 2],
   dz = legs[i + 3],
   u = x - legs[i],
   v = z - legs[i + 1],
   flat = legs[i + 7];
  let t = (u * dx + v * dz) / legs[i + 4];
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const p = u - t * dx,
   q = v - t * dz;
  let d = p * p + q * q;
  if (d >= (flat + fade) ** 2) continue;
  d = Math.sqrt(d);
  const y = legs[i + 5] + t * legs[i + 6];
  near[n++] = d;
  near[n++] = y;
  near[n++] = flat;
  near[n++] = i;
  near[n++] = t;
  if (y < low) {
   low = y;
   from = d;
  }
  if (flat < 1 && d < edge) {
   edge = d;
   top = y;
   ledge = flat;
  }
 }
 // From 0 where a street is nearer than the top of a wall to 1 where the wall
 // is, over 0.7 m. The wall lets go over the last 0.7 m of its reach, so
 // that nothing changes where it stops counting.
 const grip = unit((ledge + fade - edge) / 0.7),
  behind = (d: number) => grip * unit((d - edge) / 1.4 + 0.5),
  held = top > low ? behind(from) : 0;
 for (let i = n; i; ) {
  const t = near[--i],
   leg = near[--i],
   flat = near[--i],
   y = near[--i],
   d = near[--i];
  let under = low;
  // Seldom: this leg of a path or stair is over two metres above the lowest one.
  if (y > low + 2 && legs[leg + 8] >= 0) {
   under = y;
   for (let j = 0; j < n; j += 5) {
    const o = near[j + 3],
     s = near[j + 4];
    if (
     Math.abs(legs[o + 8] + s * Math.sqrt(legs[o + 4]) - legs[leg + 8] - t * Math.sqrt(legs[leg + 4])) >
     1.05 *
      Math.hypot(
       legs[o] + s * legs[o + 2] - legs[leg] - t * legs[leg + 2],
       legs[o + 1] + s * legs[o + 3] - legs[leg + 1] - t * legs[leg + 3]
      ) +
      0.3
    )
     under = Math.min(under, near[j + 1]);
   }
  }
  const soft = flat < 3 ? 2 : fade,
   w = unit((flat + soft - d) / soft),
   k = w / (d * d + 0.5) ** 2 / (1 + 40 * Math.max(unit(y - under - 2) * (1 - held), unit(top - y - 2) * behind(d)));
  sum += k;
  level += k * y;
  most = Math.max(most, w);
 }
 return sum ? h + most * (level / sum - h) : h;
}

// Refine those squares at 2.9 m, in runs along each row, and the squares
// with a wall eight times finer, one by one. Leave out the areas
// that already have a finer ground of their own. Shared edges take their
// height from the same function, so neighbouring runs always meet.
export function gradeCuts(grade: (x: number, z: number) => number, taken: (x: number, z: number) => boolean) {
 const cuts: (Run & {grade: typeof grade; open: true})[] = [];
 for (const k in cells) {
  const [minX, minZ] = corner(+k),
   last: Run | undefined = cuts.at(-1);
  if (taken(minX + 10, minZ + 10)) continue;
  const n = walled.has(+k) ? 57 : 8;
  if (n === last?.rows && n === 8 && last.minZ === minZ && last.minX + last.width === minX) {
   last.width += 20;
   last.columns += 7;
  } else cuts.push({minX, minZ, width: 20, depth: 20, columns: n, rows: n, grade, open: true});
 }
 return cuts;
}
