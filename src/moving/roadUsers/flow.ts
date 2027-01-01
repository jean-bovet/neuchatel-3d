import type {Edge, Point, TrafficNetwork} from '../network/index.ts';
import {type Bus, busGap, touchesBus} from './bus.ts';
import {createJunctions} from './junctions.ts';
import {at, type Fleet, offset, pathFor, type Road, roadId, speed} from './path.ts';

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
 // Metres driven since the previous junction.
 approach: number;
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
 // Metres left on the current section.
 rem: number;
 // Junction the vehicle can no longer stop for, and the stop sign obeyed.
 go: number;
 halted: number;
 // Seconds refused a move by a vehicle that is itself refused.
 jam: number;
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

// Acceleration towards the wanted speed, reduced by the gap to whatever is
// ahead and the speed of closing on it.
export function idm(mode: Fleet, v: number, wanted: number, gap = Infinity, closing = 0) {
 const {a, b, s0, T} = drivers[mode];
 const free = wanted > 0.1 ? 1 - (v / wanted) ** 4 : -1;
 if (gap === Infinity) return Math.max(-hardest, a * free);
 const desired = s0 + Math.max(0, v * T + (v * closing) / (2 * Math.sqrt(a * b)));
 return Math.max(-hardest, a * (free - (desired / Math.max(0.1, gap)) ** 2));
}

const squared = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
const cell = (x: number, z: number) => x + 10000 * z;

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
  const length = q.mode === 'car' ? 2.18 : 0.92,
   width = q.mode === 'car' ? 1.02 : 0.34;
  return (
   Math.abs(u * dx + v * dz) >= (p.mode === 'car' ? 2.18 : 0.92) + length * c + width * s ||
   Math.abs(v * dx - u * dz) >= (p.mode === 'car' ? 1.02 : 0.34) + length * s + width * c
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
 inside: boolean;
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
 function route(steps: Edge[], mode: Fleet) {
  const line = pathFor(steps, mode, network, roads);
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
    approach: Infinity,
    turn: rules.turn(from, to)
   });
  }
  // A sign or a bend splits an approach into short sections. Measure the
  // room to wait in between the junctions proper.
  const real = stops.filter(s => rules.real(s.node));
  real.forEach((stop, i) => {
   if (i) stop.approach = stop.d - real[i - 1].d;
   stop.hold = Math.min(6.5, stop.approach * 0.45);
   stop.exit = Math.min(7, ((real[i + 1]?.d ?? Infinity) - stop.d) * 0.45);
  });
  return {line, stops};
 }

 const end = (a: Actor) => a.line[a.line.length - 1].distance;
 function locate(actor: Actor) {
  const {line, distance: d, stops} = actor;
  const p = at(line, d);
  Object.assign(actor, p);
  actor.hidden = Boolean(p.edge.tunnel) || p.edge.way === 1594817131;
  actor.yaw = heading(line, d, actor.mode === 'car' ? 1.34 : 0.55);
  const diff = heading(line, d + 1.5, 1) - heading(line, d - 1.5, 1);
  actor.turn = Math.atan2(Math.sin(diff), Math.cos(diff));
  while (actor.at < stops.length && stops[actor.at].d <= d) actor.at++;
  const rear = d - drivers[actor.mode].half;
  while (actor.leg < stops.length && rear > stops[actor.leg].d + stops[actor.leg].exit) {
   if (actor.go === stops[actor.leg].node) actor.go = -1;
   actor.leg++;
  }
  actor.rem = (stops[actor.at]?.d ?? end(actor)) - d;
 }

 // A vehicle on its route, not yet on the road: `actors.push` puts it there.
 function place(trip: ReturnType<typeof route>, mode: Fleet, distance: number, pace: number, style = 0): Actor {
  const p = at(trip.line, distance);
  const actor: Actor = {
   ...p,
   ...trip,
   id: serial++,
   at: 0,
   leg: 0,
   rem: 0,
   go: -1,
   halted: -1,
   jam: 0,
   distance,
   mode,
   velocity: speed(p.edge, mode) * pace,
   pace,
   stopped: 0,
   style,
   yaw: 0,
   pitch: 0,
   turn: 0,
   y: 0,
   hidden: false,
   range: 0
  };
  locate(actor);
  return actor;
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

 // A cyclist keeps to the side: a car passes, and a rider filters past a queue.
 function passable(a: Actor, b: Actor) {
  if (a.mode === b.mode || a.edge.id !== b.edge.id) return false;
  const x = b.x - a.x,
   z = b.z - a.z;
  return Math.abs(z * Math.cos(a.yaw) + x * Math.sin(a.yaw)) > 1.38;
 }

 // The first vehicle ahead on the route, by distance along it. `from` skips
 // everything before a node of the route, to look past a junction.
 function ahead(a: Actor, reach: number, from = -1) {
  if (from < 0) {
   const lane = lanes.get(a.edge.id)!;
   for (let i = lane.indexOf(a) - 1; i >= 0; i--) {
    const b = lane[i];
    if (!passable(a, b)) return {actor: b, gap: a.rem - b.rem};
   }
  }
  const {stops} = a;
  for (let k = Math.max(from, a.at); k < stops.length; k++) {
   const start = stops[k].d - a.distance;
   if (start > reach) break;
   const length = (stops[k + 1]?.d ?? end(a)) - stops[k].d;
   const lane = lanes.get(stops[k].to.id);
   if (lane?.length) {
    const b = lane[lane.length - 1];
    return {actor: b, gap: start + Math.max(0, length - b.rem)};
   }
  }
 }

 // A touching pose is refused only to the vehicle that drives into the
 // other. The one in front moves away. When each drives into the other, the
 // older one passes after a standoff, through the other's corner if need
 // be. Refusing every touch instead locks the tight junctions of the centre.
 function blocks(other: Actor, a: Actor) {
  const x = other.x - a.x,
   z = other.z - a.z;
  const facing = x * Math.cos(a.yaw) - z * Math.sin(a.yaw) > 0,
   faced = -x * Math.cos(other.yaw) + z * Math.sin(other.yaw) > 0;
  return facing && !(faced && a.id < other.id && a.jam > standoff);
 }

 // Vehicles close enough to touch, from the tile of the pose and its neighbours.
 const close: Actor[] = [];
 function around(a: Actor) {
  close.length = 0;
  const x = Math.floor(a.x / 20),
   z = Math.floor(a.z / 20);
  for (let i = x - 1; i <= x + 1; i++) {
   for (let j = z - 1; j <= z + 1; j++) {
    for (const o of nearby.get(cell(i, j)) ?? []) if (o !== a && squared(a, o) < 64) close.push(o);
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
  const next = ahead(a, stop.d - a.distance + need, a.stops.indexOf(stop));
  if (!next || next.actor.velocity > 3 || (a.mode === 'car' && next.actor.mode !== 'car')) return true;
  if (next.gap - (stop.d - a.distance) - drivers[next.actor.mode].half >= need) return true;
  crowded.set(a, next.actor);
  return false;
 }

 // Vehicles round a block can each wait for room behind the next. None is
 // blocked, so let the whole ring move off together.
 function release() {
  for (const first of crowded.keys()) {
   let a = first;
   for (let i = 0; i < 12 && crowded.has(a); i++) {
    a = crowded.get(a)!;
    if (a !== first) continue;
    do {
     granted.add(a);
     a.go = pending.get(a)!.node;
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
 function arbitrate(time: number) {
  granted.clear();
  crowded.clear();
  for (const entries of gates.values()) {
   const inside = entries.filter(e => e.inside);
   const waiting = entries
    .filter(e => !e.inside)
    .sort((p, q) => q.order - p.order || p.eta - q.eta || p.actor.id - q.actor.id);
   const going: Entry[] = [];
   const crosses = (p: Entry, q: Entry) =>
    p.actor !== q.actor && rules.conflict(p.stop.from, p.stop.to, q.stop.from, q.stop.to);
   for (const entry of waiting) {
    const {actor: a, stop} = entry;
    const committed = a.go === stop.node;
    if (!committed) {
     if (rules.red(stop.from, time)) continue;
     // After a long wait a driver edges in. The footprint test still
     // keeps the vehicle off anything in front of it.
     if (a.stopped > impatience && entry.eta < 1) {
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
    const {half, b} = drivers[a.mode];
    if (stop.d - stop.hold - a.distance - half < (a.velocity * a.velocity) / (2 * b) + 1) a.go = stop.node;
   }
  }
  release();
 }

 // Index the vehicles, then find what each follows and which junction it
 // is on or about to reach.
 function survey() {
  nearby.clear();
  lanes.clear();
  gates.clear();
  pending.clear();
  leads.clear();
  for (const a of actors) {
   const key = cell(Math.floor(a.x / 20), Math.floor(a.z / 20));
   let group = nearby.get(key);
   if (!group) nearby.set(key, (group = []));
   group.push(a);
   let lane = lanes.get(a.edge.id);
   if (!lane) lanes.set(a.edge.id, (lane = []));
   lane.push(a);
  }
  for (const lane of lanes.values()) lane.sort((p, q) => p.rem - q.rem || p.id - q.id);
  for (const a of actors) {
   const {half} = drivers[a.mode];
   const lead = ahead(a, sight);
   leads.set(a, lead);
   // Standing behind a standing vehicle: no claim on the junction ahead.
   const queued =
    a.velocity < 0.3 && lead && lead.actor.velocity < 0.3 && lead.gap - half - drivers[lead.actor.mode].half < 2.5;
   for (let k = a.leg; k < a.stops.length; k++) {
    const stop = a.stops[k];
    if (!stop.gate) continue;
    const reach = stop.d - stop.hold - a.distance - half;
    if (reach > sight) break;
    const inside = reach < -0.3;
    if (!inside && queued) {
     if (a.go === stop.node) a.go = -1;
     break;
    }
    let entries = gates.get(stop.node);
    if (!entries) gates.set(stop.node, (entries = []));
    // A vehicle standing in a queue short of the line is not arriving yet.
    const eta = a.velocity < 0.3 && reach > 3 ? sight : Math.max(0, reach) / Math.max(2.5, a.velocity);
    entries.push({
     actor: a,
     stop,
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

 // The speed a driver aims for: the street's, less for a turn, a sign, a
 // slower street ahead or an oncoming car on a narrow one.
 function wantedSpeed(a: Actor) {
  const car = a.mode === 'car',
   slow = car ? 4 : 3;
  let wanted = speed(a.edge, a.mode) * a.pace;
  if (Math.abs(a.turn) > 0.2) wanted = Math.min(wanted, slow);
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
  arbitrate(time);
  for (const a of actors) {
   const {half, s0} = drivers[a.mode];
   const wanted = wantedSpeed(a);
   let push = idm(a.mode, a.velocity, wanted);
   let limit = Infinity;
   const lead = leads.get(a);
   if (lead) {
    const gap = lead.gap - half - drivers[lead.actor.mode].half;
    push = Math.min(push, idm(a.mode, a.velocity, wanted, gap, a.velocity - lead.actor.velocity));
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
   locate(a);
   if (!a.hidden && touchesBus(a, buses, 0.12)) {
    a.distance = before;
    a.velocity = 0;
    locate(a);
   }
   let touching = false;
   for (const o of others) {
    if (!overlap(a, o)) continue;
    touching = true;
    if (!blocks(o, a)) continue;
    a.distance = before;
    a.velocity = 0;
    a.jam += dt;
    locate(a);
    break;
   }
   if (!touching) a.jam = Math.max(0, a.jam - dt);
   a.stopped = a.velocity < 0.15 ? a.stopped + dt : 0;
  }
 }

 return {actors, rules, route, place, tick, end};
}
