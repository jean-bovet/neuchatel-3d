import type {Edge, Point, TrafficNetwork} from '../network/index.ts';
import {type Bus, busGap, footprint, touchesBus} from './bus.ts';
import {createJunctions} from './junctions.ts';
import {concealed} from './gates.ts';
import {at, type Ends, type Fleet, halfWidth, offset, pathFor, type Road, roadId, speed} from './path.ts';

// How cars and cyclists move along their routes: following, waiting at
// junctions and lights, and keeping their bodies apart. Where they start
// and end is decided elsewhere.

type Line = ReturnType<typeof pathFor>;
type Position = ReturnType<typeof at>;
// A graph node on the route, at its distance along the driven line.
export interface Stop {
 d: number;
 node: number;
 from: Edge;
 to: Edge;
 // A junction or a light, where the vehicle may have to wait.
 gate: boolean;
 // The waiting line lies this far before the node, the far side this far after.
 hold: number;
 exit: number;
 turn: number;
}
export interface Actor extends Position {
 id: number;
 mode: Fleet;
 line: Line;
 stops: Stop[];
 // First node ahead, and first node whose far side is not yet cleared.
 at: number;
 leg: number;
 // Metres left on the current section, and the place in its queue.
 rem: number;
 slot: number;
 // Junction the vehicle can no longer stop for, and the stop sign obeyed.
 go: number;
 halted: number;
 // Seconds refused a move by a vehicle that is itself refused.
 jam: number;
 // The waiting line, by its place in `stops`, at which the driver is first
 // and refused with no red light, and for how many seconds. `stopped`
 // cannot tell: it starts again at the first centimetre of edging forward.
 heldAt: number;
 held: number;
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
 // Where the line joins the street after a driveway and where it leaves
 // it for one, in metres along the line, and the metres of the first
 // section left at the joining point. `off` while on either driveway.
 // `kerb` is where the way in crosses the side of the street.
 enter: number;
 leave: number;
 merge: number;
 kerb: number;
 // Where along the line the last section would end at its node.
 last: number;
 // The lane of the other direction, when the way in or the way out
 // crosses it, and the metres left in that lane at the way out.
 crossIn?: Edge;
 crossOut?: Edge;
 reachOut: number;
 off: boolean;
 // Where along the line the vehicle came onto the road, and its size: it
 // grows over its first metres and shrinks over its last.
 origin: number;
 scale: number;
}

// Estimated driver behaviour for the Intelligent Driver Model (Treiber,
// Hennecke and Helbing, 2000): acceleration, comfortable braking, standstill
// gap and time headway, then half the body length.
const drivers = {
 car: {a: 2.1, b: 3, s0: 1.6, T: 1.1, half: 2.3},
 bicycle: {a: 1.3, b: 2.5, s0: 0.8, T: 0.8, half: 1}
} as const;
const hardest = 8;
// Metres ahead in which a vehicle reacts to others and to junctions.
const sight = 50;
// Seconds at a waiting line before a driver forces the way.
const impatience = 12;
// Seconds of mutual refusal before the older vehicle pushes through.
const standoff = 3;
// The longest ring of vehicles waiting on each other that is looked for.
const ring = 12;
// Metres per second on a driveway, and metres kept between the front of a
// vehicle waiting on one and the side of the street.
const crawl = 2.5;
const verge = 0.3;
// Metres over which a vehicle grows as it comes onto the road, or shrinks
// as it leaves.
const grow = 3;
// Metres from a point to the mapped axis of a section.
function aside(edge: Edge, p: Point) {
 let best = Infinity;
 for (let i = 1; i < edge.points.length; i++) {
  const a = edge.points[i - 1],
   x = edge.points[i].x - a.x,
   z = edge.points[i].z - a.z;
  const t = Math.min(1, Math.max(0, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1)));
  best = Math.min(best, Math.hypot(p.x - a.x - t * x, p.z - a.z - t * z));
 }
 return best;
}

// Acceleration towards the wanted speed, reduced by the gap to whatever is
// ahead and the speed of closing on it.
export function idm(mode: Fleet, v: number, wanted: number, gap = Infinity, closing = 0) {
 const {a, b, s0, T} = drivers[mode];
 const free = wanted > 0.1 ? 1 - (v / wanted) ** 4 : -1;
 if (gap === Infinity) return Math.max(-hardest, a * free);
 const desired = s0 + Math.max(0, v * T + (v * closing) / (2 * Math.sqrt(a * b)));
 return Math.max(-hardest, a * (free - (desired / Math.max(0.1, gap)) ** 2));
}

export const squared = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
// One number for a square of a grid.
export const cell = (x: number, z: number) => x + 10000 * z;

// Separating axes of the two oriented footprints. A straight-ahead gap
// alone misses swept corners and merging lanes. Oncoming vehicles squeeze
// past each other where the mapped street is narrower than two lanes.
export function overlap(a: Actor, b: Actor) {
 if (squared(a, b) > 25 || a.edge.layer !== b.edge.layer || a.hidden !== b.hidden) return false;
 const s = Math.abs(Math.sin(a.yaw - b.yaw)),
  cosine = Math.cos(a.yaw - b.yaw),
  c = Math.abs(cosine);
 if (cosine < -0.7) return false;
 function separated(p: Actor, q: Actor) {
  const u = Math.cos(p.yaw),
   v = -Math.sin(p.yaw),
   dx = p.x - q.x,
   dz = p.z - q.z;
  const {length, width} = footprint[q.mode],
   own = footprint[p.mode];
  return (
   Math.abs(u * dx + v * dz) >= own.length + length * c + width * s ||
   Math.abs(v * dx - u * dz) >= own.width + length * s + width * c
  );
 }
 return !separated(a, b) && !separated(b, a);
}

function heading(line: Line, d: number, radius: number) {
 const a = at(line, d - radius),
  b = at(line, d + radius);
 return Math.atan2(a.z - b.z, b.x - a.x);
}

// Sample the user's actual curved path against the scheduled bus body.
// Reserve space for its front and rear to swing out before a crossing.
export function busSpeed(
 a: Pick<Actor, 'x' | 'z' | 'mode' | 'line' | 'distance' | 'velocity' | 'yaw'>,
 buses: readonly Bus[],
 target: number
) {
 const horizon = Math.min(32, 6 + a.velocity * 2);
 for (const bus of buses) {
  const reach = (horizon + 10) ** 2;
  if (squared(a, bus) > reach && !bus.ahead.some(p => squared(a, p) <= reach)) continue;
  for (let d = 1; d <= horizon; d += 1.5) {
   const s = a.distance + d;
   const p = at(a.line, s);
   const probe = {x: p.x, z: p.z, edge: p.edge, mode: a.mode, yaw: heading(a.line, s, 1)};
   const arrival = d / Math.max(2, a.velocity);
   const i = Math.max(0, Math.floor(arrival * 2) - 2);
   // Keep headway behind the current body. Only reserve future poses
   // around the expected arrival to avoid braking for a bus behind us.
   let blocked = busGap(probe, bus) < 0.25;
   for (let j = i; !blocked && j < Math.min(bus.ahead.length, i + 4); j++) {
    const future = bus.ahead[j];
    const parallel = Math.cos(future.yaw - a.yaw) > 0.9;
    if (!parallel && busGap(probe, future) < 0.45) blocked = true;
   }
   if (blocked) {
    target = Math.min(target, Math.max(0, d - 2.5));
    break;
   }
  }
 }
 return target;
}

// A vehicle at a junction or light this tick.
interface Entry {
 actor: Actor;
 stop: Stop;
 // The place of the stop on the vehicle's route.
 k: number;
 inside: boolean;
 // Metres from the front to the waiting line.
 reach: number;
 // Seconds until the front reaches the waiting line, and until the far side is clear.
 eta: number;
 clear: number;
 order: number;
}

export function createFlow(network: TrafficNetwork, roads: Map<number, Road>) {
 const rules = createJunctions(network);
 const actors: Actor[] = [];
 let serial = 0;

 // The driven line of a trip and its graph nodes, matched to the knots of
 // the rounded line.
 function route(steps: Edge[], mode: Fleet, ends: Ends = {}) {
  const line = pathFor(steps, mode, network, roads, ends);
  const length = line[line.length - 1].distance;
  // Where the built line joins its first street and leaves its last: the
  // turn into a driveway is rounded, so the line says, not the driveway.
  const joins = line.find(knot => knot.gate === 'joins'),
   leaves = line.find(knot => knot.gate === 'leaves');
  const enter = joins?.distance ?? 0,
   leave = leaves?.distance ?? length,
   merge = steps[0].length - (joins?.along ?? 0),
   // Where the last section would end, were it driven to its node. The
   // places in a lane are counted from there, for every vehicle alike.
   final = steps[steps.length - 1],
   last = leave + (leaves ? Math.max(0, final.length - leaves.along!) : 0);
  // The side of the street, where a vehicle coming out waits: the last
  // place on the way in that far from the axis of the street, however the
  // driveway meets it.
  let kerb = enter;
  if (joins && ends.from?.lead) {
   const reach = halfWidth(steps[0], roads.get(roadId(steps[0]))) + verge;
   for (let i = line.indexOf(joins); i > 0; i--) {
    const near = aside(steps[0], line[i]),
     far = aside(steps[0], line[i - 1]);
    kerb = line[i - 1].distance;
    if (far < reach) continue;
    const t = Math.min(1, Math.max(0, (reach - near) / (far - near || 1)));
    kerb = line[i].distance - t * (line[i].distance - line[i - 1].distance);
    break;
   }
  }
  // A driveway on the left is reached across the other direction: the
  // lane crossed, and the metres left in it at the crossing.
  const opposite = (edge: Edge) =>
   network.nodes[edge.to].outgoing.find(e => e.section === edge.section && e.id !== edge.id);
  const crossIn = joins?.left ? opposite(steps[0]) : undefined,
   crossOut = leaves?.left ? opposite(final) : undefined,
   reachOut = leaves?.along ?? 0;
  const stops: Stop[] = [];
  let k = 0;
  for (const knot of line) {
   if (knot.junction === undefined) continue;
   while (k < steps.length - 1 && steps[k].to !== knot.junction) k++;
   if (k >= steps.length - 1) break;
   const from = steps[k],
    to = steps[++k];
   stops.push({
    d: knot.distance,
    node: knot.junction,
    from,
    to,
    gate: rules.gate(knot.junction),
    hold: 2,
    exit: 1,
    turn: rules.turn(from, to)
   });
  }
  // A sign or a bend splits an approach into short sections. Measure the
  // room to wait in between the junctions proper.
  const real = stops.filter(s => rules.real(s.node));
  real.forEach((stop, i) => {
   stop.hold = Math.min(6.5, (i ? stop.d - real[i - 1].d : Infinity) * 0.45);
   stop.exit = Math.min(7, ((real[i + 1]?.d ?? Infinity) - stop.d) * 0.45);
  });
  // A light just before a junction: keep the two waiting lines in route order.
  let before: Stop | undefined;
  for (const stop of stops) {
   if (!stop.gate) continue;
   if (before) stop.hold = Math.min(stop.hold, (stop.d - before.d) * 0.9);
   before = stop;
  }
  return {line, stops, enter, leave, merge, kerb, last, crossIn, crossOut, reachOut};
 }

 const end = (a: Actor) => a.line[a.line.length - 1].distance;
 // Where the vehicle is and how it points, from its distance along the line.
 function pose(actor: Actor) {
  const {line, distance: d} = actor;
  const p = at(line, d);
  Object.assign(actor, p);
  actor.hidden = concealed(p.edge);
  actor.off = d < actor.enter || d > actor.leave;
  actor.scale = Math.min(1, 0.2 + (d - actor.origin) / grow, 0.2 + (end(actor) - d) / grow);
  actor.yaw = heading(line, d, actor.mode === 'car' ? 1.34 : 0.55);
  const diff = heading(line, d + 1.5, 1) - heading(line, d - 1.5, 1);
  actor.turn = Math.atan2(Math.sin(diff), Math.cos(diff));
 }
 // Which nodes of the route are behind. Only for a pose that was accepted:
 // these counters never go back.
 function progress(actor: Actor) {
  const {distance: d, stops} = actor;
  while (actor.at < stops.length && stops[actor.at].d <= d) actor.at++;
  const rear = d - drivers[actor.mode].half;
  while (actor.leg < stops.length && rear > stops[actor.leg].d + stops[actor.leg].exit) {
   if (actor.go === stops[actor.leg].node) actor.go = -1;
   actor.leg++;
  }
  actor.rem = (stops[actor.at]?.d ?? actor.last) - d;
 }

 // A vehicle on its route, not yet on the road: `actors.push` puts it there.
 // `appears` when it comes onto the road there, in view: it starts slowly
 // from a driveway, and small. Otherwise it is taken to be on its way.
 function place(
  trip: ReturnType<typeof route>,
  mode: Fleet,
  distance: number,
  pace: number,
  style = 0,
  appears = false
 ): Actor {
  const p = at(trip.line, distance);
  const slow = appears && distance < trip.enter;
  const actor: Actor = {
   ...p,
   ...trip,
   id: serial++,
   at: 0,
   leg: 0,
   rem: 0,
   slot: 0,
   go: -1,
   halted: -1,
   jam: 0,
   heldAt: -1,
   held: 0,
   distance,
   mode,
   velocity: slow ? 1 : speed(p.edge, mode) * pace,
   pace,
   stopped: 0,
   style,
   yaw: 0,
   pitch: 0,
   turn: 0,
   y: 0,
   hidden: false,
   range: 0,
   off: false,
   origin: appears ? distance : -Infinity,
   scale: 1
  };
  pose(actor);
  progress(actor);
  return actor;
 }

 // Lists by key, emptied and refilled every tick without new arrays. The
 // keys are tiles, sections and nodes around the camera, so they stay few.
 function bucket<T>(lists: Map<number, T[]>, key: number) {
  let list = lists.get(key);
  if (!list) lists.set(key, (list = []));
  return list;
 }
 // A camera that travels leaves keys behind. Start again once they far
 // outnumber what the vehicles of one tick can fill.
 function empty<T>(lists: Map<number, T[]>) {
  if (lists.size > 1024) lists.clear();
  else for (const list of lists.values()) list.length = 0;
 }
 const nearby = new Map<number, Actor[]>();
 // Vehicles of each directed section, the one nearest its end first.
 const lanes = new Map<number, Actor[]>();
 const gates = new Map<number, Entry[]>();
 const opposite = new Map<number, Edge | undefined>();
 const narrow = new Map<number, boolean>();
 const leads = new Map<Actor, ReturnType<typeof ahead>>();
 const granted = new Set<Actor>();
 const pending = new Map<Actor, Stop>();
 // Vehicles refused for lack of room, and the vehicle taking that room.
 const crowded = new Map<Actor, Actor>();

 function oncoming(edge: Edge) {
  if (!opposite.has(edge.id)) {
   opposite.set(
    edge.id,
    network.nodes[edge.to].outgoing.find(e => e.section === edge.section)
   );
  }
  return opposite.get(edge.id);
 }
 // Two cars cannot pass side by side at full speed on this section.
 function tight(edge: Edge) {
  let result = narrow.get(edge.id);
  if (result === undefined) {
   const other = oncoming(edge);
   result = Boolean(other) && 2 * offset(edge, false, roads.get(roadId(edge)), true) < 2.2;
   narrow.set(edge.id, result);
  }
  return result;
 }

 // Whether the vehicle turns off at or before the next junction, or within
 // 15 m. A bend, a sign or a side street can split the way to the turn
 // into several short sections.
 function turning(a: Actor) {
  for (let k = a.at; k < a.stops.length; k++) {
   const stop = a.stops[k];
   if (Math.abs(stop.turn) > 0.5) return true;
   if (rules.real(stop.node) && stop.d - a.distance > 15) break;
  }
  return false;
 }
 // A cyclist keeps to the side: a car passes, and a rider filters past a
 // queue. Not before either of them turns, across the other's way.
 function passable(a: Actor, b: Actor) {
  if (a.mode === b.mode || a.edge.id !== b.edge.id || turning(a) || turning(b)) return false;
  const x = b.x - a.x,
   z = b.z - a.z;
  return Math.abs(z * Math.cos(a.yaw) + x * Math.sin(a.yaw)) > 1.38;
 }

 // The first vehicle ahead on the route within reach, by distance along
 // it, with its speed as the tick began. `from` skips everything before a
 // node of the route, to look past a junction.
 function ahead(a: Actor, reach: number, from = -1) {
  let b: Actor | undefined,
   gap = 0;
  if (from < 0 && !a.off) {
   const lane = lanes.get(a.edge.id)!;
   for (let i = a.slot - 1; i >= 0 && !b; i--) {
    if (!passable(a, lane[i])) b = lane[i];
   }
   if (b) gap = a.rem - b.rem;
  }
  const {stops} = a;
  for (let k = Math.max(from, a.at); k < stops.length && !b; k++) {
   const start = stops[k].d - a.distance;
   if (start > reach) break;
   const lane = lanes.get(stops[k].to.id);
   if (!lane?.length) continue;
   b = lane[lane.length - 1];
   gap = start + Math.max(0, (stops[k + 1]?.d ?? a.last) - stops[k].d - b.rem);
  }
  if (b && gap <= reach) return {actor: b, gap, velocity: b.velocity};
 }

 // A touching pose is refused only to the vehicle that drives into the
 // other. The one in front moves away. When two or more refuse each other
 // round a ring, the oldest of them passes after a standoff, through the
 // other's corner if need be. Refusing every touch instead locks the tight
 // junctions of the centre.
 // A vehicle never blocks the one it follows: side by side in a bend, each
 // body can look ahead of the other, and the two would wait on each other.
 function blocks(other: Actor, a: Actor, time: number) {
  if (leads.get(other)?.actor === a || through.get(a) === other) return false;
  const x = other.x - a.x,
   z = other.z - a.z;
  if (x * Math.cos(a.yaw) - z * Math.sin(a.yaw) <= 0) return false;
  if (!(a.jam > standoff && ringed(other, a, time))) return true;
  through.set(a, other);
  return false;
 }
 // The vehicle each one was let through. It keeps going until the two are
 // apart, even if the ring has come undone meanwhile.
 const through = new WeakMap<Actor, Actor>();
 // Which vehicle last refused each one a move, and when. A refusal counts
 // for a quarter of a second: a vehicle since held by something else, a bus
 // or a waiting line, no longer closes a ring.
 const refusedBy = new WeakMap<Actor, Actor>(),
  refusedAt = new WeakMap<Actor, number>();
 // Whether the refusals lead from this vehicle round to `a`, through
 // younger vehicles only. A queue that ends at a red light is no ring, and
 // nobody drives through it.
 function ringed(other: Actor, a: Actor, time: number) {
  let b: Actor | undefined = other;
  for (let i = 0; i < ring && b && b.id > a.id; i++) {
   if (!(time - refusedAt.get(b)! < 0.25)) return false;
   b = refusedBy.get(b);
   if (b === a) return true;
  }
  return false;
 }

 // Vehicles close enough to touch, from the tile of the pose and its neighbours.
 const close: Actor[] = [];
 function around(a: Actor) {
  close.length = 0;
  const x = Math.floor(a.x / 20),
   z = Math.floor(a.z / 20);
  for (let i = x - 1; i <= x + 1; i++) {
   for (let j = z - 1; j <= z + 1; j++) {
    const group = nearby.get(cell(i, j));
    if (group) for (const o of group) if (o !== a && squared(a, o) < 64) close.push(o);
   }
  }
  return close;
 }

 // Keep the junction clear: enter only when the far side has room. A vehicle
 // on a roundabout already stands in a junction, and waiting there for room
 // would lock the ring.
 function room(entry: Entry, inside: Entry[]) {
  const {actor: a, stop} = entry;
  if (stop.from.roundabout) return true;
  const body = drivers[a.mode].half * 2;
  let need = stop.exit + body + 1.5;
  for (const other of inside) {
   if (other.actor !== a && other.stop.to.id === stop.to.id && other.actor.distance < other.stop.d) need += body + 2;
  }
  // The room is measured to the tail of the vehicle ahead, the search to its middle.
  const next = ahead(a, stop.d - a.distance + need + drivers.car.half, entry.k);
  if (!next || next.velocity > 3 || (a.mode === 'car' && next.actor.mode !== 'car')) return true;
  if (next.gap - (stop.d - a.distance) - drivers[next.actor.mode].half >= need) return true;
  crowded.set(a, next.actor);
  return false;
 }

 // Vehicles round a block can each wait for room behind the next. None is
 // blocked, so let the whole ring move off together. Rings of more than
 // `ring` vehicles are left to the drivers' impatience.
 function release() {
  for (const first of crowded.keys()) {
   let a = first;
   for (let i = 0; i < ring && crowded.has(a); i++) {
    a = crowded.get(a)!;
    if (a !== first) continue;
    do {
     granted.add(a);
     const next = crowded.get(a)!;
     crowded.delete(a);
     a = next;
    } while (a !== first);
    break;
   }
  }
 }

 // A vehicle on the junction stops being in the way once it is in the lane
 // being joined, where it is simply followed, or once its tail has left
 // the middle, where the paths cross.
 function past(other: Entry, stop: Stop) {
  const {actor: o, stop: at} = other;
  return o.distance >= at.d && (at.to.id === stop.to.id || o.distance - drivers[o.mode].half > at.d + 1);
 }

 // Decide who may enter each junction. Vehicles already on it hold it.
 // Among those waiting, the higher rank goes first, then the earlier.
 const inside: Entry[] = [],
  waiting: Entry[] = [],
  going: Entry[] = [];
 const crosses = (p: Entry, q: Entry) =>
  p.actor !== q.actor && rules.conflict(p.stop.from, p.stop.to, q.stop.from, q.stop.to);
 function arbitrate(time: number, dt: number) {
  granted.clear();
  crowded.clear();
  for (const entries of gates.values()) {
   inside.length = waiting.length = going.length = 0;
   for (const entry of entries) (entry.inside ? inside : waiting).push(entry);
   waiting.sort((p, q) => q.order - p.order || p.eta - q.eta || p.actor.id - q.actor.id);
   for (const entry of waiting) {
    const {actor: a, stop} = entry;
    const committed = a.go === stop.node;
    if (!committed) {
     if (rules.red(stop.from, time)) {
      a.heldAt = -1;
      continue;
     }
     // Count the time spent first at this line. After a long wait a
     // driver edges in, and keeps going until the vehicle is on the
     // junction. The footprint test still keeps it off anything in front.
     if (entry.reach > 1) a.heldAt = -1;
     else if (a.heldAt === entry.k) a.held += dt;
     else {
      a.heldAt = entry.k;
      a.held = 0;
     }
     if (a.heldAt === entry.k && a.held > impatience) {
      going.push(entry);
      granted.add(a);
      continue;
     }
     if (rules.stop(stop.from) && a.halted !== stop.node) {
      if (a.stopped < 0.8 || entry.eta > 1) continue;
      a.halted = stop.node;
     }
     if (!room(entry, inside)) continue;
     if (going.some(g => crosses(entry, g) && entry.eta < g.clear + 0.8 && g.eta < entry.clear + 0.8)) continue;
    }
    if (inside.some(o => crosses(entry, o) && !past(o, stop))) continue;
    going.push(entry);
    granted.add(a);
    // Past the point of a comfortable stop, the decision stands.
    if (!braking(a, entry.reach)) a.go = stop.node;
   }
  }
  release();
 }

 // Whether comfortable braking still stops the front within these metres.
 const braking = (a: Actor, metres: number) => metres >= (a.velocity * a.velocity) / (2 * drivers[a.mode].b);

 // Index the vehicles, then find what each follows and which junction it
 // is on or about to reach.
 function survey() {
  empty(nearby);
  empty(lanes);
  empty(gates);
  pending.clear();
  leads.clear();
  for (const a of actors) {
   bucket(nearby, cell(Math.floor(a.x / 20), Math.floor(a.z / 20))).push(a);
   // On a driveway the vehicle is in nobody's lane: it is not followed,
   // and is kept apart by its body alone.
   if (!a.off) bucket(lanes, a.edge.id).push(a);
  }
  for (const lane of lanes.values()) {
   lane.sort((p, q) => p.rem - q.rem || p.id - q.id);
   for (let i = 0; i < lane.length; i++) lane[i].slot = i;
  }
  for (const a of actors) {
   const {half} = drivers[a.mode];
   const lead = ahead(a, sight);
   leads.set(a, lead);
   // Standing behind a standing vehicle: no claim on the junction ahead.
   const queued =
    a.velocity < 0.3 && lead && lead.velocity < 0.3 && lead.gap - half - drivers[lead.actor.mode].half < 2.5;
   for (let k = a.leg; k < a.stops.length; k++) {
    const stop = a.stops[k];
    if (!stop.gate) continue;
    const reach = stop.d - stop.hold - a.distance - half;
    if (reach > sight) break;
    const inside = reach < -0.3;
    // A decision to go lapses as soon as the vehicle could stop again,
    // behind a bus or a queue for instance.
    if (!inside && a.go === stop.node && (queued || braking(a, reach))) a.go = -1;
    if (!inside && queued) {
     a.heldAt = -1;
     pending.set(a, stop);
     break;
    }
    // A vehicle standing in a queue short of the line is not arriving yet.
    const eta = a.velocity < 0.3 && reach > 3 ? sight : Math.max(0, reach) / Math.max(2.5, a.velocity);
    bucket(gates, stop.node).push({
     reach,
     actor: a,
     stop,
     k,
     inside,
     eta,
     clear: eta + (a.velocity < 1 ? 5 : 3.5),
     order: a.go === stop.node ? Infinity : rules.rank(stop.from, stop.to)
    });
    if (!inside) {
     pending.set(a, stop);
     break;
    }
   }
  }
 }

 // Whether someone is in the lane where this vehicle's driveway joins it,
 // or will be within three seconds.
 // Whether someone is in a lane at the place with `left` metres of it to
 // go, or will be within three seconds. In the lane joined, a vehicle just
 // past that place is still in the way.
 function busy(edge: Edge, left: number) {
  return Boolean(lanes.get(edge.id)?.some(o => o.rem > left - 6 && o.rem < left + 8 + o.velocity * 3));
 }
 // The oncoming vehicle each one left the way into its driveway free for.
 const yielded = new WeakMap<Actor, Actor>();
 // About to turn across the other direction, on the last section of its way.
 const crossing = (o: Actor) => Boolean(o.crossOut) && o.distance < o.leave && o.at >= o.stops.length;
 // The vehicle in the way in a lane that is only crossed, at the place
 // with `left` metres of it to go. The lane is free as soon as a tail is
 // past. A vehicle that turns off before the crossing never comes to it.
 // Of two that stand waiting for each other to turn, the older goes, when
 // the younger stands short of the crossing.
 function crossed(a: Actor, edge: Edge, left: number) {
  return lanes.get(edge.id)?.find(o => {
   const {half} = drivers[o.mode];
   if (o.rem <= left - half - 1 || o.rem >= left + 8 + o.velocity * 3) return false;
   if (!crossing(o)) return true;
   if (o.rem - (o.leave - o.distance) > left + 1) return false;
   return !(o.velocity < 0.3 && o.id > a.id && o.rem - half > left + 1);
  });
 }
 // A driveway on the far side: the lane crossed on the way counts too.
 function taken(a: Actor) {
  const first = a.line[0].edge;
  return busy(first, a.merge) || Boolean(a.crossIn && crossed(a, a.crossIn, first.length - a.merge));
 }
 // Metres before the turn into a driveway on the left where a vehicle waits
 // for the other direction, still in its lane.
 const wait = 4;

 // The speed a driver aims for: the street's, less for a turn, a sign, a
 // slower street ahead or an oncoming car on a narrow one.
 function wantedSpeed(a: Actor) {
  const car = a.mode === 'car',
   slow = car ? 4 : 3;
  let wanted = speed(a.edge, a.mode) * a.pace;
  if (Math.abs(a.turn) > 0.2) wanted = Math.min(wanted, slow);
  // Walking pace on a driveway, and braking on the street before one.
  if (a.off) wanted = Math.min(wanted, crawl);
  else if (a.leave < end(a)) {
   wanted = Math.min(wanted, Math.sqrt(crawl * crawl + 2 * drivers[a.mode].b * (a.leave - a.distance)));
  }
  for (let k = a.at; k < a.stops.length; k++) {
   const stop = a.stops[k],
    room = stop.d - stop.hold - a.distance;
   if (room > sight) break;
   let limit = speed(stop.to, a.mode) * a.pace;
   if (Math.abs(stop.turn) > 0.5 || rules.sign(stop.from) || network.nodes[stop.node].control === 'mini_roundabout') {
    limit = Math.min(limit, slow);
   }
   wanted = Math.min(wanted, Math.sqrt(limit * limit + 2 * drivers[a.mode].b * Math.max(0, room)));
  }
  if (car && tight(a.edge)) {
   const other = lanes.get(oncoming(a.edge)!.id);
   const met = a.edge.length - a.rem;
   if (other?.some(o => o.mode === 'car' && o.rem > met - 3 && o.rem < met + 16)) wanted = Math.min(wanted, 2.5);
  }
  return wanted;
 }

 function tick(dt: number, time: number, buses: readonly Bus[]) {
  survey();
  arbitrate(time, dt);
  for (const a of actors) {
   const {half, s0} = drivers[a.mode];
   const wanted = wantedSpeed(a);
   let push = idm(a.mode, a.velocity, wanted);
   let limit = Infinity;
   const lead = leads.get(a);
   if (lead) {
    const gap = lead.gap - half - drivers[lead.actor.mode].half;
    push = Math.min(push, idm(a.mode, a.velocity, wanted, gap, a.velocity - lead.velocity));
    // Across a junction the vehicle ahead may still be alongside, merging.
    if (lead.actor.edge.id === a.edge.id) limit = gap - 0.3;
   }
   const stop = pending.get(a);
   if (stop && !granted.has(a)) {
    const gap = stop.d - stop.hold - a.distance - half;
    push = Math.min(push, idm(a.mode, a.velocity, wanted, gap + s0, a.velocity));
    // Within a hand of the line, stand: the model alone creeps up to it for ever.
    limit = Math.min(limit, gap < 0.25 && a.velocity < 0.5 ? 0 : gap);
   }
   // Coming out of a driveway: wait off the street while the lane is taken.
   if (a.distance < a.enter) {
    const gap = a.kerb - a.distance - half;
    if (gap > -0.5 && taken(a)) {
     push = Math.min(push, idm(a.mode, a.velocity, wanted, Math.max(0, gap) + s0, a.velocity));
     limit = Math.min(limit, Math.max(0, gap));
    }
   }
   // Turning into a driveway on the left: wait for the other direction.
   if (a.crossOut && a.distance < a.leave) {
    let gap = a.leave - wait - a.distance - half;
    let other = gap > -0.5 && gap < sight ? crossed(a, a.crossOut, a.reachOut) : undefined;
    // The one waited for is still across this lane while it turns in.
    // Not one that has reached the end of a short driveway and is gone.
    const before = yielded.get(a);
    if (
     !other &&
     before?.off &&
     before.distance < before.leave + drivers[before.mode].half * 2 + 1.5 &&
     actors.includes(before)
    )
     other = before;
    if (other) {
     // Someone coming who turns across as well, into a driveway before
     // this one: wait short of it, while that can still be done, and
     // leave the way into it free.
     if (other.crossOut === a.edge && (other === before || crossing(other))) {
      const short = a.rem - other.reachOut - wait - half;
      if (short > -0.5) gap = Math.min(gap, short);
      yielded.set(a, other);
     }
     push = Math.min(push, idm(a.mode, a.velocity, wanted, Math.max(0, gap) + s0, a.velocity));
     limit = Math.min(limit, Math.max(0, gap));
    }
   }
   let velocity = Math.max(0, a.velocity + Math.min(push, drivers[a.mode].a) * dt);
   if (!a.hidden) {
    const cap = busSpeed(a, buses, wanted);
    if (cap < 0.3) velocity = 0;
    else if (cap < velocity) velocity = Math.max(cap, a.velocity - 6 * dt);
   }
   // Never run a waiting line or into the vehicle ahead.
   velocity = Math.max(0, Math.min(velocity, limit / dt));
   // Stand still at a line or a bumper instead of creeping up to it for ever.
   a.velocity = velocity < 0.05 && push < 0.05 ? 0 : velocity;
   // Move serially within each short tick. A refused pose stays in its
   // previous free space. Eight metres around the old pose span the step.
   const before = a.distance,
    others = around(a);
   a.distance += a.velocity * dt;
   pose(a);
   let refused = !a.hidden && touchesBus(a, buses, 0.12),
    touching = false,
    passing = false;
   const target = through.get(a);
   for (const o of others) {
    if (refused) break;
    if (!overlap(a, o)) continue;
    touching = true;
    if (o === target) passing = true;
    if (!blocks(o, a, time)) continue;
    refused = true;
    a.jam += dt;
    refusedBy.set(a, o);
    refusedAt.set(a, time);
   }
   if (refused) {
    a.distance = before;
    a.velocity = 0;
    pose(a);
   } else {
    progress(a);
    if (target && !passing) through.delete(a);
   }
   if (!touching) a.jam = Math.max(0, a.jam - dt);
   a.stopped = a.velocity < 0.15 ? a.stopped + dt : 0;
  }
 }

 return {actors, rules, route, place, tick, end, taken};
}
