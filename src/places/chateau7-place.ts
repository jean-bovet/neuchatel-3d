import {PlaneGeometry, Quaternion, Shape, ShapeGeometry, Vector3} from 'three';
import {type Kit, type Place, type XY, glass, cream, iron} from './shared/kit';
import {front} from './shared/craft';
import {withoutSides} from './shared/light';

// Surveyed street corners east to west. All finishes, projections and openings
// are estimates from the author's photographs. See docs/places/chateau7.md.
const east: XY = [-42.033, -127.695],
 join: XY = [-46.572, -124.983],
 west: XY = [-51.258, -122.104];
const gold = 0xd4ae70,
 trim = 0xe1c38a,
 pale = 0xd9ceba,
 red = 0xa33726,
 brown = 0x995f42;

function draw(k: Kit, lite = false) {
 const plane = new PlaneGeometry();
 // Flush joinery shares one rectangle. Only projecting stone needs a return.
 function panel(d: Kit, x: number, y: number, z: number, w: number, h: number, color: number, lit = false) {
  d.add(plane, [x, y, z], color, lit ? 'pane' : 'solid', [w, h, 1]);
 }
 // Rounded heads on the double doors at 9, flatter segmental heads at 7.
 function arch(x: number, base: number, width: number, nine: boolean, right: boolean) {
  const spring = nine ? 16.48 : 16.55,
   rise = nine ? 0.88 : 0.46;
  const wood = nine ? 0x85492a : red;
  const shape = new Shape();
  shape.moveTo(-0.5, 0);
  shape.lineTo(0.5, 0);
  shape.absellipse(0, 0, 0.5, 1, 0, Math.PI, false, 0);
  const head = new ShapeGeometry(shape, 6);
  for (const border of lite ? [0] : [0.16, 0.07, 0]) {
   const z = 0.11 - border * 0.22,
    color = border > 0.1 ? trim : border ? wood : glass;
   k.add(head, [x, spring, z], color, 'solid', [width + 2 * border, rise + border, 1]);
   panel(k, x, (spring + base) / 2, z, width + 2 * border, spring - base, color);
  }
  const solid = right ? (nine ? 0.87 : 0) : spring - base;
  if (solid) panel(k, x, base + solid / 2, 0.13, width, solid, wood);
  if (!nine && right) for (const s of [-1, 1]) k.box([x + s * 1.04, 15.86, 0.13], [0.51, 1.94, 0.08], red);
  if (lite) return;
  k.fine(d => {
   const top = spring + rise;
   panel(d, x, (top + base) / 2, 0.17, 0.065, top - base, nine || !right ? 0x43241d : cream);
   panel(d, x, spring, 0.18, width, 0.07, wood);
   if (!nine) d.box([x, top + 0.09, 0.15], [0.17, 0.18, 0.17], trim);
   if (!right) d.box([x, base + 1.11, 0.2], [0.09, 0.09, 0.1], trim);
   for (const s of [-1, 1]) {
    if (!right) {
     for (const y of [base + 0.49, spring - 0.56])
      panel(d, x + (s * width) / 4, y, 0.15, width * 0.39, 0.84, nine ? brown : 0x832419);
    } else {
     for (const y of [15.54, 16.05]) panel(d, x, y, 0.19, width, 0.035, nine ? wood : iron);
     for (const t of [0.16, 0.33])
      panel(
       d,
       x + s * t * width,
       (base + solid + spring) / 2 + 0.16,
       0.18,
       0.03,
       spring - base - solid + 0.32,
       nine ? wood : iron
      );
     if (!nine) for (const y of [15.15, 16.45]) panel(d, x + s * 1.04, y, 0.18, 0.45, 0.04, iron);
    }
   }
  });
 }

 function windowBay(x: number, y: number, h: number, nine: boolean) {
  if (!lite) k.box([x, y, 0.08], [1.39, h + 0.27, 0.1], trim);
  // Keep the entire distant phone front in the solid batch.
  panel(k, x, y, 0.14, 1.12, h, glass, !lite && y < 20);
  if (nine) for (const s of [-1, 1]) k.box([x + s * 0.94, y, 0.12], [0.5, h, 0.08], brown);
  if (lite) return;
  k.fine(d => {
   d.box([x, y - h / 2 - 0.08, 0.16], [1.58, 0.13, 0.24], trim);
   panel(d, x, y, 0.16, 0.055, h, cream);
   panel(d, x, y + 0.19 * h, 0.17, 1.12, 0.04, cream);
   if (nine) {
    for (const s of [-1, 1])
     for (const t of [-0.35, 0, 0.35]) panel(d, x + s * 0.94, y + t * h, 0.17, 0.43, 0.04, 0x643b28);
   } else if (y < 23) {
    const sill = y - h / 2;
    d.box([x, sill + 0.3, 0.24], [1.12, 0.035, 0.04], iron);
    for (let i = -3; i <= 3; i++) panel(d, x + i * 0.17, sill + 0.14, 0.24, 0.02, 0.32, iron);
   }
  });
 }

 front(k, join, east, L => {
  k.box([L / 2, 19.6, 0], [L, 11.8, 0.12], gold);
  panel(k, L / 2, 15.1, 0.069, L, 2.9, pale);
  for (const y of [17.38, 20.38, 23.36, 25.41]) k.box([L / 2, y, 0.13], [L, 0.14, 0.28], trim);
  for (const x of [1.44, 3.85]) {
   windowBay(x, 19, 1.87, false);
   windowBay(x, 21.9, 1.74, false);
   windowBay(x, 24.36, 1.14, false);
  }
  arch(1.35, 14.05, 1.1, false, false);
  arch(3.77, 14.98, 1.41, false, true);
  if (!lite)
   k.fine(d => {
    for (const x of [0.28, L - 0.28]) d.box([x, 21.4, 0.07], [0.44, 7.83, 0.07], trim);
    for (let i = 0; i < 15; i++) panel(d, L / 2, 17.8 + i * 0.48, 0.067, L, 0.018, 0xb9955d);
   });
 });

 front(k, west, join, L => {
  k.box([L / 2, 18.8, 0], [L, 10, 0.12], 0xe3d8c1);
  panel(k, L / 2, 15.83, 0.07, L, 3.84, 0xc7b796);
  for (const y of [17.78, 20.94, 23.65]) k.box([L / 2, y, 0.13], [L, 0.18, 0.28], trim);
  arch(1.38, 14.31, 1.54, true, false);
  arch(3.95, 14.29, 1.86, true, true);
  // The tree obscures part of the left bay. Repeat the visible right bay.
  for (const x of [1.38, 3.95]) {
   windowBay(x, 19.32, 1.89, true);
   windowBay(x, 22.26, 1.64, true);
   // Two roof lights estimated on the surveyed rise of about 0.58 m/m.
   if (!lite)
    k.fine(d => {
     const tilt = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 3);
     d.add(plane, [x, 25.07, -1.46], iron, 'solid', [1.21, 1, 1], tilt);
     d.add(plane, [x, 25.09, -1.46], 0x7895aa, 'solid', [1.04, 0.82, 1], tilt);
    });
  }
 });
}

export const place: Place = {
 facade: true,
 draw: k => draw(k),
 light: withoutSides(k => draw(k)),
 far: k => draw(k, true),
 limestone: true
};
