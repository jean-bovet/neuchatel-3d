import * as T from 'three';
import {Kit, cream, iron, stone} from './shared/kit';
import {clockHands} from './poste';

// Centre of the short west wall, facing down the approach ramp.
const west = new T.Vector3(531.32, 0, -671.42),
 yaw = Math.atan2(-22, 10.9);
export function westHands() {
 const clock = clockHands();
 clock.dial.rotation.y = yaw;
 clock.dial.scale.setScalar(1.23);
 clock.dial.position.set(0, 62.47, 0.21).applyQuaternion(clock.dial.quaternion).add(west);
 return clock;
}

export function westClock(k: Kit) {
 k.at(west.toArray(), yaw, () => {
  // The freestanding forecourt roof is a single surveyed plane.
  k.box([3.72, 56.2, 18.83], [34.46, 0.26, 7.88], 0xb9a487);
  for (let i = 0; i < 7; i++) {
   const x = -11.58 + i * 5.1;
   k.box([x, 56, 18.83], [0.18, 0.22, 7.84], iron);
   for (const z of [16.2, 22]) {
    k.post([x, 52.9, z], 0.113, 0.113, 6.32, iron, 8);
    k.box([x, 55.84, z], [0.4, 0.12, 0.46], iron);
   }
  }
  for (const s of [-1, 1]) {
   k.box([s * 3.5, 62, 0.13], [5, 1.12, 0.84], stone);
   k.box([s * 3.5, 62.61, 0.18], [5, 0.16, 1], cream);
   k.post([s * 5.76, 63, 0.18], 0.17, 0.09, 0.76, iron);
  }
  const disk = (radius: number, z: number, color: number) => {
   k.add(new T.CylinderGeometry(radius, radius, 0.28, 48).rotateX(Math.PI / 2), [0, 62.47, z], color);
  };
  disk(1.91, 0.48, stone);
  disk(1.68, 0.72, iron);
  disk(1.55, 0.94, 0xe3c58c);
  for (let i = 0; i < 12; i++) {
   const a = (i * Math.PI) / 6,
    x = Math.sin(a),
    y = Math.cos(a);
   k.bar([1.08 * x, 62.47 + 1.08 * y, 1.11], [1.44 * x, 62.47 + 1.44 * y, 1.11], 0.062, iron, 6);
  }
  k.post([0, 66, 0.41], 0.059, 0.035, 4.4, iron);
 });
}

export function hall(k: Kit, m: number) {
 const bronze = 0x756352,
  ink = 0x23364b;
 // Deep jambs, transoms and glazed twin doors below the cantilever.
 k.box([m, 52.6, 0.39], [21.5, 4.76, 0.6], bronze);
 for (let j = -2; j <= 2; j++) {
  const x = m + 4.23 * j;
  k.box([x, 52.6, 0.72], [3.98, 4.32, 0.1], ink);
  for (let i = -1; i <= 1; i++) {
   const u = x + i * 1.27;
   k.box([u, 53.97, 0.8], [1.21, 0.97, 0.09], 0x263944, 'glass');
   k.box([u, 51.86, 0.81], [1.21, 2.75, 0.12], 0x31404b, 'glass');
   if (Math.abs(j) < 2) k.box([u, 52.83, 0.9], [0.84, 0.06, 0.04], 0x9c372e);
   for (const y of [50.59, 51.56, 53.22]) k.box([u, y, 0.92], [1.26, 0.092, 0.09], cream);
   if (Math.abs(j) < 2) k.box([u + 0.49, 51.66, 1], [0.048, 0.64, 0.12], bronze);
  }
  for (const s of [-1, 1]) k.box([x + s * 2.05, 52.52, 0.8], [0.19, 4.59, 0.64], stone);
  k.box([x, 53.38, 0.93], [3.88, 0.23, 0.24], bronze);
  if (Math.abs(j) < 2) {
   k.box([x, 53.38, 1.06], [1.13, 0.16, 0.06], ink);
   k.box([x, 53.38, 1.1], [0.67, 0.045, 0.04], cream, 'lamp');
  }
 }
 for (let i = -6; i <= 6; i++) {
  const x = m + i * 1.91;
  k.box([x, 54.6, 2.52], [0.19, 0.38, 3.8], cream);
  k.box([x, 54.39, 2.52], [0.24, 0.065, 3.8], 0xf1e7d6);
  k.post([x, 54.61, 3.93], 0.08, 0.08, 0.27, iron);
 }
 // Ticket machine and timetable beneath the cantilever.
 for (const s of [-1, 1]) {
  const x = m + s * 5.12;
  k.box([x, 51.64, 2.95], [0.77, 2.77, 0.48], iron);
  k.box([x, 51.88, 3.21], [0.68, 1.77, 0.06], s < 0 ? 0x255d97 : 0xf3cd52);
  k.box([x, 52, 3.26], [0.46, 0.38, 0.05], ink);
 }
}

// South-facing retail units. Door positions follow the CFF ground plan.
export function shop(k: Kit, x: number, j: number) {
 const door = [2, 5, 7, 10, 11].includes(j),
  sill = door ? 50.16 : 51;
 const bronze = 0x655749;
 k.box([x, 52.6, 0.33], [2.68, 4.48, 0.39], 0xaa916f);
 k.box([x, (54.53 + sill) / 2, 0.57], [2.34, 54.53 - sill, 0.14], 0x223440, j % 3 === 1 ? 'pane' : 'glass');
 for (const dx of [-1.15, 0, 1.15]) k.box([x + dx, (54.53 + sill) / 2, 0.69], [0.08, 54.53 - sill, 0.12], bronze);
 for (const y of [sill, 53.14, 54.49]) k.box([x, y, 0.7], [2.39, 0.1, 0.14], bronze);
 // Short separate fascias distinguish the units without naming current tenants.
 if (j >= 2 && j <= 11) {
  const fascia = j < 5 ? 0x775447 : j < 8 ? 0x564940 : 0x384840;
  k.box([x, 53.35, 0.83], [2.48, 0.35, 0.34], fascia);
  k.fine(detail => {
   detail.box([x, 53.32, 1.01], [1.24, 0.055, 0.04], 0xf3d89f, 'lamp');
   if (!door) {
    for (const s of [-1, 1]) {
     detail.box([x + s * 0.57, 51.9, 0.72], [0.68, 0.99, 0.05], s < 0 ? 0xbc8853 : 0xa15f42);
     detail.box([x + s * 0.57, 52.19, 0.76], [0.48, 0.09, 0.05], cream);
    }
   }
  });
 }
 if (door) {
  for (const s of [-1, 1]) k.box([x + 0.16 * s, 51.6, 0.81], [0.052, 0.64, 0.09], cream);
 } else {
  k.box([x, 51, 0.71], [2.56, 0.16, 0.38], stone);
  k.box([x, 54.04, 0.82], [2.3, 0.79, 0.13], 0xb7a285);
 }
}

// Parvis Est. The lockers stand against the return wall, left of the doors.
export function eastReturn(k: Kit) {
 for (let j = 0; j < 4; j++) {
  const x = 1.95 + j * 3.54;
  k.box([x, 52.92, 0.32], [2.6, 4.12, 0.31], 0xab9170);
  k.box([x, 52.92, 0.53], [2.2, 3.78, 0.18], j ? 0x344654 : 0xcb693a);
  for (const y of [51.03, 52.77, 54.16, 54.81]) k.box([x, y, 0.66], [2.26, 0.074, 0.09], cream);
  if (j) k.box([x, 53.5, 0.68], [2.16, 1.22, 0.06], 0x706965);
 }
 k.box([10.92, 51.46, 1.32], [5.5, 2.32, 1.12], iron);
 k.fine(detail => {
  for (let i = 0; i < 11; i++)
   for (let j = 0; j < 5; j++)
    detail.box([8.42 + i * 0.5, 50.62 + j * 0.435, 1.91], [0.48, 0.414, 0.09], i === 5 ? iron : 0xeab718);
  for (const [i, color] of [0x267f81, 0xbd3841, 0xeeeaea, 0xcb6629, 0xc18a24, 0x434f61].entries()) {
   detail.box([0.46, 55.19 + i * 0.48, 0.58], [0.9, 0.24, 0.08], color);
  }
 });
}
