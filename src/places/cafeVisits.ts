import type {Vector3} from 'three';
import {cafeHeight, cafeTables} from './stairCafeLayout.ts';

type Point = [number, number];
const spots = cafeTables.slice(0, 2).flatMap(([x, z, yaw]) =>
 [-1, 1].map(side => {
  const dx = side * 0.35 * Math.sin(yaw),
   dz = side * 0.35 * Math.cos(yaw);
  return [x + dx, z + dz, yaw + (side > 0 ? Math.PI : 0), cafeHeight(z + dz) + 0.48];
 })
);
// Staff start and finish each service round inside the doorway.
const staffPath: Point[] = [
 [-123.13, -148.32],
 [-123.65, -148.33],
 [-123.98, -149.15],
 [-124.55, -149.29]
];
function serve(member: number, time: number, actor: Parameters<typeof cafeStep>[2]) {
 const onDuty = member >= 6 === (Math.floor(time / 300) % 2 === 1);
 const cycle = (time + ((member % 6) - 4) * 24) % 58;
 if (!onDuty || cycle >= 12) return false;
 const step = Math.max(0, Math.min(3, cycle < 4.5 ? cycle / 1.5 : (12 - cycle) / 1.5));
 const leg = Math.min(2, Math.floor(step));
 const t = step - leg;
 const [x, z] = staffPath[leg],
  [u, v] = staffPath[leg + 1];
 actor.point.set(x + (u - x) * t, 0, z + (v - z) * t);
 actor.heading
  .set(u - x, 0, v - z)
  .normalize()
  .multiplyScalar(cycle > 7.5 ? -1 : 1);
 actor.blend = step === 3 ? 1 : 0;
 actor.seat = 0;
 actor.travel = cycle * 0.92;
 actor.pace = 0.92;
 return step > 0.55;
}

const street: Point = [-132.5, -151.6];
const threshold: Point = [-128.85, -150.31];
const north: Point = [-127.9, -152.28];
const middle: Point = [-126.1, -150.05];
const routes: Point[][] = [
 [street, threshold, north, [-125.79, -152.5], [-125.72, -153.34]],
 [street, threshold, north, [-124.81, -152.37], [-124.26, -153.34]],
 [street, threshold, middle, [-125.48, -149.25]],
 [street, threshold, middle, [-125.46, -148.04], [-125.37, -147.65]]
];

const lengths = routes.map(route => {
 let total = 0;
 return route.map(([x, z], i) => {
  if (i) total += Math.hypot(x - route[i - 1][0], z - route[i - 1][1]);
  return total;
 });
});

// Each five-minute boundary starts a staggered handover. At rest the rig
// stays at its table or serving station until the viewer advances Live activity.
export function cafeStep(
 member: number,
 time: number,
 actor: {point: Vector3; heading: Vector3; blend: number; seat: number; travel: number; pace: number}
) {
 const index = member % 6;
 if (index >= spots.length) return serve(member, time, actor);
 const route = routes[index],
  length = lengths[index],
  distance = length[length.length - 1];
 const [x, z, yaw, seat] = spots[index];
 const round = Math.floor(time / 300);
 const phase = (time % 300) - index * 1.65;
 const speed = 1.14;
 const walkTime = distance / speed;
 const travelTime = walkTime + (seat ? 0.85 : 0);
 const arriving = member >= 6 === (round % 2 === 1);
 if (!round && !arriving) return false;

 const elapsed = arriving ? phase - travelTime - 1.8 : phase;
 const stationed = arriving ? round === 0 || elapsed >= travelTime : elapsed < 0;
 if (!stationed && (elapsed < 0 || elapsed >= travelTime)) return false;
 const progress = arriving ? elapsed : travelTime - elapsed;
 const sit = stationed ? 1 : Math.max(0, Math.min(1, (progress - walkTime) / 0.85));
 actor.seat = sit ? seat : 0;
 actor.blend = sit;
 actor.pace = speed;
 if (stationed || sit) {
  const [a, b] = route[route.length - 1];
  actor.point.set(a + (x - a) * sit, 0, b + (z - b) * sit);
  actor.heading.set(Math.sin(yaw), 0, Math.cos(yaw));
 } else {
  const travelled = elapsed * speed;
  const along = Math.max(0, Math.min(distance, progress * speed));
  const next = length.findIndex(end => end > along);
  const i = next < 1 ? route.length - 1 : next;
  const [a, b] = route[i - 1],
   [c, d] = route[i];
  const t = (along - length[i - 1]) / (length[i] - length[i - 1]);
  const lane = arriving ? 0.31 * (1 - along / distance) : 0;
  actor.point.set(a + (c - a) * t, 0, b + (d - b) * t + lane);
  actor.heading
   .set(c - a, 0, d - b)
   .normalize()
   .multiplyScalar(arriving ? 1 : -1);
  actor.travel = travelled;
 }
 return true;
}
