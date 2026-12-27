import type {CameraGround} from '../ground/cameraGround';
import {roadOffsets} from '../ground/terrain';
import {breguet, desor, hopitalAxis, puryLane} from './centralRoads';
import {crossingRamp} from './crossings';
import type {XY} from '../places/shared/kit';
import type {Pavements} from './pavements';

// Raise only the inner edge of existing paved aprons. The custom asphalt
// has a different clearance from the network, so follow its own section.
export function centreKerbs(paving: Pavements, ground: CameraGround) {
 function edges(axis: XY[], half: number, lift: number, open: (side: number, d: number, total: number) => boolean) {
  const offset = roadOffsets(axis, half);
  const distances = [0];
  for (let i = 1; i < axis.length; i++) {
   const [x, z] = axis[i - 1];
   distances.push(distances[i - 1] + Math.hypot(axis[i][0] - x, axis[i][1] - z));
  }
  for (const side of [-1, 1]) {
   paving.breakPath();
   for (let i = 1; i < axis.length; i++) {
    const span = distances[i] - distances[i - 1],
     steps = Math.ceil(span / 0.85);
    for (let j = i === 1 ? 0 : 1; j <= steps; j++) {
     const t = j / steps,
      d = distances[i - 1] + span * t;
     if (open(side, d, distances.at(-1)!)) {
      paving.breakPath();
      continue;
     }
     const mix = (a: number[][], k: number) => a[i - 1][k] * (1 - t) + a[i][k] * t;
     const nx = side * mix(offset, 0),
      nz = side * mix(offset, 1);
     const x = mix(axis, 0) + nx,
      z = mix(axis, 1) + nz;
     const scale = 1.12 / Math.hypot(nx, nz),
      dx = scale * nx,
      dz = scale * nz;
     const y = ground.height(x, z);
     // The Hôpital access lanes meet the road 1 cm below its edge.
     // Infer a short dropped kerb on either side of each existing opening.
     const remaining = distances.at(-1)! - d;
     const clearance = side > 0 ? Math.min(d - 3, Math.abs(remaining - 23) - 3.5) : Math.abs(remaining - 11.5) - 3;
     const ramp = axis === hopitalAxis ? Math.max(0, (clearance - 0.85) / 1.4) : 1;
     const rise = 0.018 + 0.102 * Math.min(ramp, crossingRamp(x, z));
     // Breguet continues into the eastern district. Keep its existing finish.
     const along = axis === breguet ? d : -1024 - d;
     paving.add(x, y + lift, z, along, dx, dz, rise, ground.height(x + dx, z + dz) - y - 0.18);
    }
   }
  }
 }
 // Desor meets both arms of Breguet. Stop short of the other end junctions.
 edges(desor, 3.645, 0.329, (_, d, l) => d < 6 || d > l - 6 || Math.abs(d - 65) < 4.3);
 edges(breguet, 3.645, 0.329, (_, d, l) => d < 4.5 || d > l - 6);
 // Ruelle du Port and the opposite driveway enter on different sides.
 edges(hopitalAxis, 2.66, 0.32, (s, d, l) =>
  s > 0 ? d < 3 || Math.abs(l - d - 23) < 3.5 : Math.abs(l - d - 11.5) < 3
 );
 // Only the reach between the two boarding platforms is clear.
 edges(puryLane, 4.5, 0.29, (_, d) => d < 9 || d > 45);
}
