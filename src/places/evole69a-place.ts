import {ExtrudeGeometry, Shape} from 'three';
import {sheetPlace, type Sheet, type Wall} from './shared/sheet';

// South-east front above Quai Louis-Perrier. See docs/places/evole69a.md.
const stone = 0xdccf9f,
 white = 0xf0efea,
 blue = 0x4d8fd0,
 glass = 0x3a4650,
 iron = 0xb9bcbc,
 slab = 0xbab5a8,
 render = 0xe6e5df,
 roof = 0x6b4b3e;
const front: Pick<Wall, 'wall' | 'eaves'> = {wall: [5, 22], eaves: {y: 21.85, out: 0.55}};
const ground = {y: 9.77, w: 1.22, h: 1.75, leaf: 0.63, bars: 2},
 first = {...ground, y: 13.35},
 upper = [
  {...ground, y: 16.8, h: 1.85},
  {...ground, y: 20.07}
 ];

export const sheet: Sheet = {
 survey: '63BD261F',
 target: [-888.9, 15, 362.3],
 colours: {wall: render, stone, shutter: blue, roof, frame: white},
 walls: [
  {...front, left: [-893.76, 365.55], right: [-890.43, 363.33], bays: [2.35], rows: [first, ...upper]},
  {...front, left: [-890.43, 363.33], right: [-887.19, 361.17], bays: [1.85], rows: [ground, ...upper]},
  {...front, left: [-887.19, 361.17], right: [-884.03, 359.06], bays: [1.4], rows: [ground, first, ...upper]}
 ],
 extra(k, wall, near) {
  // All distances start at the left end, including the oriel over the passage.
  if (wall) return;
  for (const [a, b, lo, hi, top, out] of [
   [7.1, 11.15, 18.77, 19.14, 20.18, 1],
   [3.6, 8.04, 14.73, 15.49, 16.72, 0.9],
   [3.68, 8.05, 11.15, 11.68, 12.86, 0.9]
  ]) {
   const mid = (a + b) / 2,
    rail = out - 0.03;
   k.box([mid, (lo + hi) / 2, out / 2], [b - a, hi - lo, out], slab);
   k.box([mid, top, rail], [b - a, 0.06, 0.05], iron);
   near(d => {
    d.box([mid, hi + 0.1, rail], [b - a, 0.06, 0.05], iron);
    for (let x = a + 0.05; x <= b; x += 0.28) d.box([x, (hi + top) / 2, rail], [0.04, top - hi, 0.04], iron);
   });
  }
  k.box([9.02, 21.22, 0.6], [3.55, 0.12, 1.1], 0xf07a1e);
  k.box([5.85, 17.85, 0.6], [3.77, 0.1, 1], 0xf2c516);
  k.box([6.11, 12.95, 0.14], [0.8, 2.55, 0.1], white);
  for (const x of [5.5, 6.85]) k.box([x, 12.97, 0.27], [0.64, 2.5, 0.06], blue);
  k.box([2.34, 9.3, 0.14], [1.24, 2.7, 0.1], blue);
  k.box([0.35, 7.8, 0.65], [6, 0.4, 1.3], slab);

  // Attic bay and oriel.
  k.box([5.85, 23.15, -1.6], [3.2, 1.7, 2], render);
  k.box([5.74, 23.26, -0.58], [2.48, 1.14, 0.04], white);
  k.box([5.86, 24.22, -1.5], [4.3, 0.35, 2.5], roof);
  // The lower of the two surveyed roofs reaches 21.516 m.
  k.box([13.17, 20.34, 0.28], [4, 2.28, 0.68], render);
  k.box([13.1, 20.34, 0.64], [2.65, 1.82, 0.05], white);
  k.box([13.17, 19.15, 0.32], [4.1, 0.18, 0.76], stone);
  const profile = new Shape();
  profile.moveTo(-0.05, 0);
  profile.lineTo(0.64, 0);
  profile.quadraticCurveTo(0.15, -0.22, 0.12, -1.15);
  profile.lineTo(-0.05, -1.15);
  const bracket = new ExtrudeGeometry(profile, {depth: 0.36, bevelEnabled: false, curveSegments: 5});
  bracket.rotateY(-Math.PI / 2);
  for (const x of [11.85, 14.85]) k.add(bracket, [x, 19.06, 0], stone);
  near(d => {
   d.box([2.34, 9.75, 0.2], [0.96, 1.55, 0.04], glass);
   d.box([6.11, 13.45, 0.2], [0.5, 1.4, 0.04], glass);
   d.box([9.02, 20.98, 1.14], [3.55, 0.36, 0.03], 0xf07a1e);
   for (const x of [4.15, 7.55]) d.box([x, 10.8, 0.3], [0.3, 0.7, 0.6], stone);
   for (const [a, b] of [
    [0, 3.6],
    [8.05, 11.69]
   ])
    d.box([(a + b) / 2, 12.3, 0.1], [b - a, 0.2, 0.22], stone);
   for (let i = 0; i < 10; i++) {
    const top = 7.75 - i * 0.2;
    d.box([3.5 + i * 0.38, (5.2 + top) / 2, 0.65], [0.38, top - 5.2, 1.1], 0xd9d6cc);
   }
   // The two middle basement openings lie below the terrain.
   for (const [x, w, lo, hi] of [
    [1.7, 0.83, 5.45, 6.66],
    [9.57, 0.88, 5.33, 7.06]
   ]) {
    d.box([x, (lo + hi) / 2, 0.13], [w, hi - lo, 0.06], blue);
    d.box([x, (lo + hi) / 2, 0.17], [w - 0.2, hi - lo - 0.2, 0.03], glass);
   }
   for (const x of [4.93, 5.74, 6.55]) d.box([x, 23.26, -0.55], [0.7, 1.02, 0.03], glass);
   for (const x of [12.12, 12.77, 13.42, 14.07]) d.box([x, 20.34, 0.675], [0.52, 1.66, 0.03], glass);
   d.box([13.1, 19.62, 0.7], [2.65, 0.06, 0.04], 0x3b3f42);
  });
 }
};

export const place = sheetPlace(sheet);
