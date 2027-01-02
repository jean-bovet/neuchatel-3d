import {Shape, ShapeGeometry} from 'three';
import {glass, iron} from './shared/kit';
import {sheetPlace, type Sheet} from './shared/sheet';

// Surveyed wall ends and estimated details. See docs/places/chateau4.md.
const leaf = 0.45;
export const sheet: Sheet = {
 survey: '2DE534BB',
 target: [-38.6, 18.5, -151.75],
 colours: {wall: 0xdad4c8, stone: 0xb09c72, shutter: 0xd6cac1, roof: 0x3a3430, frame: 0xeeebe4, foot: 0xa19e90},
 walls: [
  {
   left: [-40.99, -153.97],
   right: [-36.25, -149.54],
   wall: [12.5, 23.8],
   bands: [17.0, 20.37],
   eaves: {y: 23.72, out: 0.35},
   bays: [1.35, 3.3, 5.26],
   rows: [
    {y: 18.88, w: 0.92, h: 1.74, leaf, bars: 3},
    {y: 22.2, w: 0.9, h: 1.58, leaf, bars: 3}
   ],
   stacks: [{at: 6.0, back: 1.5, from: 23.9, to: 26.6}],
   pipes: [0.06]
  }
 ],
 extra(k, _, near) {
  const {stone} = sheet.colours,
   wood = 0x5f3b1e;
  k.box([3.245, 14.71, 0.025], [6.49, 4.42, 0.05], 0xcfb3a4);
  const head = new Shape();
  head.moveTo(-0.5, 0);
  head.absellipse(0, 0, 0.5, 1, Math.PI, 0, true, 0);
  const arch = new ShapeGeometry(head, 5);
  k.box([4.97, 14.39, 0.1], [2.08, 2.22, 0.14], stone);
  k.add(arch, [4.97, 15.5, 0.17], stone, 'solid', [2.08, 0.84, 1]);
  k.box([4.965, 14.35, 0.18], [1.59, 2.1, 0.08], wood);
  k.add(arch, [4.965, 15.5, 0.22], glass, 'glass', [1.59, 0.57, 1]);
  for (const x of [4.57, 5.36]) k.box([x, 14.75, 0.23], [0.56, 1.15, 0.025], glass, 'glass');
  for (const [a, b] of [
   [0.86, 1.87],
   [2.86, 3.81]
  ]) {
   const x = (a + b) / 2;
   k.box([x, 15.695, 0.1], [b - a + 0.24, 0.55, 0.14], stone);
   k.box([x, 15.695, 0.18], [b - a, 0.31, 0.03], glass, 'glass');
   near(d => {
    for (let i = 1; i < 6; i++) d.box([a + ((b - a) * i) / 6, 15.695, 0.21], [0.03, 0.31, 0.03], iron);
   });
  }
  near(d => {
   for (const x of [0.13, 0.73, 1.82, 2.75, 3.89, 4.71, 5.84, 6.39])
    for (const [a, b] of [
     [17.08, 17.86],
     [20.45, 21.26]
    ])
     d.box([x, (a + b) / 2, 0.045], [0.16, b - a, 0.05], stone);
   d.box([4.965, 14.35, 0.23], [0.035, 2.1, 0.03], iron);
   for (const i of [1, 2, 3]) {
    const a = (i * Math.PI) / 4;
    d.bar([4.965, 15.5, 0.24], [4.965 + 0.795 * Math.cos(a), 15.5 + 0.57 * Math.sin(a), 0.24], 0.02, wood, 5);
   }
   d.box([4.925, 16.3, 0.21], [0.35, 0.3, 0.12], stone);
   d.box([6.2, 15.6, 0.08], [0.24, 0.18, 0.04], 0x274b79);
  });
 }
};

export const place = sheetPlace(sheet);
