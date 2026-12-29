import * as T from 'three';
import {type Kit, type Place, type XY, iron, stone} from './shared/kit';
import {strip, walk} from './shared/ground';
import {platform} from './puryPlatforms';
import {puryLane} from '../roads/centralRoads';
import {gradePury} from '../roads/puryPass';
// Level the ground around the subway openings before any place measures it.
export const place: Place = {draw: pury, grade: g => gradePury(g.coreTerrain!)};
function pury(k: Kit) {
 const road = 0x757471,
  pale = 0xc2b8a7;
 // Fill to the shop thresholds on both sides of the pavilion.
 // Keep the west edge of the forecourt clear of the subway ramp.
 strip(k, [46, 4], [53.6, 51.23], 57, 0x998f81, 0.212);
 strip(k, [62.65, 49.94], [64.3, 60.2], 38.7, 0x998f81, 0.212);
 strip(k, [63.15, 60.2], [67.9, 89.73], 41, 0x998f81, 0.212);
 strip(k, [38, 81], [39.6, 94.3], 13, 0x998f81, 0.212);
 strip(k, [62, 6], [86, 86], 10.8, 0xb1a796, 0.246);
 strip(k, [50, 14], [51.6, 54], 24, 0xa59d90, 0.236);
 for (let i = 0; i < 7; i++) strip(k, [40 + i * 3.45, 18], [41 + i * 3.45, i < 2 ? 53 : 63], 0.16, pale, 0.27);
 for (let i = 0; i < 11; i++) strip(k, [i > 8 ? 45 : 40, 20 + i * 4], [62, 19 + i * 4], 0.17, pale, 0.28);
 for (const d of [-1, 1]) strip(k, [62 + d * 0.15, 8], [75 + d * 0.15, 56], 0.107, 0x645d54, 0.266);
 walk(k, puryLane, 9, road, 0.29, 'asphalt');
 walk(
  k,
  [
   [-23.6, 17.35],
   [37, 42]
  ],
  12,
  road,
  0.3,
  'asphalt',
  1.5
 );
 walk(
  k,
  [
   [18, 98],
   [87, 94]
  ],
  11,
  road,
  0.28,
  'asphalt'
 );
 // Asphalt under the measured length of the crossings around the square,
 // where the modelled carriageway is narrower than the painted bars. Ends
 // read from the swisstopo SWISSIMAGE orthophoto, to about half a metre.
 // Flare into the quay beyond the stop line. Follow the two outer
 // ends of the crossing instead of ending the asphalt in square corners.
 walk(
  k,
  [
   [20, 94.4],
   [20, 93.4],
   [20, 91.5],
   [20, 87.5],
   [20, 85.1]
  ],
  [22, 19, 16.2, 14.8, 9.8],
  road,
  0.294,
  'asphalt',
  1.2
 );
 for (const [a, b] of [
  [
   [-30.5, 24.95],
   [-20.3, 28.65]
  ],
  [
   [-51.2, 73.7],
   [-40.8, 78.75]
  ],
  [
   [86.5, 85.4],
   [91.3, 96.6]
  ],
  [
   [80.1, 100.4],
   [89, 100.4]
  ]
 ] as XY[][])
  walk(k, [a, b], 4.4, road, 0.2, 'asphalt', 2.2);
 platform(k, [51, 96.09], [87, 94], -1);
 platform(k, [5, 29], [37, 42], 1);
 // Continue the platform paving to the apron and the double line.
 // Fit the tapers to the modelled stops, using the existing gutter lift.
 walk(
  k,
  [
   [29, 90.82],
   [33.85, 89.42]
  ],
  [2.5, 4.68],
  0xada490,
  0.312,
  'solid',
  2.4
 );
 walk(
  k,
  [
   [17.65, 42.33],
   [23.97, 44.62]
  ],
  [4.68, 3.9],
  0xada490,
  0.312,
  'solid',
  2.4
 );
 // Tapered, flush refuge between the two skew crossings at the bus exit.
 walk(
  k,
  [
   [19.42, 87.6],
   [19.5, 91.12],
   [19.56, 91.52]
  ],
  [0.38, 1.94, 1.55],
  0xbfb7a6,
  0.335,
  'solid',
  0.46
 );
 walk(
  k,
  [
   [19.42, 88.07],
   [19.5, 91.18]
  ],
  [0.22, 1.48],
  0x918b80,
  0.348,
  'solid',
  0.46
 );
 // Carry the two Rue du Seyon drainage lines across the paving joint.
 walk(
  k,
  [
   [48, 0],
   [49.65, 12]
  ],
  [16.91, 18],
  0xb6ab99,
  0.336,
  'solid',
  1.5
 );
 for (const side of [-1, 1]) {
  strip(k, [48 + side * 5.44, 0], [49.65 + side * 5.8, 12], 0.32, 0x807a71, 0.365);
  for (const dx of [2, 5]) {
   const x = 49.4 + side * dx,
    y = k.height(x, 10) + 0.31;
   k.post([x, y + 0.39, 10], 0.094, 0.08, 0.86, iron, 8);
   k.post([x, y + 0.71, 10], 0.087, 0.087, 0.054, pale, 8);
  }
 }
 for (const [x, z, r] of [
  [44, 80, 5],
  [61, 81, 5.3],
  [32, 84, 3],
  [71, 84, 3],
  [39, 70, 2.1], // Approximate bed east of the curved walk on SWISSIMAGE.
  [66, 68, 2.9]
 ])
  k.trees.push([x, z, r]);
 strip(k, [39, 82], [44, 63], 5, 0x628044, 0.36);
 for (const x of [36, 55]) strip(k, [x, 81], [x + 12, 80.6], 6, 0x577441, 0.34);
 strip(k, [51, 87], [51, 73], 5, pale, 0.29);
 for (const x of [46, 61]) k.bench(x, k.height(x, 72) + 0.23, 72, x === 46 ? 1.57 : -1.57);
 strip(k, [68, 82], [65, 62], 6, 0x647d40, 0.32);
 const y = k.height(51, 71) + 0.22;
 k.at([51, y, 71], Math.PI, () => {
  for (const [h, w, b] of [
   [0.17, 4, 0.34],
   [0.52, 3, 0.4],
   [1.9, 1.88, 2.5],
   [3.25, 2.3, 0.32]
  ])
   k.box([0, h, 0], [w, b, w], stone);
  const bronze = 0x42554a;
  for (const s of [-1, 1]) {
   k.bar([s * 0.23, 3.4, 0], [s * 0.18, 4.55, 0], 0.145, bronze);
   k.bar([s * 0.32, 5.54, 0], [s * 0.48, 4.85, 0.32], 0.133, bronze);
  }
  k.post([0, 4.97, 0], 0.5, 0.37, 1.34, bronze);
  k.add(new T.SphereGeometry(0.26, 10, 8).scale(0.89, 1.22, 1), [0, 5.9, 0], bronze);
 });
 for (const [x, z] of [
  [40, 51],
  [64, 49],
  [63, 77],
  [40, 78],
  [28, 36]
 ])
  k.lamp(x, k.height(x, z) + 0.22, z, 5);
}
