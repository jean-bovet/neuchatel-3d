import {iron} from './shared/kit';
import {sheetPlace, type Row, type Sheet} from './shared/sheet';

// Rounded swissBUILDINGS3D wall endpoints, including the splayed shop corner.
// The last run bends away uphill. All dressing, colours, dimensions and levels
// are estimates from photographs. See docs/places/seyon22.md.
const wood = 0x442d27,
 sign = 0xe3c27c;
const levels = (w: number, leaf: number, guard: boolean): Row[] => [
 {y: 12.45, w, h: 1.8, rise: 0.2, leaf, guard},
 {y: 15.42, w, h: 1.8, rise: 0.2, leaf},
 {y: 18.32, w, h: 1.8, rise: 0.2, leaf}
];
const shared = {
 wall: [11.3, 19.95] as [number, number],
 ground: [7.4, 11.3] as [number, number],
 foot: [7, 7.9] as [number, number],
 bands: [14.02, 16.99],
 eaves: {y: 19.9, out: 0.6}
};
const quoins = {from: 11.4, to: 19.7, w: 0.58, step: 0.66};
const dormers = {y: 20.92, w: 1.25, h: 1.8, out: -0.1, depth: 2};

export const sheet: Sheet = {
 survey: '2EE1EFB1',
 colours: {wall: 0xe5ecea, stone: 0xd7b983, shutter: 0x7395aa, roof: 0x514e4b, frame: 0xf8f2dc},
 walls: [
  {
   ...shared,
   left: [-2.39, -230.05],
   right: [1.75, -219.53],
   corners: [{ends: ['left', 'right'], ...quoins}],
   bays: [1.62, 4.3, 6.98, 9.66],
   rows: levels(1.14, 0.55, true),
   shut: [[2, 0]],
   shops: [
    {at: 1.31, w: 2.05, from: 8.48, to: 10.65},
    {at: 3.14, w: 0.95, from: 7.4, to: 10.65, frame: wood},
    {at: 4.98, w: 1.92, from: 8.55, to: 10.65, frame: wood},
    {at: 7.3, w: 1.98, from: 8.55, to: 10.65, frame: wood},
    {at: 9.89, w: 2.05, from: 8.02, to: 10.85, frame: wood, sign, lit: true}
   ],
   awning: {y: 11.18, from: 0.19, to: 11.1},
   dormers: {...dormers, list: [{at: 1.62}, {at: 4.3}, {at: 6.98, blind: true}, {at: 9.66, blind: true}]},
   pipes: [0.06]
  },
  {
   ...shared,
   left: [1.75, -219.53],
   right: [2.93, -218.97],
   colour: 0xd7b983,
   shops: [{at: 0.65, w: 1.1, from: 8.04, to: 10.4, frame: wood, lit: true}]
  },
  {
   ...shared,
   left: [2.93, -218.97],
   right: [8.2, -221.01],
   corners: [{ends: ['left', 'right'], ...quoins}],
   bays: [1.1, 2.88, 4.66],
   rows: levels(0.86, 0.4, true),
   shops: [
    {at: 1.35, w: 1.85, from: 7.4, to: 10.75, panes: 2, frame: wood, sign, lit: true},
    {at: 4.35, w: 1.05, from: 8.3, to: 10.4, frame: wood}
   ],
   dormers: {...dormers, list: [{at: 3.02, blind: true}]},
   pipes: [5.59]
  },
  {
   // The uphill end reads as a plain white house of its own.
   ...shared,
   left: [8.2, -221.01],
   right: [11.075, -222.594],
   colour: 0xeeebe4,
   bands: [],
   bays: [1.64],
   rows: [12.6, 15.2, 18].map(y => ({y, w: 0.95, h: 1.5, leaf: 0.45})),
   shops: [{at: 1.5, w: 1.5, from: 8.7, to: 10.6, panes: 2}]
  }
 ],
 // The bakery's hanging sign, without lettering.
 extra(_, wall, near) {
  if (wall) return;
  near(d => {
   d.box([10.98, 12.59, 0.74], [0.07, 0.07, 1.35], iron);
   d.box([10.98, 12.43, 1], [0.05, 0.32, 0.05], iron);
   d.bar([10.93, 11.95, 1], [11.03, 11.95, 1], 0.38, 0xaf7139, 12);
  });
 }
};

export const place = sheetPlace(sheet);
