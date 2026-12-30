import * as T from 'three';
import {type Kit, cream, iron} from './shared/kit';
import {passengerLaunch} from './landing';

// Distances along the four mapped axes to their intersections with the quay.
export const quayOffsets = [0.91, 0.38, 10.57, 9.27];

export function portStage(k: Kit, index: number, length: number) {
 const run = 7.4,
  rise = 1.24,
  angle = -Math.atan2(rise, run);
 k.add(new T.BoxGeometry(Math.hypot(run, rise), 0.16, 3.14).rotateZ(angle), [run / 2, 1.24, 0], 0xab9576);
 for (const s of [-1, 1]) {
  const z = s * 1.49;
  for (let j = 0; j <= 8; j++) k.post([(j * run) / 8, 2.44 - (j * rise) / 8, z], 0.045, 0.045, 1.02, iron, 6);
  for (const h of [-0.095, 0.14, 0.57, 1])
   k.bar([0, 1.94 + h, z], [run, 0.7 + h, z], h < 0 ? 0.102 : 0.043, h === 1 ? cream : iron, 6);
  // Capped guide piles and rubbing strakes extend below the waterline.
  for (const x of [run, length - 2.1]) {
   k.post([x, 0.61, z], 0.187, 0.187, 2.32, iron, 8);
   k.post([x, 1.81, z], 0.2, 0.16, 0.18, cream, 8);
   k.post([x, 1.53, z], 0.19, 0.19, 0.19, 0xc34728, 8);
  }
  for (let x = 4; x < length; x += 4.5) k.box([x, 0.32, s * 1.82], [0.26, 0.79, 0.15], 0x242f30);
 }
 // Blue berth boards with one tally per pier.
 k.post([0.66, 3.09, -1.49], 0.065, 0.065, 2.65, iron, 7);
 k.box([0.66, 4, -1.49], [0.14, 0.87, 1.19], 0x155277);
 for (let j = 0; j <= index; j++) k.box([0.66, 4, -1.49 + (j - index / 2) * 0.22], [0.16, 0.52, 0.115], cream);
 k.fine(local => {
  // Third pier waiting area. Estimated runs between the piles, well
  // inland of the steamer gangway at 33 m and outside the cleats.
  if (index === 2)
   for (const z of [-1.68, 1.68])
    for (const start of [11, 18]) {
     const grey = 0x879498;
     for (const y of [0.77, 1.76]) local.box([start + 2, y, z], [4.05, 0.064, 0.065], grey);
     for (let j = 0; j <= 20; j++) local.box([start + j / 5, 1.22, z], [0.045, 1.06, 0.045], grey);
    }
  for (let j = 0; j < 29; j++) {
   const t = (j + 0.5) / 29;
   local.add(new T.BoxGeometry(0.051, 0.021, 2.87).rotateZ(angle), [run * t, 1.95 - rise * t, 0], cream);
  }
 });
 if (index === 2)
  for (const s of [-1, 1]) {
   const x = 24 + s * 14;
   k.box([x, 0.73, -1.51], [0.51, 0.06, 0.44], iron);
   k.post([x, 0.86, -1.51], 0.14, 0.14, 0.28, iron, 8);
   k.post([x, 1.02, -1.51], 0.2, 0.19, 0.07, 0xe5b34f, 8);
  }
 if (index === 1 || index === 3) passengerLaunch(k, length);
}
