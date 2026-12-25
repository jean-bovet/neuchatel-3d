import * as T from 'three';
import {type Kit, type Place, type XY, iron, glass} from './shared/kit';
import {front} from './shared/craft';

// Hôtel Palafitte. Sources, measurements and guesses are listed in
// docs/places/palafitte.md. Rear thresholds and orientations were traced on
// SWISSIMAGE in LV95, as half-metre samples from E2563840 N1206130.
// The first three rows stand in the lake, the last three on the shore.
const rows = [
 [
  [200, 323, -0.31],
  [210, 310, -0.15],
  [222, 302, 0],
  [232, 296, 0.12],
  [241, 291, 0.25],
  [251, 284, 0.4],
  [259, 277, 0.6],
  [266, 271, 0.82]
 ],
 [
  [332, 216, -0.05],
  [342, 213, 0.09],
  [350, 208, 0.26],
  [358, 202, 0.42],
  [365, 195, 0.58],
  [373, 187, 0.77]
 ],
 [
  [414, 158, 0.19],
  [424, 152, 0.34],
  [432, 145, 0.49],
  [440, 140, 0.59],
  [450, 133, 0.7],
  [460, 125, 0.94],
  [471, 117, 1.14],
  [484, 110, 1.37],
  [496, 101, 1.54],
  [509, 95, 1.77]
 ],
 [
  [160, 239, -0.22],
  [169, 229, 0],
  [180, 224, 0.22],
  [206, 205, 0.67]
 ],
 [
  [285, 152, 0.32],
  [293, 145, 0.45],
  [303, 141, 0.65],
  [315, 136, 0.86],
  [326, 133, 1.02],
  [338, 131, 1.22]
 ],
 [
  [354, 119, 0.61],
  [360, 108, 0.91],
  [365, 98, 1.16],
  [371, 88, 1.37]
 ]
];
const wood = 0x8b6142,
 deck = 0xa58a74,
 gravel = 0x77756c,
 zinc = 0xa9afb0,
 white = 0xe8e6df,
 rust = 0x6a4638,
 steel = 0x8d9799,
 hedge = 0x4c6f38,
 sedum = 0x6e6a4c,
 concrete = 0xcfcac0,
 paver = 0xa98672,
 lounger = 0xc59a5e;

// Suite 11.2 m long under a single pitch that rises towards the lake.
const length = 11.2,
 rear = 2.75,
 rise = 0.067,
 pitch = Math.atan(rise),
 lakeDeck = 2.5;
const shell = new T.BoxGeometry(4.7, 1, length).translate(0, 0.5, length / 2);
{
 const p = shell.attributes.position;
 for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, rear + rise * p.getZ(i));
 shell.computeVertexNormals();
}
const lid = new T.BoxGeometry(5, 0.16, 13.1).rotateX(-pitch),
 fascia = new T.BoxGeometry(5.14, 0.09, 13.24).rotateX(-pitch);
// The white surround of the loggia leans out over the terrace.
const fin = new T.BoxGeometry(0.16, 3.46, 1.05).translate(0, 1.73, 0);
{
 const p = fin.attributes.position;
 for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + p.getY(i) * 0.1);
 fin.computeVertexNormals();
}
const pile = new T.CylinderGeometry(1, 1, 1, 7, 1, true);

export const place: Place = {draw: palafitte};
function palafitte(k: Kit) {
 // Timber walk. A signed `side` rails that edge and `both` rails the two.
 function walk(a: XY, b: XY, y: number, width: number, piles: boolean, side = 0, both = false) {
  front(k, a, b, L => {
   k.box([L / 2, y - 0.15, 0], [L + width / 2, 0.3, width], deck);
   const edge = width / 2 - 0.08,
    sides = both ? [-1, 1] : side ? [side] : [];
   for (const s of sides) k.box([L / 2, y + 1.02, s * edge], [L + 0.2, 0.05, 0.05], steel);
   k.fine(f => {
    for (const s of sides) {
     const n = Math.max(1, Math.round(L / 3));
     for (let i = 0; i <= n; i++) f.box([(i * L) / n, y + 0.51, s * edge], [0.045, 1.02, 0.045], steel);
    }
   });
   if (!piles) return;
   for (const s of [-1, 1]) k.box([L / 2, y - 0.48, s * (width / 2 - 0.5)], [L + 0.4, 0.36, 0.18], iron);
   const n = Math.max(1, Math.round(L / 4.6));
   for (let i = 0; i < n; i++)
    for (const s of [-1, 1])
     k.add(pile, [((i + 0.5) * L) / n, y / 2 - 0.45, s * (width / 2 - 0.5)], rust, 'solid', [0.16, y + 0.3, 0.16]);
  });
 }
 const ends: XY[][] = [];
 for (const [index, row] of rows.entries()) {
  const lake = index < 3;
  const place = row.map(([u, v, yaw]) => ({
   x: 2640 + u / 2,
   z: -1630 + v / 2,
   yaw,
   sin: Math.sin(yaw),
   cos: Math.cos(yaw)
  }));
  // A shore row shares one terrace level just above its highest ground.
  const ground = place.map(p => [0, 6, 12, 15.2].map(d => k.height(p.x + d * p.sin, p.z + d * p.cos)));
  const y = lake ? lakeDeck : Math.max(...ground.flat()) + 0.35;
  const width = lake ? 3.4 : 1.9;
  const centre = place.map(({x, z, sin, cos}): XY => [x - (width / 2 + 0.5) * sin, z - (width / 2 + 0.5) * cos]);
  ends.push(centre);
  for (const [i, {x, z, yaw, sin, cos}] of place.entries()) {
   if (i) {
    const [a, b] = [centre[i - 1], centre[i]];
    // Rail the edge that faces away from the suites.
    const side = -Math.sign(sin * (b[1] - a[1]) + cos * (a[0] - b[0]));
    walk(a, b, y, width, lake, lake ? side : 0);
   }
   k.at([x, y, z], yaw, () => {
    k.box([0, -0.15, 6.65], [4.9, 0.3, 15.1], deck);
    k.add(shell, [0, 0, 0], wood);
    k.add(fascia, [0, 3.23, 6.35], zinc);
    k.add(lid, [0, 3.32, 6.35], gravel);
    // Loggia: glazing set back between the white cheeks.
    k.box([0, 1.5, length + 0.03], [4.4, 2.95, 0.06], glass, 'pane');
    for (const s of [-0.75, 0.75]) k.box([s, 1.5, length + 0.08], [0.07, 2.95, 0.07], iron);
    for (const s of [-1, 1]) k.add(fin, [s * 2.31, 0, length + 0.5], white);
    k.box([0, 3.3, 12.3], [4.78, 0.3, 0.14], white);
    // Service bay along the west side, shutter and strip window on the east.
    k.box([-2.9, 1.07, 4.6], [1.15, 2.75, 6.2], white);
    k.box([-2.9, 2.5, 4.6], [1.3, 0.1, 6.4], zinc);
    k.box([2.37, 1.45, 8.1], [0.07, 2.5, 0.95], white);
    k.box([2.37, 1.8, 4.4], [0.06, 0.85, 3.2], glass);
    // Entrance from the walk behind.
    k.box([0.6, 1.1, -0.03], [1, 2.2, 0.08], iron);
    k.box([0.2, 2.38, -0.55], [2.6, 0.08, 1.1], zinc);
    // Terrace rail. The lower wires and uprights appear only nearby.
    k.box([0, 1.02, 14.14], [4.9, 0.05, 0.05], steel);
    for (const s of [-1, 1]) {
     k.box([s * 2.42, 1.02, 13.2], [0.05, 0.05, 1.9], steel);
     k.box([s * 1.7, -0.48, 6.65], [0.2, 0.36, 15], iron);
    }
    const stations = lake ? [0.6, 4.9, 9.2, 13.5] : [1, 6.6, 12.2];
    const foot = (lake ? 0 : Math.min(...ground[i])) - y - 0.6;
    for (const t of stations) {
     if (lake) k.box([0, -0.46, t], [3.6, 0.3, 0.2], iron);
     for (const s of [-1, 1]) k.add(pile, [s * 1.7, (foot - 0.3) / 2, t], rust, 'solid', [0.17, -0.3 - foot, 0.17]);
    }
    if (!lake) {
     // Clipped hedge screening the terrace, rooted in the ground below.
     const base = ground[i][3] - y - 0.3;
     k.box([0, (base + 1.15) / 2, 15.2], [4.4, 1.15 - base, 1.5], hedge);
    }
    k.fine(f => {
     f.box([0, 0.52, 14.14], [4.9, 0.025, 0.025], steel);
     for (const s of [-2.42, -0.8, 0.8, 2.42]) f.box([s, 0.51, 14.14], [0.045, 1.02, 0.045], steel);
     for (const s of [-1, 1]) {
      f.box([s * 2.42, 0.51, 12.3], [0.045, 1.02, 0.045], steel);
      f.box([s * 0.95, 0.3, 13.25], [0.62, 0.06, 1.15], lounger);
      f.box([s * 0.95, 0.58, 12.66], [0.62, 0.6, 0.06], lounger);
     }
     if (!lake) return;
     // Bathing ladder from the terrace to the water.
     for (const s of [-0.23, 0.23]) f.box([-1.75 + s, -y / 2 + 0.35, 14.27], [0.045, y + 1.3, 0.045], steel);
     for (let j = 0; j < 4; j++) f.box([-1.75, -0.4 - j * 0.55, 14.27], [0.46, 0.04, 0.045], steel);
    });
   });
  }
 }
 // Shore links: one gangway reaches the west arc, a forked deck the other two.
 const fork: XY = [2829.5, -1546],
  west: XY = [2762, -1498];
 for (const [a, b] of [
  [[2812.5, -1549], fork],
  [fork, ends[2][0]],
  [fork, ends[1][5]],
  [[2757.5, -1521.5], west],
  [west, ends[0][7]]
 ] as [XY, XY][])
  walk(a, b, lakeDeck, 3.4, true, 0, true);

 // Reception bar, middle block and lakeside restaurant, stepping down to the quay.
 k.at([2756.2, 4.9, -1552.8], 0.62, () => {
  const block = (x: number, z: number, w: number, d: number, base: number, h: number, wall: number, cover: number) => {
   k.box([x, base + h / 2 - 2, z], [w, h + 4, d], wall);
   k.box([x, base + h + 0.08, z], [w + 0.5, 0.16, d + 0.5], zinc);
   k.box([x, base + h + 0.2, z], [w - 0.3, 0.12, d - 0.3], cover);
  };
  block(0, 0, 47, 9, 0, 6.8, wood, sedum);
  block(-9.7, 11.5, 19, 14, 0, 6.2, wood, sedum);
  block(-3.75, 25.3, 18, 13.6, -1.5, 4.6, steel, zinc);
  // Two glazed storeys towards the lake, a quieter band towards the drive.
  for (let i = 0; i < 18; i++) {
   const x = ((i + 0.5) * 47) / 18 - 23.5;
   for (const h of [1.6, 4.9]) k.box([x, h, 4.52], [2.25, 2.3, 0.1], glass, 'pane');
   if (i % 3) k.box([x, 4.8, -4.52], [2.25, 1.5, 0.1], glass);
  }
  for (let i = 0; i < 7; i++) k.box([((i + 0.5) * 18) / 7 - 12.75, 0.75, 32.12], [2.3, 3.6, 0.1], glass, 'pane');
  // Restaurant terrace above the quay wall.
  k.box([-2.5, -3.05, 36], [24, 3, 7.5], concrete);
  k.box([-2.5, -1.5, 36], [24, 0.16, 7.5], deck);
  k.box([-2.5, -0.5, 39.7], [24, 0.05, 0.05], steel);
  // Entrance canopy over the drop-off at the north-east end.
  k.box([31.2, 3.3, -1], [9.6, 0.32, 7.6], concrete);
  for (const x of [27.2, 35.2]) for (const z of [-4.2, 2.2]) k.post([x, 1.5, z], 0.11, 0.11, 3.3, iron, 8);
  k.box([23.56, 1.45, -0.6], [0.12, 2.9, 5.2], glass, 'pane');
 });

 // Paved drive from the car park to the canopy, laid on the terrain.
 const route: XY[] = [
  [2749, -1595],
  [2756, -1589],
  [2759, -1580],
  [2764, -1574],
  [2773, -1571.5],
  [2784.5, -1573.5]
 ];
 const vertices: number[] = [],
  indices: number[] = [];
 for (const [i, [x, z]] of route.entries()) {
  const [a, b] = [route[Math.max(0, i - 1)], route[Math.min(5, i + 1)]];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.8,
   u = (b[1] - a[1]) / l,
   v = (a[0] - b[0]) / l;
  for (const s of [-1, 1]) vertices.push(x + s * u, k.height(x + s * u, z + s * v) + 0.12, z + s * v);
  const j = i * 2;
  if (i) indices.push(j - 2, j, j - 1, j - 1, j, j + 1);
  if (i % 2) k.lamp(x + 1.2 * u, k.height(x, z), z + 1.2 * v, 4.2);
 }
 const drive = new T.BufferGeometry();
 drive.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
 drive.setIndex(indices);
 drive.computeVertexNormals();
 k.pavement.add(drive, [0, 0, 0], paver);

 // Floating bathing pontoon: a cross of pale modules with a short gangway.
 k.at([2782.9, 0.43, -1510.8], -0.68, () => {
  k.box([0, 0, 8.7], [2.4, 0.36, 17.4], white);
  k.box([0, 0, 4.4], [9.4, 0.36, 2.4], white);
 });

 // Trees placed by eye on the same aerial image.
 for (const [x, z] of [
  [2793, -1576],
  [2800, -1579],
  [2805, -1574],
  [2858, -1576],
  [2704, -1524],
  [2706, -1508],
  [2716, -1532],
  [2728, -1562],
  [2738, -1569],
  [2739, -1583]
 ])
  k.trees.push([x, z, 2.6 + k.random()]);
}
