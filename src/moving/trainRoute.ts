import type {Section, Span} from '../roads/rail';

type Point = Pick<Section, 'x' | 'y' | 'z'>;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

// Follow only built spans, in increasing easting. Coordinates identify the
// mapped Vauseyon and eastern portals and the short covered way 1150958137.
export function itinerary(build: (span: Span) => void, angle: number, axis: number) {
 type Node = {p: Point; next: Node[]; cost: number; prev?: Node};
 const nodes = new Map<string, Node>();
 function node(p: Point) {
  const key = p.x.toFixed(2) + ',' + p.z.toFixed(2);
  if (!nodes.has(key)) nodes.set(key, {p, next: [], cost: Infinity});
  return nodes.get(key)!;
 }
 build((a, b) => {
  if (a.x > b.x) [a, b] = [b, a];
  if (a.x < b.x) node(a).next.push(node(b));
 });
 const get = (key: string) => nodes.get(key)!;
 get('1612.48,-1226.64').next.push(get('1617.65,-1227.83'));
 const platform = (u: number) =>
  node({
   x: 540 + u * Math.cos(angle) + axis * Math.sin(angle),
   z: -694 - u * Math.sin(angle) + axis * Math.cos(angle),
   y: 50.436
  });
 const stop = platform(0);
 platform(-105).next.push(stop);
 stop.next.push(platform(105));
 const start = get('-974.23,69.09'),
  end = get('2965.55,-2028.13');
 start.cost = 0;
 for (const a of [...nodes.values()].sort((a, b) => a.p.x - b.p.x)) {
  for (const b of a.next) {
   const cost = a.cost + distance(a.p, b.p);
   if (cost < b.cost) {
    b.cost = cost;
    b.prev = a;
   }
  }
 }
 if (!isFinite(end.cost) || !isFinite(stop.cost)) throw Error('Incomplete passenger route');
 const path: (Point & {d: number})[] = [];
 for (let n: Node | undefined = end; n; n = n.prev) path.push({...n.p, d: n.cost - stop.cost});
 path.reverse();
 // Extend just inside the portal masks so the last axle clears the opening.
 function sample(d: number) {
  let lo = 0,
   hi = path.length - 1;
  while (hi - lo > 1) {
   const mid = (hi + lo) >> 1;
   if (path[mid].d < d) lo = mid;
   else hi = mid;
  }
  const a = path[lo],
   b = path[hi],
   f = (d - a.d) / (b.d - a.d);
  return {x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f};
 }
 return {path, sample, west: stop.cost, east: end.cost - stop.cost};
}

// A pair in each direction. Hold the opposing pair until both tails
// have cleared. Time is simulation time and freezes with the layer.
export function service({west, east}: {west: number; east: number}) {
 const speed = 19,
  ramp = 26,
  dwell = 22,
  spacing = 90;
 const duration = (metres: number) => (metres + 55) / speed + ramp / 2;
 const block = duration(west) + duration(east) + dwell + spacing + 8;
 function pose(seconds: number, index: number) {
  const clock = (seconds + duration(west) - 16) % (2 * block);
  const dir = clock < block ? 1 : -1;
  const t = (clock % block) - spacing * index - duration(dir === 1 ? west : east);
  const u = Math.max(-t, t - dwell, 0);
  const d = speed * (u < ramp ? (u * u) / (2 * ramp) : u - ramp / 2);
  return {dir, d: dir * (t < 0 ? -d : d)};
 }
 return {period: block * 2, pose};
}
