import type {Point, TrafficNetwork} from '../network/index.ts';
import {type Clock, demand, restDay} from './demand.ts';
import {concealed, cost, type Gate, type Gates} from './gates.ts';
import {pathFor, type Road, roadId, roadLevel, speed, type Surface} from './path.ts';

// Cars seen from afar. The vehicles that drive by the rules live around the
// camera only, and from high above the camera looks at streets far from
// the ground under it. These cars fill the rest of the city: each follows a
// fixed way between two real places, the border of the map, a tunnel or the
// end of a main street, and its place is read off the clock. They follow no
// rule and meet nobody, which is not seen from that far.

// What is drawn: a place, a heading and a size.
export interface Sight extends Point {
 mode: 'car';
 // Which place of the fleet it holds: the same car as long as its trip lasts.
 slot: number;
 y: number;
 yaw: number;
 pitch: number;
 scale: number;
 style: number;
}

// Metres above the ground between which these cars come into view.
const low = 100,
 high = 160;
// Metres over which they give way, towards the camera, to the vehicles
// that drive by the rules, where those are many.
const band = 80;
// The two ends of a way lie at least this far apart, and the way counts
// for at most this much, in metres.
const apart = 900,
 longest = 9000;
// A street end counts as the end of a main street from this weight.
const main = 5;
// Metres over which a car grows as it comes out of a gate, as nearby.
const grow = 3;
// The steepest piece of road on which a car is shown, as rise over length.
const steep = 0.25;
// Share of the street speed that a car keeps up on average, lights included.
const progress = 0.75;
const daylong = 86400;

interface Way {
 // Knots of the driven line: place, seconds and metres from the start, and
 // whether the piece after the knot is out of sight.
 x: Float32Array;
 y: Float32Array;
 z: Float32Array;
 seconds: Float32Array;
 metres: Float32Array;
 hidden: Uint8Array;
}
interface Slot {
 way: Way;
 // A car sets off every `period` seconds, `phase` seconds into it, and
 // drives at `pace` times the usual speed.
 period: number;
 phase: number;
 pace: number;
 style: number;
}

// A number from 0 to 1 that depends on both, evenly spread.
function chance(slot: number, trip: number) {
 let h = Math.imul(slot + 1, 0x9e3779b1) ^ Math.imul(trip + 0x7f4a7c15, 0x85ebca6b);
 h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
 return ((h ^ (h >>> 12)) >>> 0) / 4294967296;
}

export function afar(
 network: TrafficNetwork,
 roads: Map<number, Road>,
 ground: Surface,
 gates: Gates,
 // How many ways, and how many cars on them at the busiest hour.
 {ways: wanted, cars}: {ways: number; cars: number}
) {
 let seed = 409;
 function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
 }
 const through = (gate: Gate) => gate.kind === 'border' || gate.kind === 'tunnel' || gate.weight >= main;
 const sources = gates.car.sources.filter(through),
  sinks = gates.car.sinks.filter(through);
 const price = cost('car');
 function draw(list: Gate[], fits: (gate: Gate) => boolean) {
  let sum = 0,
   chosen: Gate | undefined;
  for (const gate of list) {
   if (!fits(gate)) continue;
   // The square root: by weight alone nearly every way would run from
   // border to border through the motorway tunnel, out of sight.
   const weight = Math.sqrt(gate.weight);
   sum += weight;
   if (random() * sum < weight) chosen = gate;
  }
  return chosen;
 }

 const ways: Way[] = [],
  slots: Slot[] = [],
  sights: Sight[] = [],
  used = new Set<number>();
 let tries = wanted * 4,
  ready = false;
 // One more way, between two gates drawn by weight. Ways are found a few
 // per update, so that no frame waits for all of them.
 function find() {
  tries--;
  const from = draw(sources, () => true);
  const to = from && draw(sinks, gate => (gate.x - from.x) ** 2 + (gate.z - from.z) ** 2 > apart * apart);
  const pair = from && to ? from.edge.id * network.edges.length + to.edge.id : -1;
  if (!from || !to || used.has(pair)) return;
  used.add(pair);
  const found = network.between('car', from.edge, to.edge, price, longest);
  if (!found) return;
  const line = pathFor(found.steps, 'car', network, roads, {from, to});
  const n = line.length;
  const way: Way = {
   x: new Float32Array(n),
   y: new Float32Array(n),
   z: new Float32Array(n),
   seconds: new Float32Array(n),
   metres: new Float32Array(n),
   hidden: new Uint8Array(n)
  };
  for (const [i, knot] of line.entries()) {
   way.x[i] = knot.x;
   way.z[i] = knot.z;
   way.y[i] = roadLevel(knot.edge, knot.x, knot.z, ground, roads.get(roadId(knot.edge)));
   way.metres[i] = knot.distance;
   way.hidden[i] = concealed(knot.edge) ? 1 : 0;
   if (i) {
    const before = line[i - 1];
    way.seconds[i] = way.seconds[i - 1] + (knot.distance - before.distance) / (speed(before.edge, 'car') * progress);
   }
  }
  ways.push(way);
 }
 // The cars, spread over the ways by length and over time evenly.
 function fill() {
  const total = ways.reduce((sum, way) => sum + way.metres[way.metres.length - 1], 0);
  for (const way of ways) {
   const count = Math.max(1, Math.round((cars * way.metres[way.metres.length - 1]) / total));
   for (let i = 0; i < count; i++) {
    const pace = 0.85 + 0.3 * random();
    // Driving, then a pause before the next car of this place in the row.
    const period = (way.seconds[way.seconds.length - 1] / pace) * (1.05 + 0.25 * random());
    slots.push({way, period, phase: ((i + random()) / count) * period, pace, style: Math.floor(random() * 8)});
   }
  }
  for (let i = 0; i < slots.length; i++) {
   sights.push({mode: 'car', slot: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, scale: 1, style: 0});
  }
  ready = true;
 }

 return {
  // The most cars ever shown at once: each way has a car at least, and
  // the rounding of the shares adds up to one more per way.
  capacity: cars + wanted,
  // The cars to draw at this time of day, seen from `eye` at `height`
  // metres above the ground. Towards the camera they shrink over the last
  // metres before `radius`, and none is shown nearer: there the vehicles
  // that drive by the rules are many. The list is reused: take the first
  // `count` of it before the next call. `pending` asks to be called again
  // though nothing changed: the ways are not all found yet.
  // On a `still` picture all the ways left are found at once: the viewer
  // comes to rest and may not ask again, and nothing moves that could stutter.
  look(clock: Clock, eye: Point, height: number, radius: number, still = false) {
   const tall = Math.min(1, (height - low) / (high - low));
   if (!(tall > 0)) return {sights, count: 0, pending: false};
   if (!ready) {
    for (let i = 0; (still || i < 2) && ways.length < wanted && tries > 0; i++) find();
    if (ways.length < wanted && tries > 0) return {sights, count: 0, pending: true};
    fill();
   }
   const inner = radius - band;
   // Seconds that run on through midnight, where the date is known: a
   // trip then lasts from one day into the next.
   const now = (clock.day ?? 0) * daylong + clock.seconds;
   let count = 0;
   for (let i = 0; i < slots.length; i++) {
    const {way, period, phase, pace, style} = slots[i];
    const time = now + phase,
     trip = Math.floor(time / period),
     since = time - trip * period,
     at = since * pace;
    const last = way.seconds.length - 1;
    if (at >= way.seconds[last]) continue;
    // A whole trip is made or not, by the hour and the day at which it
    // sets off.
    const start = now - since,
     day = Math.floor(start / daylong);
    const weekend = clock.day === undefined ? clock.weekend : restDay(day);
    if (chance(i, trip) >= demand('car', {seconds: start - day * daylong, weekend})) continue;
    let lo = 0,
     hi = last;
    while (hi - lo > 1) {
     const mid = (lo + hi) >> 1;
     if (way.seconds[mid] <= at) lo = mid;
     else hi = mid;
    }
    if (way.hidden[lo]) continue;
    const t = (at - way.seconds[lo]) / (way.seconds[hi] - way.seconds[lo] || 1);
    const x = way.x[lo] + (way.x[hi] - way.x[lo]) * t,
     z = way.z[lo] + (way.z[hi] - way.z[lo]) * t;
    const away = Math.hypot(x - eye.x, z - eye.z);
    if (away <= inner) continue;
    const metres = way.metres[lo] + (way.metres[hi] - way.metres[lo]) * t,
     rise = way.y[hi] - way.y[lo],
     run = way.metres[hi] - way.metres[lo];
    // No street is that steep: the heights of two sources meet there.
    if (Math.abs(rise) > run * steep) continue;
    const sight = sights[count++];
    sight.slot = i;
    sight.x = x;
    sight.z = z;
    sight.y = way.y[lo] + rise * t;
    sight.yaw = Math.atan2(way.z[lo] - way.z[hi], way.x[hi] - way.x[lo]);
    sight.pitch = Math.atan2(rise, run || 1);
    sight.style = style;
    sight.scale =
     tall * Math.min(1, (away - inner) / band, 0.2 + metres / grow, 0.2 + (way.metres[last] - metres) / grow);
   }
   return {sights, count, pending: false};
  }
 };
}
