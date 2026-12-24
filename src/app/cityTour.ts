import * as THREE from 'three';
import {views} from './views';

// The automatic tour: a two-minute loop over the lake and the old town.
export function cityTour(camera: THREE.PerspectiveCamera, target: THREE.Vector3) {
 let tourPath: THREE.CatmullRomCurve3 | undefined,
  tourTarget: THREE.CatmullRomCurve3 | undefined,
  tourStart = 0;
 return {
  start() {
   // Keep the tour offshore as it turns toward the panorama.
   const offshore = {position: [950, 150, 460], target: [300, 15, -40]};
   const stops = [views.lake, views.roofs, offshore, views.panorama];
   // Start at the current stop without adding a zero-length leg to the loop.
   const start = stops.findIndex(p => camera.position.distanceTo(new THREE.Vector3().fromArray(p.position)) < 1);
   const poses = start < 0 ? stops : [...stops.slice(start + 1), ...stops.slice(0, start)];
   tourPath = new THREE.CatmullRomCurve3(
    [camera.position.clone(), ...poses.map(p => new THREE.Vector3().fromArray(p.position))],
    true
   );
   tourTarget = new THREE.CatmullRomCurve3(
    [target.clone(), ...poses.map(p => new THREE.Vector3().fromArray(p.target))],
    true
   );
   tourStart = performance.now();
  },
  pose(now: number) {
   if (!tourPath || !tourTarget) return;
   // Travel at constant speed and aim at the matching point of the same leg.
   const u = (Math.max(0, now - tourStart) / 120000) % 1;
   const t = tourPath.getUtoTmapping(u, u * tourPath.getLength());
   tourPath.getPoint(t, camera.position);
   tourTarget.getPoint(t, target);
   camera.lookAt(target);
  }
 };
}
