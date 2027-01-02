import {Shape, ShapeGeometry} from 'three';
import {sheetPlace, type Sheet} from './shared/sheet';

// Surveyed wall ends and estimated details. See docs/places/hopital18.md.
const leaf = 0.62;
export const sheet: Sheet = {
 survey: '0AB9B485',
 target: [80.25, 13.5, -163.65],
 colours: {wall: 0xbba47a, stone: 0xc4ae84, shutter: 0xa6a694, roof: 0x4a4747, frame: 0xdedbd0, foot: 0xa39a85},
 walls: [
  {
   left: [75.76, -163.97],
   right: [84.73, -163.34],
   wall: [5.95, 20.9],
   ground: [5.95, 10.6],
   foot: [5.95, 6.8],
   bands: [10.75],
   eaves: {y: 20.7, out: 0.6},
   bays: [1.64, 4.41, 7.18],
   rows: [
    {y: 12.0, w: 1.15, h: 1.95, leaf, bars: 2, guard: true},
    {y: 15.5, w: 1.15, h: 1.82, leaf, bars: 2, guard: true},
    {y: 18.5, w: 1.15, h: 1.75, leaf, bars: 2, guard: true}
   ],
   dormers: {
    y: 22.65,
    w: 1.3,
    h: 1.1,
    out: -1.0,
    depth: 1.4,
    list: [
     {at: 3.05, head: 'curve'},
     {at: 5.85, head: 'curve'}
    ]
   },
   pipes: [0.08, 8.9]
  }
 ],
 extra(k, _, near) {
  const {stone} = sheet.colours;
  function opening(rise: number) {
   const shape = new Shape();
   shape.moveTo(-0.5, -2.6);
   shape.lineTo(-0.5, 0);
   shape.absellipse(0, 0, 0.5, rise, Math.PI, 0, true, 0);
   shape.lineTo(0.5, -2.6);
   return new ShapeGeometry(shape, 5);
  }
  const ring = opening(0.9),
   arch = opening(0.75);
  for (const [a, b] of [
   [0.75, 2.65],
   [3.6, 5.35],
   [6.4, 8.3]
  ]) {
   const x = (a + b) / 2;
   k.add(ring, [x, 9, 0.14], 0xdbc8a4, 'solid', [b - a + 0.3, 1, 1]);
   k.add(arch, [x, 9, 0.16], 0x4a4032, 'solid', [b - a, 1, 1]);
  }
  k.box([4.495, 10.275, 0.1], [8.99, 0.55, 0.12], stone);
  near(d => {
   for (let y = 6.9; y < 10; y += 0.5) d.box([4.495, y, 0.07], [8.99, 0.023, 0.02], 0x97815e);
  });
 }
};

export const place = sheetPlace(sheet);
