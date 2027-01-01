import type {Edge, TrafficNetwork} from '../network/index.ts';
import type {Pattern, Timetable} from './timetable.ts';

export type Path = {edges: number[]; marks: number[]};
export type Routes = {version: string; paths: Path[]; indices: number[]};
const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(x, max));

// Flatten once per unique street path. No chord connects unrelated stops.
export function streetPath(path: Path, network: TrafficNetwork) {
 const pieces: {edge: Edge; start: number; x: number; z: number; dx: number; dz: number}[] = [];
 let length = 0;
 for (const id of path.edges) {
  const edge = network.edges[id];
  for (let i = 1; i < edge.points.length; i++) {
   const a = edge.points[i - 1],
    b = edge.points[i];
   const d = Math.hypot(b.x - a.x, b.z - a.z);
   if (!d) continue;
   pieces.push({edge, start: length, x: a.x, z: a.z, dx: (b.x - a.x) / d, dz: (b.z - a.z) / d});
   length += d;
  }
 }
 function point(s: number) {
  let lo = 0,
   hi = pieces.length;
  while (lo + 1 < hi) {
   const mid = (lo + hi) >>> 1;
   if (pieces[mid].start <= s) lo = mid;
   else hi = mid;
  }
  const {edge, x, z, dx, dz, start} = pieces[lo];
  return {edge, x: x + dx * (s - start), z: z + dz * (s - start)};
 }
 // Average over the axle span to round sharp polyline corners. Right is +z
 // for an eastbound bus. Leave one-way ramps and roundabouts centred.
 function lane(edge: Edge) {
  if (edge.roundabout) return 0;
  const twoWay = network.nodes[edge.to].outgoing.some(other => other.section === edge.section);
  const count = Math.max(1, edge.lanes);
  let index = count - 1;
  if (edge.busLanes) index = 31 - Math.clz32(edge.busLanes);
  return (twoWay ? 1.55 : 0) + (index - (count - 1) / 2) * 3.05;
 }
 // Integrate lane width over a 24 m window to avoid a lateral step at
 // changes of lane count or transitions to divided carriageways.
 const offset = new Float32Array(Math.ceil(length / 2) + 2);
 for (let i = 0; i < offset.length; i++) offset[i] = lane(point(i * 2).edge);
 const smooth = offset.map((_, i) => {
  let sum = 0;
  for (let j = -6; j <= 6; j++) sum += offset[clamp(i + j, 0, offset.length - 1)] * (7 - Math.abs(j));
  return sum / 49;
 });
 function position(s: number) {
  const a = point(s - 3),
   b = point(s + 3),
   c = point(s);
  const dx = b.x - a.x,
   dz = b.z - a.z;
  const k = clamp(s / 2, 0, smooth.length - 2),
   i = Math.floor(k);
  const r = (smooth[i] + (k - i) * (smooth[i + 1] - smooth[i])) / Math.max(1, Math.hypot(dx, dz));
  return {x: (a.x + 2 * c.x + b.x) / 4 - r * dz, z: (a.z + 2 * c.z + b.z) / 4 + r * dx, edge: c.edge};
 }
 const marks = path.marks.map(cm => cm / 100);
 const legs = marks.slice(1).map((end, i) => speedProfile(marks[i], end, point));
 // A long external approach can loop back underneath town on the motorway.
 // Retain only the interval around the actual city calls.
 let from = marks[0],
  to = marks.at(-1)!;
 const inCore = (s: number) => {
  const {x, z} = position(s);
  return x >= -990 && x <= 1010 && z >= -990 && z <= 610;
 };
 const first = marks.findIndex(inCore),
  last = marks.length - 1 - [...marks].reverse().findIndex(inCore);
 if (first > 0)
  for (let s = marks[first]; s > from; s--)
   if (!inCore(s)) {
    from = s;
    break;
   }
 if (last >= 0 && last < marks.length - 1)
  for (let s = marks[last]; s < to; s++)
   if (!inCore(s)) {
    to = s;
    break;
   }
 return {point, position, marks, legs, from, to};
}

type Street = ReturnType<typeof streetPath>;

// Estimate a fastest comfortable profile, limiting lateral acceleration in
// bends, forward acceleration out of stops and braking into the next stop.
function speedProfile(start: number, end: number, point: (s: number) => {x: number; z: number}) {
 const n = Math.max(2, Math.ceil((end - start) / 3));
 const step = (end - start) / n;
 const speed = new Float32Array(n + 1),
  time = new Float32Array(n + 1);
 for (let i = 1; i < n; i++) {
  const s = start + i * step,
   a = point(s - 6),
   b = point(s),
   c = point(s + 6);
  const curvature = Math.hypot(a.x + c.x - 2 * b.x, a.z + c.z - 2 * b.z) / 36;
  speed[i] = Math.min(13.5, Math.sqrt(1.8 / curvature), Math.sqrt(speed[i - 1] ** 2 + 2.4 * step));
 }
 for (let i = n - 1; i > 0; i--) speed[i] = Math.min(speed[i], Math.sqrt(speed[i + 1] ** 2 + 3 * step));
 for (let i = 1; i <= n; i++) time[i] = time[i - 1] + (2 * step) / (speed[i] + speed[i - 1]);
 function distance(f: number) {
  const t = f * time[n];
  let lo = 0,
   hi = n;
  while (lo + 1 < hi) {
   const mid = (lo + hi) >>> 1;
   if (time[mid] <= t) lo = mid;
   else hi = mid;
  }
  const dt = t - time[lo];
  return start + lo * step + dt * (speed[lo] + (0.5 * (speed[hi] - speed[lo]) * dt) / (time[hi] - time[lo]));
 }
 return {minimum: time[n], distance};
}

// GTFS is minute-rounded. Reconcile early/late calls with minimum driving and
// boarding times. Infeasible segments may extend beyond their scheduled end.
export function movement(street: Street, pattern: Pattern, data: Timetable) {
 const {calls} = pattern,
  {marks, legs} = street;
 const last = calls.length - 1;
 const inside = calls.map(c => data.stops[c[0]].inside);
 const dwell = calls.map((c, i) => (inside[i] && i > 0 && i < last ? 6 : 0));
 const earliest = [0];
 for (let i = 1; i <= last; i++) earliest.push(earliest[i - 1] + dwell[i - 1] + legs[i - 1].minimum);
 const end = Math.max(earliest[last], calls[last][inside[last] ? 2 : 1]);
 const slack = end - earliest[last];
 const arrivals: number[] = [],
  departures: number[] = [];
 for (let i = 0; i <= last; i++) {
  const [, arr, dep] = calls[i];
  const lower = i ? departures[i - 1] + legs[i - 1].minimum : 0;
  const upper = earliest[i] + slack;
  arrivals.push(clamp(arr, lower, upper));
  departures.push(clamp(dep, arrivals[i] + dwell[i], upper + dwell[i]));
 }
 // Distant timetable anchors stand in for unmodelled kilometres. Spend
 // excess time off scene, never crawl along the short street we retain.
 if (!inside[0]) departures[0] = Math.max(departures[0], arrivals[1] - legs[0].minimum * 1.5);
 if (!inside[last]) arrivals[last] = Math.min(arrivals[last], departures[last - 1] + legs[last - 1].minimum * 1.5);
 function sample(t: number) {
  if (t < 0 || t >= end) return;
  for (let i = 0; i <= last; i++) {
   if (t < arrivals[i]) {
    const duration = arrivals[i] - departures[i - 1];
    return {s: legs[i - 1].distance((t - departures[i - 1]) / duration), doors: 0};
   }
   if (t < departures[i] || i === last) {
    if (!inside[i]) return;
    const wait = Math.min(t - arrivals[i], departures[i] - t);
    return {s: marks[i], doors: clamp((wait - 0.5) / 1.35, 0, 1)};
   }
  }
 }
 return {sample, end, arrivals, departures};
}
