import {iron} from './shared/kit';
import {sheetPlace, type Sheet} from './shared/sheet';

// North-east front. Read from photographs, all levels and dressing are
// estimates. The door bay is a wall of its own, as it has no ground-floor
// window. See docs/places/chateau11.md.
const eaves = {y: 31.6, out: 0.45};
const top = {y: 30.68, w: 1.16, h: 1.25, leaf: 0.62, bars: 3};
const mid = {y: 27.84, w: 1.16, h: 1.84, leaf: 0.62, bars: 4};
const low = {y: 24.54, w: 1.16, h: 1.86, leaf: 0.62, bars: 3};
const wood = 0x5a3b28,
 grille = 0x2e2a28,
 grey = 0x8d8a85;

export const sheet: Sheet = {
 survey: '38716A44',
 colours: {wall: 0xca8676, stone: 0xcfb070, shutter: 0x8e98a2, roof: 0x8c4c3a, frame: 0xe8e6e0, foot: 0xa9a49a},
 walls: [
  {
   left: [-83.48, -132.24],
   right: [-88.81, -138.06],
   wall: [18.2, 31.7],
   foot: [18.2, 18.9],
   bands: [22.65, 23.38, 25.93, 26.68, 29.05, 29.82],
   eaves,
   corners: [{ends: ['left'], from: 19, to: 31.3, w: 0.64, step: 0.45, strip: true}],
   bays: [2.58, 5.84],
   rows: [{...low, guard: true}, mid, {...top, guard: true}],
   shut: [[0, 1]],
   shops: [
    {at: 2.65, w: 0.94, from: 19.3, to: 21.15},
    {at: 5.8, w: 1.04, from: 19.3, to: 21.15}
   ]
  },
  {
   left: [-88.81, -138.06],
   right: [-91.32, -140.81],
   wall: [19.2, 31.7],
   bands: [25.93, 26.68, 29.05, 29.82],
   eaves,
   corners: [{ends: ['right'], from: 21.8, to: 31.3, w: 0.62, step: 0.45, strip: true}],
   bays: [1.65],
   rows: [mid, top]
  }
 ],
 // Drawn from the first wall, so x is the distance from the left end of the
 // whole front: the door, its steps, the stone panels and the tall chimney.
 extra(k, wall, near) {
  if (wall) return;
  const {stone, roof} = sheet.colours;
  k.box([9.545, 22.775, 0.07], [1.59, 2.65, 0.1], stone);
  k.box([9.53, 24.2, 0.16], [1.98, 0.2, 0.28], stone);
  k.box([9.58, 22.635, 0.13], [0.92, 2.37, 0.04], wood);
  k.box([9.58, 23.05, 0.155], [0.68, 1.3, 0.02], grille);
  // Three risers to the threshold. Their feet go down into the sloping street.
  for (const [i, out] of [1.15, 0.77, 0.39].entries()) {
   const y = 20.9 + 0.18 * (i + 1);
   k.box([9.35, (19.2 + y) / 2, out / 2], [3.1, y - 19.2, out], grey);
  }
  k.box([4, 35.5, -0.9], [1, 6.2, 0.6], 0xbeb9aa);
  k.box([4, 38.6, -0.9], [1.14, 0.16, 0.74], roof);
  near(d => {
   const strips = (from: number, to: number, at: number[]) => {
    for (const x of at) d.box([x, (from + to) / 2, 0.05], [0.17, to - from, 0.06], stone);
   };
   for (const [from, to] of [
    [25.93, 26.68],
    [29.05, 29.82]
   ])
    strips(from, to, [1.92, 3.22, 5.15, 6.53, 8.86, 10.24]);
   strips(22.65, 23.38, [1.92, 3.21, 5.2, 6.51]);
   d.box([11, 22.7, 0.1], [1.2, 0.16, 0.2], stone);
   d.box([11.26, 21.35, 0.08], [0.72, 0.9, 0.12], 0xb8b4aa);
   for (const x of [9.35, 9.58, 9.81]) d.box([x, 23.05, 0.175], [0.04, 1.3, 0.02], iron);
  });
 }
};

export const place = sheetPlace(sheet);
