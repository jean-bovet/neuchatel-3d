import {CylinderGeometry, ExtrudeGeometry, PlaneGeometry, Shape, ShapeGeometry} from 'three';
import {glass} from './shared/kit';
import {sheetPlace, type Sheet} from './shared/sheet';

// Survey wall and proportions from the street photograph. See docs/places/coqdinde20.md.
const zinc = 0x4a4038,
 wood = 0x5c3d22,
 railing = 0x252526,
 column = 0xbdb6a6;
const bays = [1.8, 4.4, 6.96, 9.5];
const shops = [
 {at: 1.88, w: 1.5, from: 6.7, to: 8.88, frame: zinc},
 {at: 4.45, w: 1.38, from: 6.7, to: 8.88, frame: wood},
 {at: 7.02, w: 1.38, from: 6.7, to: 8.88, frame: zinc},
 {at: 9.54, w: 1.36, from: 6.7, to: 8.88, frame: zinc}
];

export const sheet: Sheet = {
 survey: '90B17105',
 colours: {wall: 0xd6bc80, stone: 0xdec386, shutter: zinc, roof: 0xa45a3c, frame: 0xf4f2ea, foot: 0x9d978a},
 walls: [
  {
   left: [-82.25, -72.25],
   right: [-72.61, -66.63],
   wall: [10.2, 19.65],
   ground: [6, 10.2],
   foot: [6, 6.55],
   bands: [10.3, 13.41, 17.17],
   eaves: {y: 19.6, out: 0.45},
   bays,
   rows: [
    {y: 11.65, w: 1.28, h: 1.93, rise: 0.17, leaf: 0, guard: true},
    {y: 15, w: 1.28, h: 1.95, rise: 0.17, leaf: 0, guard: true},
    {y: 18.09, w: 1.05, h: 1.23, rise: 0.16, leaf: 0, guard: true}
   ],
   shops,
   stacks: [
    // The two tall ones stand near the ridge, as their feet show in the photograph.
    {at: 2.3, back: 5, from: 24, to: 28.3},
    {at: 4.7, back: 5, from: 24, to: 28.3},
    {at: 9.15, back: 3, from: 22, to: 25.2}
   ]
  }
 ],
 extra(k, _, near) {
  const plane = new PlaneGeometry(),
   arc = new Shape();
  arc.absarc(0, 0, 1, 0, Math.PI, false);
  const head = new ShapeGeometry(arc, 4);
  for (const {at, w, from, to, frame} of shops) {
   const r = w / 2;
   k.add(head, [at, to, 0.2], 0xcfb67e, 'solid', [r + 0.15, r + 0.15, 1]);
   k.add(head, [at, to, 0.27], frame === wood ? wood : glass, 'solid', [r, r, 1]);
   if (frame === wood) {
    k.add(plane, [at, (from + to) / 2, 0.28], wood, 'solid', [w, to - from, 1]);
    near(d => d.box([at, (from + to) / 2, 0.33], [0.035, to - from, 0.025], zinc));
   }
  }

  const shaft = new CylinderGeometry(0.165, 0.165, 9.93 - 6.55, 6, 1, true);
  for (const x of [3.52, 5.56, 6.11, 8.08]) {
   k.add(shaft, [x, 8.24, 0.45], column);
   near(d => {
    d.post([x, 6.775, 0.45], 0.24, 0.2, 0.45, column);
    d.post([x, 9.84, 0.45], 0.19, 0.26, 0.18, column);
   });
  }
  k.box([5.8, 10.155, 0.45], [5.4, 0.45, 0.6], column);
  k.box([5.775, 10.49, 0.45], [5.45, 0.22, 0.9], 0xcfb67e);
  k.box([5.77, 11.495, 0.87], [5.4, 0.05, 0.05], railing);
  for (const x of [3.07, 8.47]) k.box([x, 11.495, 0.435], [0.05, 0.05, 0.87], railing);

  // Zinc dormers with white frames instead of the sheet's stone surrounds.
  for (const x of [1.72, 4.28, 6.82, 9.36]) {
   k.box([x, 20.88, -0.95], [1.38, 1.15, 1.2], zinc);
   k.add(plane, [x, 20.88, -0.32], sheet.colours.frame, 'solid', [0.87, 1, 1]);
   near(d => {
    d.box([x, 20.88, -0.4], [1.56, 1.16, 0.12], zinc);
    d.add(head, [x, 21.46, -0.34], zinc, 'solid', [0.78, 0.3, 1]);
    for (const dx of [-0.2, 0.2]) d.add(plane, [x + dx, 20.88, -0.3], glass, 'glass', [0.34, 0.87, 1]);
   });
  }
  near(d => {
   const course = (8.97 - 6.55) / 7;
   for (let i = 0; i < 7; i++)
    d.add(plane, [5.58, 6.55 + (i + 0.5) * course, 0.09], 0xbdb39c, 'solid', [11.16, course - 0.022, 1]);
   for (let i = 0; i <= 39; i++) d.add(plane, [3.07 + (5.4 * i) / 39, 11.06, 0.87], railing, 'solid', [0.025, 0.92, 1]);
   for (const x of [3.07, 8.47])
    for (let i = 1; i < 6; i++) d.box([x, 11.06, 0.145 * i], [0.025, 0.92, 0.025], railing);
   const hood = new ExtrudeGeometry(arc, {depth: 0.12, bevelEnabled: false, curveSegments: 4});
   for (const x of bays) {
    d.box([x, 13.94, 0.3], [1.7, 0.12, 0.32], sheet.colours.stone);
    for (const dx of [-0.56, 0.56]) d.box([x + dx, 13.76, 0.26], [0.16, 0.24, 0.26], sheet.colours.stone);
    d.add(hood, [x, 18.87, 0.205], sheet.colours.stone, 'solid', [0.79, 0.1, 1]);
   }
  });
 }
};

export const place = sheetPlace(sheet);
