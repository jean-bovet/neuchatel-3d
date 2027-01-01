import {permits, type Edge, type Point, type TrafficNetwork} from '../network/index.ts';
import {type Bus, busGap, touchesBus} from './bus.ts';
import {type Actor, createFlow} from './flow.ts';
import {at, density, type Fleet, type Road, roadId, roadLevel, type Surface} from './path.ts';

export {type Actor, busSpeed, idm, overlap} from './flow.ts';

// Which cars and cyclists are on the road around the camera: where they
// start, how many there are and when they leave. How they drive is in flow.ts.

type Seed = Point & {edge: Edge; distance: number; mode: Fleet; weight: number};
type Position = ReturnType<typeof at>;

const squared = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
const cell = (x: number, z: number) => x + 10000 * z;
const size = 90;
function seedIndex(network: TrafficNetwork) {
 const tiles = new Map<number, Seed[]>();
 for (const edge of network.edges) {
  if (edge.tunnel || edge.way === 1594817131) continue;
  const n = Math.ceil(edge.length / 32);
  let i = 0,
   distance = 0;
  for (let j = 0; j < n; j++) {
   const d = ((j + 0.5) * edge.length) / n;
   let a = edge.points[i],
    b = edge.points[i + 1],
    length = Math.sqrt(squared(a, b));
   while (distance + length < d) {
    distance += length;
    a = edge.points[++i];
    b = edge.points[i + 1];
    length = Math.sqrt(squared(a, b));
   }
   const t = (d - distance) / length,
    x = a.x + (b.x - a.x) * t,
    z = a.z + (b.z - a.z) * t;
   const key = cell(Math.floor(x / size), Math.floor(z / size));
   let list = tiles.get(key);
   if (!list) tiles.set(key, (list = []));
   for (const mode of ['car', 'bicycle'] as const) {
    if (permits(edge, mode)) {
     list.push({x, z, edge, distance: d, mode, weight: (density(edge, mode) * edge.length) / n});
    }
   }
  }
 }
 return tiles;
}

// Respond to sustained CPU cost, not the viewer's intentionally low Live
// cadence. A slow burst lowers distant density faster than it recovers.
export function populationBudget() {
 let slow = 0,
  fast = 0,
  fraction = 1;
 return (ms: number) => {
  slow = ms > 3 ? slow + 1 : Math.max(0, slow - 1);
  fast = ms < 1.6 ? fast + 1 : 0;
  if (slow >= 6) {
   fraction = Math.max(0.45, fraction - 0.15);
   slow = 0;
  } else if (fast >= 90) {
   fraction = Math.min(1, fraction + 0.05);
   fast = 0;
  }
  return fraction;
 };
}

// Seconds a vehicle may stand before it is taken off the road. Longer than
// two waits at a light. A last resort for the jams that rules cannot undo.
export const patience = 75;

export function simulation(
 network: TrafficNetwork,
 roads: Map<number, Road>,
 ground: Surface,
 phone: boolean,
 now?: () => number
) {
 const tiles = seedIndex(network);
 const flow = createFlow(network, roads);
 const {actors} = flow;
 const budget = populationBudget();
 let fraction = 1;
 let seed = 137;
 function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
 }
 let last = -1,
  refill = -1,
  initialAttempts = 0,
  centre: Point = {x: Infinity, z: Infinity};
 const radius = phone ? 310 : 490;
 const candidates: Seed[] = [],
  cumulative: number[] = [],
  near: Seed[] = [];
 let total = 0,
  capacity = 0;
 function focus(eye: Point) {
  centre = {x: eye.x, z: eye.z};
  total = 0;
  candidates.length = near.length = 0;
  for (let x = Math.floor((eye.x - radius) / size); x <= (eye.x + radius) / size; x++) {
   for (let z = Math.floor((eye.z - radius) / size); z <= (eye.z + radius) / size; z++) {
    for (const spot of tiles.get(cell(x, z)) ?? []) {
     const d = squared(spot, eye);
     if (d > radius * radius) continue;
     total += spot.weight / (1 + d / 95 ** 2);
     cumulative[candidates.length] = total;
     candidates.push(spot);
     if (d < 75 ** 2) near.push(spot);
    }
   }
  }
  capacity = Math.min(phone ? 64 : 140, Math.ceil(total / (phone ? 105 : 82)));
 }

 function spawn(eye: Point, buses: readonly Bus[], fresh: boolean, local: boolean) {
  let lo = 0,
   hi = candidates.length;
  const pick = random() * total;
  while (hi - lo > 1) {
   const mid = (lo + hi) >> 1;
   if (cumulative[mid - 1] <= pick) lo = mid;
   else hi = mid;
  }
  const spot = local && near.length ? near[Math.floor(random() * near.length)] : candidates[lo];
  if (!fresh && squared(spot, eye) < 18 ** 2) return;
  const {edge, distance, mode} = spot;
  const steps = network.generate(mode, edge, mode === 'car' ? 700 : 350, random)!.steps;
  const trip = flow.route(steps, mode);
  const {line, stops} = trip;
  const d = Math.max(0, distance + (random() - 0.5) * Math.min(25, edge.length * 0.85));
  if (line.length < 2 || line[line.length - 1].distance < d + Math.min(3, edge.length * 0.2)) return;
  const p = at(line, d);
  if (!fresh && squared(p, eye) < 34 ** 2) return;
  if (actors.some(a => squared(p, a) < (mode === 'car' || a.mode === 'car' ? 10 : 5) ** 2)) return;
  if (buses.some(b => b.layer === p.edge.layer && squared(p, b) < 100)) return;
  // Never start on a junction or on its waiting line.
  if (stops.some(s => s.gate && d > s.d - s.hold - 8 && d < s.d + s.exit + 4)) return;
  const pace = 0.8 + 0.3 * random();
  const actor = flow.place(trip, mode, d, pace, Math.floor(random() * (mode === 'car' ? 8 : 4)));
  actor.range = squared(eye, p);
  if (buses.some(b => b.ahead.some(f => squared(f, actor) < 100 && busGap(actor, f) < 0.5))) return;
  actors.push(actor);
 }

 function level(p: Position) {
  return roadLevel(p.edge, p.x, p.z, ground, roads.get(roadId(p.edge)));
 }

 return (elapsed: number, eye: Point, buses: readonly Bus[]): Actor[] => {
  const moved = squared(centre, eye);
  const fresh = moved > 150 ** 2;
  if (elapsed === last && moved < 35 ** 2) return actors;
  const start = now?.() ?? 0;
  if (moved >= 35 ** 2) focus(eye);
  if (fresh) initialAttempts = capacity * 2;
  let dt = last < 0 ? 0 : Math.min(0.4, elapsed - last);
  last = elapsed;
  while (dt > 0) {
   const step = Math.min(0.08, dt);
   flow.tick(step, elapsed - dt, buses);
   dt -= step;
  }
  for (let i = actors.length - 1; i >= 0; i--) {
   const a = actors[i];
   a.range = squared(a, eye);
   // The timetable can move into a stationary queue or jump on a time
   // edit. Retire trapped users rather than changing the bus schedule.
   const overtaken = !a.hidden && touchesBus(a, buses);
   if (overtaken || a.range > (fresh ? 140 : radius + 45) ** 2 || a.distance >= flow.end(a) || a.stopped > patience) {
    actors.splice(i, 1);
   }
  }
  const limit = Math.ceil(capacity * fraction);
  if (fraction < 1 && actors.length > limit) {
   let far = -1;
   for (let i = 0; i < actors.length; i++) {
    if (actors[i].range > 100 ** 2 && (far < 0 || actors[i].range > actors[far].range)) far = i;
   }
   if (far >= 0) actors.splice(far, 1);
  }
  if (initialAttempts || elapsed >= refill) {
   refill = elapsed + 0.55;
   // Limit path construction on a camera jump. A paused view gets one
   // batch and never schedules another frame just to fill the distance.
   const attempts = initialAttempts ? Math.min(phone ? 6 : 9, initialAttempts) : 4;
   let i = 0;
   while (i < attempts && actors.length < limit && candidates.length) {
    spawn(eye, buses, initialAttempts > 0, fresh && i < 3);
    i++;
    if (now && now() - start > 1.5) break;
   }
   initialAttempts = actors.length >= limit ? 0 : Math.max(0, initialAttempts - i);
  }
  for (const a of actors) {
   if (a.hidden) continue;
   const r = a.mode === 'car' ? 1.34 : 0.52;
   const front = level(at(a.line, a.distance + r)),
    back = level(at(a.line, a.distance - r));
   a.pitch = Math.atan2(front - back, r * 2);
   a.y = (front + back) / 2;
   if (Math.abs(front - back) > r * 0.65) a.hidden = true;
  }
  if (now && !fresh) fraction = budget(now() - start);
  return actors;
 };
}
