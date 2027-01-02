import {Shape, ShapeGeometry} from 'three';
import {iron} from './shared/kit';
import {sheetPlace, type Sheet, type Wall} from './shared/sheet';

// South gable, three bays. Read from photographs, openings and levels are
// estimates. The painted walls stop under the slopes of the gable, which
// `extra` fills along the surveyed outline. See docs/places/coqdinde2.md.
const base = {w: 1.1, leaf: 0.6, rise: 0.15, guard: true};
const lower = [
 {...base, y: 10.7, h: 1.85},
 {...base, y: 13.88, h: 1.85},
 {...base, y: 17, h: 1.55}
];
const attic = {y: 19.84, w: 0.72, h: 1.05, rise: 0.08, leaf: 0.36};
const below = {ground: [5.4, 9.45] as Wall['ground'], bands: [9.5]};
const dark = 0x2f2a28,
 grey = 0x8e9094;

export const sheet: Sheet = {
 survey: 'D786B0F8',
 colours: {wall: 0xe8e6e0, stone: 0xe3cb98, shutter: 0xa4523f, roof: 0x55413a, frame: 0xf1eee6},
 walls: [
  {...below, left: [-30.11, -41.61], right: [-28.95, -41.14], wall: [9.45, 18.9]},
  {
   ...below,
   left: [-28.95, -41.14],
   right: [-25.8, -39.87],
   wall: [9.45, 19],
   bays: [1.3],
   rows: lower,
   shut: [[0, 1]],
   shops: [{at: 1.5, w: 2.1, from: 6.7, to: 8.3, frame: dark}]
  },
  {
   ...below,
   left: [-25.8, -39.87],
   right: [-21.76, -38.25],
   wall: [9.45, 21.55],
   bays: [2.12],
   rows: [...lower, {...base, y: 20.09, h: 1.55}],
   shops: [{at: 2.35, w: 0.9, from: 6.3, to: 8.6, frame: dark}]
  },
  {
   ...below,
   left: [-21.76, -38.25],
   right: [-18.47, -36.92],
   wall: [9.45, 19],
   bays: [2.22],
   rows: lower,
   shops: [{at: 2.2, w: 2, from: 6.7, to: 8.5, frame: 0xb08a2e}]
  },
  {...below, left: [-18.47, -36.92], right: [-17.31, -36.46], wall: [9.45, 18.7]},
  // The small attic windows, on narrow strips inside the slopes.
  {left: [-28.48, -40.95], right: [-27.0, -40.35], wall: [19, 20.6], bays: [0.8], rows: [attic]},
  {left: [-20.46, -37.72], right: [-18.93, -37.11], wall: [19, 20.6], bays: [0.825], rows: [attic]}
 ],
 // Drawn from the first wall, so x is the distance from the left end of the
 // whole gable: the gable itself, the awning cases and the street clock.
 extra(k, wall, near) {
  if (wall) return;
  const gable = new Shape()
   .moveTo(0, 18.9)
   .lineTo(1.6, 20.55)
   .lineTo(3.05, 21.56)
   .lineTo(10.74, 21.56)
   .lineTo(12.24, 20.55)
   .lineTo(13.8, 18.56);
  k.add(new ShapeGeometry(gable), [0, 0, 0.03], sheet.colours.wall);
  k.box([2.75, 8.75, 0.3], [4.3, 0.16, 0.5], grey);
  k.box([10.45, 9.05, 0.3], [5.7, 0.16, 0.5], 0xeadfc0);
  // The round street clock, facing along the street.
  near(d => {
   d.box([13.35, 11.55, 0.2], [0.05, 0.05, 0.42], iron);
   d.bar([13.31, 11.15, 0.4], [13.39, 11.15, 0.4], 0.375, grey, 16);
   d.bar([13.3, 11.15, 0.4], [13.4, 11.15, 0.4], 0.32, 0xf4f2ea, 16);
  });
 }
};

export const place = sheetPlace(sheet);
