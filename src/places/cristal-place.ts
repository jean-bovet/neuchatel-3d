import {Group, LOD, PlaneGeometry} from 'three';
import {front} from './shared/craft';
import {Kit, type Place, type XY, glass, iron} from './shared/kit';
import {withoutSides} from './shared/light';

// Local x follows the surveyed wall towards the lake. The curved cornices
// project beyond the straight wall. All dressing is estimated, see cristal.md.
const left: XY = [229.98, -98.52],
 right: XY = [242.44, -83.35],
 plaster = 0xffe6b7,
 limestone = 0xdbc699,
 frame = 0x693331,
 blind = 0x9e2637;

function draw(k: Kit, far = false) {
 const face = new PlaneGeometry();
 function opening(x: number, y: number, z: number, w: number, h: number, shade = 0) {
  k.add(face, [x, y, z], frame, 'solid', [w, h, 1]);
  k.add(face, [x, y, z + 0.025], glass, k.random() < 0.3 ? 'pane' : 'glass', [w - 0.14, h - 0.14, 1]);
  if (shade) k.add(face, [x, y + (h - shade) / 2, z + 0.09], blind, 'solid', [w, shade, 1]);
  if (!far)
   k.fine(d => {
    d.box([x, y, z + 0.05], [0.05, h, 0.05], frame);
    d.box([x, y - h / 2, z], [w + 0.19, 0.09, 0.27], limestone);
    d.box([x, y + h / 2, z], [w + 0.18, 0.12, 0.22], limestone);
   });
 }
 function rail(x: number, floor: number, z: number, w: number, terrace = false) {
  k.box([x, floor + 0.96, z], [w, 0.055, 0.06], iron);
  const n = Math.ceil(w / (terrace || far ? 1.5 : 0.21));
  for (let i = 0; i <= n; i++) k.add(face, [x + w * (i / n - 0.5), floor + 0.48, z], iron, 'solid', [0.039, 0.96, 1]);
  if (terrace) k.box([x, floor + 0.47, z], [w, 0.034, 0.04], iron);
 }

 front(k, right, left, L => {
  const mid = L / 2;
  // A continuous two-level glazed plinth under five pale storeys.
  const outline: XY[] = [
   [-0.18, -1.1],
   [0.64, 0.42],
   [2.4, 0.88],
   [L - 2.4, 0.88],
   [L - 0.64, 0.42],
   [L + 0.39, -1.1]
  ];
  for (let i = 0; i < outline.length - 1; i++)
   front(k, outline[i + 1], outline[i], w => {
    const x = w / 2;
    k.box([x, 8.5, -0.18], [w + 0.12, 7.1, 0.38], 0x384446, 'glass');
    k.box([x, 8.53, 0], [w + 0.18, 0.71, 0.34], 0x514740);
    k.box([x, 12.04, 0], [w + 0.23, 0.47, 0.46], limestone);
    if (!far)
     k.fine(d => {
      const n = Math.ceil(w / 1.17);
      for (let j = 0; j < n; j++) d.box([(j * w) / n, 10.35, 0.06], [0.083, 3, 0.11], iron);
      d.box([x, 11.3, 0.07], [w, 0.08, 0.08], iron);
      for (const y of [5.69, 7.78, 8.92]) d.box([x, y, 0.06], [w, 0.1, 0.09], iron);
     });
    if (i !== 2) {
     k.box([x, 20.6, -0.21], [w + 0.15, 16.8, 0.44], plaster);
     for (const [r, y] of [13.68, 17.26, 20.84, 24.42, 27.87].entries())
      opening(x, y, 0.055, w - 0.37, r === 4 ? 1.34 : 1.76, r === 0 || r === 2 || r === 3 ? 0.54 : 0);
    }
    for (const y of [26.57, 29.04]) k.box([x, y, 0], [w + 0.25, 0.36, 0.49], limestone);
    rail(x, 29.17, 0.07, w, true);
   });
  // Return the cladding into the wall at the ends of the two cheeks.
  for (const s of [-1, 1]) {
   k.box([mid + s * (mid + 0.05), 16.95, -1.08], [0.8, 24.1, 0.14], plaster);
   k.box([mid + s * 5.58, 20.58, 0.43], [3.74, 16.81, 0.9], plaster);
  }
  k.box([mid, 19.36, 0.04], [7.54, 14.4, 0.16], plaster);
  k.box([mid, 27.88, 0.43], [7.52, 2.48, 0.9], plaster);
  k.box([mid, 29.05, 0.87], [13.6, 0.24, 1.92], limestone);
  for (const [r, y] of [13.68, 17.26, 20.84, 24.42, 27.87].entries()) {
   const top = r === 4;
   for (let j = -2; j <= 2; j++) {
    const outer = Math.abs(j) === 2,
     door = !top && (!outer || r === 3);
    opening(
     mid + j * 2.45,
     y,
     outer || top ? 0.92 : 0.16,
     top ? 1.17 : 1.67,
     top ? 1.34 : door ? 2.37 : 1.76,
     r === 3 && j !== 2 ? (j === 0 || j === -1 ? 1.53 : 0.54) : (top && j === 1) || (!r && j === -2) ? 1.28 : 0
    );
   }
   if (top) continue;
   const width = [7.52, 7.96, 8.3, 13.22][r];
   k.box([mid, y - 1.31, 0.72], [width, 0.22, 1.46], limestone);
   rail(mid, y - 1.2, 1.38, width);
   for (const s of [-1, 1]) k.box([mid + (s * width) / 2, y - 0.24, 1.1], [0.05, 0.05, 0.58], iron);
  }
  // The stepped attic has a surveyed front about a metre behind the wall.
  k.box([mid, 30.87, -0.99], [14.5, 3.4, 0.26], plaster);
  for (let i = -2; i <= 2; i++) opening(mid + i * 2.24, 30.19, -0.82, 1.53, 1.82, i === -1 ? 1.4 : 0);
  k.box([mid, 32.67, -0.66], [15.24, 0.17, 0.45], limestone);
  for (const s of [-1, 1]) {
   k.box([mid + s * 7.45, 32.67, -6.2], [0.19, 0.17, 11], limestone);
   k.box([mid + s * 9.84, 29.31, -6.4], [0.18, 0.3, 10.65], limestone);
  }
  k.box([mid - 2, 33.05, -8.6], [4.2, 0.88, 3.3], 0x777a78);
  k.box([mid + 1.75, 33.24, -7.95], [3, 1.27, 2.7], limestone);
 });
}

// Stand-off block lettering in the kit's solid finish, legible only nearby.
function signs(k: Kit, night: {value: number}) {
 const letters = new Kit(k.g);
 const strokes = [
  '062046 1434',
  '000615354640',
  '40000646',
  '0600404303 2346',
  '2026',
  '400003434606',
  '0040 2026',
  '062046 1434',
  '000646'
 ];
 for (const [i, glyph] of strokes.entries()) {
  const x = i * 1.06 - 4.65 + (i > 1 ? 0.55 : 0);
  for (const path of glyph.split(' '))
   for (let j = 2; j < path.length; j += 2)
    letters.bar(
     [x + Number(path[j - 2]) * 0.18, 1.69 - Number(path[j - 1]) * 0.19, 0],
     [x + Number(path[j]) * 0.18, 1.69 - Number(path[j + 1]) * 0.19, 0],
     0.099,
     0xfff9ec,
     5
    );
  letters.box([x + 0.36, 0.26, 0], [0.048, 0.64, 0.05], iron);
 }
 letters.box([0, 0.5, 0], [9.5, 0.055, 0.07], iron);
 const sign = new LOD();
 sign.position.set(237.13, 32.63, -91.42);
 sign.rotation.y = Math.atan2(-15.17, 12.46);
 sign.addLevel(letters.build('Au Cristal', night), 0);
 sign.addLevel(new Group(), 110);
 return sign;
}

export const place: Place = {
 facade: true,
 draw: k => draw(k),
 light: withoutSides(k => draw(k)),
 far: k => draw(k, true),
 signs
};
