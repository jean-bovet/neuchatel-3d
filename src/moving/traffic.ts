import type * as THREE from 'three';
import {phone} from '../app/phone';
import {cityJson} from '../data/cityData';
import {sampleHeight, type Geography} from '../data/geography';
import {createNetwork, type NetworkData} from './network';
import {scheduledBuses} from './transn';
import {roadUsers} from './roadUsers';
import {type Clock, dayOf, restDay} from './roadUsers/demand';
import {newVersion} from '../app/newVersion';

export async function traffic(parent: THREE.Group, g: Geography, night: {value: number}) {
 const network = createNetwork(await cityJson<NetworkData>('/data/traffic-network.json'));
 const drive = roadUsers(parent, g, night, network, phone);
 let buses: Awaited<ReturnType<typeof scheduledBuses>> | undefined;
 let last = -1,
  lastDate = '',
  lastSeconds = 0,
  // The road users ask to be updated though nothing changed.
  pending = false;
 const previous = parent.position.clone();
 const clock: Clock = {seconds: 0, weekend: false};
 scheduledBuses(parent, g, night, network, phone)
  .then(update => {
   buses = update;
   last = -1;
  })
  .catch(error => {
   console.warn('Scheduled buses unavailable', error);
   newVersion();
  });
 return (date: string, seconds: number, elapsed: number, eye: THREE.Vector3) => {
  // From high above, a metre of travel occupies only a few pixels. Keep
  // both fleets in step and refresh immediately on seeks or camera jumps.
  const dt = elapsed - last;
  if (
   !pending &&
   date === lastDate &&
   Math.abs(seconds - lastSeconds - dt) < 0.001 &&
   previous.distanceToSquared(eye) < 20 ** 2 &&
   dt < 0.08 &&
   eye.y > sampleHeight(g, eye.x, eye.z, true) + 250
  )
   return;
  if (date !== lastDate) {
   clock.day = dayOf(date);
   clock.weekend = restDay(clock.day);
  }
  clock.seconds = seconds;
  lastDate = date;
  lastSeconds = seconds;
  last = elapsed;
  previous.copy(eye);
  pending = drive(elapsed, eye, buses?.(date, seconds, eye) ?? [], clock);
 };
}
