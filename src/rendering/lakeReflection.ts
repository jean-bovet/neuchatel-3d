import * as THREE from 'three';
import type {createWater} from './water';

export function lakeReflection(
 water: ReturnType<typeof createWater>,
 camera: THREE.PerspectiveCamera,
 lowDetail: () => boolean
) {
 // The reflection includes its own world-to-texture projection. Reuse both
 // together for nearby poses, then refresh immediately on the settled frame.
 const reflection = {
  due: true,
  last: -Infinity,
  // The view angle of the last reflection. A resized reflection target is
  // empty: zero the angle to redraw it.
  fov: 0,
  // Whether the view moves. A moving reflection leaves out small details:
  moving: false,
  extras: [] as THREE.Object3D[],
  places: [] as {group: THREE.Object3D; target: THREE.Vector3}[],
  paving: [] as THREE.Material[],
  // Whether the view travelled or turned further than this since then.
  movedFar: (reach: number, turn: number) =>
   camera.position.distanceToSquared(mirrorEye) > reach ** 2 ||
   Math.abs(mirrorRotation.dot(camera.quaternion)) < turn ||
   Math.abs(reflection.fov - camera.fov) > 1
 };
 const mirrorEye = new THREE.Vector3(),
  mirrorRotation = new THREE.Quaternion();
 const restoreMirror: THREE.Object3D[] = [];
 const mirror = water.onBeforeRender;
 water.onBeforeRender = function (...args) {
  if (!reflection.due) return;
  const omitPaving = lowDetail() && !reflection.moving;
  if (omitPaving) for (const m of reflection.paving) m.visible = false;
  if (reflection.moving) {
   for (const o of reflection.extras)
    if (o.visible) {
     restoreMirror.push(o);
     o.visible = false;
    }
   const reach = ((350 * 0.445) / Math.tan((camera.fov * Math.PI) / 360)) ** 2;
   for (const {group, target} of reflection.places)
    if (group.visible && camera.position.distanceToSquared(target) > reach) {
     restoreMirror.push(group);
     group.visible = false;
    }
  }
  try {
   mirror.apply(this, args);
  } finally {
   if (omitPaving) for (const m of reflection.paving) m.visible = true;
   for (const o of restoreMirror) o.visible = true;
   restoreMirror.length = 0;
  }
  reflection.last = performance.now();
  mirrorEye.copy(camera.position);
  mirrorRotation.copy(camera.quaternion);
  reflection.fov = camera.fov;
 };
 return reflection;
}
