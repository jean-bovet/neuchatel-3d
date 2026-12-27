import {roadCanvas} from '../app/phone';
import {Kit, type Place, type XY} from './shared/kit';
import {roadSheet} from './shared/ground';
import {front} from './shared/craft';
import {motorcar} from '../moving/motorcar';
import {universityHoles, universitySheet} from '../roads/universityPass';

const centre: XY = [608.3, -310.1];
const west: XY[] = [
 [490, -234.8],
 [501, -241.9],
 [581.8, -293.85],
 [590.8, -299.1],
 [600, -306.3],
 [608.3, -310.1]
];
const east: XY[] = [
 centre,
 [624, -320.9],
 [632.9, -326.9],
 [652.7, -339.6],
 [692.9, -365.5],
 [711.7, -377.2],
 [740, -395.6]
];
const south: XY[] = [centre, [617.8, -295.1], [651.5, -245], [656, -238.4]];
const branches: [XY[], number][] = [
 [west, 13.6],
 [east, 13.6],
 [south, 7.5]
];

export const place: Place = {draw: avenue, sheet: premierMars};
function premierMars(k: Kit) {
 const {canvas, ctx: c} = roadCanvas(2700, 1900, 10, -4800, 4100);
 c.lineJoin = 'round';
 const stone = '#c9c4b9',
  road = '#65666a',
  white = '#e3e0cd';
 function line(path: XY[], w: number, color: string, dash: number[] = []) {
  c.lineWidth = w;
  c.strokeStyle = color;
  c.setLineDash(dash);
  c.beginPath();
  for (const [x, z] of path) c.lineTo(x, z);
  c.stroke();
 }
 function disk(r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(...centre, r, 0, 2 * Math.PI);
  c.fill();
 }
 // Wide apron on the park side, and a parking strip beside Pourtalès.
 line(
  [
   [581, -336],
   [603, -318]
  ],
  21,
  '#b8b3a8'
 );
 line(
  [
   [614, -300],
   [653, -242]
  ],
  27,
  '#aaa69c'
 );
 line(
  [
   [614, -290],
   [646, -241]
  ],
  6.7,
  '#888584'
 );
 for (let i = 0; i < 9; i++) {
  const x = 613 + i * 3.51,
   z = -289 + i * 5.36;
  line(
   [
    [x - 2.4, z + 1.6],
    [x + 2.4, z - 1.6]
   ],
   0.13,
   white
  );
 }
 for (const [x, z] of [
  [587, -328],
  [616.6, -283.1],
  [621.5, -276.2],
  [626.2, -268.5],
  [630.5, -261.7]
 ]) {
  c.fillStyle = '#615d48';
  c.beginPath();
  c.arc(x, z, 1.49, 0, Math.PI * 2);
  c.fill();
 }
 for (const extra of [5.3, 0.54, 0]) {
  const tone = extra > 1 ? '#b3ada3' : extra ? stone : road;
  for (const [path, w] of branches) line(path, w + extra, tone);
  disk(13.52 + extra / 2, tone);
 }
 // Blend wheel paths into the existing atlas before applying lane paint.
 c.save();
 for (const radius of [7.12, 8.76, 10.59, 12.23]) {
  for (const width of [0.88, 0.44]) {
   c.strokeStyle = 'rgba(32,30,27,.065)';
   c.lineWidth = width;
   c.beginPath();
   c.arc(...centre, radius, 0, 2 * Math.PI);
   c.stroke();
  }
 }
 c.restore();
 for (const path of [west.slice(0, 3), east.slice(2)]) {
  line(path, 0.16, white);
  for (const s of [-1, 1])
   line(
    path.map(([x, z]) => [x + 1.81 * s, z + 2.83 * s]),
    0.14,
    white,
    [2.7, 4.2]
   );
 }
 line(
  [
   [620, -291.7],
   [650, -247.3]
  ],
  0.16,
  white,
  [3.2, 4.4]
 );
 // Université, the platform on the park side of the avenue.
 const bay: XY[] = [];
 for (let i = 0; i <= 12; i++) {
  const u = 97 + i * 1.55,
   v = i % 2 ? 6.98 : 4.04;
  bay.push([608.3 + 0.839 * u - 0.544 * v, -310.1 - 0.544 * u - 0.839 * v]);
 }
 line(bay, 0.13, '#ecbf45');
 line(
  [
   [595.1, -301.9],
   [590, -298.3]
  ],
  0.81,
  stone
 );
 line(
  [
   [621, -318.7],
   [627.9, -323.6]
  ],
  0.81,
  stone
 );
 disk(6.1, stone);
 disk(4.55, '#97928c');
 c.strokeStyle = white;
 c.lineWidth = 0.14;
 c.setLineDash([2.5, 3.4]);
 c.beginPath();
 c.arc(...centre, 9.63, 0, 2 * Math.PI);
 c.stroke();
 for (const [a, b] of [
  [
   [489.2, -246.1],
   [499.2, -230.9]
  ],
  [
   [587.6, -305.3],
   [595.6, -292.9]
  ],
  [
   [613.8, -292.6],
   [622.9, -298.4]
  ],
  [
   [619.9, -327.5],
   [628.3, -314.7]
  ],
  [
   [707.1, -384.5],
   [716.4, -370.1]
  ],
  [
   [646.4, -241.6],
   [656.4, -248]
  ]
 ] as [XY, XY][])
  line([a, b], 3.25, '#e6c351', [0.53, 0.54]);
 for (const [a, b] of [
  [
   [596.9, -303.1],
   [600.2, -299]
  ],
  [
   [615.6, -321.2],
   [620.1, -315.8]
  ],
  [
   [617.8, -300.4],
   [614.2, -298.3]
  ]
 ] as [XY, XY][])
  line([a, b], 0.54, white, [0.46, 0.36]);
 universityHoles(c);
 return universitySheet(roadSheet(k, canvas, 615, -315, 270, 190));
}

function avenue(k: Kit) {
 universityStop(k);
 // Illustrative parked vehicles centred between the existing bay lines.
 k.fine(local => {
  for (const [style, paint] of [0x34475a, 0xbdbab2, 0x7e3632].entries()) {
   const bay = 2.5 + 2 * style,
    x = 613 + 3.51 * bay,
    z = -289 + 5.36 * bay;
   local.at([x, k.height(x, z) + 0.325, z], Math.atan2(1.6, 2.4) + style * Math.PI, () => {
    motorcar(local, paint, style, true);
   });
  }
 });
 const [x, z] = centre,
  h = k.height(x, z);
 k.post([x, h + 0.342, z], 5.98, 5.88, 0.13, 0xcec5b2, 64);
 k.post([x, h + 0.402, z], 4.43, 4.4, 0.059, 0x908c88, 64);
 // Split the curb into short sections and leave openings at crossings.
 for (const [a, b, width] of [
  [west[1], west[2], 6.91],
  [east[2], east[3], 6.91],
  [east[3], east[4], 6.91],
  [south[1], south[2], 3.85]
 ] as [XY, XY, number][]) {
  front(k, a, b, L => {
   for (const side of [-1, 1])
    for (let d = 3; d < L - 2.5; d += 1.2) {
     const u = (a[0] - b[0]) / L,
      v = (a[1] - b[1]) / L;
     const y = k.height(b[0] + d * u - side * width * v, b[1] + d * v + side * width * u);
     k.box([d, y + 0.343, side * width], [1.194, 0.154, 0.22], 0xbeb6a6);
    }
  });
 }
 for (const [x, z] of [
  [512, -239],
  [542, -259],
  [573, -279],
  [603, -325],
  [630, -316],
  [653, -330],
  [683, -349],
  [628, -288],
  [641, -269]
 ]) {
  k.lamp(x, k.height(x, z) + 0.33, z, 6.52);
 }
}

function universityStop(k: Kit) {
 const yaw = Math.atan2(-0.544, -0.839);
 for (let i = 0; i < 18; i++) {
  const u = 96 + i * 1.2,
   x = 608.3 + 0.839 * u - 0.544 * 7.37,
   z = -310.1 - 0.544 * u - 0.839 * 7.37,
   y = k.height(x, z);
  k.at([x, y + 0.32, z], yaw, () => {
   k.box([0, 0.056, 0], [1.192, 0.135, 0.24], 0xdad6c8);
   k.box([0, 0.045, 1.06], [1.201, 0.104, 1.96], 0xbdb9af);
   k.box([0, 0.105, 0.29], [1.198, 0.024, 0.24], 0xeee8cf);
  });
 }
 const x = 692.4,
  z = -377.7,
  h = k.height(x, z) + 0.33;
 k.at([x, h, z], yaw, () => {
  k.post([0, 1.55, 0], 0.055, 0.042, 3.1, 0x424543);
  k.box([0, 2.84, 0], [0.1, 0.59, 1.05], 0x6e9a32);
  for (const s of [-1, 1]) {
   k.box([0.055 * s, 2.82, 0], [0.024, 0.41, 0.968], 0xf3e8c9);
   k.box([0.07 * s, 2.9, 0], [0.018, 0.053, 0.72], 0x303537);
   for (let i = 0; i < 3; i++)
    k.box([0.07 * s, 2.737, -0.32 + 0.23 * i], [0.02, 0.106, 0.19], [0x9c3128, 0x1d7085, 0x425630][i]);
  }
  k.box([0, 1.49, -0.12], [0.46, 0.81, 0.08], 0x324644);
  k.box([0, 1.49, -0.165], [0.399, 0.74, 0.015], 0xe8e6d6);
  for (let i = 0; i < 12; i++) k.box([0, 1.19 + i * 0.053, -0.18], [0.34, 0.014, 0.012], 0x53575c);
 });
 for (const [u, v, coat] of [
  [102.9, 8.57, 0xa25031],
  [109.2, 8.28, 0x224e66],
  [110.1, 8.99, 0x646137]
 ]) {
  const x = 608.3 + 0.839 * u - 0.544 * v,
   z = -310.1 - 0.544 * u - 0.839 * v;
  k.at([x, k.height(x, z) + 0.42, z], yaw + 0.4 * ((u % 3) - 1.5), () => {
   for (const s of [-1, 1]) {
    k.bar([0.108 * s, 0.08, 0.065 * s], [0.085 * s, 0.89, 0], 0.078, 0x323540);
    k.box([0.108 * s, 0.045, 0.065 * s - 0.043], [0.139, 0.09, 0.254], 0x292324);
    k.bar([0.185 * s, 1.33, 0], [0.223 * s, 0.824, -0.05], 0.071, coat);
   }
   k.post([0, 1.085, 0], 0.225, 0.186, 0.59, coat, 9);
   k.post([0, 1.52, 0], 0.102, 0.135, 0.295, 0xc88c68, 10);
   k.post([0, 1.637, 0], 0.142, 0.096, 0.153, 0x493326, 9);
   k.box([0, 1.12, 0.203], [0.315, 0.416, 0.174], 0x3c3936);
  });
 }
}
