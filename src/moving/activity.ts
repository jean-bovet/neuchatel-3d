import * as THREE from 'three';
import {registerLamp} from '../rendering/cityLight';
import {walkers, cyclists, marketWalk} from './promenade';
import {traffic} from './traffic';
import {sailing} from './sailing';
import {tram} from './tram';
import {godetWays} from '../places/godet-place';
import {sampleHeight, type Geography} from '../data/geography';

/** Subtle synthetic activity, constrained to measured lake and road geometry. */
export function createActivity(g: Geography) {
 const group = new THREE.Group();
 const lake = g.water.reduce((a, b) => (a.length > b.length ? a : b), [] as number[][]);
 function waterAt(x: number, z: number) {
  let yes = false;
  for (let i = 0, j = lake.length - 1; i < lake.length; j = i++) {
   const a = lake[i],
    b = lake[j];
   if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) yes = !yes;
  }
  return yes;
 }
 let seed = 317;
 const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
 };
 const boats: {x: number; z: number; phase: number}[] = [];
 for (let i = 0; i < 18; i++) {
  const x = -1600 + random() * 3500,
   z = 350 + random() * 1500;
  if (![0, 1, 2, 3].every(q => waterAt(x + Math.cos((q * Math.PI) / 2) * 80, z + Math.sin((q * Math.PI) / 2) * 80)))
   continue;
  random(); // Preserve the existing placement sequence after removing random yaw.
  boats.push({x, z, phase: random() * 6.28});
 }
 const sail = sailing(group, g, boats);
 // Lamps are plausible placements along mapped roads, not surveyed lamp locations.
 const lamps: number[][] = [];
 for (const road of g.roads) {
  if (lamps.length >= 900) break;
  if (!/^(primary|secondary|tertiary|residential|living_street)$/.test(road.kind) || road.bridge || road.tunnel)
   continue;
  if (road.id && (godetWays.has(road.id) || road.id === 35431604)) continue;
  let distance = 0;
  for (let i = 1; i < road.points.length; i++) {
   const a = road.points[i - 1],
    [x, z] = road.points[i],
    length = Math.hypot(x - a[0], z - a[1]);
   distance += length;
   if (distance < 70) continue;
   distance = 0;
   if (Math.hypot(x, z) > 1500 || sampleHeight(g, x, z) < 1) continue;
   // Keep the lamp on the upper walk instead of hanging below the deck.
   const upper = road.id === 36136125 && Math.abs(x + 1407) < 10;
   const scale = (upper ? 3.4 : 4) / length,
    u = x - (z - a[1]) * scale,
    v = z + (x - a[0]) * scale;
   lamps.push([u, (upper ? 47.82 : sampleHeight(g, u, v)) + 4.8, v]);
   if (lamps.length >= 900) break;
  }
 }
 const nightLights = new THREE.Group();
 group.add(nightLights);
 for (const [x, , z] of lamps) registerLamp(x, z);
 const bulbs = new THREE.InstancedMesh(
  new THREE.SphereGeometry(0.18, 5, 4),
  new THREE.MeshBasicMaterial({color: 0xffcf7b}),
  lamps.length
 );
 const poles = new THREE.InstancedMesh(
  new THREE.CylinderGeometry(0.055, 0.085, 4.8, 4),
  new THREE.MeshStandardMaterial({color: 0x565951}),
  lamps.length
 );
 const dummy = new THREE.Object3D();
 lamps.forEach(([x, y, z], i) => {
  dummy.position.set(x, y, z);
  dummy.updateMatrix();
  bulbs.setMatrixAt(i, dummy.matrix);
  dummy.position.y -= 2.4;
  dummy.updateMatrix();
  poles.setMatrixAt(i, dummy.matrix);
 });
 nightLights.add(bulbs);
 group.add(poles);
 const glowMaterial = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader:
   'varying vec2 vUv;void main(){vUv=uv;vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);center.xy+=position.xy*2.;gl_Position=projectionMatrix*center;}',
  fragmentShader:
   'varying vec2 vUv;void main(){float r=length(vUv-.5)*2.;float a=pow(max(0.,1.-r),3.)*.45;gl_FragColor=vec4(1.,.58,.2,a);}'
 });
 const glows = new THREE.InstancedMesh(new THREE.PlaneGeometry(3, 3), glowMaterial, lamps.length);
 lamps.forEach(([x, y, z], i) => {
  dummy.position.set(x, y, z);
  dummy.updateMatrix();
  glows.setMatrixAt(i, dummy.matrix);
 });
 nightLights.add(glows);
 const quay = new THREE.Group(),
  avenue = new THREE.Group();
 group.add(quay, avenue);
 // Keep the landmark poses when live activity is off. Hidden routes catch
 // up on re-entry without rebuilding their instance matrices every frame.
 const streetNight = {value: 0};
 const walk = walkers(quay),
  cycle = cyclists(quay, g, streetNight);
 const drive = traffic(avenue, g, streetNight);
 const rail = tram(group, g);
 const market = new THREE.Group();
 group.add(market);
 const shop = marketWalk(market, g);
 function route(container: THREE.Group, pose: (elapsed: number) => void) {
  let last = 0;
  pose(0);
  return (elapsed: number) => {
   if (container.visible && elapsed !== last) {
    pose(elapsed);
    last = elapsed;
   }
  };
 }
 const routes = [
  route(quay, t => {
   walk(4.5 + t);
   cycle(4 + t);
  }),
  route(avenue, t => drive(4 + t)),
  route(market, t => shop(4 + t))
 ];
 let streetTime = 0;
 const square = new THREE.Vector3(-8, 7, -29);
 const waterfront = new THREE.Vector3(202, 5, 129),
  crossing = new THREE.Vector3(608, 6, -310);
 // Frame the featured actors on arrival without resetting lake or foliage animation.
 let sailOffset = 0,
  railOffset = 0;
 return {
  group,
  cue(name: string, time: number, remaining: number) {
   if (name === 'regate') sailOffset = 4 - remaining - time;
   if (name === 'rame') railOffset = 4 - remaining - time;
  },
  update(time: number, night: number, eye: THREE.Vector3, liveDt = 0) {
   if (!group.visible) return;
   nightLights.visible = night > 0.2;
   sail(time + sailOffset, night, eye);
   rail(time + railOffset, night, eye, liveDt);
   quay.visible = eye.distanceToSquared(waterfront) < 850 ** 2;
   avenue.visible = eye.distanceToSquared(crossing) < 1350 ** 2;
   streetNight.value = night;
   market.visible = eye.distanceToSquared(square) < 380 ** 2;
   streetTime = liveDt > 0 ? streetTime + liveDt : 0;
   for (const pose of routes) pose(streetTime);
  }
 };
}
