import {PlaneGeometry, Shape, ShapeGeometry, SphereGeometry} from 'three';
import {type Kit, type Maker, cream, stone, iron} from './shared/kit';
import {front} from './shared/craft';
import {latin} from './latin';
import {parcs, valangines} from './parcs';
import {lemail} from './lemail';
import {arc} from './science';
import {breakwater} from './breakwater';

// Simplified elevations from the same surveyed walls as the close models.
// Single-colour panes and trim share one solid batch per landmark. No textures.
const pane = 0x384348,
 jaune = 0xd5af73;
const panel = new PlaneGeometry();
function face(k: Kit, x: number, y: number, z: number, w: number, h: number, color: number) {
 k.add(panel, [x, y, z], color, 'solid', [w, h, 1]);
}
function latinWall(k: Kit, w: number, top: number) {
 face(k, 0, 13.64, 0.12, w, top - 5.5, jaune);
 face(k, 0, 5.45, 0.28, w, 2.6, 0xbfb29d);
 for (const y of [6.79, 14.45, top - 0.52]) face(k, 0, y, 0.34, w, 0.32, cream);
}
function wing(k: Kit, w: number, n: number) {
 latinWall(k, w, 22.32);
 for (let i = 0; i < n; i++) {
  const x = w * ((i + 0.5) / n - 0.5);
  for (const [y, h] of [
   [8.85, 3.06],
   [12.53, 1.41],
   [17.18, 3.18]
  ]) {
   face(k, x, y, 0.24, 1.88, h + 0.32, cream);
   face(k, x, y, 0.32, 1.56, h, pane);
   face(k, x, y, 0.38, 0.09, h, stone);
  }
 }
}
function arcade(k: Kit, street: boolean) {
 latinWall(k, street ? 17.48 : 16.62, street ? 23 : 22.48);
 for (const y of [7, 15.18]) {
  const door = street && y === 7;
  const spring = (door ? 5.76 : y === 7 ? 5.27 : 4.63) - 1.33;
  const shape = new Shape();
  shape.moveTo(-1.33, 0);
  shape.lineTo(1.33, 0);
  shape.absarc(0, spring, 1.33, 0, Math.PI, false);
  const arch = new ShapeGeometry(shape, 4);
  for (const x of [-3.34, 0, 3.34]) {
   k.add(arch, [x, y, 0.3], door ? 0x39251e : pane);
   face(k, x, y + spring, 0.41, 2.75, 0.15, cream);
   face(k, x, y + spring / 2, 0.41, 0.12, spring, cream);
  }
 }
 for (const s of [-1, 1]) {
  for (const x of [5.24, 7.91]) face(k, s * x, 14.28, 0.38, 0.53, 15.34, stone);
  for (const y of street ? [15.37] : [7.89, 15.37]) {
   face(k, s * 6.51, y + 1.8, 0.27, 1.64, 3.6, 0x926940);
   face(k, s * 6.51, y + 1.36, 0.43, 0.82, 2.72, cream);
  }
 }
 if (street) {
  face(k, 0, 14.14, 1.72, 17.46, 0.38, stone);
  for (const x of [-4.99, -1.67, 1.67, 4.99]) face(k, x, 10.63, 1.2, 0.78, 6.95, cream);
 }
}

export const distantFacades: Record<string, Maker> = {
 harbour(k) {
  if (import.meta.env.VITE_PORT_PILOT !== '1') breakwater(k, true);
 },
 parcs: k => parcs(k, true),
 lemail: k => lemail(k, true),
 valangines: k => valangines(k, true),
 latin: k => latin(k, wing, arcade),
 halles(k) {
  front(k, [-1.58, -66.61], [-5.7, -67.37], w => {
   face(k, w / 2, 10.31, 0.23, w, 0.75, 0xb98f5e);
   for (const x of [w / 2 - 1.13, w / 2, w / 2 + 1.13]) face(k, x, 12.06, 0.26, 0.855, 2.16, pane);
   for (const x of [w * 0.269, w * 0.731]) face(k, x, 7.64, 0.28, 1.36, 2.61, 0x2f382e);
  });
  for (const [a, b, c, d] of [
   [0.36, -64.52, -0.99, -64.81],
   [1.53, -65.23, 0.36, -64.52],
   [1.83, -66.58, 1.53, -65.23],
   [-0.99, -64.81, -1.72, -65.97],
   [-5.76, -67.11, -7.71, -66.45],
   [-7.71, -66.45, -9.17, -67.73]
  ])
   front(k, [a, b], [c, d], w => {
    face(k, w / 2, 10.31, 0.23, w, 0.75, 0xb98f5e);
    face(k, w / 2, 12.16, 0.25, w * 0.65, 2.25, pane);
   });
 },
 cadran(k) {
  // Clock hands and dials already live in the permanent scene.
  for (let i = 0; i < 4; i++)
   k.at([-33.027, 0, -140.651], Math.atan2(0.6809, 0.7325) + (i * Math.PI) / 2, () => {
    face(k, 0, 18.95, 3.43, 6.8, 19.42, 0xc9ad80);
    for (const y of [15.6, 21.1, 26.33]) face(k, 0, y, 3.58, 0.36, 1.19, 0x382d25);
    for (const y of [28.68, 33.39]) face(k, 0, y, 3.59, 7.24, 0.32, stone);
    for (const s of [-1, 1]) face(k, s * 1.37, 30.91, 3.53, 1.15, 3.2, 0x997749);
   });
 },
 duerrenmatt(k) {
  k.at([600, 0, -1200], Math.atan2(0.422, 0.907), () => {
   for (let j = 1; j < arc.length; j++)
    front(k, arc[j], arc[j - 1], w => {
     face(k, w / 2, 136.81, 0.24, w, 9.6, 0x68655f);
     face(k, w / 2, 141.67, 0.35, w, 0.19, 0xa7a39b);
     if (j === 4) face(k, w / 2, 139.05, 0.42, 2.04, 2.99, iron);
    });
   face(k, 1.77, 144.75, 9.13, 3.16, 6.64, pane);
   face(k, 9.13, 145.86, 9.66, 11.62, 8.66, 0xebe6da);
   for (const y of [143.49, 147.85]) for (const x of [6.08, 12.18]) face(k, x, y, 10, 2.41, 1.96, pane);
  });
 },
 observatoire(k) {
  k.at([1856.18, 0, -1062.53], 0.694, () => {
   k.post([0, 57.89, 0], 4.95, 4.95, 8.06, stone, 16);
   k.add(new SphereGeometry(5.03, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), [0, 62, 0], 0xbfc3c3, 'solid', [1, 0.924, 1]);
   for (let i = 0; i < 4; i++)
    k.at([0, 0, 0], (i * Math.PI) / 2, () => {
     for (const s of [-1, 1]) face(k, s * 0.37, 59.01, 5.11, 0.44, 2.19, pane);
    });
  });
  front(k, [1871.7, -1068.45], [1867.33, -1064.86], w => {
   face(k, w / 2, 57.64, 0.34, w, 7.16, stone);
   for (const x of [w * 0.31, w * 0.69]) face(k, x, 58.89, 0.58, 1.28, 2.61, pane);
  });
  front(k, [1865.92, -1066.07], [1863.01, -1063.79], w => face(k, w / 2, 58.7, 0.57, 1.91, 3.44, 0x553a29));
 }
};
