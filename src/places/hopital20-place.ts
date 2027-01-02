import {BoxGeometry, ExtrudeGeometry, Shape, ShapeGeometry} from 'three';
import {glass} from './shared/kit';
import {sheetPlace, type Sheet} from './shared/sheet';

// Surveyed wall ends and estimated details. See docs/places/hopital20.md.
const leaf = 0.62;
export const sheet: Sheet = {
 survey: '8BDEAEFD',
 target: [65.2, 14.5, -164.65],
 colours: {wall: 0xb89960, stone: 0xc2a572, shutter: 0xb4a8b8, roof: 0x3c3a39, frame: 0xe4e2dc, foot: 0xa99e84},
 walls: [
  {
   left: [54.62, -165.32],
   right: [75.76, -163.97],
   // The ground floor needs an opening through every layer.
   wall: [11.05, 21.8],
   bands: [11.05, 15.82, 19.05],
   eaves: {y: 21.9, out: 0.65, brackets: 0.66},
   corners: [{ends: ['left', 'right'], from: 11.2, to: 21.5, w: 0.4, step: 0.45}],
   bays: [2.0, 5.0, 8.17, 11.25, 14.35, 16.95, 19.72],
   rows: [
    {y: 13.35, w: 1.2, h: 2.3, leaf, bars: 3},
    {y: 17.05, w: 1.2, h: 1.95, leaf, bars: 3},
    {y: 20.1, w: 1.2, h: 1.62, leaf, bars: 2, guard: true}
   ],
   shops: [
    {at: 2.8, w: 3.75, from: 6.3, to: 10.2, panes: 3, frame: 0x26282b},
    {at: 18.15, w: 3.9, from: 6.3, to: 10.2, panes: 3, frame: 0x26282b}
   ],
   dormers: {
    y: 23.5,
    w: 1.5,
    h: 2.0,
    out: -1.0,
    depth: 1.8,
    list: [
     {at: 2.18, head: 'curve', blind: true},
     {at: 5.1, head: 'curve', blind: true},
     {at: 20.3, head: 'curve', blind: true}
    ]
   },
   pipes: [0.06, 21.1]
  }
 ],
 extra(k, _, near) {
  const {stone, roof, foot, frame} = sheet.colours;
  // Leave the walkable vault and its stone surround clear (roads/poteauxPass).
  const base = new Shape();
  base.moveTo(0, 5.85);
  base.lineTo(9.61, 5.85);
  base.lineTo(9.61, 8.775);
  base.absarc(11.16, 8.775, 1.55, Math.PI, 0, true);
  base.lineTo(12.71, 5.85);
  base.lineTo(21.18, 5.85);
  base.lineTo(21.18, 11.05);
  base.lineTo(0, 11.05);
  k.add(new ShapeGeometry(base, 4), [0, 0, 0.06], stone);
  for (const [a, b] of [
   [0, 9.61],
   [12.71, 21.18]
  ]) {
   const x = (a + b) / 2;
   k.box([x, 6.35, 0.09], [b - a, 1, 0.06], foot!);
   near(d => {
    for (let y = 6.95; y < 10.9; y += 0.5) d.box([x, y, 0.07], [b - a, 0.02, 0.02], 0x987f55);
   });
  }
  const cap = new Shape();
  cap.moveTo(-0.5, 0);
  cap.quadraticCurveTo(0, 2, 0.5, 0);
  const arch = new ShapeGeometry(cap, 8);
  for (const [x, w] of [
   [2.8, 3.75],
   [18.15, 3.9]
  ]) {
   k.add(arch, [x, 10.2, 0.26], glass, 'glass', [w, 0.4, 1]);
   near(d => {
    for (let i = -4; i <= 4; i++) {
     const t = i / 4.5;
     const block = new BoxGeometry(w / 9 - 0.012, 0.22, 0.18).rotateZ(Math.atan((-1.6 * t) / w));
     d.add(block, [x + (t * w) / 2, 10.31 + 0.4 * (1 - t * t), 0.16], stone);
    }
    d.box([x, 10.8, 0.17], [0.34, 0.4, 0.24], stone);
   });
  }
  for (const [a, b] of [
   [7.25, 8.9],
   [13.3, 14.7]
  ]) {
   const x = (a + b) / 2;
   k.box([x, 8.1, 0.13], [b - a, 3.6, 0.04], 0x987f55);
   k.add(arch, [x, 9.9, 0.15], 0x987f55, 'solid', [b - a, 0.35, 1]);
  }
  const gable = new Shape();
  gable.moveTo(6.5, 21.9);
  gable.lineTo(11.27, 24.2);
  gable.lineTo(16.05, 21.9);
  k.add(new ExtrudeGeometry(gable, {depth: 0.25, bevelEnabled: false}), [0, 0, -0.25], stone);
  for (const end of [6.5, 16.05]) {
   const run = 11.27 - end;
   const rake = new BoxGeometry(Math.hypot(run, 2.3), 0.25, 0.5).rotateZ(Math.atan(2.3 / run));
   k.add(rake, [(end + 11.27) / 2, 23.05, 0.25], roof);
   near(d => {
    for (let i = 1; i <= 8; i++) d.box([end + (run * i) / 9, 21.68 + (2.3 * i) / 9, 0.15], [0.16, 0.22, 0.3], stone);
   });
  }
  for (const x of [8.17, 11.25, 14.35]) {
   k.box([x, 11.7, 0.22], [1.2, 1, 0.03], glass, 'glass');
   near(d => d.box([x, 11.7, 0.25], [0.06, 1, 0.03], frame));
  }
  near(d => {
   for (const x of [6.45, 16]) d.box([x, 16.35, 0.05], [0.18, 10.3, 0.06], stone);
   const round = new Shape();
   round.absarc(0, 0, 0.6, 0, Math.PI, false);
   d.add(new ShapeGeometry(round, 6), [11.27, 22.4, 0.03], 0x987f55);
   d.box([11.3, 22.95, 0.06], [1.8, 0.2, 0.04], roof);
   // The existing slab runs 3.25 m either side of the passage at y = 10.55.
   const rail = 0xb9b6b2;
   for (const y of [10.65, 11.65]) {
    d.box([11.16, y, 0.93], [6.5, 0.05, 0.05], rail);
    for (const x of [7.91, 14.41]) d.box([x, y, 0.48], [0.05, 0.05, 0.9], rail);
   }
   for (let i = 0; i <= 7; i++) {
    const x = 7.91 + (6.5 * i) / 7;
    d.box([x, 11.1, 0.93], [0.05, 1.1, 0.05], rail);
    if (i < 7)
     for (const s of [-1, 1]) d.bar([x, 11.15 + s * 0.5, 0.93], [x + 6.5 / 7, 11.15 - s * 0.5, 0.93], 0.016, rail, 4);
   }
  });
 }
};

export const place = sheetPlace(sheet);
