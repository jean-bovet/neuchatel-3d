import {Shape, ShapeGeometry} from 'three';
import {front} from './shared/craft';
import {type Kit, type Place, type XY, glass, iron} from './shared/kit';

// Rounded swissBUILDINGS3D wall endpoints, including the splayed shop corner.
// The last run bends away uphill. See docs/places/seyon22.md.
const corners: XY[] = [
 [-2.39, -230.05],
 [1.75, -219.53],
 [2.93, -218.97],
 [8.2, -221.01],
 [11.06, -222.62]
];
// All dressing, colours, dimensions and levels are estimates from the
// author's photographs, between the pavement (~7.4) and the eaves (~20).
const plaster = 0xe5ecea,
 stone = 0xd7b983,
 blue = 0x7395aa,
 white = 0xf8f2dc,
 wood = 0x442d27,
 slate = 0x514e4b;

function draw(k: Kit, lite = false) {
 // One shallow segmental head for both the reveal and its glazing.
 const outline = new Shape();
 outline.moveTo(-0.5, 0);
 outline.lineTo(0.5, 0);
 outline.lineTo(0.5, 0.93);
 outline.quadraticCurveTo(0, 1.07, -0.5, 0.93);
 const arch = new ShapeGeometry(outline, 5);
 const pediment = new Shape();
 pediment.moveTo(-0.71, 0);
 pediment.lineTo(0, 0.34);
 pediment.lineTo(0.71, 0);
 const gable = new ShapeGeometry(pediment);

 function bay(x: number, index: number) {
  for (const [row, y] of [12.55, 15.52, 18.42].entries()) {
   const shut = index === 2 && row === 0;
   k.add(arch, [x, y - 1.12, 0.16], stone, 'solid', [1.55, 2.25, 1]);
   const finish = shut ? 'solid' : row === 1 && index % 2 ? 'pane' : 'glass';
   k.add(arch, [x, y - 0.96, 0.19], shut ? blue : glass, finish, [1.19, 1.94, 1]);
   if (!shut) for (const s of [-1, 1]) k.box([x + s * 0.91, y, 0.22], [0.56, 1.88, 0.1], blue);
   if (lite) continue;
   k.fine(d => {
    d.box([x, y, 0.23], [0.055, 1.91, 0.04], shut ? iron : white);
    if (!shut) for (const dy of [-0.32, 0.32]) d.box([x, y + dy, 0.23], [1.19, 0.033, 0.03], white);
    for (const s of [-1, 1])
     for (const dy of [-0.54, 0.54]) d.box([x + s * (shut ? 0.46 : 0.78), y + dy, 0.28], [0.27, 0.04, 0.02], iron);
    if (!row && !shut) {
     d.box([x, y - 0.54, 0.32], [1.2, 0.05, 0.06], iron);
     for (let i = -3; i <= 3; i++) d.box([x + i * 0.15, y - 0.75, 0.32], [0.024, 0.42, 0.03], iron);
    }
   });
  }
 }

 function dormer(x: number, blind: boolean) {
  k.box([x, 20.92, -1.22], [1.23, 1.86, 2.04], slate);
  k.box([x, 20.94, -0.19], [1.25, 1.81, 0.16], stone);
  k.box([x, 20.93, -0.1], [0.9, 1.43, 0.06], blind ? white : glass);
  k.box([x, 21.87, -0.86], [1.44, 0.12, 1.7], stone);
  k.add(gable, [x, 21.93, -0.01], stone);
  if (!lite && !blind) k.fine(d => d.box([x, 20.93, -0.05], [0.05, 1.43, 0.04], white));
 }

 function shop(x: number, w: number, bottom: number, bakery = false) {
  const h = 10.65 - bottom,
   y = bottom + h / 2;
  k.box([x, y, 0.18], [w, h, 0.13], bakery ? wood : stone);
  k.box([x, y, 0.25], [w - 0.16, h - 0.18, 0.05], glass, bakery ? 'pane' : 'glass');
  if (!lite)
   k.fine(d => {
    d.box([x, 10.08, 0.3], [w, 0.09, 0.07], wood);
    if (bakery) d.box([x, 10.35, 0.29], [w - 0.2, 0.35, 0.05], stone);
    if (bottom < 8) d.box([x, y, 0.29], [0.07, h, 0.05], wood);
   });
 }

 for (let i = 0; i < 4; i++)
  front(k, corners[i + 1], corners[i], L => {
   const mid = L / 2;
   k.box([mid, 9.16, 0.01], [L + 0.1, 4.32, 0.25], stone);
   k.box([mid, 7.46, 0.05], [L + 0.12, 0.84, 0.23], 0xaaa59d);
   k.box([mid, 15.64, 0], [L + 0.1, 8.64, 0.25], i === 1 ? stone : plaster);
   for (const y of [14.02, 16.99, 19.85]) k.box([mid, y, 0.09], [L + 0.2, 0.15, 0.32], stone);
   k.box([mid, 20, 0.1], [L + 0.38, 0.17, 0.6], slate);
   if (!lite && (i === 0 || i === 2))
    k.fine(d => {
     const edge = i === 0 ? L - 0.24 : 0.24;
     for (let j = 0; j < 13; j++) d.box([edge, 11.57 + j * 0.66, 0.14], [0.52, 0.33, 0.05], stone);
    });
   if (i === 0) {
    for (let j = 0; j < 4; j++) {
     const x = 1.62 + j * 2.68;
     bay(x, j);
     dormer(x, j >= 2);
    }
    shop(1.31, 2.05, 8.48);
    shop(3.14, 0.95, 7.4);
    shop(4.98, 1.92, 8.55);
    shop(7.3, 1.98, 8.55);
    shop(9.89, 2.05, 8.02, true);
    k.box([mid, 11.18, 0.35], [L - 0.38, 0.14, 0.5], white);
    if (!lite)
     k.fine(d => {
      // Projecting bakery sign and display shelves, without lettering.
      d.box([10.98, 12.59, 0.74], [0.07, 0.07, 1.35], iron);
      d.box([10.98, 12.43, 1], [0.05, 0.32, 0.05], iron);
      d.bar([10.93, 11.95, 1], [11.03, 11.95, 1], 0.38, 0xaf7139, 12);
      for (const y of [8.56, 8.98]) d.box([9.89, y, 0.29], [1.87, 0.05, 0.05], wood);
     });
   } else if (i === 1) shop(mid, 1.1, 8.04, true);
   else if (i === 2) {
    bay(1.47, 4);
    bay(4.1, 5);
    dormer(3.02, true);
    shop(2.2, 1.96, 7.38, true);
    shop(4.65, 1.17, 8.12, true);
   } else bay(mid, 6);
  });
}

export const place: Place = {facade: true, draw: k => draw(k), far: k => draw(k, true)};
