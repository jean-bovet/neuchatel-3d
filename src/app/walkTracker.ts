// Where the street view goes as a visitor walks through the real city. Each
// reading is filtered and matched to a mapped way; only the last estimate
// and one three seconds older (for the speed) are held, never a route. No DOM and no position source, so simulated walks can
// test it alone.
import {inModel} from './location';
import {preciseEnough, type Spot} from './streetView';
import type {Geography} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';

export type Roads = Geography['roads'];
export type Ground = {height: CameraGround['height']; roofs?: {floor(x: number, z: number): number}};
export type Step =
 | {state: 'walk'; path: Spot[]; pace: number}
 // Too far or no open way: the view flies there over the roofs instead.
 | {state: 'jump'; point: Spot}
 | {state: 'still' | 'weak' | 'away' | 'outside'};

// Estimates, to be tuned on real walks (issue #196).
const sway = 1.5, // m/s a position may change between readings, standing
 pace = 3, // the same once the visitor walks: follow sooner, smooth less
 walking = 0.8, // m/s over three seconds that count as walking
 wild = 30, // m beyond which a single reading is set aside
 rest = 4, // m of drift ignored while standing, at least
 stride = 1.5, // m between updates once the visitor walks
 patience = 8, // s of unusable readings before saying so
 detour = 5, // s in front of a wall before flying over
 reach = 80, // m walked at most; farther is flown
 catchUp = 2; // s to reach the latest position

const gap = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
// The ways streetPoint stands on, in streetView.ts: keep the two alike.
export const walkable = ({kind, tunnel, bridge}: Roads[number]) =>
 !tunnel && !bridge && !/^(motorway|construction|platform|bus_stop)/.test(kind);

/** Ask the walk camera for the next stretch of the route, at `speed` m/s; false at its end.
 * The camera itself walks at 3 m/s at most and stops at roofs, water and walls. */
export function lead(walker: {point: Spot; destination?: Spot}, route: Spot[], speed: number, dt: number) {
 const {point} = walker;
 while (route.length && gap(point, route[0]) < 0.05) route.shift();
 if (!route.length) return false;
 const far = gap(point, route[0]),
  step = Math.min(speed * dt, far) / far;
 walker.destination = {x: point.x + (route[0].x - point.x) * step, z: point.z + (route[0].z - point.z) * step};
 return true;
}

export function tracker(roads: Roads, ground: Ground) {
 const open = (x: number, z: number) =>
  inModel(x, z) && ground.height(x, z) > 0.1 && ground.roofs?.floor(x, z) === -Infinity;
 // The walk camera refuses roofs, water and steps above 35 cm: so does this.
 function clear(a: Spot, b: Spot) {
  const steps = Math.ceil(gap(a, b) / 0.25);
  let last = ground.height(a.x, a.z);
  for (let i = 1; i <= steps; i++) {
   const x = a.x + ((b.x - a.x) * i) / steps,
    z = a.z + ((b.z - a.z) * i) / steps,
    y = ground.height(x, z);
   if (!open(x, z) || Math.abs(y - last) > 0.35) return false;
   last = y;
  }
  return true;
 }
 // The nearest open point of each mapped way within the radius, nearest first.
 function near({x, z}: Spot, radius: number) {
  const found: (Spot & {d: number})[] = [];
  for (const road of roads) {
   if (!walkable(road)) continue;
   let best: (Spot & {d: number}) | undefined;
   const {points} = road;
   for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1],
     [c, d] = points[i];
    const dx = c - a,
     dz = d - b,
     length = dx * dx + dz * dz;
    if (!length) continue;
    const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / length));
    const e = a + t * dx,
     s = b + t * dz,
     distance = Math.hypot(x - e, z - s);
    if (distance <= Math.min(radius, best?.d ?? Infinity) && open(e, s)) best = {x: e, z: s, d: distance};
   }
   if (best) found.push(best);
  }
  return found.sort((a, b) => a.d - b.d);
 }
 // Straight when nothing is in the way, else round one mapped corner.
 function route(from: Spot, to: Spot) {
  if (clear(from, to)) return [to];
  const direct = gap(from, to),
   corners: (Spot & {d: number})[] = [];
  for (const road of roads)
   if (walkable(road))
    for (const [x, z] of road.points) {
     const d = Math.hypot(x - from.x, z - from.z) + Math.hypot(x - to.x, z - to.z);
     if (d <= 2 * direct + 15) corners.push({x, z, d});
    }
  corners.sort((a, b) => a.d - b.d);
  for (const corner of corners.slice(0, 12))
   if (open(corner.x, corner.z) && clear(from, corner) && clear(corner, to)) return [{x: corner.x, z: corner.z}, to];
 }
 let estimate: Spot | undefined,
  variance = 0,
  last = 0,
  strays = 0,
  outside = 0;
 let anchor: Spot | undefined,
  earlier: (Spot & {time: number}) | undefined,
  speed = 0,
  idle = NaN,
  wall = NaN;
 let goal: Spot | undefined, progress: {spot: Spot; time: number} | undefined;
 const wait = (time: number, state: 'weak' | 'away'): Step => {
  if (Number.isNaN(idle)) idle = time;
  return {state: time - idle >= patience ? state : 'still'};
 };
 const fly = (point: Spot): Step => {
  anchor = estimate && {...estimate};
  goal = undefined;
  wall = NaN;
  return {state: 'jump', point: {x: point.x, z: point.z}};
 };
 /** One reading, in local metres and seconds; `here` is where the view stands. */
 return (x: number, z: number, accuracy: number, time: number, here: Spot): Step => {
  // A walk that stopped short of its goal (a wall the check above missed).
  if (goal && gap(here, goal) > stride) {
   if (!progress || gap(here, progress.spot) > 0.3) progress = {spot: {...here}, time};
   else if (time - progress.time > 3) return fly(goal);
  } else goal = progress = undefined;
  if (!Number.isFinite(x + z) || !preciseEnough(accuracy)) return wait(time, 'weak');
  if (!inModel(x, z)) return ++outside > 1 ? {state: 'outside'} : {state: 'still'};
  outside = 0;
  const dt = Math.max(0, time - last);
  if (estimate && dt <= 10 && gap({x, z}, estimate) > wild + pace * dt) {
   if (++strays < 3) return {state: 'still'};
  } else strays = 0;
  if (!estimate || dt > 10 || strays) {
   // The first reading, the first after a silence, or three that agree on a new place.
   estimate = {x, z};
   variance = accuracy ** 2;
   anchor = earlier = undefined;
   speed = 0;
  } else {
   // A position that changes at walking speed, measured to within `accuracy`.
   variance += ((speed < walking ? sway : pace) * dt) ** 2;
   const weight = variance / (variance + accuracy ** 2);
   estimate.x += weight * (x - estimate.x);
   estimate.z += weight * (z - estimate.z);
   variance *= 1 - weight;
  }
  strays = 0;
  last = time;
  if (!earlier) earlier = {...estimate, time};
  else if (time - earlier.time >= 3) {
   speed = gap(estimate, earlier) / (time - earlier.time);
   earlier = {...estimate, time};
  }
  // Standing: ignore the drift of the readings, so the view rests.
  if (anchor && gap(estimate, anchor) < (speed < walking ? Math.max(rest, 0.7 * accuracy) : stride)) {
   idle = NaN;
   return {state: 'still'};
  }
  const ways = near(estimate, Math.max(6, accuracy));
  if (!ways.length) return wait(time, 'away');
  idle = NaN;
  const to = ways[0],
   far = gap(here, to);
  if (far < 0.5) {
   anchor = {...estimate};
   return {state: 'still'};
  }
  if (far > reach) return fly(to);
  // Prefer the street the view is in while the reading allows it: two
  // parallel lanes of the old town are closer than a fix is accurate.
  const slack = Math.max(rest, accuracy / 2);
  const path = route(here, to) ?? ways.filter(w => w.d <= to.d + slack && clear(here, w)).slice(0, 1);
  if (!path.length) {
   if (Number.isNaN(wall)) wall = time;
   return time - wall >= detour ? fly(to) : {state: 'still'};
  }
  wall = NaN;
  anchor = {...estimate};
  const end = path[path.length - 1];
  goal = {x: end.x, z: end.z};
  progress = undefined;
  let length = 0,
   from = here;
  for (const p of path) {
   length += gap(from, p);
   from = p;
  }
  return {
   state: 'walk',
   path: path.map(({x, z}) => ({x, z})),
   pace: Math.max(0.7, Math.min(3, length / catchUp))
  };
 };
}
