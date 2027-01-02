import {ExtrudeGeometry, PlaneGeometry, Shape, ShapeGeometry} from 'three';
import {glass, iron} from './shared/kit';
import {sheetPlace, type Sheet} from './shared/sheet';

// Surveyed north wall and eaves. The view from the fork gives the bay spacing.
const stone = 0xcfae6a,
 shutter = 0xcdd9e3,
 frame = 0xe8e6e0;
// Draw the two shops as barred portals, without the sheet's rectangular glazing.
const shops = [
 {at: 17, w: 2.4, from: 30.2, to: 33.4},
 {at: 20.45, w: 2.4, from: 30.2, to: 33.4}
];
const pipes = [0.15, 14.5, 22.85];

export const sheet: Sheet = {
 survey: '47CCD863',
 target: [-161.5, 35, -106],
 colours: {wall: 0xcbb89c, stone, shutter, roof: 0x5c3f36, frame, foot: 0xc2baa8},
 walls: [
  {
   left: [-150.35, -108.87],
   right: [-172.7, -103.37],
   wall: [27.7, 41.8],
   foot: [27.7, 30.15],
   bands: [33.9],
   eaves: {y: 41.55, out: 0.45},
   bays: [1.9, 5, 8.6, 11.1, 13.6, 17.4, 21.15],
   rows: [
    {y: 35.95, w: 1, h: 2.05, leaf: 0.62, bars: 3},
    {y: 39.55, w: 1, h: 1.9, leaf: 0.62, bars: 3}
   ],
   dormers: {y: 44.6, w: 1.6, h: 1.9, out: -0.6, depth: 1.8, list: [{at: 3}, {at: 18.3}]}
  }
 ],
 extra(k, _, near) {
  for (const x of [1.1, 4.3]) {
   k.box([x, 32, 0.1], [1.3, 2.48, 0.18], stone);
   k.box([x, 32, 0.19], [1, 2.2, 0.04], glass);
   for (const s of [-1, 1]) k.box([x + s * 0.8, 32, 0.22], [0.5, 2.2, 0.1], shutter);
   near(d => {
    d.box([x, 32, 0.23], [0.06, 2.2, 0.04], frame);
    for (const y of [31.45, 32, 32.55]) d.box([x, y, 0.23], [1, 0.04, 0.03], frame);
   });
  }
  function arch(x: number, w: number, from: number, to: number, portal = false) {
   const r = w / 2,
    rise = portal ? 1 : r,
    spring = to - rise,
    trim = portal ? 0.22 : 0.14,
    inner = r - trim,
    depth = portal ? 0.25 : 0.14;
   const opening = new Shape();
   opening.moveTo(-inner, from);
   opening.lineTo(inner, from);
   opening.absellipse(0, spring, inner, rise - trim, 0, Math.PI, false, 0);
   k.add(new ShapeGeometry(opening, 4), [x, 0, 0.06], portal ? 0x302b29 : 0x7a6a55);
   const surround = new Shape();
   surround.moveTo(r, from);
   surround.absellipse(0, spring, r, rise, 0, Math.PI, false, 0);
   surround.lineTo(-r, from);
   surround.lineTo(-inner, from);
   surround.absellipse(0, spring, inner, rise - trim, Math.PI, 0, true, 0);
   surround.lineTo(inner, from);
   k.add(new ShapeGeometry(surround, 4), [x, 0, 0.05], stone);
   near(d => {
    d.add(new ExtrudeGeometry(surround, {depth, curveSegments: 4, bevelEnabled: false}), [x, 0, 0.06], stone);
    if (!portal) {
     d.box([x, to + 0.12, 0.15], [0.25, 0.25, 0.28], stone);
     d.box([x, to + 0.26, 0.2], [0.42, 0.09, 0.35], stone);
     return;
    }
    for (let i = -5; i <= 5; i++) {
     const dx = i * 0.17,
      top = spring + (rise - trim) * Math.sqrt(1 - (dx / inner) ** 2);
     d.box([x + dx, (from + top) / 2, 0.14], [0.035, top - from, 0.04], iron);
    }
   });
  }
  for (const x of [7.6, 10.3, 12.7]) arch(x, 1.3, 30.25, 33.4);
  for (const {at, w, from, to} of shops) arch(at, w, from, to, true);
  near(d => {
   for (const x of pipes) d.box([x, 34.75, 0.32], [0.1, 14.1, 0.12], 0x4a2f2a);
   // Stagger the joints in the level limestone courses.
   const joint = new PlaneGeometry();
   for (let i = 0; i < 5; i++) {
    const y = 30.15 - i * 0.49;
    d.add(joint, [11.51, y, 0.13], 0x998f7f, 'solid', [23.02, 0.018, 1]);
    for (let x = i % 2 ? 0.55 : 1.1; x < 23; x += 1.1)
     d.add(joint, [x, y - 0.245, 0.13], 0x998f7f, 'solid', [0.016, 0.47, 1]);
   }
  });
 }
};

export const place = sheetPlace(sheet);
