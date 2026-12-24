import type {Geography, TerrainGrid} from '../data/geography';

// The outer 20 m grid tilts streets on a slope and can miss their level by
// metres. A road with a grade holds surveyed heights in one or more runs: the
// distance along the way where the run starts, the first height in
// decimetres, then the step to each next one, ten metres on.
type Run = Pick<TerrainGrid, 'minX' | 'minZ' | 'width' | 'depth' | 'columns' | 'rows'>;
const fade = 3.4;
let cells: Record<number, number[]> = {}; // Eight numbers for each leg in reach.
// Squares of the outer grid, which starts at (-2990, -2490).
const gradeCell = (x: number, z: number) => Math.floor((x + 2990) / 20) + 300 * Math.floor((z + 2490) / 20);

const corner = (k: number) => [(k % 300) * 20 - 2990, Math.floor(k / 300) * 20 - 2490];

export function indexGrades(roads: Geography['roads']) {
 cells = Array(75000);
 // A copy of the map saved by an earlier version holds a single run.
 for (const {points, grade = [], kind, shelf} of roads)
  for (const [start, ...steps] of typeof grade[0] === 'number' ? [grade as unknown as number[]] : grade) {
   let h = 0;
   const level = shelf ?? (/path|foot|cycle|steps/.test(kind) ? 3.4 : 5.6),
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
    const leg = [x, z, dx, dz, l, a, b - a, level];
    // Every square the street can reshape, tested once a metre.
    const [west, north] = corner(gradeCell(Math.min(x, u) - reach, Math.min(z, v) - reach));
    for (let c = west; c < Math.max(x, u) + reach; c += 20)
     for (let d = north; d < Math.max(z, v) + reach; d += 20) {
      for (let t = 0; t <= 1; t += 0.1)
       if (
        Math.max(c - x - t * dx, 0, x + t * dx - c - 20) ** 2 + Math.max(d - z - t * dz, 0, z + t * dz - d - 20) ** 2 <
        reach * reach
       ) {
        (cells[gradeCell(c, d)] ??= []).push(...leg);
        break;
       }
     }
   }
  }
}

export const hasGrade = (x: number, z: number) => gradeCell(x, z) in cells;
// Level for 5.6 m on either side, or 3.4 m along paths and steps, then back
// to the ground over 3.4 m. Where streets meet, the nearest one decides. Beside a street over two metres
// lower the drop moves up to the retaining wall, clear of the lower kerb.
const near: number[] = []; // Distance, level and half width of each, kept between calls.
export function graded(x: number, z: number, h: number) {
 const legs = cells[gradeCell(x, z)];
 if (!legs) return h;
 let sum = 0,
  level = 0,
  most = 0,
  low = Infinity,
  n = 0;
 for (let i = 0; i < legs.length; i += 8) {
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
  low = Math.min(low, y);
 }
 while (n) {
  const flat = near[--n],
   y = near[--n],
   d = near[--n];
  const soft = flat < 3 ? 2 : fade,
   w = Math.max(0, Math.min(1, (flat + soft - d) / soft)),
   k = w / (d * d + 0.5) ** 2 / (1 + 40 * Math.max(0, Math.min(1, y - low - 2)));
  sum += k;
  level += k * y;
  most = Math.max(most, w);
 }
 return sum ? h + most * (level / sum - h) : h;
}

// Refine those squares at 2.9 m, in runs along each row. Leave out the areas
// that already have a finer ground of their own. Shared edges take their
// height from the same function, so neighbouring runs always meet.
export function gradeCuts(grade: (x: number, z: number) => number, taken: (x: number, z: number) => boolean) {
 const cuts: (Run & {grade: typeof grade; open: true})[] = [];
 for (const k in cells) {
  const [minX, minZ] = corner(+k),
   last: Run | undefined = cuts.at(-1);
  if (taken(minX + 10, minZ + 10)) continue;
  if (last?.minZ === minZ && last.minX + last.width === minX) {
   last.width += 20;
   last.columns += 7;
  } else cuts.push({minX, minZ, width: 20, depth: 20, columns: 8, rows: 8, grade, open: true});
 }
 return cuts;
}
