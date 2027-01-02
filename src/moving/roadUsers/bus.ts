import type {Edge, Point} from '../network/index.ts';
import type {Fleet} from './path.ts';

type Axle = Point & {edge: Edge};
export type BusPose = Point & {yaw: number; layer: number; halfWidth: number};
export type Bus = BusPose & {ahead: BusPose[]};
type User = Point & {edge: Edge; yaw: number; mode: Fleet};

// Use the actual rendered midpoint of the two axles. The lane point can
// be well outside their chord on a tight bend.
export function busPose(rear: Axle, front: Axle, layer: number, doors = 0): BusPose {
 return {
  x: (rear.x + front.x) * 0.5,
  z: (rear.z + front.z) * 0.5,
  yaw: -Math.atan2(front.z - rear.z, front.x - rear.x),
  layer,
  halfWidth: doors > 0 ? 1.62 : 1.4
 };
}

// Half the length and width of a car and of a cyclist, in metres.
export const footprint = {
 car: {length: 2.18, width: 1.02},
 bicycle: {length: 0.92, width: 0.34}
} as const;

// Body and lamps fit inside 11.2 by 2.8 metres. Open doors need extra room.
// Return the signed separation on the most widely separated axis.
// Positive means clear. Negative means all four projections intersect.
export function busGap(a: User, bus: BusPose) {
 if (a.edge.layer !== bus.layer) return Infinity;
 const x = bus.x - a.x,
  z = bus.z - a.z;
 const u = Math.cos(a.yaw),
  v = -Math.sin(a.yaw),
  bx = Math.cos(bus.yaw),
  bz = -Math.sin(bus.yaw);
 const c = Math.abs(u * bx + v * bz),
  s = Math.abs(u * bz - v * bx);
 const {length, width} = footprint[a.mode];
 return Math.max(
  Math.abs(x * u + z * v) - length - 5.6 * c - bus.halfWidth * s,
  Math.abs(z * u - x * v) - width - 5.6 * s - bus.halfWidth * c,
  Math.abs(x * bx + z * bz) - 5.6 - length * c - width * s,
  Math.abs(z * bx - x * bz) - bus.halfWidth - length * s - width * c
 );
}

export function touchesBus(a: User, buses: readonly Bus[], margin = 0) {
 return buses.some(bus => {
  const dx = a.x - bus.x,
   dz = a.z - bus.z;
  return dx * dx + dz * dz < (9 + margin * 2) ** 2 && busGap(a, bus) <= margin;
 });
}
