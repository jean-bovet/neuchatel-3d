import * as T from 'three';
import {Kit, glass, iron} from '../places/shared/kit';
import {extensions} from '../places/littorail-place';
import {railLine, bayStart, port, champ, evole, pury, routePoint} from './littorailRoute';
import {service} from './littorailMotion';
import type {Geography} from '../data/geography';

const lime = 0x93bb32,
 green = 0x5b9625,
 white = 0xf1f1e8,
 black = 0x182428,
 silver = 0xabb0af;
const pitch = 12.4,
 half = 6.02;

// Three independently aligned sections, with the cab at the +x end of each
// outer unit. The rear cab therefore runs backwards along the curve.
function car(g: Geography, night: {value: number}, cab: boolean) {
 const k = new Kit(g),
  end = cab ? 5.56 : half,
  mid = (end - half) / 2,
  length = end + half;
 k.box([mid, 0.62, 0], [length, 0.4, 2.18], iron);
 k.box([mid, 1.93, 0], [length, 2.62, 2.35], white);
 k.box([mid, 1.03, 0], [length + 0.024, 0.65, 2.406], lime);
 k.box([mid, 2.184, 0], [length + 0.02, 1.47, 2.39], black);
 k.box([mid, 3.233, 0], [length + 0.04, 0.35, 2.414], lime);
 k.box([mid, 3.45, 0], [length - 0.18, 0.171, 2.28], silver);
 k.box([-2.01, 3.691, 0], [4.16, 0.341, 1.87], 0x777f82);
 for (let j = 0; j < 15; j++) k.box([-3.81 + j * 0.25, 3.869, 0], [0.101, 0.022, 1.42], iron);
 for (const s of [-1, 1]) {
  for (const x of [-5.06, -3.52, -0.34, 1.21, 2.76, 4.32]) {
   const width = cab && x > 4 ? 1.13 : 1.415;
   k.box([x, 2.161, s * 1.196], [width, 1.199, 0.029], glass);
   k.box([x, 2.594, s * 1.214], [width, 0.042, 0.023], black);
  }
  if (!cab) k.box([5.445, 2.17, s * 1.198], [0.62, 1.19, 0.032], glass);
  k.box([mid, 0.722, 1.21 * s], [length, 0.119, 0.045], green);
  k.box([mid, 3.07, 1.21 * s], [length, 0.086, 0.043], green);
  for (const j of [-1, 1]) {
   const x = -1.93 + j * 0.399;
   k.box([x, 1.739, 1.223 * s], [0.786, 2.5, 0.052], white);
   k.box([x, 1.829, 1.257 * s], [0.66, 2.073, 0.023], black);
   k.box([x, 1.891, 1.273 * s], [0.558, 1.749, 0.02], glass);
   k.box([x, 0.563, 1.259 * s], [0.778, 0.087, 0.031], 0xdab232);
   k.box([x - j * 0.257, 1.375, 1.294 * s], [0.044, 0.633, 0.035], silver);
  }
  k.box([-0.968, 1.411, 1.239 * s], [0.121, 0.156, 0.047], 0x317b44);
  if (cab) {
   k.box([5.22, 2.24, 1.205 * s], [0.516, 1.223, 0.04], glass);
   k.bar([5.254, 2.87, 1.217 * s], [5.533, 2.832, 1.44 * s], 0.033, iron);
   k.box([5.558, 2.64, 1.44 * s], [0.1, 0.433, 0.2], black);
  }
 }
 if (cab) {
  k.box([5.777, 1.04, 0], [0.64, 0.918, 2.32], lime);
  k.box([5.776, 0.55, 0], [0.55, 0.262, 2.17], green);
  k.box([6.086, 1.077, 0], [0.056, 0.35, 2.05], white);
  k.box([6.066, 0.547, 0], [0.211, 0.171, 0.611], black);
  const slope = 0.217;
  const panel = (x: number, y: number, w: number, h: number, depth: number, c: number) =>
   k.add(new T.BoxGeometry(depth, h, w).rotateZ(slope), [x, y, 0], c);
  panel(5.64, 2.299, 2.36, 1.902, 0.442, black);
  panel(5.91, 2.129, 2.104, 1.235, 0.055, glass);
  panel(5.727, 2.973, 1.999, 0.322, 0.044, black);
  k.bar([6.072, 1.61, -0.99], [5.935, 2.203, -0.24], 0.023, iron);
  k.bar([5.981, 2.044, -0.81], [5.907, 2.34, 0.32], 0.019, iron);
  for (const s of [-1, 1]) k.box([6.122, 1.098, 0.81 * s], [0.064, 0.27, 0.43], black);
 } else {
  // Bellows cover the joint while the adjacent bodies take different tangents.
  for (const s of [-1, 1])
   for (let j = 0; j < 6; j++)
    k.box([s * (5.97 + j * 0.085), 1.962, 0], [0.097, 2.73, j % 2 ? 2.14 : 2.21], j % 2 ? iron : black);
  for (const s of [-1, 1]) {
   k.bar([2.78, 3.55, s * 0.38], [1.51, 4.39, s * 0.38], 0.052, iron);
   k.bar([1.51, 4.39, s * 0.38], [2.73, 5.255, s * 0.38], 0.042, iron);
   k.bar([2.73, 5.255, s * 0.38], [2.73, 5.33, s * 0.74], 0.039, iron);
  }
  k.bar([2.73, 5.326, -0.75], [2.73, 5.326, 0.75], 0.035, black);
 }
 for (const x of cab ? [3.84] : [-4.15, 4.15]) {
  k.box([x, 0.39, 0], [2.88, 0.5, 1.63], 0x25282a);
  for (const dx of [-0.81, 0.81])
   for (const s of [-1, 1]) {
    k.add(new T.CylinderGeometry(0.346, 0.346, 0.136, 14).rotateX(Math.PI / 2), [x + dx, 0.346, 0.532 * s], 0x454342);
    k.box([x + dx, 0.372, 0.859 * s], [0.429, 0.241, 0.162], 0x595856);
   }
 }
 const body = k.build(cab ? 'Littorail cab' : 'Littorail centre', night);
 body.traverse(o => (o.castShadow = false));
 const shadow = new T.Mesh(
  new T.PlaneGeometry(12.1, 2.41).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({color: 0x15151b, transparent: true, opacity: 0.53, depthWrite: false})
 );
 shadow.position.y = 0.019;
 body.add(shadow);
 return body;
}

function destination(text: string) {
 const canvas = document.createElement('canvas');
 canvas.width = 512;
 canvas.height = 80;
 const c = canvas.getContext('2d')!;
 c.fillStyle = '#0f1617';
 c.fillRect(0, 0, 512, 80);
 c.fillStyle = '#ffb849';
 c.textAlign = 'center';
 c.font = 'bold 58px sans-serif';
 c.fillText(text, 256, 60, 485);
 const map = new T.CanvasTexture(canvas);
 map.colorSpace = T.SRGBColorSpace;
 map.anisotropy = 4;
 const sign = new T.Mesh(new T.PlaneGeometry(1.95, 0.292), new T.MeshBasicMaterial({map}));
 sign.position.set(5.765, 2.973, 0);
 sign.rotation.set(0, Math.PI / 2, 0.217, 'ZXY');
 return sign;
}

export function tram(parent: T.Group, g: Geography) {
 const group = new T.Group(),
  night = {value: 0};
 group.name = 'Littorail';
 parent.add(group);
 const east = car(g, night, true),
  west = east.clone(),
  centre = car(g, night, false);
 group.add(west, centre, east);
 const signs = [destination('Boudry'), destination('Place Pury')];
 const lights = [0, 1].map(() => new T.MeshBasicMaterial());
 for (const [i, cab] of [west, east].entries()) {
  cab.add(signs[i]);
  for (const side of [-1, 1]) {
   const light = new T.Mesh(new T.PlaneGeometry(0.311, 0.114), lights[i]);
   light.rotation.y = Math.PI / 2;
   light.position.set(6.16, 1.096, 0.81 * side);
   cab.add(light);
  }
 }
 const length = railLine.getLength(),
  a = new T.Vector3(),
  b = new T.Vector3();
 const infrastructure = new Kit(g);
 extensions(infrastructure);
 parent.add(infrastructure.build('Littorail route', night));
 const cars = [west, centre, east],
  move = service(port, champ, evole, pury);
 let placed = false;
 return (time: number, dark: number, eye: T.Vector3, liveDt = 0) => {
  night.value = dark;
  // A zero step seeds the service. Never reseed a paused tram mid-leg or at a stop.
  if (!placed || liveDt > 0) positionCars(time, liveDt);
  group.visible = eye.distanceToSquared(centre.position) < 1000 ** 2;
 };
 function positionCars(time: number, liveDt: number) {
  const phase = ((time - 4) * Math.PI) / 36 - 0.066;
  const ambient = bayStart + length / 2 + (length / 2 - 20) * Math.sin(phase);
  if (!placed && liveDt > 0) move(0, ambient, Math.cos(phase) > 0);
  placed = true;
  const {distance, forward} = move(liveDt, ambient, Math.cos(phase) > 0);
  for (const [i, body] of cars.entries()) {
   const d = distance + (i - 1) * pitch;
   routePoint(d - 4.15, a);
   routePoint(d + 4.15, b);
   body.position.lerpVectors(a, b, 0.5);
   body.rotation.order = 'YXZ';
   body.rotation.y = Math.atan2(a.z - b.z, b.x - a.x) + (i === 0 ? Math.PI : 0);
   body.rotation.z = Math.asin((b.y - a.y) / 8.3) * (i === 0 ? -1 : 1);
  }
  lights[0].color.setHex(forward ? 0xdc321e : 0xfff5bf);
  lights[1].color.setHex(forward ? 0xfff5bf : 0xdc321e);
  signs[0].visible = !forward;
  signs[1].visible = forward;
 }
}
