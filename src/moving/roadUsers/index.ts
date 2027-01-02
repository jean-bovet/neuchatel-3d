import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {sampleHeight, type Geography} from '../../data/geography';
import {Kit} from '../../places/shared/kit';
import {croixStreet} from '../../places/croixLevels';
import {parts, details} from '../../roads/passages';
import {walkFloor} from '../../roads/raisedWalks';
import {motorcar, bindCarWheels, carShell} from '../motorcar';
import {riderModels, type RidePose} from '../promenade';
import type {TrafficNetwork} from '../network';
import {dense, simulation, type Actor} from './simulation';
import {afar} from './afar';
import {type Bus, touchesBus} from './bus';
import type {Clock} from './demand';
import {createGates} from './gates';
import type {Surface} from './path';

const paints = [0x366d88, 0x934329, 0xdcdedc, 0x344052, 0xebe5de, 0x48434c, 0x63756b, 0x963842];
const shirts = [0x9f3727, 0xffba40, 0x287883, 0xe3e6db];

function batch(group: T.Group, name: string, parts: T.BufferGeometry[], count: number, tint = 0xffffff) {
 const mesh = new T.InstancedMesh(mergeGeometries(parts), new T.MeshStandardMaterial({color: tint}), count);
 mesh.name = name;
 mesh.frustumCulled = false;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 mesh.count = 0;
 group.add(mesh);
 return mesh;
}

// Plain vehicles, drawn in batches: up to `count` of the neighbourhood, cars
// or bicycles, and up to `more` cars beyond it.
function distant(group: T.Group, count: number, more: number) {
 const box = (x: number, y: number, z: number, w: number, h: number, d: number) =>
  new T.BoxGeometry(w, h, d).translate(x, y, z);
 const body = batch(
  group,
  'Car paint',
  [
   carShell([
    [0.23, -2.02, 1.98, 0.82, 0.17],
    [0.72, -2.1, 2.09, 0.9, 0.16],
    [0.92, -2, 1.1, 0.85, 0.13]
   ]),
   carShell([
    [1.44, -1.55, 0.34, 0.71, 0.1],
    [1.52, -1.46, 0.24, 0.63, 0.13]
   ])
  ],
  count + more
 );
 const glass = batch(
  group,
  'Car windows and tyres',
  [
   carShell([
    [0.92, -1.94, 1.07, 0.84, 0.11],
    [1.44, -1.54, 0.32, 0.69, 0.1]
   ]),
   ...[-1.34, 1.34].map(x =>
    new T.CylinderGeometry(0.32, 0.32, 1.92, 8)
     .rotateX(Math.PI / 2)
     .translate(x, 0.32, 0)
     .toNonIndexed()
     .deleteAttribute('uv')
   )
  ],
  count + more,
  0x292f36
 );
 const jersey = batch(group, 'Cycling jerseys', [box(-0.04, 1.2, 0, 0.34, 0.53, 0.39).rotateZ(-0.04)], count);
 const bike = batch(
  group,
  'Cycles',
  [
   ...[-0.52, 0.52].map(x => new T.TorusGeometry(0.32, 0.037, 4, 10).translate(x, 0.35, 0)),
   box(0, 0.65, 0, 1.02, 0.12, 0.08),
   box(-0.11, 0.75, 0, 0.23, 0.64, 0.24),
   new T.SphereGeometry(0.15, 7, 5).translate(0.12, 1.6, 0)
  ],
  count,
  0x363336
 );
 const contact = batch(
  group,
  'Vehicle contact',
  [new T.CircleGeometry(1, 10).rotateX(-Math.PI / 2)],
  count + more,
  0x292620
 );
 Object.assign(contact.material, {transparent: true, opacity: 0.25, depthWrite: false});
 const meshes = [body, glass, jersey, bike, contact];
 const pose = new T.Object3D(),
  color = new T.Color();
 return {
  begin() {
   for (const mesh of meshes) mesh.count = 0;
  },
  add(a: Pick<Actor, 'mode' | 'x' | 'y' | 'z' | 'yaw' | 'pitch' | 'scale' | 'style'>, detailed: boolean) {
   const car = a.mode === 'car';
   pose.position.set(a.x, a.y, a.z);
   pose.rotation.set(0, a.yaw, a.pitch, 'YXZ');
   pose.scale.setScalar(a.scale);
   if (!detailed) {
    pose.updateMatrix();
    const paint = car ? body : jersey,
     trim = car ? glass : bike;
    paint.setColorAt(paint.count, color.setHex((car ? paints : shirts)[a.style]));
    paint.setMatrixAt(paint.count++, pose.matrix);
    trim.setMatrixAt(trim.count++, pose.matrix);
   }
   if (car || !detailed) {
    pose.position.y += 0.012;
    pose.scale.set((car ? 2.34 : 0.95) * a.scale, 1, (car ? 1.14 : 0.23) * a.scale);
    pose.updateMatrix();
    contact.setMatrixAt(contact.count++, pose.matrix);
   }
  },
  end() {
   for (const mesh of meshes) {
    mesh.visible = mesh.count > 0;
    if (!mesh.count) continue;
    // Send the part in use only, not the room kept for the busiest hour.
    for (const [buffer, size] of [
     [mesh.instanceMatrix, 16],
     [mesh.instanceColor, 3]
    ] as const) {
     if (!buffer) continue;
     buffer.clearUpdateRanges();
     buffer.addUpdateRange(0, mesh.count * size);
     buffer.needsUpdate = true;
    }
   }
  }
 };
}

export function roadUsers(
 parent: T.Group,
 g: Geography,
 night: {value: number},
 network: TrafficNetwork,
 phone: boolean
) {
 const group = new T.Group();
 group.name = 'Street traffic';
 parent.add(group);
 const roads = new Map(g.roads.map(r => [r.id ?? -1, r]));
 const decks = parts('deck');
 const surface: Surface = (x, z, edge) => {
  const ground = sampleHeight(g, x, z, true);
  if (edge.layer < 0) return ground;
  let h = Math.max(details.lid(x, z, ground), croixStreet(x, z) ?? ground);
  for (const deck of decks) h = Math.max(h, deck(x, z) ?? ground);
  if (edge.kind === 'cycleway') return details.cycle(edge.way, x, h);
  return edge.kind === 'footway' || edge.kind === 'path' ? walkFloor(x, z, h) : h;
 };
 const gates = createGates(network);
 const advance = simulation(network, roads, surface, phone, () => performance.now(), gates);
 // From high above, cars on the main streets of the rest of the city.
 const beyond = afar(network, roads, surface, gates, phone ? {ways: 24, cars: 110} : {ways: 48, cars: 360});
 const far = distant(group, phone ? 64 : 140, beyond.capacity);
 const cars = paints.map((paint, i) => {
  const kit = new Kit(g);
  const wheels = motorcar(kit, paint, i % 3);
  const model = kit.build('Auto', night);
  model.traverse(o => (o.castShadow = false));
  group.add(model);
  return {model, roll: bindCarWheels(model, wheels)};
 });
 const pedal = riderModels(group, g, night);
 const riders: (RidePose | undefined)[] = new Array(4);
 const close = phone ? 72 : 84;
 const previous = new T.Vector3(Infinity, 0, 0);
 let last = -1;
 const previousBuses: Bus[] = [];
 let told = Number.NaN,
  day: boolean | undefined,
  dated: number | undefined,
  pending = false;
 // `clock` is the time and the kind of day, which set how much traffic
 // there is.
 return (elapsedSeconds: number, eye: T.Vector3, buses: readonly Bus[], clock?: Clock) => {
  const paused = last === elapsedSeconds;
  // The date too: the cars seen from afar are others on another day.
  const sameHour = !clock || (clock.seconds === told && clock.weekend === day && clock.day === dated);
  told = clock?.seconds ?? told;
  day = clock?.weekend ?? day;
  dated = clock ? clock.day : dated;
  if (
   paused &&
   sameHour &&
   !pending &&
   previous.distanceToSquared(eye) < 1 &&
   previousBuses.length === buses.length &&
   buses.every((b, i) => {
    const p = previousBuses[i];
    return p.x === b.x && p.z === b.z && p.yaw === b.yaw && p.layer === b.layer && p.halfWidth === b.halfWidth;
   })
  )
   return false;
  previousBuses.length = 0;
  previousBuses.push(...buses);
  last = elapsedSeconds;
  previous.copy(eye);
  const actors = advance(elapsedSeconds, eye, buses, clock);
  for (const car of cars) car.model.visible = false;
  riders.fill(undefined);
  far.begin();
  let visible = 0,
   detailed = 0;
  for (const a of actors) a.range = (a.x - eye.x) ** 2 + (a.z - eye.z) ** 2 + (a.y - eye.y) ** 2;
  // Keep simulation order stable as the camera passes a group.
  const order = actors.slice().sort((a, b) => a.range - b.range);
  for (const a of order) {
   if (a.hidden || (paused && touchesBus(a, buses))) continue;
   visible++;
   const near = a.range < close * close;
   // Reserve the nearest actors first. Retain the chosen model while in
   // range, even if their original paint or jersey was already taken.
   if (near && a.mode === 'car' && cars[a.style].model.visible) {
    const spare = cars.findIndex(c => !c.model.visible);
    if (spare >= 0) a.style = spare;
   } else if (near && a.mode === 'bicycle' && riders[a.style]) {
    const spare = riders.indexOf(undefined);
    if (spare >= 0) a.style = spare;
   }
   const car = cars[a.style];
   let detail = false;
   if (near && a.mode === 'car' && !car.model.visible) {
    car.model.visible = true;
    car.model.position.set(a.x, a.y, a.z);
    car.model.rotation.set(0, a.yaw, a.pitch, 'YXZ');
    car.model.scale.setScalar(a.scale);
    car.roll(a.distance, T.MathUtils.clamp(a.turn * 0.85, -0.55, 0.55));
    detail = true;
   } else if (near && a.mode === 'bicycle' && !riders[a.style] && a.scale === 1) {
    // The detailed rider has one size: the plain one grows and shrinks.
    riders[a.style] = {
     x: a.x,
     y: a.y,
     z: a.z,
     bearing: a.yaw,
     pitch: a.pitch,
     lean: T.MathUtils.clamp(a.turn * a.velocity * -0.15, -0.24, 0.24),
     gone: a.distance
    };
    detail = true;
   }
   if (detail) detailed++;
   far.add(a, detail);
  }
  pedal(riders);
  let distantCars = 0;
  if (clock) {
   const height = eye.y - sampleHeight(g, eye.x, eye.z, true);
   const seen = beyond.look(clock, eye, height, dense, paused);
   for (let i = 0; i < seen.count; i++) far.add(seen.sights[i], false);
   distantCars = seen.count;
   // On a still picture too, until the ways of these cars are all found.
   pending = seen.pending;
  }
  far.end();
  Object.assign(group.userData, {visible, detailed, distantCars});
  // Whether to be called again though nothing changed.
  return pending;
 };
}
