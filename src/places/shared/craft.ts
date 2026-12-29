import * as T from 'three';
import {Kit, cream, stone, glass, iron, oak, type XY} from './kit';

// The order of endpoints follows the outward normal of the measured wall.
export function front(k: Kit, a: XY, b: XY, fn: (length: number) => void) {
 const dx = a[0] - b[0],
  dz = a[1] - b[1];
 k.at([b[0], 0, b[1]], Math.atan2(-dz, dx), () => fn(Math.hypot(dx, dz)));
}
export function sash(k: Kit, x: number, y: number, z: number, w: number, h: number, shutter = 0) {
 k.box([x, y, z + 0.05], [w + 0.23, h + 0.21, 0.14], stone);
 k.box([x, y, z + 0.144], [w, h, 0.066], glass, k.random() > 0.62 ? 'pane' : 'solid');
 for (const dx of [-w / 2, 0, w / 2]) k.box([x + dx, y, z + 0.2], [0.052, h, 0.071], cream);
 for (const dy of [-0.25, 0, 0.25]) k.box([x, y + h * dy, z + 0.2], [w, 0.039, 0.065], cream);
 k.box([x, y - h / 2 - 0.121, z + 0.13], [w + 0.49, 0.16, 0.36], stone);
 if (shutter)
  for (const s of [-1, 1]) {
   const sx = x + s * (w * 0.75 + 0.148);
   k.box([sx, y, z + 0.112], [w * 0.46, h, 0.14], shutter);
   for (let i = 0; i < 10; i++) k.box([sx, y + (h * (i - 4.5)) / 11, z + 0.198], [w * 0.387, 0.036, 0.04], shutter);
   for (const sign of [-1, 1]) k.box([sx, y + sign * h * 0.36, z + 0.21], [w * 0.42, 0.036, 0.04], iron);
  }
}
export function cafe(
 k: Kit,
 x: number,
 z: number,
 r: number,
 color: number,
 lift = 0.13,
 detail?: (local: Kit, r: number, color: number) => void
) {
 const y = k.height(x, z) + lift;
 k.at([x, y, z], k.random(), () => {
  k.summer(t => terrace(t, r, color));
  k.fine(f =>
   f.summer(local => {
    detail?.(local, r, color);
    for (const s of [-1, 1]) settings(local, r * 0.475 * s);
   })
  );
 });
}
function terrace(k: Kit, r: number, color: number) {
 k.post([0, 1.37, 0], 0.044, 0.038, 2.86, oak);
 k.post([0, 2.54, 0], r, 0.13, 0.58, color, 10);
 k.post([0, 2.19, 0], r, r, 0.135, color, 10);
 k.post([0, 2.132, 0], r + 0.013, r + 0.013, 0.034, color === cream ? oak : cream, 10);
 k.post([0, 2.87, 0], 0.105, 0.04, 0.14, oak, 8);
 for (const s of [-1, 1]) {
  const X = r * 0.475 * s;
  k.post([X, 0.381, 0], 0.059, 0.048, 0.765, iron);
  k.post([X, 0.79, 0], 0.449, 0.449, 0.073, cream, 16);
  for (const side of [-1, 1]) {
   const Z = 0.775 * side;
   k.box([X, 0.444, Z], [0.47, 0.064, 0.49], oak);
   for (const dx of [-0.194, 0.194]) {
    k.bar([X + dx, 0, Z + side * 0.21], [X + dx, 0.89, Z + side * 0.242], 0.021, iron);
    k.bar([X + dx, 0, Z - side * 0.21], [X + dx, 0.45, Z - side * 0.21], 0.021, iron);
   }
   for (const h of [0.67, 0.82]) k.box([X, h, Z + side * 0.23], [0.46, 0.089, 0.042], oak);
  }
 }
}
/** A pair of settings and a small bud vase at the table centre. */
function settings(table: Kit, X: number) {
 for (const side of [-1, 1]) {
  table.post([X + 0.085, 0.838, side * 0.263], 0.106, 0.106, 0.018, 0xe1d8bc, 8);
  table.post([X + 0.085, 0.89, side * 0.263], 0.052, 0.066, 0.092, 0xf6f1df, 8);
  table.post([X + 0.085, 0.938, side * 0.263], 0.053, 0.053, 0.006, 0x492f20, 8);
 }
 table.post([X - 0.14, 0.918, 0], 0.067, 0.041, 0.18, 0x42645b, 7);
 table.add(new T.IcosahedronGeometry(0.074), [X - 0.14, 1.055, 0], 0xb33746);
}
// `passage` leaves the ground floor of the bay next to `b` open.
export function terraceFront(k: Kit, a: XY, b: XY, top: number, paint: number, cloth: number, passage = false) {
 front(k, a, b, L => {
  const base = k.height((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  const bays = Math.max(2, Math.round(L / 3.02)),
   open = passage ? L / bays : 0;
  k.box([(L + open) / 2, (base + top) / 2 - 0.23, 0.035], [L - open, top - base + 0.46, 0.09], paint);
  if (open) k.box([open / 2, (base + 3.3 + top) / 2, 0.035], [open, top - base - 3.3, 0.09], paint);
  for (const h of [base + 3.57, top - 0.31]) k.box([L / 2, h, 0.153], [L, 0.235, 0.35], stone);
  for (let i = 0; i < bays; i++) {
   const x = ((i + 0.5) * L) / bays;
   for (let y = top - 2.18; y > base + 4.3; y -= 3.26) sash(k, x, y, 0.08, 1.09, 1.72, L / bays > 2.75 ? cloth : 0);
   if (x < open) continue;
   k.box([x, base + 1.57, 0.123], [L / bays - 0.39, 3.13, 0.12], oak);
   k.box([x, base + 1.58, 0.216], [L / bays - 0.64, 2.74, 0.07], glass, 'pane');
   k.box([x, base + 1.58, 0.282], [0.075, 2.78, 0.059], cream);
   const pitch = new T.BoxGeometry(L / bays - 0.12, 0.082, 1.51).rotateX(0.28);
   k.add(pitch, [x, base + 3.04, 0.914], cloth);
   k.box([x, base + 2.71, 1.631], [L / bays - 0.12, 0.239, 0.075], cloth);
  }
 });
}
export function basin(k: Kit, x: number, z: number, y: number, r: number, n = 16) {
 k.post([x, y + 0.08, z], r + 0.21, r + 0.21, 0.25, stone, n);
 k.post([x, y + 0.35, z], r, r, 0.47, 0x928579, n);
 k.post([x, y + 0.624, z], r + 0.073, r + 0.073, 0.125, cream, n);
 k.post([x, y + 0.697, z], r - 0.128, r - 0.128, 0.025, 0x447c80, n);
}
