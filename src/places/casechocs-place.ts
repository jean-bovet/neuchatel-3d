import {type Kit, type Place, type XY, glass} from './shared/kit';
import {front} from './shared/craft';

// La Case à Chocs, the concert hall in the former Müller brewery between
// Quai Philippe-Godet and Rue de l'Évole. Survey 700EBF3C keeps every volume;
// buildings.ts gives each its colour. The covered drive, the steps and the
// boards under its soffit belong to perrierPass. Every wall below is a
// surveyed face: local x runs along it and +z faces out. Window sizes and
// spacing are estimates. See docs/places/case-a-chocs.md.
const white = 0xe4e2da,
 channel = 0x9cc2b4,
 rib = 0x8fb0a6,
 dark = 0x2c2f32,
 steel = 0x6f8794,
 fence = 0x7f8587,
 timber = 0x8a6a4a,
 yellow = 0xe2cd4a,
 brick = 0x9a4f3d,
 sky = 0xcfd6d8;
const quay: XY = [-509.09, 135.35],
 east: XY = [-472.9, 111.4];

// Plain block letters, three dots wide and five high, top row first.
const dots: Record<string, number> = {C: 31015, A: 31725, S: 31183, E: 31207, H: 23533, O: 31599};
/** The venue's name in white dots of `s` metres, from its lower left corner. */
export function letters(k: Kit, text: string, x: number, y: number, z: number, s: number) {
 [...text].forEach((char, i) => {
  const bits = dots[char === 'À' ? 'A' : char] ?? 0,
   left = x + i * 4 * s;
  if (char === 'À') k.box([left + s, y + 6.1 * s, z], [s, 0.6 * s, 0.03], white);
  for (let row = 0; row < 5; row++)
   for (let col = 0; col < 3; col++)
    if ((bits >> (14 - row * 3 - col)) & 1)
     k.box([left + (col + 0.5) * s, y + (4.5 - row) * s, z], [s, s, 0.03], white);
 });
}

function pane(k: Kit, x: number, y: number, w: number, h: number, frame = white, z = 0) {
 k.box([x, y, z + 0.05], [w, h, 0.08], glass, 'pane');
 k.fine(near => {
  for (const s of [-1, 1]) {
   near.box([x + (s * w) / 2, y, z + 0.08], [0.09, h + 0.09, 0.1], frame);
   near.box([x, y + (s * h) / 2, z + 0.08], [w, 0.09, 0.1], frame);
  }
 });
}

// The quay front of the hall, from the theatre corner: profiled glass above a
// white band, as the public photograph of the entrance shows at its west end.
function hall(k: Kit) {
 front(k, east, quay, L => {
  k.box([L / 2, 13.9, 0.05], [L - 0.4, 4, 0.1], channel);
  for (const [y, h, d] of [
   [11.8, 0.16, 0.24],
   [16.05, 0.3, 0.3]
  ])
   k.box([L / 2, y, d / 2], [L, h, d], white);
  for (let x = 2.2; x < L; x += 3.56) pane(k, x, 13.2, 0.75, 1.4, white, 0.07);
  k.fine(near => {
   for (let x = 0.5; x < L; x += 0.5) near.box([x, 13.9, 0.11], [0.04, 4, 0.04], rib);
   // The name on the blue board of the drive, half a metre in.
   letters(near, 'CASE À CHOCS', 1.4, 8.17, -0.47, 0.08);
   // A bollard keeps cars out of the drive.
   near.post([4.6, 4.75, 2.4], 0.09, 0.09, 1, dark, 8);
  });
  // The blade sign on the pier beside the theatre.
  k.box([0.45, 7.2, 0.7], [0.1, 2.4, 1.1], 0x1f6d9c);
  k.box([0.45, 7.2, 1.45], [0.1, 2.4, 0.4], 0x7c1f36);
  // Interpreted east of the first bay: shop windows between rendered piers.
  for (let x = 12.2; x < L - 2; x += 5.1) {
   k.box([x, 6.75, 0.04], [4.1, 2.7, 0.08], glass);
   k.fine(near => {
    for (const y of [5.36, 8.14]) near.box([x, y, 0.07], [4.3, 0.12, 0.14], 0xd9c79a);
    for (const dx of [-1.37, 0, 1.37]) near.box([x + dx, 6.75, 0.09], [0.07, 2.7, 0.08], 0xd9c79a);
   });
  }
  roof(k);
 });
}

// SWISSIMAGE: a framed rooflight on the hall, domes on the lower roofs, the
// brewery's brick chimney and a parasol on the terrace. Heights are estimates.
function roof(k: Kit) {
 k.box([3.2, 16.4, -8.2], [5, 0.4, 3.6], white);
 k.box([3.2, 16.62, -8.2], [4.4, 0.06, 3], glass);
 for (const [x, z] of [
  [15.5, 21.9],
  [13.5, 18.8],
  [22.7, 16.5],
  [37.5, 25.7],
  [44.7, 19.2],
  [50.7, 20]
 ])
  k.box([x, 10.4, -z], [1.5, 0.4, 1.5], sky);
 k.post([9.7, 13.7, -16.9], 0.75, 0.6, 7, brick, 10);
 k.fine(near => near.post([9.7, 17.3, -16.9], 0.68, 0.68, 0.2, 0x6f3a2e, 10));
 k.summer(out => {
  out.post([13.1, 11.4, -36], 0.04, 0.04, 2.4, dark, 6);
  out.post([13.1, 12.5, -36], 2.6, 0.05, 0.7, 0xeeeae0, 12);
 });
}

// The theatre wing beside the Seyon, from the author's photographs: an
// anthracite tower on the quay, and along the channel a terrace with a red
// wall, yellow panels under a timber gallery and glazed doors.
function theatre(k: Kit) {
 front(k, [-506.7, 137.7], [-521.1, 147.3], () => {
  // Interpreted: the windows and the door of the quay front.
  for (const x of [4.2, 9, 13.8]) pane(k, x, 9.4, 1.9, 1.4, dark);
  k.box([13.5, 5.4, 0.04], [1.6, 2.3, 0.08], glass);
  k.box([1.9, 12.02, -1.9], [4.3, 0.24, 4.3], 0x3f4245);
 });
 front(k, [-521.8, 146.3], [-536.3, 124.9], L => {
  k.box([8, 8.35, -0.06], [13.6, 1.1, 0.05], fence);
  k.box([8, 10.95, -0.95], [13.6, 0.1, 1.9], 0x8c8f90);
  for (let x = 2.9; x < 14; x += 2.26) k.box([x, 9.2, -1.72], [1.7, 1.9, 0.3], yellow);
  k.box([19, 9, -1.68], [4.2, 2.3, 0.3], glass, 'pane');
  pane(k, L - 1.7, 10.2, 1.1, 1.3);
  k.fine(near => {
   for (let x = 1.3; x < 15; x += 2.26) near.box([x, 9.35, -0.14], [0.12, 3.1, 0.12], timber);
   for (const y of [8.3, 8.85]) near.box([18.6, y, -0.06], [7.2, 0.05, 0.05], fence);
   for (let x = 15; x < 22.3; x += 1.2) near.box([x, 8.33, -0.06], [0.05, 1.05, 0.05], fence);
   near.box([L - 1.7, 8.4, 0.04], [0.6, 0.45, 0.06], 0x9a9c9c);
  });
 });
}

// The tall block: pink render from the author's photographs of the channel
// side, with the steel stair at its Évole end. The Évole side is interpreted.
function block(k: Kit) {
 front(k, [-551.4, 107.2], [-537.8, 92.9], () => {
  for (const x of [1.6, 3.9, 6.2]) for (const y of [14.6, 17.8, 21, 24.2]) pane(k, x, y, 1.2, 1.6);
  for (const x of [9.6, 12.2, 14.8, 17.4]) pane(k, x, 14.8, 1.5, 2.2);
 });
 front(k, [-535, 126.1], [-551.4, 107.2], () => {
  k.box([15.5, 9.5, 0.06], [18.6, 9, 0.12], 0xdad9d2);
  for (let x = 8; x < 24; x += 3) for (const y of [16.2, 19.2]) pane(k, x, y, 1.1, 1.5);
  for (const y of [13, 16, 19]) k.box([3.2, y, 0.75], [3.4, 0.1, 1.3], steel);
  for (const x of [1.55, 4.85]) k.box([x, 12, 1.35], [0.12, 16, 0.12], steel);
  k.fine(near => {
   for (const [i, y] of [10, 13, 16].entries())
    near.bar([i % 2 ? 4.7 : 1.7, y, 0.75], [i % 2 ? 1.7 : 4.7, y + 3, 0.75], 0.07, steel, 5);
   for (const y of [14, 17, 20]) near.box([3.2, y, 1.38], [3.4, 0.05, 0.05], steel);
  });
 });
 // Interpreted: the house on Évole.
 front(k, [-539.3, 92.9], [-528.5, 83.1], () => {
  for (const x of [2.2, 5.6, 9, 12.4]) pane(k, x, 13.9, 1.1, 1.5, 0xf0ebdd);
 });
}

function draw(k: Kit) {
 hall(k);
 theatre(k);
 block(k);
}

export const place: Place = {draw};
