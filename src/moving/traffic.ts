import * as T from 'three';
import {Kit} from '../places/shared/kit';
import {motorcar, bindCarWheels} from './motorcar';
import {cityBus} from './cityBus';
import {sampleHeight, type Geography} from '../data/geography';

// Cross the roundabout on the right of the island in each direction.
export function traffic(parent: T.Group, g: Geography, night: {value: number}) {
 const road = (u: number, sign: number, stopping = false, out = new T.Vector3()) => {
  const v =
   2.15 +
   7.65 * Math.exp(-0.004 * u * u) +
   (stopping ? 3.68 * (1 - T.MathUtils.smoothstep(Math.abs(u + 106.3), 7, 28)) : 0);
  const x = 608.3 + sign * (u * 0.839 + v * 0.544),
   z = -310.1 + sign * (v * 0.839 - u * 0.544);
  return out.set(x, sampleHeight(g, x, z, true) + 0.33, z);
 };
 const bus = cityBus(g, night, 'Université');
 parent.add(bus.body);
 const local = cityBus(g, night, 'Place Pury', true);
 local.body.name = 'University bus';
 parent.add(local.body);
 function track(stopping: boolean, wheelbase = 6, d = stopping ? -1 : 1) {
  const distances = [0],
   angles: number[] = [];
  const centre = (u: number) => {
   if (wheelbase !== 6) return road(u, d);
   return road(u - 3, d, stopping).lerp(road(u + 3, d, stopping), 0.5);
  };
  let previous = centre(-132.5),
   current = centre(-132);
  for (let i = 0; i <= 528; i++) {
   const next = centre((i + 1) * 0.5 - 132);
   const distance = current.distanceTo(next);
   distances.push(distances[i] + distance);
   const a = current.clone().sub(previous),
    b = next.clone().sub(current);
   const angle = Math.atan2(a.z * b.x - a.x * b.z, a.x * b.x + a.z * b.z);
   angles.push(Math.atan((wheelbase * angle) / distance));
   previous = current;
   current = next;
  }
  return {distances, angles};
 }
 const outbound = track(false),
  inbound = track(true);
 const east = track(false, 2.68),
  west = track(false, 2.68, -1);
 const rolls = [bus.roll];
 const fleet = [
  bus.body,
  ...[0x366d88, 0x934329, 0xdcdedc, 0x344052, null, 0xebe5de, 0x48434c].map((paint, index) => {
   if (paint === null) {
    rolls.push(local.roll);
    return local.body;
   }
   const k = new Kit(g);
   const ranges = motorcar(k, paint, index % 3);
   const body = k.build('Auto', night);
   rolls.push(bindCarWheels(body, ranges));
   body.traverse(o => (o.castShadow = false));
   parent.add(body);
   return body;
  })
 ];
 const rear = new T.Vector3(),
  front = new T.Vector3();
 return (time: number) => {
  fleet.forEach((object, i) => {
   if (!object.visible || object.userData.paused) return;
   const stopping = object === local.body,
    d = i % 2 ? -1 : 1;
   let u = T.MathUtils.euclideanModulo(99 + i * 33 + time * 6.4, 264) - 132;
   if (stopping) {
    // Same period as the cars, with six seconds at the platform and
    // four seconds of acceleration or braking at either end of the dwell.
    const t = T.MathUtils.euclideanModulo(time - 4 + 20.625, 41.25) - 20.625;
    const elapsed = Math.max(0, Math.abs(t) - 3),
     speed = 264 / 31.25;
    const distance = speed * (elapsed < 4 ? (elapsed * elapsed) / 8 : elapsed - 2);
    u = T.MathUtils.euclideanModulo(25.7 + Math.sign(t) * distance, 264) - 132;
    local.open(1 - T.MathUtils.smoothstep(Math.abs(t), 1.55, 2.68));
   }
   const r = i === 0 || stopping ? 3 : 1,
    a = road(u - r, d, stopping, rear),
    b = road(u + r, d, stopping, front);
   const t = (u + 132) * 2,
    j = Math.floor(t);
   const {distances, angles} = stopping ? inbound : i === 0 ? outbound : d === 1 ? east : west;
   rolls[i](T.MathUtils.lerp(distances[j], distances[j + 1], t - j), T.MathUtils.lerp(angles[j], angles[j + 1], t - j));
   if (i === 0 || stopping) object.position.lerpVectors(a, b, 0.5);
   else road(u, d, false, object.position);
   const delta = b.sub(a);
   object.rotation.set(0, Math.atan2(-delta.z, delta.x), Math.atan2(delta.y, Math.hypot(delta.x, delta.z)), 'YXZ');
  });
 };
}
