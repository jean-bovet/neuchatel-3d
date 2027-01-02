import {colours, dormer, lower, opening, south, upper} from './faubourghopital61-place';
import {sheetPlace, type Sheet} from './shared/sheet';

// The eaves and the stack at the join are drawn with 61.
export const sheet: Sheet = {
 survey: 'B0AACABB',
 target: [707.2, 9.8, -477.5],
 colours,
 walls: [
  {
   ...south,
   left: [699.25, -478.51],
   right: [712.29, -476.82],
   bays: [1.45, 4, 6.55, 9, 11.95],
   rows: [lower, upper],
   shut: [[0, 0]]
  },
  {
   ...south,
   left: [712.29, -476.82],
   right: [715.02, -476.46],
   bays: [1.29],
   rows: [upper],
   corners: [{ends: ['right'], from: 6.4, to: 13, w: 0.5, step: 0.52}],
   pipes: [2.6]
  }
 ],
 extra(k, wall, near) {
  if (wall === 1) {
   opening(k, 0.8, 7.7, 1.45, 2.8, 7.45, 0.85, 2.3);
   return;
  }
  for (const x of [1.38, 4, 6.57, 9.07]) dormer(k, near, x);
  k.box([6.09, 18.6, -4], [0.9, 4, 0.8], 0xb7ab97);
  near(d => {
   for (const x of [4, 6.55, 9, 11.95]) d.box([x, 6.72, 0.1], [0.7, 0.28, 0.1], 0x2c3136);
  });
 }
};

export const place = sheetPlace(sheet);
