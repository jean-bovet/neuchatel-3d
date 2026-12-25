import {sampleHeight, type Geography} from '../data/geography';
import {roadOffsets} from '../ground/terrain';
import type {Pavements} from './pavements';
import {mazelCrossings} from './eastRoads';

// Outer asphalt contours of the merged routes and discs in giratoires-place.ts,
// traced clockwise in its four-units-per-metre frame. Leave the sheet
// boundaries, parking entrances and narrow painted splitter open.
const outlines = [
 [
  [599, 179.5],
  [463, 264.5],
  [468, 274],
  [472, 290],
  [471, 306.5],
  [468, 316.5],
  [464, 325],
  [479.5, 359.5],
  [501.5, 402],
  [544, 502]
 ],
 [
  [443, 455],
  [416, 385],
  [409.5, 373.5],
  [398, 348],
  [388.5, 344],
  [380.5, 338],
  [244.5, 376.5],
  [238.5, 379.5],
  [230, 386],
  [223.5, 392.5],
  [220.5, 397],
  [205.5, 411.5],
  [194, 420],
  [183, 426],
  [170, 430.5],
  [156.5, 432],
  [2, 483]
 ],
 [
  [2, 430],
  [99.5, 389],
  [112, 374.5],
  [121.5, 357.5],
  [119.5, 354.5],
  [97.5, 337.5],
  [6, 257]
 ],
 [
  [6, 214],
  [72, 272.5],
  [93.5, 288.5],
  [117.5, 303.5],
  [137.5, 313.5],
  [161.5, 322],
  [172.5, 324.5],
  [188.5, 326.5],
  [207.5, 326],
  [276, 308],
  [355.5, 285.5],
  [362, 281],
  [364, 273.5],
  [372, 260],
  [378, 253.5],
  [387.5, 246.5],
  [400.5, 241],
  [410.5, 239],
  [421.5, 239],
  [433, 241.5],
  [440.5, 236],
  [595, 139]
 ]
];

const refuge = [
 [461, 390],
 [441, 346],
 [433, 349],
 [445, 374],
 [451, 390]
];

function ramp(x: number, z: number) {
 let factor = 1;
 for (const [u, v, a, w] of mazelCrossings) {
  const dx = (x - 1220) * 4 - u,
   dz = (z + 730) * 4 - v;
  if (Math.abs(dz * Math.cos(a) - dx * Math.sin(a)) > w / 2 + 7) continue;
  factor = Math.min(factor, Math.max(0, (Math.abs(dx * Math.cos(a) + dz * Math.sin(a)) - 9) / 5));
 }
 return factor;
}

export function eastKerbs(g: Geography, paving: Pavements, ways: ReadonlyMap<number, unknown>) {
 // Sample at the custom surface height. Keep these instances in the same
 // batch as the network pavements, including their contact shadows.
 function edge(path: number[][], width: number, lift: number) {
  const offsets = roadOffsets(path, width);
  paving.breakPath();
  let along = 0;
  for (let i = 1; i < path.length; i++) {
   const [a, b] = path[i - 1],
    [u, v] = path[i],
    length = Math.hypot(u - a, v - b);
   const count = Math.ceil(length / 0.85);
   for (let j = i === 1 ? 0 : 1; j <= count; j++) {
    const t = j / count,
     x = a + (u - a) * t,
     z = b + (v - b) * t;
    const offset = (k: number) => offsets[i - 1][k] * (1 - t) + offsets[i][k] * t;
    const dx = offset(0),
     dz = offset(1),
     h = sampleHeight(g, x, z, true);
    const delta = sampleHeight(g, x + dx, z + dz, true) - h;
    const rise =
     0.018 + 0.102 * Math.min(1, along + t * length, i === path.length - 1 ? (1 - t) * length : 1, ramp(x, z));
    paving.add(x, h + lift, z, along + t * length, dx, dz, rise, delta > 0.06 ? delta : Math.min(-0.16, delta - 0.16));
   }
   along += length;
  }
 }
 if (ways.has(234866478)) {
  const local = (path: number[][]) => path.map(([x, z]) => [1220 + x / 4, -730 + z / 4]);
  for (const path of outlines) edge(local(path), -1.75, 0.32);
  // Both sides of the two-metre pedestrian refuge turn around its nose.
  edge(local(refuge), -0.8, 0.32);
 }
 // Match the 7.29 m custom carriageway in rouge-place.ts. Leave gaps at the
 // mapped intersections, the east-side access and the footway at the top.
 if (ways.has(32538647)) {
  const length = Math.hypot(51, 120);
  for (const side of [-1, 1]) {
   const point = (d: number) => [
    1065 + (-51 * d + 120 * side * 3.645) / length,
    -398 + (-120 * d - 51 * side * 3.645) / length
   ];
   const spans =
    side === 1
     ? [
        [18, 57],
        [70, 87],
        [98, 119]
       ]
     : [
        [18, 57],
        [70, 119]
       ];
   for (const [a, b] of spans) edge([point(a), point(b)], side * 2.5, 0.329);
  }
 }
}
