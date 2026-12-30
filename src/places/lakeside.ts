import * as T from 'three';
import {type Kit, iron, cream, stone, glass} from './shared/kit';
import {front, sash} from './shared/craft';
import {beaulacTop} from './portEast';

const white = 0xebece5,
 steel = 0x46555b;
export function beaulac(k: Kit) {
 // The 2.5 m step between the two survey planes is visible from the harbour.
 for (const [a, b, c, d, n] of [
  [528.33, -47.67, 502.34, -30.57, 10],
  [550.54, -65.28, 526.94, -49.8, 9],
  [499.1, -29.51, 489.8, -43.65, 5],
  // The town side uses the lake grid. The east end has two banks of windows.
  [488.4, -45.7, 541.3, -80.5, 18],
  [541.3, -80.5, 552.5, -63.5, 9]
 ]) {
  const lake = n > 5 && a > 500,
   end = a < 499.2 && n === 5; // Glazed stair shafts between white panels.
  front(k, [a, b], [c, d], L => {
   const w = L / n;
   k.box([L / 2, 14.21, 0.13], [L, 24.03, 0.37], steel);
   if (b === -80.5) {
    k.box([L / 2, 12.1, 0.38], [L, 19.8, 0.35], 0xcec9bf);
    for (let i = 0; i < n; i++)
     if (i !== 4) {
      for (let j = 0; j < 6; j++) k.box([(i + 0.5) * w, 4.2 + j * 3.2, 0.57], [1.36, 1.6, 0.09], glass, 'pane');
      if (i < 3 || i > 5) k.box([(i + 0.5) * w, 24.6, 0.36], [w - 0.12, 2.65, 0.12], 0x436478, 'pane');
     }
    k.box([L / 2, 26.26, 0.44], [L + 0.38, 0.24, 1.53], white);
    return;
   }
   for (let i = 0; i < n; i++) {
    const x = w * (i + 0.5);
    for (let j = 0; j < 7 && !end; j++) {
     const y = 4.17 + j * 3.4;
     k.box([x, y, 0.41], [w - 0.14, 3.17, 0.162], j ? 0x436478 : glass, 'pane');
     k.box([x, y, 0.54], [0.065, 3.17, 0.113], steel);
     if (j > 0 && j < 6) {
      k.box([x, y - 1.13, 0.59], [w - 0.09, 0.81, 0.18], 0xa8b9c0);
      k.box([x, y + 0.73, 0.56], [w, 0.069, 0.1], white);
      if ((2 * i + j) % 5 === 1) k.box([x, y + 0.897, 0.66], [w - 0.23, 1.31, 0.053], 0xc7c9bf);
     }
    }
   }
   if (end) {
    for (const [x, wide, out, color] of [
     [0.4, 6.2, 0.9, white],
     [4.9, 2.8, 0.7, 0x9fc0cf],
     [8, 3.4, 0.3, 0x33424c],
     [11.1, 2.8, 0.7, 0x9fc0cf],
     [14.7, L - 12.5, 0.9, white]
    ])
     k.box([x, 16.4, out / 2], [wide, 19.6, out], color);
    for (let j = 0; j < 6; j++) k.box([14.7, 8.6 + j * 3.1, 0.93], [2.1, 1.7, 0.1], 0x436478, 'pane');
    return;
   }
   for (let i = 0; i <= n; i++) {
    k.box([i * w, 14.82, 0.63], [0.219, 16.94, 0.72], white);
    k.box([i * w, 4.44, 0.69], [0.31, 4.14, 0.48], steel);
    k.box([i * w, 24.65, 0.55], [0.095, 2.81, 0.24], white);
   }
   for (let i = 0; i <= 5; i++) k.box([L / 2, 6.29 + 3.37 * i, 0.54], [L, 0.174, 0.88], white);
   // Extend the canopy over the restaurant deck on the western lake front.
   const canopy = n === 10;
   k.box([L / 2, 6.19, canopy ? 2.5 : 1.19], [L, 0.31, canopy ? 5.2 : 2.56], steel);
   k.box([L / 2, 3.47, 1.52], [L, 0.25, 3.88], 0x999484);
   // Continuous quay below the glazing, across the coarse shoreline mesh.
   if (lake) {
    k.box([L / 2, 1.04, 2.65], [L + 0.12, 3.97, 5.88], 0x958b7c);
    k.box([L / 2, 3.12, 2.65], [L + 0.24, 0.24, 6.12], 0xcabda7);
    for (let i = 0; i < n; i++) {
     const x = w * (i + 0.5);
     if (canopy) k.box([x, 4.66, 5], [0.09, 2.84, 0.09], steel);
     k.box([x, 3.74, 5.49], [w, 0.059, 0.061], steel);
     k.box([x, 3.46, 5.49], [0.059, 0.63, 0.061], steel);
     k.box([x, 1.86, 5.67], [0.24, 1.47, 0.21], 0x48423b);
    }
   }
   for (let i = 0; i < n; i++) {
    const x = w * (i + 0.5);
    k.box([x, 4.86, 0.72], [0.063, 2.72, 0.071], white);
    k.box([x, 5.34, 0.73], [w, 0.072, 0.074], white);
   }
   k.box([L / 2, 26.26, 0.44], [L + 0.38, 0.24, 1.53], steel);
   if (n === 10) {
    k.box([-0.77, 15.94, 0.35], [1.91, 20.46, 1.49], white);
    k.box([-0.77, 19.86, 1.12], [1.52, 1.52, 0.067], 0xbe2e34);
    for (const [w, h] of [
     [1.03, 0.319],
     [0.319, 1.03]
    ])
     k.box([-0.77, 19.86, 1.18], [w, h, 0.036], white);
   }
  });
 }
 beaulacTop(k);
 front(k, [502.34, -30.57], [499.1, -29.51], L => k.box([L / 2, 15.69, 0.14], [L, 21.1, 0.48], white));
}
export function casino(k: Kit) {
 // Park terrace, stepped gallery and the two rows of café tables.
 front(k, [658.76, -402.35], [627.68, -394.84], L => {
  const m = L / 2;
  k.box([m, 6.64, 0.33], [L, 4.91, 0.67], 0xb39b7c);
  for (let i = 0; i < 10; i++) {
   const x = (L * (i + 0.5)) / 10;
   k.box([x, 6.78, 0.721], [L / 10 - 0.28, 3.48, 0.16], glass, 'pane');
   k.box([x, 6.79, 0.867], [0.079, 3.55, 0.104], steel);
   k.box([x, 8.01, 0.89], [L / 10, 0.094, 0.12], steel);
  }
  k.box([m, 10.19, -3.11], [L + 0.47, 0.28, 8.32], 0xb9ac96);
  k.box([m, 9.56, 0.53], [L + 0.2, 1.01, 0.81], 0x473c34);
  for (const s of [-1, 1]) {
   const centre = m + s * 9.14;
   k.box([centre, 11.21, 0.81], [13.09, 0.08, 0.09], iron);
   for (let j = -26; j <= 26; j++) k.box([centre + j * 0.25, 10.73, 0.81], [0.033, 0.94, 0.045], iron);
   for (const dx of [-4.47, 0, 4.47]) {
    const x = centre + dx;
    k.post([x, 11.77, -2.66], 0.053, 0.039, 2.99, steel);
    k.add(new T.CylinderGeometry(0.12, 3.02, 0.92, 4).rotateY(Math.PI / 4), [x, 13.52, -2.66], white);
    for (const z of [-1.34, -3.91]) {
     k.post([x, 10.76, z], 0.061, 0.059, 0.82, iron);
     k.post([x, 11.19, z], 0.57, 0.57, 0.095, cream);
     for (const d of [-1, 1]) {
      k.box([x + d * 0.84, 10.71, z], [0.45, 0.15, 0.47], 0x704630);
      k.box([x + d * 1.02, 10.97, z], [0.059, 0.52, 0.46], 0x704630);
     }
    }
   }
  }
  for (let j = 0; j < 13; j++) {
   const y = 7.28 - j * 0.192,
    z = 1.31 + j * 0.326;
   k.box([m, y, z], [5.31, 0.23, 0.47], stone);
   k.box([m, y + 0.134, z], [2.32, 0.054, 0.443], 0x99322d);
  }
  k.box([m, 7.31, 1.32], [5.31, 0.21, 2.13], 0x8b392e);
  k.add(new T.BoxGeometry(5.69, 0.17, 2.32).rotateX(0.11), [m, 9.68, 1.56], 0x63382c);
 });
 for (const [a, b, c, d, n] of [
  [635.76, -403.29, 628.62, -401.58, 3],
  [661.3, -410.92, 643.55, -406.67, 7]
 ])
  front(k, [a, b], [c, d], L => {
   for (let j = 0; j < n; j++) sash(k, (L * (j + 0.5)) / n, 11.69, 0.15, 1.38, 2.27, 0x686050);
  });
 k.post([640.4, 24.39, -406.7], 0.063, 0.037, 1.95, iron, 7);
 k.add(new T.SphereGeometry(0.224, 8, 6), [640.4, 24.81, -406.7], 0xd4a25e);
}
