import type * as THREE from 'three';
import {phone} from '../app/phone';
import {cityJson} from '../data/cityData';
import type {Geography} from '../data/geography';
import {createNetwork, type NetworkData} from './network';
import {scheduledBuses} from './transn';
import {newVersion} from '../app/newVersion';

export async function traffic(parent: THREE.Group, g: Geography, night: {value: number}) {
 const network = createNetwork(await cityJson<NetworkData>('/data/traffic-network.json'));
 let buses: Awaited<ReturnType<typeof scheduledBuses>> | undefined;
 scheduledBuses(parent, g, night, network, phone)
  .then(update => {
   buses = update;
  })
  .catch(error => {
   console.warn('Scheduled buses unavailable', error);
   newVersion();
  });
 return (date: string, seconds: number, _elapsed: number, eye: THREE.Vector3) => {
  buses?.(date, seconds, eye);
 };
}
