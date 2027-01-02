import type {Edge, Point, TrafficNetwork} from '../network/index.ts';
import {type Bus, busGap, touchesBus} from './bus.ts';
import {type Clock, demand} from './demand.ts';
import {type Actor, cell, createFlow, squared} from './flow.ts';
import {concealed, cost, createGates, type Gate, type Gates} from './gates.ts';
import {at, density, type Fleet, type Road, roadId, roadLevel, type Surface} from './path.ts';

export {type Actor, busSpeed, idm, overlap} from './flow.ts';

// Which cars and cyclists are on the road around the camera: where they
// start, how many there are and when they leave. How they drive is in flow.ts.

// A place on a street, and the direction of travel there.
type Seed = Point & {edge: Edge; distance: number; mode: Fleet; weight: number; dx: number; dz: number};
type Position = ReturnType<typeof at>;

// Metres inside the edge of the simulated area in which vehicles arrive
// from beyond it, already on their way.
const band = 80;
// How many trips start at a gate for each that arrives from beyond the
// area, per unit of their weights. An estimate.
const share = 6;
// The nearest and the farthest a trip ends from where it starts, in metres.
const shortest = 150;
const longest = {car: 1600, bicycle: 900};
// A trip arriving from beyond the area ends at least this share of the way
// to the camera.
const beyond = 0.8;
// Seconds after a camera jump during which the streets are filled where
// they stand. Later, a vehicle in the middle of a street would be seen to
// appear.
const settle = 3;
// Seconds during which ground that the moving camera has just reached is
// filled in both directions.
const fill = 2;
// Seconds by which the time of day moves at once when someone sets it.
const leap = 600;
// The longest way driven between the two, in metres.
const detour = 3000;
// What a metre of such a way counts for at most, on average, when a search
// for it is given up. Small streets count for more than their length.
const dearest = 1.5;
// Seconds a driver waits on a driveway for the street to clear.
const reluctance = 25;
// How much likelier a trip is to end at a gate inside the simulated area. An estimate.
const local = 3;
const fleets = ['car', 'bicycle'] as const;

// Where a trip starts: a gate, or a place on a street.
type Start = Point & {edge: Edge; distance: number; lead?: Point[]};

// Items to draw at random in proportion to their weights.
function choice<T>() {
 const items: T[] = [],
  sums: number[] = [];
 let sum = 0;
 return {
  clear() {
   items.length = sums.length = sum = 0;
  },
  add(item: T, weight: number) {
   sum += weight;
   sums.push(sum);
   items.push(item);
  },
  total: () => sum,
  // `at` from 0 to 1.
  draw(at: number): T | undefined {
   const pick = at * sum;
   let lo = 0,
    hi = items.length - 1;
   while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sums[mid] <= pick) lo = mid + 1;
    else hi = mid;
   }
   return items[lo];
  }
 };
}

const size = 90;
function seedIndex(network: TrafficNetwork, gates: Gates) {
 const tiles = new Map<number, Seed[]>();
 for (const edge of network.edges) {
  if (concealed(edge)) continue;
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
   for (const mode of fleets) {
    if (gates[mode].leaving.has(edge)) {
     list.push({
      x,
      z,
      edge,
      distance: d,
      mode,
      weight: (density(edge, mode) * edge.length) / n,
      dx: (b.x - a.x) / length,
      dz: (b.z - a.z) / length
     });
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

// Metres around the camera within which most vehicles are placed: the
// weight of a street falls to a seventh there. Further out the streets
// are thin, and from high above they are left to the cars seen from afar.
export const dense = 230;

export function simulation(
 network: TrafficNetwork,
 roads: Map<number, Road>,
 ground: Surface,
 phone: boolean,
 now?: () => number,
 gates = createGates(network)
) {
 const costs = {car: cost('car'), bicycle: cost('bicycle')};
 const tiles = seedIndex(network, gates);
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
  settled = Infinity,
  centre: Point = {x: Infinity, z: Infinity};
 const radius = phone ? 310 : 490;
 // Weighted lists to draw from: anywhere on the streets around the camera,
 // nearer ones first, the streets that come in at the edge of the area,
 // and the gates inside it.
 const anywhere = choice<Seed>(),
  rim = choice<Seed>(),
  reached = choice<Seed>(),
  doors = choice<{gate: Gate; mode: Fleet}>();
 const near: Seed[] = [];
 // The time until which newly reached ground is filled in both directions.
 let until = -Infinity;
 let capacity = 0;
 // The share of the busiest hour on the road now, and the time and the
 // kind of day it was read at.
 const busy = {car: 1, bicycle: 1};
 let told = Number.NaN,
  day: boolean | undefined;
 // Whether a street in the outer band heads towards the camera.
 function inward(spot: Seed, eye: Point, d: number) {
  return (eye.x - spot.x) * spot.dx + (eye.z - spot.z) * spot.dz > 0.35 * Math.sqrt(d);
 }
 function focus(eye: Point, elapsed: number) {
  const before = centre;
  centre = {x: eye.x, z: eye.z};
  // Ground that a moving camera has just reached, not the whole area
  // after a jump: that one is filled where it stands.
  const moving = squared(before, centre) < 150 ** 2;
  anywhere.clear();
  rim.clear();
  reached.clear();
  until = elapsed + fill;
  doors.clear();
  near.length = 0;
  for (let x = Math.floor((eye.x - radius) / size); x <= (eye.x + radius) / size; x++) {
   for (let z = Math.floor((eye.z - radius) / size); z <= (eye.z + radius) / size; z++) {
    for (const spot of tiles.get(cell(x, z)) ?? []) {
     const d = squared(spot, eye);
     if (d > radius * radius) continue;
     // Every weight follows the hour: fewer vehicles, and fewer of a kind.
     const weight = spot.weight * busy[spot.mode];
     anywhere.add(spot, weight / (1 + d / 95 ** 2));
     if (d < 55 ** 2) near.push(spot);
     if (d < (radius - band) ** 2) continue;
     // Heading in. On ground that the moving camera has just reached,
     // the vehicles were on their way already, in both directions.
     if (inward(spot, eye, d)) rim.add(spot, weight);
     else if (moving && squared(spot, before) > radius * radius) reached.add(spot, weight);
    }
   }
  }
  for (const mode of fleets) {
   for (const gate of gates[mode].sources) {
    if (squared(gate, eye) < radius * radius) doors.add({gate, mode}, gate.weight * share * busy[mode]);
   }
  }
  capacity = Math.min(phone ? 64 : 140, Math.ceil(anywhere.total() / (phone ? 105 : 82)));
 }

 // A real place to end a trip that starts here, drawn by weight. A trip
 // that arrives from beyond the area goes on towards the camera's side.
 function destination(mode: Fleet, start: Start, eye: Point, arriving: boolean) {
  let sum = 0,
   chosen: Gate | undefined;
  const ex = eye.x - start.x,
   ez = eye.z - start.z;
  for (const sink of gates[mode].sinks) {
   const d = squared(sink, start);
   if (d < shortest ** 2 || d > longest[mode] ** 2) continue;
   if (sink.edge === start.edge && sink.distance < start.distance + 20) continue;
   // Most of what is seen arriving has business nearby.
   let weight = sink.weight * (squared(sink, eye) < radius * radius ? local : 1);
   if (arriving) {
    const towards = ((sink.x - start.x) * ex + (sink.z - start.z) * ez) / Math.sqrt(d * (ex * ex + ez * ez) || 1);
    // Ahead, and at least most of the way to the camera: the trip then
    // passes where it is watched from, not just the edge of the area.
    if (towards <= 0 || d < beyond * beyond * (ex * ex + ez * ez)) continue;
    weight *= towards ** 4;
   }
   sum += weight;
   if (random() * sum < weight) chosen = sink;
  }
  return chosen;
 }

 // `fresh` after a jump of the camera: the streets are filled where they
 // stand, as if the traffic had been there all along. Otherwise a vehicle
 // comes out of a gate, or arrives at the edge of the area.
 function spawn(eye: Point, buses: readonly Bus[], fresh: boolean, local: boolean) {
  let start: Start | undefined,
   mode: Fleet = 'car',
   door = false;
  if (fresh) {
   const spot = local && near.length ? near[Math.floor(random() * near.length)] : anywhere.draw(random());
   if (spot) {
    const {edge} = spot;
    const distance = spot.distance + (random() - 0.5) * Math.min(25, edge.length * 0.85);
    start = {...spot, distance: Math.max(0, Math.min(edge.length - 3, distance))};
    mode = spot.mode;
   }
  } else {
   const reachedWeight = last < until ? reached.total() : 0,
    pick = random() * (doors.total() + rim.total() + reachedWeight);
   if (pick < doors.total()) {
    const drawn = doors.draw(random());
    start = drawn?.gate;
    mode = drawn?.mode ?? mode;
    door = true;
   } else {
    const arriving = pick < doors.total() + rim.total();
    const spot = (arriving ? rim : reached).draw(random());
    // The lists were made where the camera was up to 35 m ago. Where it
    // is now decides: in the outer band, and heading in.
    const d = spot ? squared(spot, eye) : 0;
    if (!spot || d > radius * radius || d < (radius - band) ** 2 || (arriving && !inward(spot, eye, d))) return;
    start = spot;
    mode = spot.mode;
   }
  }
  if (!start || squared(start, eye) > radius * radius) return;
  const end = destination(mode, start, eye, !fresh && !door);
  // A long way round is not a trip anyone makes, and costs a long line and
  // a long search: the search gives up at what such a way counts for.
  const way = end && network.between(mode, start.edge, end.edge, costs[mode], detour * dearest);
  if (!way || way.length > detour) return;
  const trip = flow.route(way.steps, mode, {from: start, to: end});
  const {line, stops} = trip;
  if (line.length < 2 || line[line.length - 1].distance < 6) return;
  const p = at(line, 0);
  // The lane lies beside the axis that was checked: the vehicle itself
  // must be in the outer band.
  const far = squared(p, eye);
  if (!fresh && !door && (far < (radius - band) ** 2 || far > radius * radius)) return;
  const apart = door ? 0.6 : 1;
  if (actors.some(a => squared(p, a) < ((mode === 'car' || a.mode === 'car' ? 10 : 5) * apart) ** 2)) return;
  if (buses.some(b => b.layer === p.edge.layer && squared(p, b) < 100)) return;
  // Never start on a junction or on its waiting line.
  if (!start.lead && stops.some(s => s.gate && s.d - s.hold < 8)) return;
  const pace = 0.8 + 0.3 * random();
  const actor = flow.place(trip, mode, 0, pace, Math.floor(random() * (mode === 'car' ? 8 : 4)), door);
  actor.range = squared(eye, p);
  if (buses.some(b => b.ahead.some(f => squared(f, actor) < 100 && busGap(actor, f) < 0.5))) return;
  // Nobody pulls out in front of someone.
  if (door && flow.taken(actor)) return;
  actors.push(actor);
 }

 function level(p: Position) {
  return roadLevel(p.edge, p.x, p.z, ground, roads.get(roadId(p.edge)));
 }

 // `clock` gives the time of day. Without it every hour is the busiest.
 return (elapsed: number, eye: Point, buses: readonly Bus[], clock?: Clock): Actor[] => {
  const moved = squared(centre, eye);
  const fresh = moved > 150 ** 2;
  // The hour moved on enough to count, or was set to another: the scene
  // is then another moment, and is filled anew like after a camera jump.
  let drifted = false,
   seek = false;
  if (clock) {
   const gone = (((clock.seconds - told) % 86400) + 86400) % 86400;
   // Another kind of day while time stands still was chosen, not reached.
   seek = (gone > leap && gone < 86400 - leap) || (day !== undefined && day !== clock.weekend && elapsed === last);
   told = clock.seconds;
   day = clock.weekend;
   for (const mode of fleets) {
    const share = demand(mode, clock);
    if (seek || Math.abs(share - busy[mode]) > 0.02) {
     busy[mode] = share;
     drifted = true;
    }
   }
  }
  if (elapsed === last && moved < 35 ** 2 && !drifted) return actors;
  const start = now?.() ?? 0;
  if (moved >= 35 ** 2 || drifted) focus(eye, elapsed);
  if (fresh || seek) {
   initialAttempts = capacity * 2;
   settled = elapsed + settle;
  }
  // A slow device may not have filled the streets by then. What is
  // missing comes in at the gates and at the edge, like everything after.
  if (elapsed > settled) initialAttempts = 0;
  let dt = last < 0 ? 0 : Math.min(0.4, elapsed - last);
  last = elapsed;
  // Rounding in the frame time can leave a step of no length behind.
  while (dt > 1e-6) {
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
   // A driver who cannot get out of a driveway gives up and stays in.
   const stays = a.distance < a.enter && a.stopped > reluctance;
   if (
    overtaken ||
    stays ||
    a.range > (fresh ? 140 : radius + 45) ** 2 ||
    a.distance >= flow.end(a) ||
    a.stopped > patience
   ) {
    actors.splice(i, 1);
   }
  }
  const limit = Math.ceil(capacity * fraction);
  if (seek && actors.length > limit) actors.length = limit;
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
   while (i < attempts && actors.length < limit) {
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
