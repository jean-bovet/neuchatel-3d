import * as T from 'three';
import {Kit, type Place, cream, iron, stone, type XY} from './shared/kit';
import {front, sash} from './shared/craft';
import {strip, walk} from './shared/ground';

// Endpoints of the lake-facing survey planes, their eaves and projecting bays.
const row = [
 [696.74, -231.46, 685.51, -224.06, 16.3, 4, 0],
 [698.81, -235.36, 696.29, -233.73, 17.9, 1, 1],
 [703.74, -238.23, 699.01, -235.05, 16.7, 2, 1],
 [706.37, -240.43, 703.53, -238.54, 17.8, 1, 1],
 [709.2, -242.31, 706.37, -240.43, 17.7, 1, 2],
 [714.12, -245.19, 709.39, -242.02, 16.7, 2, 2],
 [716.46, -247.13, 713.94, -245.46, 17.6, 1, 2],
 [723, -250.29, 717.87, -246.89, 18, 2, 3],
 [726.91, -252.39, 723.24, -249.93, 16.3, 1, 3],
 [731.84, -256.17, 726.68, -252.74, 17.8, 2, 3],
 [734.74, -259.3, 732.12, -257.57, 19.5, 1, 4],
 [739.97, -261.15, 735.49, -258.15, 16.3, 2, 4],
 [742.19, -264.22, 739.23, -262.26, 19.5, 1, 4],
 [744.94, -266.04, 742.19, -264.22, 19.5, 1, 5],
 [750.34, -268.1, 745.65, -264.96, 16.3, 2, 5],
 [752.29, -270.88, 749.65, -269.14, 19.5, 1, 5],
 [756.44, -271.17, 754.32, -269.75, 16.9, 1, 6],
 [760.61, -274.57, 756.26, -271.73, 19.2, 2, 6],
 [765.63, -277.33, 760.89, -274.15, 16.9, 2, 6]
];
const plaster = [0xdcc6a5, 0xb8c6be, 0xead7ad, 0xe0b699, 0xdbc4a5, 0xeddbb5, 0xb9cabc];

function balcony(k: Kit, x: number, y: number, w: number, plants: boolean) {
 k.box([x, y, 0.92], [w + 0.23, 0.17, 1.69], cream);
 for (const h of [0.24, 1.07]) k.box([x, y + h, 1.67], [w, 0.05, 0.064], iron);
 const count = Math.ceil(w / 0.223);
 for (let j = 0; j <= count; j++) k.box([x + w * (j / count - 0.5), y + 0.61, 1.67], [0.027, 0.95, 0.036], iron);
 // The paired rings sit between the uprights, inside the handrail.
 const r = (w / count) * 0.47;
 const ring = new T.RingGeometry(r - 0.018, r + 0.006, 10);
 for (let j = 0; j < count; j++) {
  const u = x + w * ((j + 0.5) / count - 0.5);
  for (const h of [0.38, 0.9]) k.add(ring, [u, y + h, 1.67], iron);
  if (j % 2 === 1) k.box([u + (w / count) * 0.5, y + 0.64, 1.67], [0.084, 0.084, 0.059], 0x735943);
 }
 k.box([x, y + 1.117, 1.67], [w + 0.09, 0.044, 0.095], 0x634533);
 k.box([x, y - 0.12, 1.69], [w + 0.17, 0.079, 0.107], stone);
 for (const s of [-1, 1]) {
  const u = x + (s * w) / 2;
  k.box([u, y + 1.07, 0.94], [0.051, 0.053, 1.49], iron);
  for (let j = 0; j < 6; j++) k.box([u, y + 0.59, 0.39 + 0.212 * j], [0.031, 0.94, 0.03], iron);
  k.bar([u - s * 0.28, y - 0.65, 0.22], [u - s * 0.28, y - 0.09, 1.33], 0.075, stone);
  k.box([u - s * 0.28, y - 0.22, 0.9], [0.22, 0.19, 1.21], stone);
  k.box([u - s * 0.28, y - 0.5, 0.35], [0.25, 0.65, 0.26], cream);
 }
 if (plants) {
  k.box([x, y + 0.91, 1.83], [1.54, 0.24, 0.29], 0x93533d);
  k.summer(b => {
   for (let j = -4; j <= 4; j++) {
    b.add(new T.IcosahedronGeometry(0.155), [x + 0.17 * j, y + 1.08, 1.83], 0x536230, 'leaves');
    b.add(new T.IcosahedronGeometry(0.084), [x + 0.17 * j, y + 1.19, 1.9], j % 2 ? 0xbc3231 : 0xea595c, 'leaves');
   }
  });
 }
}

export const place: Place = {draw: balcons};
function balcons(k: Kit) {
 for (const [i, [a, b, c, d, wallTop, n, id]] of row.entries())
  front(k, [a, b], [c, d], L => {
   // Several wall charts continue behind the steep lower roof. Stop at its drip edge.
   const top = Math.min(wallTop, 16.3),
    floors = 4,
    base = 4.68,
    step = (top - base) / floors;
   const projecting = [0, 2, 5, 8, 11, 14, 18].includes(i);
   k.box([L / 2, (top + 3.6) / 2, 0.035], [L, top - 3.6, 0.21], plaster[id]);
   for (const h of [base, top - 0.32, top - 0.08]) k.box([L / 2, h, 0.15], [L + 0.12, 0.145, 0.42], cream);
   for (let f = 0; f < floors; f++) {
    const y = base + step * f;
    const terrace = projecting && f > 0 && f < 4;
    for (let j = 0; j < n; j++) {
     const x = ((j + 0.5) * L) / n;
     sash(
      k,
      x,
      y + (terrace ? 1.35 : 1.54),
      0.15,
      terrace ? 1.39 : 1.07,
      terrace ? 2.28 : 1.83,
      !projecting && L / n > 2.87 ? (id % 2 ? 0x40594e : 0x4d5961) : 0
     );
     k.box([x, y + 2.62, 0.31], [1.74, 0.125, 0.31], cream);
     if (f > 0) {
      k.box([x, y + 2.72, 0.36], [1.87, 0.079, 0.37], stone);
      k.box([x, y + 2.54, 0.41], [0.23, 0.32, 0.19], cream);
      for (const sign of [-1, 1])
       k.box(
        [x + sign * (terrace ? 0.79 : 0.63), y + (terrace ? 1.35 : 1.54), 0.276],
        [0.109, terrace ? 2.3 : 1.88, 0.18],
        cream
       );
     }
    }
    if (terrace) balcony(k, L / 2, y, Math.min(L - 0.35, 5.42), (f + id) % 3 === 0);
   }
  });
 strip(k, [689, -218], [769, -271], 15.21, 0x687e42, 0.15);
 strip(k, [697, -206], [777, -259], 12.4, 0x97958e, 0.18);
 front(k, [777, -259], [697, -206], L => {
  for (let i = 0; i < 36; i++) {
   const t = (i + 0.5) / 36;
   const y = k.height(697 + 80 * t, -206 - 53 * t);
   k.box([t * L, y + 0.275, -1.81], [0.085, 0.025, 4.48], cream);
  }
 });
 for (const [x, z, r] of [
  [699, -226, 2.39],
  [710, -236, 2.83],
  [725, -241, 4.25],
  [741, -249, 4.72],
  [748, -256, 3.56],
  [757, -263, 3.3]
 ]) {
  k.trees.push([x, z, r]);
 }
 for (const [a, b] of [
  [
   [685, -224.7],
   [692.5, -211.6]
  ],
  [
   [692.5, -211.6],
   [773.8, -266]
  ],
  [
   [773.8, -266],
   [765.3, -278.1]
  ]
 ] as [XY, XY][]) {
  front(k, a, b, L => {
   const n = Math.ceil(L / 1.24);
   for (let j = 0; j < n; j++) {
    const t = (j + 0.5) / n,
     y = k.height(b[0] + (a[0] - b[0]) * t, b[1] + (a[1] - b[1]) * t);
    k.box([t * L, y + 0.88, 0], [L / n + 0.023, 1.38, 0.82], 0x43552c, 'leaves');
    for (const dx of [-0.4, 0, 0.4]) {
     const r = 0.42 + k.random() * 0.12;
     k.add(
      new T.IcosahedronGeometry(r, 1).scale(1, 0.89, 1.16),
      [t * L + dx, y + 1.32, 0],
      k.random() > 0.5 ? 0x4d6937 : 0x536d35,
      'leaves'
     );
    }
   }
  });
 }
 for (const [x, z] of [
  [709, -233],
  [754, -261],
  [765, -267]
 ]) {
  const arc: XY[] = [];
  for (let i = 0; i <= 20; i++)
   arc.push([x + 3.65 * Math.sin((i * Math.PI) / 10), z + 3.65 * Math.cos((i * Math.PI) / 10)]);
  walk(k, arc, 0.88, 0xd2b990, 0.21);
 }
}
