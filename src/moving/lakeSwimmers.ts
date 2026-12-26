import * as T from 'three';
import type {person} from './residents';

type Actor = ReturnType<typeof person>;
const pi = Math.PI,
 ease = T.MathUtils.smoothstep;
const water = 0.05,
 deck = 0.84;
// Centre lines from the four timber platforms in places/galets.ts.
const platforms = [
 [805.9, -91.2, 820.6, -76],
 [823.4, -110.5, 839.8, -93],
 [847.7, -129.4, 863.8, -112.9],
 [869.3, -146, 885.8, -128.6]
];

// The pivot is the pelvis, so a pitched swimmer rotates about the waterline.
export function swimPath(i: number, time: number) {
 const [a, b, x, z] = platforms[i % 4],
  theta = Math.atan2(x - a, z - b);
 const t = (time + i * 7.2) % 32;
 let yaw = theta,
  pitch = 0,
  h = 0,
  forward = 0,
  side = 1.14,
  stroke = 0,
  reach = 0,
  crouch = 0,
  climb = 0;
 if (i < 4) {
  const age = t - 2;
  // Crouch, spring, rotate, enter hands first, glide and surface.
  const jump = Math.max(0, age);
  crouch = ease(t, 0.55, 1.55) - ease(t, 1.55, 2.06);
  reach = ease(t, 1.35, 2.27) - ease(t, 3.09, 4.12);
  pitch = 2.05 * ease(t, 1.84, 2.89) - 0.75 * ease(t, 2.95, 4.34);
  forward = -0.29 + 3.2 * Math.min(jump, 1.12) + 1.05 * Math.max(0, Math.min(t, 13) - 3.12);
  const air = Math.min(jump, 0.96);
  h = T.MathUtils.lerp(deck + 0.89 + air * (2.22 - 4.905 * air), water - 0.185, ease(t, 2.85, 4.24));
  stroke = ease(t, 3.45, 4.5) - ease(t, 25.1, 26.3);
  if (t >= 13) {
   // Round the far end of the lap and line up with the ladder.
   const angle = pi * ease(t, 13, 15.7);
   forward += 1.15 * Math.sin(angle) - 12.86 * Math.min(1, Math.max(0, (t - 15.7) / 10.6));
   side = 1.14 - 1.15 * (1 - Math.cos(angle)) + 1.16 * ease(t, 18, 25);
   yaw -= angle;
   pitch *= 1 - ease(t, 24, 26.1);
   h += 0.43 * ease(t, 24.35, 26.3);
  }
  if (t >= 26.3) {
   const walk = ease(t, 28.52, 30.18);
   forward = 0.804 - walk * 1.59 + 0.496 * ease(t, 31.25, 32);
   side = 1.14 * ease(t, 29.9, 31.35);
   climb = ease(t, 26.3, 26.75) - ease(t, 28.55, 29.55);
   h = T.MathUtils.lerp(water + 0.245, deck + 0.89, ease(t, 26.3, 28.96));
   yaw += pi * ease(t, 29.72, 31.62);
  }
 } else {
  // Parallel closed lanes beyond the diving area.
  const lane = i - 4,
   angle = time * 0.076 + lane * 1.17;
  const along = (lane % 3) * 26 + 11 + 11 * Math.sin(angle);
  const offshore = 19 + Math.floor(lane / 3) * 7 + 2.45 * Math.cos(angle);
  return {
   x: 820.6 + 0.8 * along + 0.6 * offshore,
   z: -76 - 0.6 * along + 0.8 * offshore,
   yaw: Math.atan2(8.8 * Math.cos(angle) - 1.47 * Math.sin(angle), -6.6 * Math.cos(angle) - 1.96 * Math.sin(angle)),
   h: water - 0.175,
   pitch: 1.31,
   stroke: 1,
   reach,
   crouch,
   climb,
   t
  };
 }
 return {
  x: x + Math.sin(theta) * forward + Math.cos(theta) * side,
  z: z + Math.cos(theta) * forward - Math.sin(theta) * side,
  yaw,
  h,
  pitch,
  stroke,
  reach,
  crouch,
  climb,
  t
 };
}

export function bathing(group: T.Group, make: (i: number) => Actor) {
 const ring = new T.RingGeometry(0.948, 1, 48, 1, 0.25, 5.78).rotateX(-pi / 2);
 const drops = new T.InstancedMesh(
  new T.IcosahedronGeometry(1),
  new T.MeshBasicMaterial({
   color: 0xe3f7ff,
   transparent: true,
   opacity: 0.62,
   depthWrite: false
  }),
  48
 );
 const spray = new T.Object3D();
 drops.frustumCulled = false;
 drops.count = 0;
 group.add(drops);
 const active = Array.from({length: 10}, (_, i) => {
  const actor = make(i);
  actor.mesh.name = i < 4 ? 'Jeunes-Rives diver ' + i : 'Jeunes-Rives swimmer ' + i;
  const ripple = new T.Mesh(
   ring,
   new T.MeshBasicMaterial({color: 0xe7fafa, transparent: true, opacity: 0.38, depthWrite: false})
  );
  group.add(actor.mesh, ripple);
  return {actor, ripple};
 });
 const offset = new T.Vector3();
 return (time: number, eye: T.Vector3) => {
  drops.count = 0;
  for (const [i, {actor, ripple}] of active.entries()) {
   const {x, z, h, pitch, yaw, stroke, reach, crouch, climb, t} = swimPath(i, time);
   const {mesh, joints: b} = actor;
   const d = (x - eye.x) ** 2 + (z - eye.z) ** 2 + (h - eye.y) ** 2;
   mesh.visible = d < 120 ** 2;
   ripple.visible = false;
   if (!mesh.visible) continue;
   mesh.geometry = actor.variants[d < 22 ** 2 ? 0 : d < 52 ** 2 ? 1 : 2];
   const phase = time * (3.5 + i * 0.106) + i;
   const lap = stroke * Math.sin(phase);
   const breast = i % 2 === 0;
   const step = i < 4 && t > 28.6 ? Math.sin((t - 28.6) * 7) * Math.sin((pi * (t - 28.6)) / 3.4) : 0;
   b[0].rotation.set(0.46 * crouch, 0, breast ? 0 : 0.25 * lap);
   b[1].rotation.set(-0.62 * stroke - 0.22 * crouch, 0, breast ? 0 : 0.59 * lap);
   for (const s of [0, 1]) {
    const j = 2 + 5 * s,
     sign = s ? -1 : 1;
    const pull = breast ? 0.5 + 0.5 * Math.sin(phase) : 0.5 + 0.5 * sign * Math.sin(phase);
    const kick = breast ? Math.max(0, Math.sin(phase - 0.92)) : sign * Math.sin(phase * 2);
    const lift = climb * (0.5 + 0.5 * Math.sin(phase) * sign);
    b[j].rotation.set(
     -0.97 * crouch - 0.68 * lift + 0.29 * step * sign - 0.23 * kick * stroke,
     0,
     sign * 0.24 * stroke * (breast ? kick : 0)
    );
    b[j + 1].rotation.x = 1.04 * crouch + 0.79 * lift + stroke * (breast ? 0.89 : 0.27) * Math.max(kick, 0);
    b[j + 2].rotation.x = -0.53 * crouch + 0.45 * stroke;
    const swing = breast ? -2.91 + pull * 2.39 : -pi + sign * 1.55 * Math.sin(phase) + 1.55;
    b[j + 3].rotation.set(
     -3.02 * reach + swing * stroke + 0.49 * crouch - (0.88 + lift) * climb - 0.29 * step * sign,
     0,
     sign * (0.12 + stroke * (breast ? 0.91 * pull : 0.67 * Math.max(0, sign * Math.cos(phase))))
    );
    b[j + 4].rotation.x = -0.09 - 0.84 * pull * stroke - 0.39 * climb;
   }
   actor.updatePose();
   mesh.rotation.set(pitch, yaw, 0, 'YXZ');
   const hip = actor.model.pivots[0];
   offset.copy(hip).multiply(mesh.scale).applyQuaternion(mesh.quaternion);
   const stand = i < 4 && (t < 2 || t > 28.96);
   const level = stand ? deck + hip.y * mesh.scale.y - 0.113 * crouch + 0.01 : h;
   mesh.position.set(x, level + stroke * (0.036 * Math.sin(phase * 2) + 0.025), z).sub(offset);
   const entry = i < 4 && t > 2.65 && t < 4.25;
   if (entry && d < 55 ** 2) {
    // Two staggered fans of droplets at the fixed entry point.
    const hit = swimPath(i, time - t + 2.79);
    for (let j = 0; j < 48; j++) {
     const age = t - 2.75 - (j % 8) * 0.035;
     const y = age * (1.47 + (j % 7) * 0.29 - 4.905 * age);
     if (age < 0 || y < 0) continue;
     const r = 0.09 + age * (0.46 + (j % 5) * 0.3),
      angle = j * 2.4;
     spray.position.set(hit.x + r * Math.cos(angle), water + y, hit.z + r * Math.sin(angle));
     spray.scale.set(0.019, 0.027 + (j % 4) * 0.016, 0.019);
     spray.rotation.set(0.45 * Math.sin(angle), 0, -0.45 * Math.cos(angle));
     spray.updateMatrix();
     drops.setMatrixAt(drops.count++, spray.matrix);
    }
   }
   if (stroke > 0.1 || entry || climb > 0.01) {
    const pulse = entry ? (t - 2.65) / 1.6 : (time * 1.18 + i * 0.31) % 1;
    const source = entry ? swimPath(i, time - t + 2.79) : swimPath(i, time - 0.53 * pulse);
    ripple.visible = true;
    ripple.position.set(source.x, water + 0.022, source.z);
    ripple.rotation.y = yaw;
    ripple.scale.setScalar((0.27 + 0.66 * pulse) * (entry ? 1.85 : 1));
    ripple.scale.z *= entry ? 1 : 1.55;
    ripple.material.opacity = (entry ? 0.42 : 0.21) * Math.sin(pi * pulse);
   }
  }
  drops.visible = drops.count > 0;
  if (drops.visible) drops.instanceMatrix.needsUpdate = true;
 };
}
