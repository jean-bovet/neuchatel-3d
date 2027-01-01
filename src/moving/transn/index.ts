import * as THREE from 'three';
import {cityJson} from '../../data/cityData';
import {sampleHeight, type Geography} from '../../data/geography';
import {Kit} from '../../places/shared/kit';
import {boreLevel, east, south, prebarreau} from '../../roads/rail';
import {cocoFloor} from '../../roads/champCoco';
import {cityBus} from '../cityBus';
import type {createNetwork} from '../network';
import {busPose, type Bus} from '../roadUsers/bus';
import {movement, streetPath, type Routes} from './motion';
import {scheduleFor, serviceDay, type Timetable, type Pattern} from './timetable';

type Street = ReturnType<typeof streetPath>;
type Position = ReturnType<Street['position']>;

function level(g: Geography, p: Position) {
 const {x, z, edge} = p;
 if (edge.way === 25648491) {
  const [[a, b]] = prebarreau;
  return boreLevel((x - a) * east + (z - b) * south) + 0.03;
 }
 if (edge.way === 35431617) return (cocoFloor(x, 33, z) ?? 31.115 + (x + 674) * 0.0174) + 0.03;
 // Boine and the station road pass below the railway on graded terrain.
 // A short bridge spans its banks instead of following the hollow.
 if (edge.bridge) {
  const a = edge.points[0],
   b = edge.points.at(-1)!;
  const f = Math.min(1, Math.hypot(x - a.x, z - a.z) / edge.length);
  return THREE.MathUtils.lerp(sampleHeight(g, a.x, a.z, true), sampleHeight(g, b.x, b.z, true), f) + 0.19;
 }
 return sampleHeight(g, x, z, true) + 0.2;
}

function distantFleet(g: Geography, night: {value: number}) {
 const k = new Kit(g);
 k.box([0, 1.65, 0], [11, 2.78, 2.45], 0xeee5c4);
 k.box([0, 1.96, 0], [11.04, 1.46, 2.49], 0x26373c);
 k.box([0, 0.78, 0], [11.06, 0.27, 2.5], 0x88b933);
 k.box([-0.7, 3.13, 0], [4.3, 0.22, 1.85], 0xaaaead);
 for (const x of [-3, 3]) k.box([x, 0.43, 0], [0.92, 0.86, 2.54], 0x191c1c);
 const mesh = k.build('Distant buses', night).children[0] as THREE.Mesh;
 const fleet = new THREE.InstancedMesh(mesh.geometry, mesh.material, 40);
 fleet.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 fleet.frustumCulled = false;
 fleet.count = 0;
 return fleet;
}

export async function scheduledBuses(
 parent: THREE.Group,
 g: Geography,
 night: {value: number},
 network: ReturnType<typeof createNetwork>,
 phone: boolean
) {
 const [data, routes] = await Promise.all([
  cityJson<Timetable & {version: string}>('/data/transn.json'),
  cityJson<Routes>('/data/transn-routes.json')
 ]);
 if (data.version !== routes.version || data.patterns.length !== routes.indices.length)
  throw Error('Mismatched bus routes');
 const streets = routes.paths.map(path => streetPath(path, network));
 const profiles = new Map<Pattern, {street: Street; ride: ReturnType<typeof movement>; label: string}>();
 // Use the feasible end time only for visibility. Published calls remain intact.
 const patterns = data.patterns.map((p, i) => {
  const street = streets[routes.indices[i]],
   ride = movement(street, p, data);
  const calls = p.calls.slice();
  const [id] = calls.at(-1)!;
  calls[calls.length - 1] = [id, ride.end, ride.end];
  const pattern = {...p, calls};
  profiles.set(pattern, {street, ride, label: p.line + ' ' + p.destination.replace(/^Neuchâtel,\s*/, '')});
  return pattern;
 });
 const group = new THREE.Group();
 group.name = 'Scheduled buses';
 const far = distantFleet(g, night);
 group.add(far);
 parent.add(group);
 const pool: ReturnType<typeof cityBus>[] = [];
 const pose = new THREE.Object3D();
 const near2 = (phone ? 110 : 185) ** 2,
  far2 = (phone ? 520 : 950) ** 2;
 let day = '',
  schedule: ReturnType<typeof scheduleFor>;
 const obstacles: Bus[] = [];
 // Preserve the timetable's duplicate-stand filter in lane coordinates.
 const stands: Position[] = [];
 const seen = new Set<string>();
 return (date: string, seconds: number, eye: THREE.Vector3): readonly Bus[] => {
  if (date !== day) {
   schedule = scheduleFor({...data, patterns}, serviceDay(data, date));
   day = date;
  }
  obstacles.length = 0;
  stands.length = 0;
  seen.clear();
  let used = 0;
  far.count = 0;
  for (const run of schedule.activeAt(seconds)) {
   const {street, ride, label} = profiles.get(run.pattern)!;
   const state = ride.sample(seconds - run.start);
   if (!state || state.s < street.from || state.s > street.to) continue;
   const {s, doors} = state;
   const p = street.position(s);
   if (p.x < -990 || p.x > 1010 || p.z < -990 || p.z > 610) continue;
   const a = street.position(s - 3),
    b = street.position(s + 3);
   const dx = b.x - a.x,
    dz = b.z - a.z;
   const span = Math.hypot(dx, dz);
   // Protect split journeys whose estimated running times overlap, and
   // avoid stacking buses on a shared stand in the same scheduled minute.
   if (
    seen.has(run.tripId) ||
    stands.some(other => {
     const x = p.x - other.x,
      z = p.z - other.z;
     return Math.abs(x * dx + z * dz) < 11 * span && Math.abs(z * dx - x * dz) < 2.6 * span;
    })
   )
    continue;
   seen.add(run.tripId);
   stands.push(p);
   const horizontal = (eye.x - p.x) ** 2 + (eye.z - p.z) ** 2;
   const centre = busPose(a, b, p.edge.layer, doors);
   const obstacle: Bus = {...centre, ahead: []};
   if (horizontal < (phone ? 420 : 600) ** 2) {
    for (let i = 1; i <= 6; i++) {
     const future = ride.sample(seconds - run.start + i * 0.5);
     if (!future || future.s > street.to) break;
     const d = future.s;
     obstacle.ahead.push(
      busPose(street.position(d - 3), street.position(d + 3), street.point(d).edge.layer, future.doors)
     );
    }
    obstacles.push(obstacle);
   }
   if (horizontal > far2) continue;
   const rear = level(g, a),
    front = level(g, b),
    height = (rear + front) / 2;
   const distance = horizontal + (eye.y - height) ** 2;
   if (distance > far2) continue;
   const yaw = centre.yaw;
   pose.position.set(centre.x, height, centre.z);
   pose.rotation.set(0, yaw, Math.atan2(front - rear, span), 'YXZ');
   if (distance > near2 || used >= (phone ? 3 : 6)) {
    pose.updateMatrix();
    if (far.count < far.instanceMatrix.count) far.setMatrixAt(far.count++, pose.matrix);
    continue;
   }
   let bus = pool[used++];
   if (!bus) {
    bus = cityBus(g, night, label, true);
    pool.push(bus);
    group.add(bus.body);
   }
   bus.body.visible = true;
   bus.body.position.copy(pose.position);
   bus.body.quaternion.copy(pose.quaternion);
   bus.setLabel(label);
   bus.open(doors);
   const ahead = street.position(s + 9);
   const turn = -Math.atan2(ahead.z - b.z, ahead.x - b.x) - yaw;
   bus.roll(s, THREE.MathUtils.clamp(Math.atan2(Math.sin(turn), Math.cos(turn)), -0.6, 0.6));
  }
  for (let i = used; i < pool.length; i++) pool[i].body.visible = false;
  if (far.count) far.instanceMatrix.needsUpdate = true;
  return obstacles;
 };
}
