import {Shape, ShapeGeometry} from 'three';
import {iron} from './shared/kit';
import {sheetPlace, type Sheet} from './shared/sheet';

// Surveyed corners and eaves. The openings follow the view from the fountain.
const eaves = {y: 43.75, out: 0.55};
const upper = {y: 41.8, w: 1.1, h: 2.35, leaf: 0.55, bars: 4};
const end = {...upper, w: 1.3, leaf: 0.5};
const dormers = {y: 45.25, w: 1.4, h: 1.7, out: -0.7, depth: 1.6};
const wall = 0xdcae78,
 stone = 0xcdbb94,
 shutter = 0x7f8b98;

export const sheet: Sheet = {
 survey: '3DFD7DA9',
 target: [-191, 39, -112],
 colours: {wall, stone, shutter, roof: 0x70493a, frame: 0xeceae2, foot: 0xa29a8c},
 walls: [
  {
   left: [-198.15, -103.19],
   right: [-192.68, -106.3],
   wall: [33.2, 43.9],
   eaves,
   bays: [1.7, 4.5],
   rows: [end],
   shut: [
    [0, 0],
    [1, 0]
   ],
   dormers: {...dormers, list: [{at: 3.1}]}
  },
  {
   left: [-192.68, -106.3],
   right: [-188.18, -108.86],
   wall: [33.2, 43.9],
   eaves,
   bays: [1.76],
   rows: [{y: 37.75, w: 1.55, h: 1.3, leaf: 0.5, bars: 1}, end],
   shut: [
    [0, 0],
    [0, 1]
   ]
  },
  {
   left: [-188.18, -108.86],
   right: [-189.85, -112.81],
   wall: [33.2, 43.9],
   eaves,
   bays: [2],
   rows: [{y: 37.2, w: 1.1, h: 1.45, leaf: 0.55, bars: 2}, upper]
  },
  {
   left: [-189.85, -112.81],
   right: [-192.08, -116.13],
   wall: [34.2, 43.9],
   eaves,
   bays: [2.76],
   rows: [upper],
   dormers: {...dormers, list: [{at: 3.17}]}
  },
  {left: [-192.08, -116.13], right: [-193.04, -118.23], wall: [35.2, 43.9], eaves, bays: [1.155], rows: [upper]},
  {
   left: [-193.04, -118.23],
   right: [-195.49, -121.31],
   wall: [35.8, 43.9],
   eaves,
   bays: [2],
   rows: [upper],
   stacks: [{at: 2.6, back: 1.5, from: 45.5, to: 49.6}],
   pipes: [3.8]
  }
 ],
 extra(k, n, near) {
  const {left, right} = sheet.walls[n],
   length = Math.hypot(right[0] - left[0], right[1] - left[1]);
  k.box([length / 2, eaves.y, 0.44], [length + 0.14, 0.22, 0.28], 0x3e2c25);
  if (n < 2) return;

  // One leaf on each side of the first bend. Only the outside edges have jambs.
  if (n === 2 || n === 3) {
   const first = n === 2,
    w = first ? length - 3.65 : 4.85 - 4.29,
    x = first ? length - w / 2 : w / 2;
   k.box([x + (first ? -0.06 : 0.06), 41.8, 0.09], [w + 0.12, 2.64, 0.16], stone);
   k.box([x, 41.8, 0.19], [w, 2.4, 0.08], shutter);
  }
  if (n === 2) near(d => d.box([0.4, 37.6, 0.065], [0.65, 0.31, 0.09], 0x254a88));

  function recess(x: number, w: number, low: number, high: number, board = true) {
   const y = (low + high) / 2,
    h = high - low;
   for (const s of [-1, 1]) {
    k.box([x + s * (w / 2 + 0.07), y, 0.09], [0.14, h, 0.18], stone);
    k.box([x, y + s * (h / 2 + 0.07), 0.09], [w + 0.28, 0.14, 0.18], stone);
   }
   if (board) near(d => d.box([x, low + 0.15, 0.1], [w, 0.3, 0.12], shutter));
  }
  if (n === 3) recess(2.75, 1.3, 37.5, 39.35);
  if (n === 5) recess(0.95, 1.5, 37.75, 39.3);
  if (n !== 4) return;
  recess(0.75, 0.8, 39.05, 39.7, false);
  // The niche reaches 39 cm back across the bend. The door covers its lower part.
  const pale = 0xd8d2c4;
  for (const r of [1.09, 0.95]) {
   const arch = new Shape();
   arch.moveTo(-r, 35.95);
   arch.lineTo(r, 35.95);
   arch.absarc(0, 37.9, r, 0, Math.PI, false);
   k.add(new ShapeGeometry(arch, 5), [0.56, 0, r > 1 ? 0.14 : 0.16], r > 1 ? pale : wall);
  }
  k.box([1.125, 36.375, 0.19], [1.65, 1.75, 0.1], shutter);
  near(d => {
   d.box([0.56, 38.92, 0.19], [0.21, 0.23, 0.15], pale);
   d.box([0.56, 38.93, 0.28], [0.13, 0.12, 0.05], stone);
   d.box([1.125, 36.375, 0.25], [0.03, 1.75, 0.025], iron);
   for (const s of [-1, 1])
    for (let i = -3; i <= 6; i++) {
     const y = 35.5 + i * 0.25,
      a = Math.max(0, 35.5 - y),
      b = Math.min(0.8, 37.25 - y);
     d.bar([1.125 + s * a, y + a, 0.245], [1.125 + s * b, y + b, 0.245], 0.014, 0x46576c, 4);
    }
  });
 }
};

export const place = sheetPlace(sheet);
