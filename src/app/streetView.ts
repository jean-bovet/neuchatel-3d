import type {Geography} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';
import {inModel} from './location';

export type Aim = {heading: number; pitch: number};
type Reading = Pick<DeviceOrientationEvent, 'alpha' | 'beta' | 'gamma' | 'absolute'> & {
 webkitCompassHeading?: number;
 webkitCompassAccuracy?: number;
};
const rad = Math.PI / 180;

// Project the back of the phone (-Z) onto east and north. Rotating the
// screen between portrait and landscape leaves that axis unchanged.
export function direction(event: Reading): Aim | undefined {
 const {alpha, beta, gamma, webkitCompassHeading: compass, webkitCompassAccuracy: error} = event;
 if (beta == null || gamma == null || !Number.isFinite(beta + gamma)) return;
 const b = beta * rad,
  g = gamma * rad;
 const east = -Math.sin(g),
  north = Math.sin(b) * Math.cos(g);
 const horizontal = Math.hypot(east, north);
 if (horizontal < 0.05) return;
 const pitch = Math.max(-75 * rad, Math.min(85 * rad, Math.atan2(-Math.cos(b) * Math.cos(g), horizontal)));
 if (compass != null) {
  if (!Number.isFinite(compass) || compass < 0 || compass > 360 || (error != null && (error < 0 || error > 45))) return;
  return {heading: compass * rad, pitch};
 }
 if (event.absolute && alpha != null && Number.isFinite(alpha))
  return {heading: Math.atan2(east, north) - alpha * rad, pitch};
}

// Take the shorter turn across north. Ignore tiny changes so a phone at
// rest lets the renderer sleep.
export function aligned(current: Aim, target: Aim) {
 const delta = target.heading - current.heading;
 return Math.hypot(Math.atan2(Math.sin(delta), Math.cos(delta)), target.pitch - current.pitch) < 0.25 * rad;
}
export function follow(current: Aim, target: Aim, dt: number) {
 if (aligned(current, target)) return false;
 const delta = target.heading - current.heading;
 const turn = Math.atan2(Math.sin(delta), Math.cos(delta)),
  tilt = target.pitch - current.pitch;
 const weight = 1 - Math.exp(-dt / 0.11);
 current.heading += turn * weight;
 current.pitch += tilt * weight;
 return true;
}

export const preciseEnough = (accuracy: number) => accuracy >= 0 && accuracy <= 25;

export type Spot = {x: number; z: number};
export const pury = {x: 47, z: 56};
export function readSpot(hash: string): Spot | undefined {
 if (hash === '#pury360') return pury;
 const match = /^#look\/(-?\d{1,4}(?:\.\d{1,4})?),(-?\d{1,4}(?:\.\d{1,4})?)$/.exec(hash);
 if (!match) return;
 const x = Number(match[1]),
  z = Number(match[2]);
 if (inModel(x, z)) return {x, z};
}
export function spotHash({x, z}: Spot) {
 return Math.hypot(x - pury.x, z - pury.z) < 0.2 ? '#pury360' : '#look/' + x.toFixed(4) + ',' + z.toFixed(4);
}

// A chosen map centre can search up to 100 m. Keep GPS within the fix's
// uncertainty (with a few metres for narrow streets).
// Search mapped ways, never an arbitrary patch of roof-free terrain.
// walkTracker.ts follows a walk on the same ways: keep the two alike.
export function streetPoint(
 x: number,
 z: number,
 accuracy: number | undefined,
 roads: Geography['roads'],
 ground: CameraGround
) {
 if (!ground.roofs || !inModel(x, z) || (accuracy !== undefined && !preciseEnough(accuracy))) return;
 let best = Math.max(6, accuracy ?? 100) ** 2;
 let point: {x: number; y: number; z: number} | undefined;
 for (const {points, kind, tunnel, bridge} of roads) {
  if (tunnel || bridge || /^(motorway|construction|platform|bus_stop)/.test(kind)) continue;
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
    distance = (x - e) ** 2 + (z - s) ** 2;
   if (distance > best || !inModel(e, s)) continue;
   const y = ground.height(e, s);
   if (y <= 0.1 || ground.roofs.floor(e, s) !== -Infinity) continue;
   point = {x: e, y: y + 1.6, z: s};
   best = distance;
  }
 }
 return point;
}
