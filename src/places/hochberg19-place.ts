import {Shape, ShapeGeometry} from 'three';
import {front} from './shared/craft';
import {type Kit, type Place, glass, iron} from './shared/kit';

// West wall endpoints from swissBUILDINGS3D. All levels below the eaves,
// openings, stonework and roof furniture are estimates. See docs/places/hochberg19.md.
function draw(k: Kit, lite = false) {
 const stone = 0xe3cea2,
  shutter = 0x82948a,
  slate = 0x514f50,
  white = 0xf6f0e0;
 const outline = new Shape();
 outline.moveTo(-0.5, 0);
 outline.lineTo(0.5, 0);
 outline.lineTo(0, 1);
 const peak = new ShapeGeometry(outline);

 front(k, [-414.46, -37.23], [-420.37, -48.88], length => {
  const mid = length / 2;
  k.box([mid, 34.76, 0], [length, 15.2, 0.18], 0xe8e5dd);
  k.box([mid, 36.02, 0.12], [length, 0.38, 0.24], stone);
  k.box([mid, 42.08, 0.15], [length + 0.1, 0.42, 0.42], stone);
  k.box([mid, 42.34, 0.28], [length + 0.72, 0.13, 0.85], slate);
  for (const s of [-1, 1]) {
   const edge = mid + s * (mid - 0.32);
   k.box([edge, 39, 0.11], [0.63, 5.85, 0.13], stone);
   const stack = mid + s * 4.92;
   k.box([stack, 44.86, -1.24], [0.52, 3.38, 0.6], 0xbeb9aa);
   k.box([stack, 46.48, -1.24], [0.7, 0.16, 0.76], slate);
   if (!lite)
    k.fine(d => {
     d.box([mid + s * 4.77, 34.92, 0.23], [0.1, 14.6, 0.12], iron);
     for (let i = 0; i < 9; i++) d.box([edge, 36.54 + i * 0.61, 0.2], [0.58, 0.53, 0.1], 0xecd9b2);
    });
  }
  if (!lite)
   k.fine(d => {
    for (let i = 0; i < 35; i++) d.box([0.24 + i * 0.37, 42, 0.45], [0.16, 0.36, 0.4], stone);
   });

  for (const offset of [-3.34, 0, 3.34]) {
   const x = mid + offset;
   for (const [row, y] of [30.88, 33.92, 37.38, 40.44].entries()) {
    const h = row < 2 ? 1.68 : 1.94;
    k.box([x, y, 0.14], [1.52, h + 0.26, 0.16], row < 2 ? 0xddd6c6 : stone);
    k.box([x, y, 0.24], [1.17, h, 0.07], glass, offset || row === 2 ? 'glass' : 'pane');
    for (const s of [-1, 1]) k.box([x + s * 0.94, y, 0.18], [0.55, h, 0.12], shutter);
    if (row >= 2) k.add(peak, [x, y + 1.09, 0.24], stone, 'solid', [1.85, row === 2 ? 0.58 : 0.23, 1]);
    if (!lite)
     k.fine(d => {
      d.box([x, y, 0.29], [0.07, h, 0.04], white);
      d.box([x, y - h / 2 - 0.1, 0.26], [1.62, 0.12, 0.29], stone);
      if (row >= 2) {
       d.box([x, y + 1.08, 0.28], [1.86, 0.12, 0.25], stone);
       d.box([x, y + 1.19, 0.34], [0.21, 0.34, 0.16], 0xf1dfb7);
      }
      for (const s of [-1, 1])
       for (const dy of [-0.57, 0.57]) d.box([x + s * 0.85, y + dy, 0.25], [0.31, 0.04, 0.03], iron);
     });
   }
   // The middle dormer has its blind down.
   k.box([x, 43.36, -0.63], [1.51, 1.81, 2.03], slate);
   k.box([x, 43.36, 0.42], [1.53, 1.81, 0.19], stone);
   k.box([x, 43.34, 0.54], [1.17, 1.48, 0.07], offset ? glass : white, offset ? 'glass' : 'solid');
   k.add(peak, [x, 44.24, 0.54], stone, 'solid', [1.82, 0.43, 1]);
   if (!lite)
    k.fine(d => {
     if (offset) d.box([x, 43.34, 0.6], [0.065, 1.48, 0.04], white);
     d.box([x, 44.22, 0.51], [1.8, 0.12, 0.23], stone);
    });
  }
 });
}

export const place: Place = {facade: true, draw: k => draw(k), far: k => draw(k, true)};
