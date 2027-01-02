import {PlaneGeometry, Shape, ShapeGeometry} from 'three';
import {front} from './shared/craft';
import {type Kit, type Place, type XY, glass, iron} from './shared/kit';
import {withoutSides} from './shared/light';

// Grand-Rue 2. Intersect the two surveyed wall lines across the short bevel.
// All dressing, heights below the eaves and roof furniture are estimates from
// the author's photographs. See docs/places/grandrue2.md.
const west: XY = [42.477, -173.767],
 bend: XY = [47.778, -168.752],
 east: XY = [54.621, -165.322];
const plaster = 0xb4baaa,
 stone = 0xe2bc78,
 paint = 0xa1afaf,
 sash = 0xeeeae0,
 zinc = 0x434447;

function draw(k: Kit, lite = false) {
 // Reuse one flat face and one shallow segmental arch for the applied details.
 // Paint distant glass in the solid batch so the whole front takes one draw.
 const glazing = lite ? 0x34474c : glass;
 const flat = new PlaneGeometry();
 const head = new Shape();
 head.moveTo(-0.5, -0.5);
 head.lineTo(0.5, -0.5);
 head.lineTo(0.5, 0.44);
 head.quadraticCurveTo(0, 0.56, -0.5, 0.44);
 const arch = new ShapeGeometry(head, 6);

 function window(x: number, y: number, h: number, attic: boolean) {
  const face = attic ? flat : arch;
  k.add(face, [x, y + 0.06, 0.102], stone, 'solid', [1.28, h + 0.22, 1]);
  k.add(face, [x, y, 0.116], glazing, 'solid', [1.04, h, 1]);
  for (const s of [-1, 1]) k.box([x + s * 0.85, y, 0.13], [0.48, h, 0.085], paint);
  if (lite) return;
  k.fine(d => {
   d.add(flat, [x, y, 0.14], sash, 'solid', [0.055, h, 1]);
   for (const s of [-1, 1]) {
    d.add(flat, [x, y + s * h * 0.17, 0.145], sash, 'solid', [1.04, 0.04, 1]);
    for (const t of [-1, 1]) d.add(flat, [x + s * 0.85, y + t * h * 0.29, 0.18], 0x76817e, 'solid', [0.42, 0.025, 1]);
    if (y > 13) d.box([x + s * 0.55, y - h / 2 - 0.28, 0.19], [0.15, 0.37, 0.22], stone);
   }
   if (attic) d.box([x, y + h / 2 + 0.14, 0.16], [1.36, 0.09, 0.19], stone);
   if (y < 13) d.box([x, y - 0.53, 0.22], [1.2, 0.04, 0.045], iron);
  });
 }

 function dormer(x: number) {
  k.box([x, 20.16, -1.76], [1.42, 1.7, 2.38], zinc);
  k.add(flat, [x, 20.13, -0.55], glazing, 'solid', [0.98, 1.19, 1]);
  if (lite) return;
  k.fine(d => {
   d.add(arch, [x, 20.44, -0.56], zinc, 'solid', [1.49, 1.46, 1]);
   d.add(flat, [x, 20.13, -0.53], sash, 'solid', [0.05, 1.19, 1]);
   d.add(flat, [x, 20.34, -0.52], sash, 'solid', [0.98, 0.05, 1]);
  });
 }

 function side(length: number) {
  const mid = length / 2;
  k.box([mid, 14.4, 0.01], [length, 9.8, 0.14], plaster);
  // Stone piers and grey shop surround. The outer doors flank a display.
  k.box([mid, 7.8, 0.02], [length, 3.8, 0.18], 0xdac8a9);
  const step = (length - 1.18) / 3;
  k.box([mid, 8, 0.13], [3 * step, 3.3, 0.1], 0x969d97);
  for (const i of [-1, 0, 1]) {
   const x = mid + i * step;
   const display = !i && !lite;
   k.add(flat, [x, i ? 7.53 : 7.74, 0.19], display ? 0x615646 : glazing, display ? 'pane' : 'solid', [
    step - 0.14,
    i ? 2.86 : 2.44,
    1
   ]);
   if (!lite)
    k.fine(d => {
     d.box([x - step / 2, 7.7, 0.21], [0.1, 2.61, 0.13], paint);
     // Estimated counter and transom behind the glass.
     d.add(flat, [x, 8.73, 0.21], iron, 'solid', [step - 0.1, 0.09, 1]);
     if (!i) {
      d.box([x, 6.96, 0.21], [step - 0.16, 0.13, 0.16], paint);
      return;
     }
     d.box([x, 9.3, 0.23], [1.55, 0.57, 0.16], iron);
     d.add(flat, [x, 9.3, 0.32], sash, 'solid', [1.4, 0.42, 1]);
     d.add(flat, [x, 7.49, 0.23], 0x171d20, 'solid', [0.09, 2.46, 1]);
     d.box([x + 0.12, 7.31, 0.26], [0.04, 0.51, 0.09], paint);
    });
  }
  for (const y of [9.72, 12.65, 13.36, 16.16, 16.94, 18.9]) {
   k.box([mid, y, 0.15], [length + 0.08, 0.13, 0.32], stone);
  }
  k.box([mid, 19.17, 0.22], [length + 0.14, 0.14, 0.53], zinc);
  for (const i of [-1, 0, 1]) {
   const x = mid + i * (mid - 1.36);
   window(x, 10.98, 2.38, false);
   window(x, 14.53, 2.25, false);
   window(x, 17.72, 1.43, true);
   if (i) dormer(x);
  }
 }
 front(k, bend, west, side);
 front(k, east, bend, side);
 // The pilaster follows the bevel. A tall stack rises just behind the gutter.
 k.at([bend[0], 0, bend[1]], -0.61, () => {
  k.box([0, 14.41, 0.06], [0.44, 9.43, 0.32], stone);
  k.box([0, 7.8, 0.07], [0.55, 3.74, 0.3], 0xdac8a9);
  k.box([0, 21.56, -1.48], [0.68, 3.78, 0.67], 0xc8bca0);
  k.box([0, 23.52, -1.48], [0.79, 0.17, 0.78], 0x8d5941);
 });
}

export const place: Place = {
 facade: true,
 draw: k => draw(k),
 light: withoutSides(k => draw(k)),
 far: k => draw(k, true)
};
