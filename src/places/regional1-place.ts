import {PlaneGeometry} from 'three';
import {front} from './shared/craft';
import {type Kit, type Place, type XY, glass} from './shared/kit';
import {withoutSides} from './shared/light';

// Rounded survey corners. The low terrace continues beyond the lake wall.
// Opening sizes, positions and finishes are estimates. See docs/places/regional1.md.
const uphill: XY = [-492.42, 52.41],
 bend: XY = [-492.15, 55.69],
 foot: XY = [-481.38, 65.54],
 lake: XY = [-473.88, 58.45],
 yellow = 0xefe1aa,
 stone = 0xb49a72,
 blue = 0x485e7c,
 zinc = 0x51575c,
 white = 0xefe9d9;

function draw(k: Kit, lite = false) {
 const panel = new PlaneGeometry();
 function opening(x: number, y: number, width: number, height: number, shutters = true) {
  k.add(panel, [x, y, 0.117], stone, 'solid', [width + 0.26, height + 0.26, 1]);
  k.add(panel, [x, y, 0.14], glass, k.random() < 0.33 ? 'pane' : 'glass', [width, height, 1]);
  if (shutters) for (const side of [-1, 1]) k.box([x + side * (width / 2 + 0.37), y, 0.15], [0.49, height, 0.08], blue);
  if (lite) return;
  k.fine(d => {
   for (const dx of [-width / 2, 0, width / 2]) d.box([x + dx, y, 0.169], [0.047, height, 0.044], white);
   for (const dy of [-0.25, 0, 0.25]) d.add(panel, [x, y + dy * height, 0.168], white, 'solid', [width, 0.037, 1]);
   d.box([x, y - height / 2 - 0.08, 0.17], [width + 0.42, 0.13, 0.27], stone);
   d.box([x, y + height / 2 + 0.07, 0.15], [0.22, 0.29, 0.12], stone);
   if (shutters)
    for (const side of [-1, 1])
     for (const dy of [-0.39, 0, 0.39])
      d.box([x + side * (width / 2 + 0.37), y + dy * height, 0.2], [0.47, 0.046, 0.035], 0x34455b);
  });
 }

 function wall(length: number, base = 7.4) {
  k.box([length / 2, 18, 0], [length, 12.1, 0.18], yellow);
  k.box([length / 2, (12 + base) / 2, 0], [length, 12 - base, 0.21], 0x96918a);
  k.box([length / 2, 12, 0.11], [length, 0.18, 0.24], stone);
  k.box([length / 2, 23.5, 0.09], [length, 0.2, 0.15], 0x763827);
  k.box([length / 2, 23.78, 0.13], [length, 0.22, 0.65], zinc);
  if (!lite)
   k.fine(d => {
    for (let y = 11.6; y > base; y -= 0.48) d.add(panel, [length / 2, y, 0.112], 0x655e56, 'solid', [length, 0.031, 1]);
   });
 }

 function balcony(x: number, y: number) {
  k.box([x, y, 0.74], [3.84, 0.17, 1.44], zinc);
  k.box([x, y + 1.09, 1.4], [3.74, 0.066, 0.067], zinc);
  for (const side of [-1, 1]) {
   k.box([x + side * 1.84, y + 1.09, 0.75], [0.065, 0.064, 1.34], zinc);
   k.box([x + side * 1.84, y + 0.57, 1.4], [0.07, 1.04, 0.07], zinc);
  }
  if (!lite)
   k.fine(d => {
    for (let i = -10; i <= 10; i++) d.box([x + i * 0.17, y + 0.57, 1.4], [0.031, 1.01, 0.031], zinc);
    for (const side of [-1, 1])
     for (let i = 1; i <= 7; i++) d.box([x + side * 1.84, y + 0.57, 0.1 + i * 0.16], [0.031, 1.01, 0.031], zinc);
   });
 }

 // Évole. Two shuttered bays and the narrow recess at the corner.
 front(k, uphill, [-485.3, 45.96], length => {
  wall(length);
  for (const x of [1.94, 5.01]) {
   opening(x, 10.83, 1.08, 1.43);
   for (const y of [13.95, 17.93, 21.91]) opening(x, y, 1.16, 2.14);
  }
  for (const y of [10.91, 13.95, 17.93, 21.91]) {
   k.add(panel, [7.96, y, 0.12], 0x938361, 'solid', [0.34, 1.78, 1]);
   k.box([7.96, y - 0.9, 0.14], [0.51, 0.14, 0.18], stone);
  }
  // Paired dark dormer bedded into the steep mansard.
  k.box([4.31, 25.57, -0.76], [2.64, 1.88, 1.72], zinc);
  k.box([4.31, 26.54, -0.76], [2.88, 0.11, 1.98], zinc);
  for (const x of [3.69, 4.93]) {
   k.add(panel, [x, 25.57, 0.13], glass, 'glass', [1.02, 1.52, 1]);
   if (!lite)
    k.fine(d => {
     d.box([x, 25.57, 0.16], [0.045, 1.52, 0.03], zinc);
     d.box([x, 25.86, 0.16], [1.02, 0.05, 0.03], zinc);
    });
  }
 });
 front(k, bend, uphill, length => wall(length));
 // Régional. The railings are visible in profile. Retain the approximate
 // uphill axis of the former single balcony. The remaining bays are inferred.
 front(k, foot, bend, length => {
  wall(length);
  for (const x of [1.43, 4.35, 7.27, 10.19, 13.11]) {
   const door = x === 4.35;
   // Shorter uphill openings keep the sills above the rising pavement.
   const height = Math.min(2, 1.28 + x * 0.09);
   opening(x, 11.62 - height / 2, 1.15, height, false);
   for (const y of [13.95, 17.93, 21.91]) {
    opening(x, y - (door ? 0.34 : 0), 1.18, door ? 2.82 : 2.14);
    if (door) balcony(x, y - 1.88);
   }
  }
 });
 // The surveyed flat roof meets the lower row at 11.42 m.
 front(k, lake, foot, length => {
  wall(length, 11.4);
  for (const x of [1.86, 5.16, 8.46]) for (const y of [13.95, 17.93, 21.91]) opening(x, y, 1.19, 2.14);
 });
 // Inferred lower openings, with the street entrance near the directory point.
 const corner: XY = [-477.26, 69.3];
 front(k, corner, foot, length => {
  k.box([length / 2, 9.12, 0], [length, 4.56, 0.18], 0x96918a);
  opening(1.9, 9.64, 1.41, 2.56, false);
 });
 front(k, [-470.03, 62.63], corner, length => {
  k.box([length / 2, 8.48, 0], [length, 5.84, 0.18], 0x96918a);
  for (const x of [1.78, 4.92, 8.06]) opening(x, 9.47, 1.35, 1.77, false);
 });
}

export const place: Place = {
 facade: true,
 draw: k => draw(k),
 light: withoutSides(k => draw(k)),
 far: k => draw(k, true)
};
