import type {Geography} from '../data/geography';

type Road = Geography['roads'][number];
type Way = {road: Road; width: number; dist: number[]; offset: number[][]; breaks: Set<number>; lanes?: number[][]};

// A way hemmed in by houses for part of its length carries runs in `width`:
// where each starts and ends, in metres along the way, and its measured
// width there (lane-widths.py). Outside the runs it keeps the standard
// section. A copy of the map from before this rule has no `width`, or one
// number for the whole way, and is drawn as it was.
// The pavement stops where a run starts. The carriageway then narrows over
// the next 3 m, so the kerb and any retaining edge keep their line up to the
// last metre of pavement.
const taper = 3;
export function laneRuns(
 way: Way,
 nodes: Map<string, unknown[]>,
 roadOffsets: (points: number[][], width: number) => number[][]
) {
 const {road} = way,
  runs = road.width;
 if (!Array.isArray(runs)) return;
 const length = way.dist.at(-1)!;
 const half = (d: number) => {
  let h = way.width;
  for (const [from, to, width] of runs) {
   // A run that reaches an end of the way is narrow up to that end.
   const inside = Math.min(from > 0.01 ? d - from : taper, to < length - 0.01 ? to - d : taper);
   const narrow = Math.min(way.width, width / 2) - way.width;
   if (inside > 0) h = Math.min(h, way.width + narrow * Math.min(1, inside / taper));
  }
  return h;
 };
 // Every mapped point stays: other ways meet this one there.
 const stops = [...way.dist];
 for (const [from, to] of runs)
  for (const d of [...(from > 0.01 ? [from, from + taper] : []), ...(to < length - 0.01 ? [to - taper, to] : [])])
   if (d > 0 && d < length && !stops.some(v => Math.abs(v - d) < 0.05)) stops.push(d);
 const dist = stops.sort((a, b) => a - b);
 const at = (values: number[][], d: number) => {
  let i = 1;
  while (i < way.dist.length - 1 && d > way.dist[i]) i++;
  const t = (d - way.dist[i - 1]) / (way.dist[i] - way.dist[i - 1] || 1);
  return way.dist.includes(d) ? values[way.dist.indexOf(d)] : values[i - 1].map((v, j) => v + t * (values[i][j] - v));
 };
 const points = dist.map(d => at(road.points, d));
 // Surveyed levels cover the first points of a way: keep them on those.
 const levels = road.rim?.map(h => [h]),
  rim = levels && dist.filter(d => d <= way.dist[levels.length - 1]).map(d => at(levels, d)[0]);
 way.road = {...road, points, rim};
 way.offset = roadOffsets(points, 1).map((n, i) => n.map(v => v * half(dist[i])));
 // The added points are no junctions: nothing meets the way there.
 for (const p of points) if (!nodes.has(String(p))) nodes.set(String(p), []);
 way.dist = dist;
 for (const d of dist) way.breaks.add(d);
 // A lane has no kerb to hide the ground beside it: follow it every 2 m.
 for (const [from, to] of runs) for (let d = from + 2; d < Math.min(to, length); d += 2) way.breaks.add(d);
 way.lanes = runs.map(([from, to]) => [from, to]);
}
