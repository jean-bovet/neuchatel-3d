import {CircleGeometry, Shape, ShapeGeometry} from 'three';
import {front} from './shared/craft';
import {glass, iron, type Kit, type Place, type XY} from './shared/kit';
import {withoutSides} from './shared/light';

// Garden wall endpoints rounded from swissBUILDINGS3D. The west wing
// steps back 22 cm. All decoration is estimated, see docs/places/boine27.md.
const walls: [XY, XY][] = [
 [
  [59.28, -416.74],
  [54.81, -417.86]
 ],
 [
  [72.73, -413.05],
  [59.22, -416.52]
 ]
];
const render = 0xffdf9c,
 stone = 0xd2a364,
 white = 0xfff8e9,
 shutter = 0xd2d9d5,
 slate = 0x494441;

function draw(k: Kit, lite = false) {
 const oval = new CircleGeometry(1, 20);
 const head = new Shape();
 head.moveTo(-0.5, 0);
 head.quadraticCurveTo(0, 0.47, 0.5, 0);
 const arch = new ShapeGeometry(head, 6);

 for (const [main, [a, b]] of walls.entries())
  front(k, a, b, length => {
   const mid = length / 2;
   k.box([mid, 42, 0.02], [length, 8.5, 0.12], render);
   for (const [y, h] of [
    [38.07, 0.66],
    [42.62, 0.15],
    [46, 0.46]
   ])
    k.box([mid, y, 0.1], [length, h, 0.18], stone);
   for (const x of [0.22, length - 0.22]) k.box([x, 42.1, 0.09], [0.44, 8, 0.1], stone);
   k.box([mid, 46.26, 0.26], [length, 0.12, 0.63], slate);

   for (const x of main ? [mid - 4.2, mid, mid + 4.2] : [mid]) {
    const centre = main && x === mid;
    for (const upper of [true, false]) {
     const wide = !main && !upper;
     const w = upper ? 1.31 : wide ? 2.86 : 1.65;
     const h = upper ? (centre ? 2.57 : 2.16) : 2.85;
     const y = (upper ? 44.94 : 41.52) - h / 2;
     k.box([x, y, 0.15], [w + 0.35, h + 0.36, 0.16], stone);
     k.box([x, y, 0.24], [w, h, 0.06], glass, upper && !centre ? 'pane' : 'glass');
     for (const s of [-1, 1]) {
      const sx = x + s * (w / 2 + 0.48);
      k.box([sx, y, 0.22], [0.62, h, 0.1], shutter);
      if (!lite) k.fine(d => d.box([sx, y - 0.27, 0.28], [0.61, 0.09, 0.035], white));
     }
     if (!lite)
      k.fine(d => {
       for (const dx of wide ? [-1.43, -0.67, 0, 0.67, 1.43] : [-w / 2, 0, w / 2])
        d.box([x + dx, y, 0.29], [0.073, h, 0.05], white);
       for (const dy of [-0.23, 0.23]) d.box([x, y + h * dy, 0.29], [w, 0.04, 0.04], white);
       d.box([x, y - h / 2, 0.28], [w + 0.24, 0.085, 0.16], white);
      });
    }
    if (!main) {
     for (const [r, color, z] of [
      [0.74, stone, 0.37],
      [0.55, white, 0.4],
      [0.46, glass, 0.43]
     ])
      k.add(oval, [x, 47.18, z], color, 'solid', [r, r * 1.15, 1]);
     k.box([x, 47, -0.32], [0.94, 1.13, 1.36], slate);
     k.box([x, 41.96, 0.16], [length, 0.15, 0.29], stone);
     k.box([x, 38.16, 0.56], [3.14, 0.68, 1.12], stone);
     k.box([x, 38.04, 1.29], [3.34, 0.48, 0.34], 0x998e7d);
     continue;
    }
    const w = centre ? 2.57 : 1.47;
    k.box([x, 47.18, -0.62], [w, 1.59, 1.56], slate);
    k.box([x, 47.18, 0.19], [w, 1.62, 0.13], stone);
    k.box([x, 47.19, 0.27], [w - 0.4, 1.31, 0.05], glass);
    k.add(arch, [x, 47.98, 0.26], stone, 'solid', [w + 0.15, 1.43, 1]);
    if (!lite)
     k.fine(d => {
      for (const s of [-1, 1]) {
       d.box([x + s * (w / 2 - 0.21), 47.2, 0.31], [0.085, 1.34, 0.055], white);
       if (centre) d.box([x + s * 0.37, 47.2, 0.31], [0.075, 1.34, 0.055], white);
      }
      d.box([x, 46.54, 0.3], [w - 0.36, 0.09, 0.08], white);
     });
   }
   if (!main) return;
   for (const [x, z, y, w] of [
    [0.65, -4.2, 51, 0.5],
    [5.5, -6, 51.5, 0.48],
    [8.1, -5, 51.7, 0.48],
    [11.54, -4, 50.9, 1.18]
   ]) {
    k.box([x, (y + 48) / 2, z], [w, y - 48, 0.54], stone);
    k.box([x, y, z], [w + 0.14, 0.16, 0.65], slate);
   }
   // Iron balcony over a striped awning and the garden door.
   k.box([mid, 38.1, 1.31], [6.08, 0.81, 2.62], stone);
   k.box([mid, 38, 2.79], [2.37, 0.57, 0.34], 0x998e7d);
   k.box([mid, 37.9, 3.13], [2.54, 0.38, 0.34], 0x998e7d);
   k.box([mid, 42.21, 1.27], [6.09, 0.23, 2.54], slate);
   k.box([mid, 42, 1.27], [5.85, 0.19, 2.52], 0x71948b);
   for (const dx of [-2.84, -0.92, 0.92, 2.84]) k.box([mid + dx, 40.17, 2.38], [0.085, 3.44, 0.085], iron);
   if (!lite)
    k.fine(d => {
     for (const y of [42.44, 43.13]) {
      d.box([mid, y, 2.44], [5.83, 0.05, 0.05], iron);
      for (const s of [-1, 1]) d.box([mid + s * 2.89, y, 1.25], [0.05, 0.05, 2.4], iron);
     }
     for (let i = -16; i <= 16; i++) {
      d.box([mid + i * 0.18, 42.72, 2.44], [0.028, 0.81, 0.028], iron);
      d.box([mid + i * 0.18, 41.99, 2.54], [0.08, 0.18, 0.025], white);
     }
     for (const s of [-1, 1])
      for (let i = 1; i < 13; i++) d.box([mid + s * 2.89, 42.72, i * 0.185], [0.03, 0.81, 0.03], iron);
    });
  });
}

export const place: Place = {
 facade: true,
 draw: k => draw(k),
 light: withoutSides(k => draw(k)),
 far: k => draw(k, true)
};
