import * as T from 'three';
import type {Geography} from '../data/geography';
import {Kit} from '../places/shared/kit';
import {moorings, portSteamer} from '../places/portSteamer';
import {gangwayLift, period, voyage} from './steamerRoute';

// One ribbon spanning both paddle tracks. Its rows follow the actual
// history of the wheel axle, even when the engine is running astern.
function wash() {
 const canvas = document.createElement('canvas');
 canvas.width = 128;
 canvas.height = 256;
 const pen = canvas.getContext('2d')!;
 let seed = 61;
 const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
 for (let i = 0; i < 4200; i++) {
  const t = random(),
   s = i % 2 ? 1 : -1;
  const offset = 48 + (random() - 0.5) * (19 + 26 * t) + 3 * Math.sin(58 * t);
  pen.fillStyle = 'rgba(220,244,236,' + 0.76 * (1 - t) ** 1.6 + ')';
  pen.fillRect(64 + s * offset, t * 256, 1, 1 + random() * 6);
 }
 const geometry = new T.PlaneGeometry(1, 1, 1, 20);
 const points = geometry.getAttribute('position') as T.BufferAttribute;
 points.setUsage(T.DynamicDrawUsage);
 const material = new T.MeshBasicMaterial({
  map: new T.CanvasTexture(canvas),
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide
 });
 material.forceSinglePass = true;
 const mesh = new T.Mesh(geometry, material);
 mesh.name = 'Paddle wash';
 geometry.boundingSphere = new T.Sphere(new T.Vector3(), 60);
 function update(time: number, p: ReturnType<typeof voyage>) {
  const speed = Math.abs(p.speed),
   trail = Math.abs(voyage(Math.max(0, time - 3)).speed);
  mesh.visible = Math.max(speed, trail) > 0.08;
  if (!mesh.visible) return;
  material.opacity = Math.min(1, Math.sqrt((speed + trail) / 7));
  mesh.position.set(p.x, 0.086, p.z);
  const duration = Math.min(10, time, 4 + speed * 1.5);
  for (let j = 0; j <= 20; j++) {
   const t = j / 20,
    q = voyage(time - duration * t);
   const width = 6.35 + t * (1.2 + Math.abs(q.speed) * 2.2);
   for (let side = 0; side < 2; side++) {
    const w = (2 * side - 1) * width;
    points.setXYZ(j * 2 + side, q.x - p.x - w * Math.sin(q.a), 0, q.z - p.z + w * Math.cos(q.a));
   }
  }
  points.needsUpdate = true;
 }
 return {mesh, update};
}

export function steamer(g: Geography, parent: T.Object3D, night: {value: number}) {
 const hull = new Kit(g),
  lines = new Kit(g),
  ramp = new Kit(g);
 portSteamer(hull);
 moorings(ramp, lines);
 const boat = hull.build('Paddle steamer', night),
  bridge = lines.build('Moorings', night);
 const deck = ramp.build('Boarding ramp', night);
 // The static shadow atlas isn't refreshed on every live frame.
 for (const mesh of [...boat.children, ...bridge.children, ...deck.children]) mesh.castShadow = false;
 const hinge = new T.Group();
 hinge.position.set(9, 1.62, 2.95);
 deck.position.copy(hinge.position).negate();
 hinge.add(deck);
 bridge.add(hinge);
 boat.add(bridge);
 parent.add(boat);
 let time = 0,
  wake: ReturnType<typeof wash> | undefined;
 // On phones the harbour may arrive late or unload independently.
 // Its wrapper contains the main batch and the close fittings.
 let tied = true;
 function syncBridge() {
  bridge.visible =
   tied &&
   parent.children.some(
    group =>
     group.name === 'Harbour decks' ||
     group.name === 'harbour' ||
     group.children.some(child => child.name === 'harbour')
   );
 }
 parent.addEventListener('childadded', syncBridge);
 parent.addEventListener('childremoved', syncBridge);
 syncBridge();
 function update(dt: number) {
  time = (time + dt) % period;
  const p = voyage(time);
  if (tied !== p.tied) {
   tied = p.tied;
   syncBridge();
  }
  boat.position.set(p.x, 0, p.z);
  boat.rotation.y = -p.a;
  const lift = gangwayLift(time);
  hinge.rotation.set(-0.29 * Math.min(1, 4 * lift), (Math.PI / 2) * Math.max(0, (lift - 0.25) / 0.75), 0, 'YXZ');
  hinge.visible = lift < 1;
  if (!wake && Math.abs(p.speed) > 0.08) {
   wake = wash();
   parent.add(wake.mesh);
  }
  wake?.update(time, p);
 }
 update(0);
 return update;
}
