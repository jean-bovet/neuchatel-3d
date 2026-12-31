import {Quaternion, Vector3} from 'three';
import type {Kit, Place, XY} from './shared/kit';
import {unitBox} from './shared/batch';
import {front} from './shared/craft';
import {strip} from './shared/ground';

// The garden over the Roman baths of Serrières, beside Rue Martenet. Nothing
// Roman is drawn: the author's photograph of 2026 shows no bared
// masonry, only a walled garden of gravel beds, a paved corner and a long
// panel. The plan is read off SWISSIMAGE; heights are estimates and the
// terraces are left on the model's slope.
// See docs/places/thermes-serrieres.md.
export const wall: XY[] = [
 [-1746.6, 911.6],
 [-1752, 914.4],
 [-1757, 917.2],
 [-1761.5, 919.9],
 [-1764, 922],
 [-1764.8, 924.6],
 [-1763.6, 927.6],
 [-1760.5, 930.4],
 [-1756, 932.9],
 [-1751, 935.6],
 [-1746.5, 938.2],
 [-1742.6, 940.4]
];
// Beds as strips: two ends, the width and the colour.
const red = 0x8f5f4e,
 pale = 0xbdb199;
const beds = [
 [-1758.6, 921.9, -1750.2, 918.3, 4.2, red],
 [-1755, 925.2, -1750.6, 923.6, 2.6, red],
 [-1751.5, 933.2, -1747, 931.6, 4.6, red],
 [-1748, 935.3, -1744.6, 937.3, 2.6, red],
 [-1763.4, 924.6, -1758.6, 924.4, 3.6, pale],
 [-1744.8, 929.2, -1743.6, 937.2, 4.2, pale],
 [-1758.6, 929.2, -1754.8, 931, 4.4, 0x8f8f88]
];
export const panel: XY[] = [
 [-1758.3, 922.5],
 [-1754.8, 921.1]
];

function draw(k: Kit) {
 // The rubble wall on the two streets, stepping down the slope.
 for (let i = 1; i < wall.length; i++) {
  const a = wall[i - 1],
   b = wall[i],
   low = Math.min(k.height(...a), k.height(...b)),
   high = Math.max(k.height(...a), k.height(...b));
  front(k, a, b, L => k.box([L / 2, (low + high) / 2, 0], [L + 0.3, high - low + 1.5, 0.35], 0x86837a));
 }
 // Gravel, not paving: the strips go with the plain solid parts.
 const plain = {height: (x: number, z: number) => k.height(x, z), pavement: k} as unknown as Kit;
 for (const [x, z, u, v, width, colour] of beds) strip(plain, [x, z], [u, v], width, colour, 0.26);
 // The low wall on two sides of the paved corner.
 for (const [a, b] of [
  [
   [-1756.3, 927.3],
   [-1754, 933]
  ],
  [
   [-1754, 933],
   [-1759.4, 930.6]
  ]
 ] as XY[][]) {
  const y = (k.height(...a) + k.height(...b)) / 2;
  front(k, a, b, L => k.box([L / 2, y, 0], [L, 1.3, 0.35], 0x77756e));
 }
 // The panel: a white board leaning back on two posts, with a plain red title.
 const y = k.height(-1756.5, 921.8),
  lean = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -1);
 front(k, ...(panel as [XY, XY]), L => {
  k.add(unitBox, [L / 2, y + 0.95, 0], 0xecebe6, 'solid', [L, 0.9, 0.04], lean);
  for (const x of [0.5, L - 0.5]) k.box([x, y + 0.4, -0.1], [0.08, 1, 0.08], 0x55585a);
  k.fine(near => near.add(unitBox, [L / 2, y + 1.137, -0.236], 0xb5352c, 'solid', [1.5, 0.07, 0.045], lean));
 });
}

export const place: Place = {draw};
