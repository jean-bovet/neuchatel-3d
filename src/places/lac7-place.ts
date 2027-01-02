import {PlaneGeometry, Shape, ShapeGeometry} from 'three';
import {front} from './shared/craft';
import {type Kit, type Place, glass, iron} from './shared/kit';
import {withoutSides} from './shared/light';

// Rounded survey corners. Levels, finishes and openings estimated from
// the square, including the obscured shop zone. See docs/places/lac7.md.
const stone = 0xdfbd83,
 pale = 0xecd39f,
 grey = 0xb6b6b2,
 red = 0x893639,
 slate = 0x494548,
 white = 0xfff8e6;

function draw(k: Kit, lite = false) {
 const plane = new PlaneGeometry();
 function panel(d: Kit, x: number, y: number, z: number, w: number, h: number, color: number) {
  d.add(plane, [x, y, z], color, 'solid', [w, h, 1]);
 }
 function head(curved: boolean) {
  const shape = new Shape();
  shape.moveTo(-0.5, 0);
  if (curved) shape.quadraticCurveTo(0, 2, 0.5, 0);
  else {
   shape.lineTo(0, 1);
   shape.lineTo(0.5, 0);
  }
  return new ShapeGeometry(shape, 4);
 }
 const arc = head(true),
  peak = head(false);
 function shops(length: number) {
  k.box([length / 2, 7.15, 0], [length, 4, 0.22], stone);
  for (let i = 0; i < 5; i++)
   k.add(plane, [((i + 0.5) * length) / 5, 7.32, 0.13], glass, 'glass', [length / 5 - 0.33, 2.77, 1]);
  k.box([length / 2, 9.12, 0.09], [length, 0.19, 0.42], pale);
 }

 front(k, [339.12, -183.62], [327.82, -177.63], L => {
  shops(L);
  const mid = L / 2;
  k.box([mid, 13.7, 0], [L, 9.1, 0.24], stone);
  for (const y of [12.05, 17.94, 18.26]) k.box([mid, y, 0.1], [L, 0.11, 0.4], pale);
  // Recess in shadow behind a projecting zinc fascia.
  k.box([mid, 19.15, 0], [L, 1.74, 0.11], slate);
  k.box([mid, 20.05, 0.16], [L, 0.3, 0.59], 0x838586);
  // The roof shader prints tiles even on a grey slope. Follow the
  // survey overhang with a thin sheet, just behind the raised seams.
  k.add(new PlaneGeometry(13.4, 5.35).rotateX(-0.464), [6.32, 22.45, -0.91], 0xa5aaac);
  if (!lite)
   k.fine(d => {
    for (let i = 1; i < 20; i++) panel(d, mid, 9.15 + i * 0.45, 0.13, L, 0.018, 0xb69669);
    for (let x = 0.16; x < L; x += 0.62) d.bar([x, 20.16, 0.26], [x, 24.84, -2.07], 0.024, slate, 4);
   });
  for (let i = 0; i < 5; i++) {
   const x = mid + (i - 2) * 2.48;
   k.add(plane, [x, 19.15, 0.07], 0x18232a, 'glass', [0.88, 1.5, 1]);
   for (const [row, y] of [10.66, 13.57, 16.47].entries()) {
    const h = 2.09 - row * 0.16,
     shut = row === 2 && (i === 0 || i === 4);
    panel(k, x, y, 0.15, 1.28, h, 0x937650);
    k.add(arc, [x, y + h / 2, 0.15], 0x937650, 'solid', [1.28, 0.12, 1]);
    if (!shut) k.add(plane, [x, y, 0.17], glass, i === row ? 'pane' : 'glass', [1.14, h, 1]);
    k.box([x, y - h / 2, 0.14], [1.46, 0.09, 0.3], pale);
    for (const side of [-1, 1]) {
     const sx = x + side * (shut ? 0.3 : 0.94);
     k.box([sx, y, 0.2], [0.57, h, 0.1], grey);
     if (!lite)
      k.fine(d => {
       for (let j = -5; j <= 5; j++) if (j) panel(d, sx, y + j * h * 0.083, 0.26, 0.43, 0.052, 0x696763);
      });
    }
    if (!lite && !shut)
     k.fine(d => {
      panel(d, x, y, 0.21, 0.064, h, white);
      panel(d, x, y + h * 0.21, 0.21, 1.14, 0.055, white);
      if (row) panel(d, x, y - h / 2 + 0.29, 0.27, 1.18, 0.036, iron);
     });
   }
  }
 });

 front(k, [349.34, -189.03], [339.12, -183.62], L => {
  shops(L);
  const mid = L / 2;
  k.box([mid, 13.05, 0], [L, 7.8, 0.22], pale);
  k.box([mid, 18.57, 0], [L, 3.38, 0.21], slate);
  for (const y of [11.12, 16.96, 20.24]) k.box([mid, y, 0.13], [L, 0.16, 0.5], y > 20 ? slate : stone);
  k.box([mid, 17.09, 0.33], [L, 0.12, 0.75], pale);
  k.box([mid, 18, 0.68], [L, 0.053, 0.06], iron);
  const slopes = [-1, 1].map(side => new PlaneGeometry(0.84, 3.6).rotateX(-Math.PI / 2).rotateZ(-side * 0.54));
  for (let i = 0; i < 5; i++) {
   const x = mid + (i - 2) * 2.23;
   for (const [row, y] of [10.13, 12.24, 15.03, 18.28].entries()) {
    const h = [1.34, 1.94, 1.74, 2.23][row],
     attic = row === 3,
     z = attic ? 0.33 : 0.15;
    if (attic) {
     k.box([x, y, 0.2], [1.46, 2.42, 0.23], pale);
     const cap = i % 2 ? arc : peak;
     k.add(cap, [x, 19.48, 0.34], pale, 'solid', [1.79, 0.58, 1]);
     k.box([x, 19.48, 0.25], [1.78, 0.085, 0.34], stone);
     if (!lite) k.fine(d => d.add(cap, [x, 19.51, 0.36], stone, 'solid', [1.34, 0.39, 1]));
    }
    panel(k, x, y, z, 1.12, h, red);
    k.add(plane, [x, y - 0.06, z + 0.015], glass, i === 2 ? 'pane' : 'glass', [0.96, h - 0.29, 1]);
    panel(k, x, y, z + 0.03, 0.081, h, red);
    if (row === 1 && i > 2) panel(k, x, y + 0.27, z + 0.04, 1.04, 1.31, red);
    if (!lite)
     k.fine(d => {
      if (!attic) d.box([x, y - h / 2, 0.17], [1.24, 0.07, 0.18], stone);
      else for (let j = -5; j <= 5; j++) panel(d, x + j * 0.2, 17.56, 0.68, 0.034, 0.87, iron);
     });
   }
   // The smaller gables sit back on the tiled slope.
   k.box([x, 21.01, -2.25], [1.18, 1.5, 3.45], slate);
   k.add(peak, [x, 21.75, -0.5], slate, 'solid', [1.43, 0.43, 1]);
   for (const [side, slope] of slopes.entries()) k.add(slope, [x + (side ? 0.36 : -0.36), 21.97, -2.28], 0x5b5350);
   panel(k, x, 21.15, -0.49, 0.84, 1.04, stone);
   k.add(plane, [x, 21.15, -0.47], glass, 'glass', [0.73, 0.94, 1]);
  }
 });
}

export const place: Place = {
 facade: true,
 draw: k => draw(k),
 light: withoutSides(k => draw(k)),
 far: k => draw(k, true)
};
