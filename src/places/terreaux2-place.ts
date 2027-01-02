import {PlaneGeometry, Shape, ShapeGeometry} from 'three';
import {front} from './shared/craft';
import {glass, iron, type Kit, type Place, type XY} from './shared/kit';
import {withoutSides} from './shared/light';

// Rounded survey points. The last point stops two bays into the return.
const college: XY = [169.93, -210.87],
 bend: XY = [178.061, -193.571],
 edge: XY = [180.23, -187.82];
const render = 0xfff9e9,
 stone = 0xdabe8d,
 sill = 0xc2a16e,
 shutter = 0xa5a5a8,
 frame = 0xebe5d8;

function draw(k: Kit, lite = false) {
 const panel = new PlaneGeometry();
 // A shallow segmental head, with a deeper rise over the passage.
 function arch(rise: number) {
  const s = new Shape();
  s.moveTo(-0.5, 0);
  s.lineTo(0.5, 0);
  s.lineTo(0.5, 1 - rise);
  s.quadraticCurveTo(0, 1 + rise, -0.5, 1 - rise);
  return new ShapeGeometry(s, 6);
 }
 const window = arch(0.055),
  passage = arch(0.12);

 function bay(x: number, bottom: number, lit: boolean) {
  const y = bottom + 1.1;
  k.add(window, [x, bottom, 0.14], stone, 'solid', [1.35, 2.32, 1]);
  k.add(window, [x, bottom + 0.06, 0.16], glass, lit ? 'pane' : 'glass', [1.07, 2.1, 1]);
  for (const s of [-1, 1]) k.box([x + s * 0.83, y, 0.19], [0.48, 2.04, 0.09], shutter);
  if (lite) return;
  k.fine(d => {
   d.box([x, y, 0.19], [0.052, 2.12, 0.06], frame);
   for (const dy of [-0.34, 0.34]) d.add(panel, [x, y + dy, 0.18], frame, 'solid', [1.07, 0.04, 1]);
   for (const s of [-1, 1]) {
    const u = x + s * 0.83;
    for (const dy of [-0.48, 0.48]) d.add(panel, [u, y + dy, 0.24], 0x89898f, 'solid', [0.38, 0.82, 1]);
    d.add(panel, [u, y, 0.25], iron, 'solid', [0.35, 0.035, 1]);
   }
  });
 }

 function portal(x: number) {
  // Dark back and successively projecting stone lips suggest the recess.
  for (const [w, h, z, color] of [
   [3.05, 4.27, 0.21, sill],
   [2.84, 4.14, 0.24, stone],
   [2.64, 4.03, 0.26, 0x826647],
   [2.46, 3.93, 0.27, 0x362f29]
  ])
   k.add(passage, [x, 9.08, z], color, 'solid', [w, h, 1]);
  for (const s of [-1, 1]) {
   k.box([x + s * 1.43, 10.89, 0.21], [0.38, 3.62, 0.28], stone);
   k.box([x + s * 1.45, 9.94, 0.24], [0.44, 1.62, 0.29], sill);
  }
  k.box([x, 13.27, 0.3], [0.33, 0.51, 0.35], sill);
  k.box([x, 13.47, 0.31], [0.43, 0.13, 0.4], stone);
  if (lite) return;
  k.fine(d => {
   d.box([x, 12.12, 0.29], [2.46, 0.15, 0.06], stone);
   d.box([x + 1.02, 10.56, 0.28], [0.42, 2.95, 0.015], 0x685744);
   d.box([x, 9.48, 0.31], [2.46, 0.1, 0.16], 0x82766b);
   for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++) d.box([x + s * 1.43, 10.95 + j * 0.37, 0.36], [0.39, 0.33, 0.1], 0xd2b47d);
    d.box([x + s * 1.45, 10.75, 0.31], [0.47, 0.1, 0.22], stone);
    d.box([x + s * 0.08, 13.26, 0.49], [0.036, 0.31, 0.05], stone);
   }
   for (let j = 0; j < 5; j++) d.box([x - 1.18 + j * 0.09, 10.59, 0.31], [0.035, 2.9, 0.06], iron);
  });
 }

 function display(x: number, w: number, n: number, floor: number, green = false) {
  const h = 12.65 - floor,
   y = floor + h / 2;
  k.box([x, y, 0.16], [w, h, 0.14], iron);
  k.add(panel, [x, y, 0.24], green ? 0x506e69 : glass, 'glass', [w - 0.15, h - 0.1, 1]);
  k.box([x, 12.71, 0.29], [w + 0.1, 0.16, 0.39], green ? 0x335f51 : frame);
  if (!green) k.box([x, 12.58, 0.66], [w, 0.09, 0.83], frame);
  if (lite) return;
  k.fine(d => {
   for (let i = 1; i < n; i++) d.box([x + w * (i / n - 0.5), y, 0.27], [0.07, h, 0.09], frame);
   d.box([x, 12.29, 0.27], [w, 0.06, 0.08], frame);
   if (green) d.box([x, 12.61, 0.48], [w, 0.07, 0.1], frame);
  });
 }

 function courses(length: number, levels: number[]) {
  for (const y of levels) k.box([length / 2, y, 0.13], [length, 0.16, 0.32], sill);
  k.box([length / 2, levels[2] + 0.2, 0.18], [length, 0.21, 0.48], stone);
 }
 front(k, bend, college, L => {
  k.box([L / 2, 11.4, 0], [L, 4.8, 0.23], stone);
  k.box([L / 2, 17.47, 0], [L, 7.34, 0.23], render);
  courses(L, [13.8, 17.25, 20.78]);
  const entry = L - 1.87;
  for (const x of [1.65, 4.88, 7.08, 9.28, 11.48, 13.68, entry]) {
   bay(x, 13.88, x === 7.08 || x === entry);
   bay(x, 17.33, x === 1.65 || x === 11.48);
  }
  for (const x of [0.27, 3.28, 15.24, L - 0.26]) {
   k.box([x, 17.3, 0.13], [0.44, 7, 0.13], stone);
   if (!lite)
    k.fine(d => {
     for (let j = 0; j < 9; j++) d.add(panel, [x, 14.07 + j * 0.36, 0.2], sill, 'solid', [0.44, 0.033, 1]);
     d.box([x, 20.52, 0.19], [0.56, 0.31, 0.3], sill);
    });
  }
  display(2.28, 3.85, 3, 10.41);
  display(7.75, 6.24, 5, 9.9);
  display(13.18, 3.47, 2, 9.53, true);
  portal(entry);
 });
 front(k, edge, bend, L => {
  k.box([L / 2, 9.86, 0], [L, 3.08, 0.23], stone);
  k.box([L / 2, 16, 0], [L, 9.2, 0.23], render);
  courses(L, [14.42, 17.45, 20.33]);
  k.box([L / 2, 11.4, 0.13], [L, 0.16, 0.32], sill);
  for (const x of [1.52, 3.97]) {
   for (const y of [11.48, 14.5, 17.53]) bay(x, y, y === 14.5 && x === 3.97);
   k.box([x, 10.01, 0.14], [1.31, 0.99, 0.09], iron);
   k.add(panel, [x, 10.01, 0.2], glass, 'glass', [1.16, 0.85, 1]);
   if (!lite)
    k.fine(d => {
     for (let j = -3; j <= 3; j++) d.box([x + j * 0.15, 10.01, 0.24], [0.029, 0.88, 0.05], iron);
    });
  }
 });
}

export const place: Place = {
 facade: true,
 draw: k => draw(k),
 light: withoutSides(k => draw(k)),
 far: k => draw(k, true)
};
