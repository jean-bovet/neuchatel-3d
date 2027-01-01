import {permits, type Edge, type Point, type TrafficNetwork} from '../network/index.ts';
import {at, density, type Fleet, pathFor, type Road, roadId, roadLevel, speed, type Surface} from './path.ts';

type Line = ReturnType<typeof pathFor>;
type Seed = Point & {edge: Edge; distance: number; mode: Fleet; weight: number};
type Position = ReturnType<typeof at>;
export interface Actor extends Position {
 mode: Fleet;
 line: Line;
 distance: number;
 velocity: number;
 pace: number;
 stopped: number;
 style: number;
 yaw: number;
 pitch: number;
 y: number;
 turn: number;
 hidden: boolean;
 range: number;
}

const squared = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;

// Separating axes of the two oriented footprints. A straight-ahead gap
// alone misses swept corners and merging lanes.
export function overlap(a: Actor, b: Actor) {
 if (squared(a, b) > 25 || a.edge.layer !== b.edge.layer || a.hidden !== b.hidden) return false;
 const s = Math.abs(Math.sin(a.yaw - b.yaw)),
  c = Math.abs(Math.cos(a.yaw - b.yaw));
 function separated(p: Actor, q: Actor) {
  const u = Math.cos(p.yaw),
   v = -Math.sin(p.yaw),
   dx = p.x - q.x,
   dz = p.z - q.z;
  const length = q.mode === 'car' ? 2.18 : 0.92,
   width = q.mode === 'car' ? 1.02 : 0.34;
  return (
   Math.abs(u * dx + v * dz) >= (p.mode === 'car' ? 2.18 : 0.92) + length * c + width * s ||
   Math.abs(v * dx - u * dz) >= (p.mode === 'car' ? 1.02 : 0.34) + length * s + width * c
  );
 }
 return !separated(a, b) && !separated(b, a);
}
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

function heading(line: Line, d: number, radius: number) {
 const a = at(line, d - radius),
  b = at(line, d + radius);
 return Math.atan2(a.z - b.z, b.x - a.x);
}

export function simulation(network: TrafficNetwork, roads: Map<number, Road>, ground: Surface, phone: boolean) {
 const tiles = seedIndex(network);
 const actors: Actor[] = [];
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
 let candidates: Seed[] = [],
  total = 0,
  capacity = 0;
 function focus(eye: Point) {
  centre = {x: eye.x, z: eye.z};
  total = 0;
  candidates = [];
  for (let x = Math.floor((eye.x - radius) / size); x <= (eye.x + radius) / size; x++) {
   for (let z = Math.floor((eye.z - radius) / size); z <= (eye.z + radius) / size; z++) {
    for (const spot of tiles.get(cell(x, z)) ?? []) {
     const d = squared(spot, eye);
     if (d > radius * radius) continue;
     total += spot.weight / (1 + d / 95 ** 2);
     candidates.push({...spot, weight: total});
    }
   }
  }
  capacity = Math.min(phone ? 64 : 140, Math.ceil(total / (phone ? 105 : 82)));
 }

 function locate(actor: Actor) {
  const {line, distance: d} = actor;
  const p = at(line, d);
  Object.assign(actor, p);
  actor.hidden = Boolean(p.edge.tunnel) || p.edge.way === 1594817131;
  actor.yaw = heading(line, d, actor.mode === 'car' ? 1.34 : 0.55);
  const diff = heading(line, d + 1.5, 1) - heading(line, d - 1.5, 1);
  actor.turn = Math.atan2(Math.sin(diff), Math.cos(diff));
 }

 function spawn(eye: Point, buses: readonly Point[], fresh: boolean) {
  let lo = 0,
   hi = candidates.length;
  const pick = random() * total;
  while (hi - lo > 1) {
   const mid = (lo + hi) >> 1;
   if (candidates[mid - 1].weight <= pick) lo = mid;
   else hi = mid;
  }
  const spot = candidates[lo];
  if (!fresh && squared(spot, eye) < 18 ** 2) return;
  const {edge, distance, mode} = spot;
  const trip = network.generate(mode, edge, mode === 'car' ? 700 : 350, random)!;
  const line = pathFor(trip.steps, mode, network, roads);
  const d = Math.max(0, distance + (random() - 0.5) * Math.min(25, edge.length * 0.85));
  if (line.length < 2 || line[line.length - 1].distance < d + Math.min(3, edge.length * 0.2)) return;
  const p = at(line, d);
  if (!fresh && squared(p, eye) < 34 ** 2) return;
  if (actors.some(a => squared(p, a) < (mode === 'car' || a.mode === 'car' ? 10 : 5) ** 2)) return;
  if (buses.some(b => squared(p, b) < 100)) return;
  const pace = 0.8 + 0.3 * random();
  const actor: Actor = {
   ...p,
   line,
   distance: d,
   mode,
   velocity: speed(edge, mode) * pace,
   pace,
   stopped: 0,
   style: Math.floor(random() * (mode === 'car' ? 8 : 4)),
   yaw: 0,
   pitch: 0,
   turn: 0,
   y: 0,
   hidden: false,
   range: squared(eye, p)
  };
  locate(actor);
  actors.push(actor);
 }

 const nearby = new Map<number, Actor[]>();
 function tick(dt: number, time: number, buses: readonly Point[]) {
  nearby.clear();
  const claims = new Map<number, {actor: Actor; cost: number}>();
  for (const a of actors) {
   const key = cell(Math.floor(a.x / 20), Math.floor(a.z / 20));
   let group = nearby.get(key);
   if (!group) nearby.set(key, (group = []));
   group.push(a);
   const node = network.nodes[a.edge.to];
   if (node.incoming.length < 2 || squared(a, node) > 17 ** 2) continue;
   const cost = Math.sqrt(squared(a, node)) / Math.max(2, a.velocity) - (a.edge.roundabout ? 3 : 0) - a.stopped;
   if ((claims.get(a.edge.to)?.cost ?? Infinity) > cost) claims.set(a.edge.to, {actor: a, cost});
  }
  for (const a of actors) {
   const car = a.mode === 'car';
   const node = network.nodes[a.edge.to],
    gap = Math.sqrt(squared(a, node));
   const claim = claims.get(a.edge.to);
   let target = speed(a.edge, a.mode) * a.pace;
   if (Math.abs(a.turn) > 0.2) target = Math.min(target, car ? 4 : 3);
   if (gap < 16 && gap > 3) {
    const red = node.control === 'traffic_signals' && Math.floor(time / 9 + a.edge.to) % 2 === 0;
    if ((claim && claim.actor !== a) || red || (node.control === 'stop' && a.stopped < 0.8)) {
     target = Math.min(target, Math.max(0, gap - 4));
    } else if (node.control === 'give_way' || node.control === 'mini_roundabout') target = Math.min(target, 3);
   }
   const u = Math.cos(a.yaw),
    v = -Math.sin(a.yaw);
   function check(other: Point, half: number, clearance: number) {
    const x = other.x - a.x,
     z = other.z - a.z;
    const along = x * u + z * v;
    if (along <= 0 || Math.abs(z * u - x * v) > clearance) return;
    const room = along - (car ? 2.3 : 1) - half;
    target = Math.min(target, Math.max(0, room - 1));
   }
   const x = Math.floor(a.x / 20),
    z = Math.floor(a.z / 20);
   for (let i = x - 1; i <= x + 1; i++) {
    for (let j = z - 1; j <= z + 1; j++) {
     const group = nearby.get(cell(i, j));
     if (!group) continue;
     for (const b of group) {
      if (b === a || b.hidden !== a.hidden || b.edge.layer !== a.edge.layer) continue;
      check(b, b.mode === 'car' ? 2.3 : 1, (car ? 1 : 0.38) + (b.mode === 'car' ? 1 : 0.38));
     }
    }
   }
   if (!a.hidden) for (const bus of buses) check(bus, 6.5, 2.4);
   a.velocity += Math.max(-6 * dt, Math.min(2.1 * dt, target - a.velocity));
   if (target < 0.3) a.velocity = 0;
   const before = a.distance;
   a.distance += a.velocity * dt;
   locate(a);
   // Move serially within each short tick. A rejected pose stays in its
   // previous free space. The old tile and its neighbours span the step.
   outer: for (let i = x - 1; i <= x + 1; i++) {
    for (let j = z - 1; j <= z + 1; j++) {
     const group = nearby.get(cell(i, j));
     if (group?.some(b => a !== b && overlap(a, b))) {
      a.distance = before;
      a.velocity = 0;
      locate(a);
      break outer;
     }
    }
   }
   a.stopped = a.velocity < 0.15 ? a.stopped + dt : 0;
  }
 }

 function level(p: Position) {
  return roadLevel(p.edge, p.x, p.z, ground, roads.get(roadId(p.edge)));
 }

 return (elapsed: number, eye: Point, buses: readonly Point[]) => {
  const moved = squared(centre, eye);
  const fresh = moved > 150 ** 2;
  if (elapsed === last && moved < 35 ** 2) return actors;
  if (moved >= 35 ** 2) focus(eye);
  if (fresh) initialAttempts = capacity * 2;
  let dt = last < 0 ? 0 : Math.min(0.4, elapsed - last);
  last = elapsed;
  while (dt > 0) {
   const step = Math.min(0.08, dt);
   tick(step, elapsed - dt, buses);
   dt -= step;
  }
  for (let i = actors.length - 1; i >= 0; i--) {
   const a = actors[i];
   a.range = squared(a, eye);
   // A supplied bus can also move into a stationary queue from behind.
   const overtaken = !a.hidden && buses.some(bus => squared(a, bus) < (a.mode === 'car' ? 2.4 : 1.7) ** 2);
   if (
    overtaken ||
    a.range > (fresh ? 140 : radius + 45) ** 2 ||
    a.distance >= a.line[a.line.length - 1].distance ||
    a.stopped > 18
   ) {
    actors.splice(i, 1);
   }
  }
  if (initialAttempts || elapsed >= refill) {
   refill = elapsed + 0.55;
   // Limit path construction on a camera jump. A paused view gets one
   // batch and never schedules another frame just to fill the distance.
   const attempts = initialAttempts ? Math.min(phone ? 15 : 24, initialAttempts) : 8;
   for (let i = 0; i < attempts && actors.length < capacity && candidates.length; i++) {
    spawn(eye, buses, initialAttempts > 0);
   }
   initialAttempts = actors.length >= capacity ? 0 : Math.max(0, initialAttempts - attempts);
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
  return actors;
 };
}
