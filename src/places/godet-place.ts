import {roadCanvas} from '../app/phone';
import {floatNormals} from '../rendering/vertexStorage';
import * as T from 'three';
import {type Geography} from '../data/geography';
import {mappedSheet} from '../roads/streets';
import {along} from './borel-place';
import {type XY, Kit, type Place, iron} from './shared/kit';

const quay: XY[] = [
 [-353, 54.1],
 [-338.8, 48.7],
 [-329.4, 45.6],
 [-313.2, 41.3],
 [-299.4, 38.3],
 [-286.5, 35.4],
 [-268.6, 32.4],
 [-247.9, 30],
 [-227.9, 29.1],
 [-216, 29.1],
 [-205.8, 30.1],
 [-182.6, 34.6],
 [-162.4, 39.9],
 [-140.2, 48.9],
 [-62.1, 83.2],
 [-60.2, 84]
];
const service: XY[] = [
 [-311.3, 16.2],
 [-303.1, 21.6],
 [-299.6, 22.2],
 [-295.2, 23],
 [-275.3, 20.4],
 [-236, 15.2],
 [-203.9, 16.4],
 [-186.7, 18.1],
 [-166.1, 23.3],
 [-139.4, 33.9],
 [-134.3, 35.9],
 [-60.2, 69.7],
 [-53.1, 70]
];
const lanePaint = '#f2ead5',
 yellow = '#dcba58';
export const godetWays = new Set([
 53179417, 865754583, 865754584, 865754592, 865754593, 865754594, 1240392503, 32795529, 962059294, 961702694, 865754585,
 865754591, 1158128719, 1125449175, 1125449176, 1314736881, 1314736882, 1360378911, 1360378912, 1360378913, 1360378914
]);
const half = (x: number) =>
 6.07 +
 1.21 *
  Math.max(
   T.MathUtils.smoothstep(x, -303, -286) * (1 - T.MathUtils.smoothstep(x, -217, -197)),
   T.MathUtils.smoothstep(x, -186, -166) * (1 - T.MathUtils.smoothstep(x, -145, -126))
  );
const centre = (x: number) => along(quay, x) - 0.61;
export function godetSurface(g: Geography) {
 for (const id of godetWays) g.surfaceAreaIds?.add(id);
 const {canvas, ctx} = roadCanvas(3100, 950, 10, 3580, -50);
 ctx.lineJoin = 'round';
 function line(points: XY[], w: number, c: string, dash: number[] = []) {
  ctx.beginPath();
  ctx.lineWidth = w;
  ctx.strokeStyle = c;
  ctx.setLineDash(dash);
  for (const [x, z] of points) ctx.lineTo(x, z);
  ctx.stroke();
 }
 function row(a: number, b: number, offset: (x: number) => number) {
  const p: XY[] = [];
  for (let x = a; x <= b; x++) p.push([x, centre(x) + offset(x)]);
  return p;
 }
 function surface(delta: number, c: string) {
  const outer = row(-353, -60, x => -half(x) - delta),
   inner = row(-353, -60, x => half(x) + delta);
  ctx.beginPath();
  ctx.fillStyle = c;
  for (const [x, z] of [...outer, ...inner.reverse()]) ctx.lineTo(x, z);
  ctx.closePath();
  ctx.fill();
 }
 const apron: XY[] = [
  [-311.3, 16.2],
  [-308.7, 28.3],
  [-306.3, 34.5],
  [-299.4, 38.3]
 ];
 const fork: XY[] = [
  [-311.3, 16.2],
  [-315.8, 27.5],
  [-320, 33.7],
  [-329.4, 45.6]
 ];
 const slip: XY[] = [
  [-311.3, 16.2],
  [-303.3, 27.1],
  [-297.1, 30.9],
  [-286.5, 35.4]
 ];
 const oriette: XY[] = [
  [-203.9, 16.4],
  [-205.8, 30.1]
 ];
 const turn: XY[] = [
  [-140.2, 48.9],
  [-134.3, 35.9],
  [-131.3, 29.4]
 ];
 line(service, 10.4, '#b8b1a3');
 surface(0.54, '#b1aba1');
 for (let x = -302; x < -63; x++) {
  line(
   [
    [x, along(service, x) + 1],
    [x, centre(x)]
   ],
   1.2,
   '#a8a292'
  );
 }
 line(apron, 12, '#a8a292');
 line(fork, 7, '#a8a292');
 line(slip, 7, '#a8a292');
 for (const [edge, colour] of [
  [0.25, '#d1ccbb'],
  [0, '#686a6c']
 ] as const) {
  surface(edge, colour);
  line(service, 4.57 + 2 * edge, edge ? colour : '#77787a');
  line(apron, 6.07 + 2 * edge, colour);
  line(turn, 5.2 + 2 * edge, colour);
  for (const link of [fork, slip, oriette]) line(link, 4.17 + 2 * edge, colour);
 }
 for (const s of [-1, 1]) {
  line(
   row(-351, -62, x => s * (half(x) - 1.31)),
   0.125,
   yellow,
   [2, 2.6]
  );
  line(
   row(-351, -62, x => s * (half(x) - 0.28)),
   0.106,
   lanePaint
  );
 }
 // A centre line between opposing traffic and the extra turn lanes.
 line(
  row(-352, -61, x => half(x) - 7.26),
  0.162,
  lanePaint
 );
 line(
  row(-350, -61, x => half(x) - 4.36),
  0.129,
  lanePaint,
  [2.8, 4]
 );
 for (const [a, b] of [
  [-289, -209],
  [-177, -143]
 ]) {
  line(
   row(a, b, x => 2.97 - half(x)),
   0.126,
   lanePaint,
   [2.8, 4]
  );
 }
 line(
  [
   [-310.7, 28.7],
   [-303.3, 27.1]
  ],
  2.75,
  yellow,
  [0.49, 0.51]
 );
 for (const [a, b] of [
  [-207, -188],
  [-326, -307]
 ]) {
  for (let x = a; x < b; x += 1.43) {
   const width = 1.57 * (1 - (x - a) / (b - a));
   line(
    [
     [x, centre(x) - 2.7],
     [x + width, centre(x) - 2.7 - width]
    ],
    0.35,
    lanePaint
   );
  }
 }
 for (const x of [-273, -223, -159, -111]) {
  for (const sign of [-1, 1]) {
   const z = centre(x) + sign * 2.65;
   ctx.save();
   ctx.translate(x, z);
   ctx.rotate(Math.atan2(centre(x + 1) - centre(x - 1), 2) + (sign < 0 ? Math.PI : 0));
   line(
    [
     [-1.82, 0],
     [1.36, 0]
    ],
    0.205,
    lanePaint
   );
   line(
    [
     [0.31, -0.51],
     [1.52, 0],
     [0.31, 0.51]
    ],
    0.206,
    lanePaint
   );
   ctx.restore();
  }
 }
 line(
  [
   [-131, 41.7],
   [-140.6, 37.7]
  ],
  3.35,
  yellow,
  [0.52, 0.52]
 );
 for (const x of [-283, -142, -65])
  line(
   [
    [x, centre(x) + 0.08],
    [x, centre(x) + half(x) - 1.23]
   ],
   0.39,
   lanePaint
  );
 const sheet = mappedSheet(g, canvas, 'Quai Philippe-Godet', -358, 5, 310, 95, 1);
 // Bridge the part of the coarse terrain grid that falls into the rail cutting.
 const p = sheet.geometry.attributes.position;
 for (let i = 0; i < p.count; i++) {
  const x = p.getX(i),
   z = p.getZ(i);
  const blend = T.MathUtils.smoothstep(z - centre(x), -5, 4);
  p.setY(i, Math.max(p.getY(i) + 0.075, 4.52 + 0.525 * blend));
 }
 floatNormals(sheet.geometry);
 return sheet;
}

export const place: Place = {draw: godet};
function godet(k: Kit) {
 for (const x of [-279, -241, -197, -158, -117, -80]) {
  const z = centre(x) - half(x) - 0.73;
  k.lamp(x, k.height(x, z) + 0.08, z, 5.64);
 }
 for (const x of [-288, -263, -237, -210, -180, -153, -122, -94, -68]) {
  const z = (centre(x) - half(x) + along(service, x) + 2.36) * 0.5;
  if (centre(x) - half(x) - z < 0.8) continue;
  const y = k.height(x, z);
  k.post([x, y + 0.12, z], 0.82, 0.84, 0.11, 0x514b3e, 12);
  k.trees.push([x, z, 2.17 + k.random() * 0.41, 1]);
 }
 for (const x of [-286, -145, -63]) {
  const z = centre(x) - half(x) - 0.51,
   y = k.height(x, z);
  k.post([x, y + 1.59, z], 0.071, 0.061, 3.24, iron);
  k.box([x, y + 3.08, z], [0.334, 1.07, 0.33], 0x222b29);
  for (let i = 0; i < 3; i++)
   k.add(
    new T.CircleGeometry(0.105, 10).rotateY(Math.PI / 2),
    [x + 0.171, y + 3.4 - 0.32 * i, z],
    i === 2 ? 0x4da960 : 0x353a34
   );
 }
}
