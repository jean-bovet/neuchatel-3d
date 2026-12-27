import * as T from 'three';
import {type Kit, type Place, type XY, cream, iron, oak} from './shared/kit';
import {front} from './shared/craft';
import {strip, walk} from './shared/ground';
import {postalClock} from './poste';
import {desor, breguet} from '../roads/centralRoads';

const red = 0xae4c35,
 rust = 0x7e3026,
 light = 0xd06b4d,
 slate = 0x202c43;
const faces = [
 [954.7, -451.8, 952.1, -457.6],
 [962.2, -453.4, 956.3, -450.8],
 [959.9, -461.1, 962.5, -455.2],
 [952.3, -459.4, 958.1, -462]
];
export function basilicaClocks() {
 return faces.map(([a, b, c, d]) => {
  const clock = postalClock();
  clock.dial.name = 'Notre-Dame · clock hands';
  clock.dial.rotation.y = Math.atan2(d - b, a - c);
  clock.dial.position.set((a + c) / 2, 40.02, (b + d) / 2);
  clock.dial.scale.setScalar(1.31);
  return clock;
 });
}
function lancet(k: Kit, x: number, y: number, z: number, w: number, h: number, fill: number) {
 const half = w * 0.5,
  shoulder = h - w * 0.68;
 const shape = new T.Shape();
 shape.moveTo(-half, 0);
 shape.lineTo(-half, shoulder);
 shape.quadraticCurveTo(-half, shoulder + 0.38 * w, 0, h);
 shape.quadraticCurveTo(half, shoulder + 0.38 * w, half, shoulder);
 shape.lineTo(half, 0);
 k.add(new T.ShapeGeometry(shape, 12), [x, y, z], fill);
 const curve = new T.CatmullRomCurve3(shape.getPoints(12).map(p => new T.Vector3(p.x, p.y, 0)));
 for (const [dz, r, c] of [
  [0.06, 0.167, rust],
  [0.184, 0.091, light]
 ])
  k.add(new T.TubeGeometry(curve, 48, r, 6), [x, y, z + dz], c);
}
function tracery(k: Kit, x: number, y: number, width: number, height: number) {
 const r = width * 0.164;
 lancet(k, x, y, 0.21, width, height, rust);
 for (const d of [-1, 1]) {
  const u = x + d * width * 0.237;
  lancet(k, u, y + 0.13, 0.43, width * 0.42, height - width * 0.48, slate);
  for (let j = 1; j < 5; j++)
   k.box([u, y + (j * (height - width * 0.61)) / 5, 0.53], [width * 0.405, 0.059, 0.074], iron);
 }
 k.box([x, y + 0.04, 0.39], [width + 0.57, 0.23, 0.78], red);
 const cy = y + height - width * 0.31;
 k.add(new T.CircleGeometry(r, 24), [x, cy, 0.475], slate);
 k.add(new T.TorusGeometry(r, 0.094, 7, 24), [x, cy, 0.58], light);
 for (let i = 0; i < 4; i++)
  k.add(
   new T.TorusGeometry(0.34 * r, 0.048, 5, 12),
   [x + Math.cos((i * Math.PI) / 2) * r * 0.45, cy + Math.sin((i * Math.PI) / 2) * r * 0.45, 0.582],
   red
  );
}
function elevation(k: Kit, L: number, bays: number) {
 for (let j = 0; j < bays; j++) tracery(k, (L * (j + 0.5)) / bays, 8.1, Math.min(3.45, (L / bays) * 0.51), 12.8);
 for (let j = 0; j <= bays; j++) {
  const u = (L * j) / bays;
  k.box([u, 12.9, 0.39], [0.67, 16.4, 0.91], red);
  k.box([u, 8.09, 0.86], [0.89, 6.74, 0.69], light);
  k.add(new T.BoxGeometry(0.98, 0.34, 1.71).rotateX(0.34), [u, 11.38, 0.53], red);
  k.box([u, 21.13, 0.47], [0.83, 0.36, 1.13], light);
 }
 for (const h of [5.52, 7.7, 22.58, 23.31]) k.box([L / 2, h, 0.24], [L, 0.272, 0.62], red);
 for (let t = 0.24; t < L; t += 0.64) k.box([t, 22.95, 0.37], [0.19, 0.53, 0.41], rust);
}
export const place: Place = {draw: rouge};
function rouge(k: Kit) {
 for (const [a, b, c, d] of faces)
  front(k, [a, b], [c, d], L => {
   const x = L / 2;
   for (const h of [36.52, 37.49, 42.58, 44.14, 52.86, 54.34]) k.box([x, h, 0.24], [L + 0.48, 0.24, 0.73], red);
   for (const u of [0.16, L - 0.16]) {
    k.box([u, 45.31, 0.265], [0.5, 17.28, 0.71], red);
    k.box([u, 40.02, 0.551], [0.27, 5.06, 0.47], light);
   }
   lancet(k, x, 44.43, 0.12, 1.95, 6.42, 0x352a29);
   for (let j = 0; j < 15; j++) k.box([x, 44.64 + j * 0.347, 0.306], [j > 12 ? 1.38 : 1.82, 0.148, 0.2], 0x635847);
   k.box([x, 40.02, 0.38], [5.19, 5.19, 0.39], red);
   for (const h of [37.55, 42.49]) k.box([x, h, 0.601], [5.5, 0.24, 0.45], light);
   k.add(new T.CircleGeometry(1.86, 48), [x, 40.02, 0.742], cream, 'pane');
   k.add(new T.TorusGeometry(1.87, 0.081, 8, 48), [x, 40.02, 0.801], iron);
   for (let j = 0; j < 12; j++) {
    const t = (j * Math.PI) / 6;
    k.add(
     new T.BoxGeometry(0.144, 0.394, 0.054).rotateZ(-t),
     [x + 1.51 * Math.sin(t), 40.02 + 1.51 * Math.cos(t), 0.855],
     iron
    );
   }
  });
 for (const [a, b, c, d] of [
  [962.8, -453.6, 956.5, -450.9],
  [954.7, -451.8, 952.1, -457.6],
  [952.5, -460.1, 958.1, -462.6]
 ]) {
  front(k, [a, b], [c, d], L => {
   lancet(k, L / 2, 27.06, 0.18, 3.03, 6.87, 0x7e352c);
   for (const u of [0.11, L - 0.11]) k.box([u, 30.73, 0.21], [0.53, 11.7, 0.56], red);
   for (const y of [25.49, 35.11, 36.13]) k.box([L / 2, y, 0.33], [L + 0.12, 0.29, 0.72], light);
   for (let i = 0; i < 8; i++)
    k.add(new T.BoxGeometry(0.29, 0.29, 0.16).rotateZ(0.785), [(L * (i + 0.5)) / 8, 35.63, 0.51], rust);
  });
 }
 for (const [a, b, c, d, n] of [
  [986.4, -458.9, 964.7, -449.2, 4],
  [957, -466.8, 978.7, -476.4, 4],
  [1008.9, -468.8, 1004.2, -466.7, 1],
  [1005.5, -462, 989.9, -454.3, 3],
  [1011.9, -475.5, 1008.9, -468.8, 1],
  [1008.8, -483.7, 1012.1, -476, 1],
  [1001.1, -486.3, 1008.8, -483.7, 1],
  [977.9, -481.3, 992.9, -488, 3]
 ])
  front(k, [a, b], [c, d], L => elevation(k, L, n));
 front(k, [961.4, -452.4], [957.4, -450.6], L => tracery(k, L / 2, 8.16, 3.39, 13.3));
 // The lower west bays project 1.22 m from the clock wall, with deeper
 // buttresses flanking the door. Centre the rose on the clock axis.
 const [a, b, c, d] = faces[0];
 front(k, [a, b], [c, d], L => {
  const x = L / 2,
   y = 18.12;
  k.box([x, 14.71, 0.78], [5.63, 20.74, 1.04], red);
  for (const [w, h, z, color] of [
   [5.31, 7.69, 1.34, rust],
   [4.66, 6.98, 1.61, red],
   [4, 6.27, 1.88, rust],
   [3.35, 5.61, 2.15, slate]
  ])
   lancet(k, x, 5, z, w, h, color);
  k.add(new T.CircleGeometry(2.17, 64), [x, y, 1.34], slate);
  for (const r of [0.44, 0.65, 1.98, 2.18, 2.36]) k.add(new T.TorusGeometry(r, 0.084, 6, 48), [x, y, 1.53], light);
  for (let i = 0; i < 20; i++) {
   const angle = (i * Math.PI) / 10,
    dx = Math.cos(angle),
    dy = Math.sin(angle);
   k.bar([x + 0.61 * dx, y + 0.61 * dy, 1.53], [x + 2 * dx, y + 2 * dy, 1.53], 0.064, light);
   k.add(
    new T.TorusGeometry(0.225, 0.05, 5, 14).scale(1.54, 1, 1).rotateZ(angle + Math.PI / 20),
    [x + 1.59 * Math.cos(angle + Math.PI / 20), y + 1.59 * Math.sin(angle + Math.PI / 20), 1.55],
    light
   );
   k.add(new T.SphereGeometry(0.093, 7, 5), [x + 2.32 * dx, y + 2.32 * dy, 1.64], 0xe09772);
  }
  for (const h of [12.06, 24.78]) k.box([x, h, 1.51], [6.96, 0.23, 0.59], light);
  k.box([x, 8.35, 2.42], [3.4, 0.152, 0.24], cream);
  k.box([x, 7.26, 2.41], [0.149, 4.52, 0.22], cream);
  for (const s of [-1, 1]) {
   k.box([x + s * 0.84, 6.7, 2.31], [1.5, 3.3, 0.14], 0x492b21);
   k.box([x + s * 0.17, 6.6, 2.42], [0.063, 0.64, 0.09], oak);
   k.bar([x, 10.44, 2.39], [x + s * 1.49, 8.39, 2.39], 0.06, cream);
   for (let j = 0; j < 3; j++) {
    const u = x + s * (1.84 + j * 0.338),
     z = 2.34 - j * 0.23;
    k.post([u, 6.89, z], 0.106, 0.093, 3.84, cream, 8);
    for (const h of [5.22, 8.69]) k.box([u, h, z], [0.284, 0.29, 0.29], light);
    const v = x + s * (0.56 + j * 0.68),
     h = 13.08 + j * 0.61;
    k.post([v, h, 1.59], 0.077, 0.053, 1.16, light);
    k.add(new T.SphereGeometry(0.174, 9, 6), [v, h + 0.59, 1.6], light);
    k.post([v, h - 0.61, 1.6], 0.09, 0.21, 0.26, rust);
   }
   for (const u of [2.99, 4.11]) {
    const z = u > 4 ? 2.81 : 1.87;
    k.box([x + s * u, 8.36, z], [0.71, 6.92, 0.26], red);
    for (const h of [5.46, 7.1, 10.44, 11.72]) k.box([x + s * u, h, z + 0.12], [0.94, 0.226, 0.51], light);
    k.post([x + s * u, 8.81, z + 0.19], 0.112, 0.103, 3.1, cream);
   }
  }
 });
 k.at([957.23, 0, -456.17], 0.414, () => {
  k.box([0, 59.41, 0], [0.281, 3.51, 0.275], 0xb19259);
  k.box([0, 60.17, 0], [2.27, 0.274, 0.273], 0xb19259);
 });
 strip(k, [956, -445], [1017, -472], 35, 0x728459, 0.157);
 strip(k, [957, -443], [1008, -465], 5.68, 0xa99e8e, 0.214);
 strip(k, [951, -441], [941, -461], 9.5, 0xb4a995, 0.226);
 strip(k, [951, -453], [936, -446], 8.33, 0xb9ad98, 0.245);
 // Follow the residential street axes around the church block.
 const streets: XY[][] = [
  desor,
  breguet,
  [
   [1065, -398],
   [1014, -518]
  ]
 ];
 for (const axis of streets) {
  strip(k, axis[0], axis[1], 12.58, 0xb1a894, 0.247);
  walk(k, axis, 7.29, 0x686b6c, 0.329, 'asphalt', 1.5);
 }
 // Match the western Breguet ribbon across the Desor sidewalk.
 walk(
  k,
  [
   [944, -415.47],
   [950.55, -418.5]
  ],
  5.26,
  0x686b6c,
  0.29,
  'asphalt'
 );
 for (let i = 0; i < 8; i++) {
  const x = 959 + i * 7.9,
   z = -432 - i * 3.39;
  k.at([x, k.height(x, z) + 0.34, z], 0.405, () => {
   k.box([0, 0, 0], [7.8, 0.55, 0.52], 0x918979);
   k.box([0, 0.34, 0], [7.81, 0.153, 0.693], 0xc8bba4);
  });
 }
 for (const [x, z, r] of [
  [929, -444, 3.9], // Approximate planting west of Desor between two surveyed crowns.
  [952, -434, 4.17],
  [963, -439, 3.3],
  [991, -451, 3.32],
  [1010, -460, 4.3],
  [1017, -467, 3.91],
  [1017, -480, 4.2],
  [1004, -491, 3.2],
  [947, -465, 3.82]
 ])
  k.trees.push([x, z, r]);
 for (const [x, z] of [
  [950, -450],
  [956, -441],
  [980, -451],
  [1006, -460]
 ])
  k.lamp(x, k.height(x, z) + 0.17, z);
}
