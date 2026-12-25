import * as T from 'three';
import {Kit, type Place, cream, stone, iron, glass, type XY} from './shared/kit';
import {paintedDetails} from './paintedDetails';
import {cafe, front, sash} from './shared/craft';

const ochre = 0xdab474,
 slate = 0x50545b;

function rail(k: Kit, x: number, y: number, w: number) {
 k.box([x, y, 0.56], [w + 0.19, 0.19, 1.18], cream);
 for (const h of [0.23, 1]) k.box([x, y + h, 1.09], [w, 0.058, 0.068], iron);
 const n = Math.ceil(w / 0.23);
 for (let j = 0; j <= n; j++) k.box([x + w * (j / n - 0.5), y + 0.55, 1.09], [0.032, 0.92, 0.032], iron);
 for (const side of [-1, 1]) k.box([x + (side * w) / 2, y + 1, 0.63], [0.063, 0.06, 0.94], iron);
}

function upper(k: Kit, a: XY, b: XY, n: number, raised = false) {
 front(k, a, b, L => {
  const top = raised ? 21.1 : 18.6;
  k.box([L / 2, (10.3 + top) / 2, 0.066], [L, top - 10.3, 0.21], raised ? 0xe5d5ad : ochre);
  for (const y of [10.35, 14.34, 18.24, top]) k.box([L / 2, y, 0.16], [L + 0.32, 0.21, 0.52], cream);
  for (let j = 0; j <= n; j++) k.box([(L * j) / n, 14.22, 0.19], [0.24, 7.76, 0.18], stone);
  for (let j = 0; j < n; j++) {
   const x = (L * (j + 0.5)) / n;
   sash(k, x, 12.37, 0.21, 1.33, 2.74);
   sash(k, x, 16.27, 0.21, 1.28, 2.09);
   if (L / n > 2.78)
    for (const s of [-1, 1]) {
     for (const [y, h] of [
      [12.37, 2.76],
      [16.27, 2.12]
     ]) {
      const u = x + s * 1.094;
      k.box([u, y, 0.31], [0.559, h, 0.14], raised ? 0x526256 : 0x657364);
      k.fine(d => {
       for (let i = -6; i <= 6; i++) d.box([u, y + (i * h) / 15, 0.397], [0.464, 0.039, 0.049], 0x86907c);
      });
     }
    }
   k.box([x, 17.58, 0.36], [1.86, 0.15, 0.37], cream);
   if (raised || j % 2 === 0) rail(k, x, 10.81, 1.94);
   if (!raised) {
    k.box([x, 19.61, -0.67], [1.78, 2.04, 1.47], slate);
    sash(k, x, 19.64, 0.08, 1.12, 1.46);
    k.box([x, 20.71, -0.53], [2.02, 0.17, 1.76], slate);
   } else sash(k, x, 19.65, 0.19, 1.14, 1.5);
  }
 });
}

function base(k: Kit, a: XY, b: XY, n: number, awning = false) {
 front(k, a, b, L => {
  k.box([L / 2, 7.72, 0.081], [L, 5.17, 0.24], stone);
  k.box([L / 2, 10.28, 0.25], [L + 0.34, 0.24, 0.73], cream);
  for (let j = 0; j < n; j++) {
   const x = (L * (j + 0.5)) / n,
    w = L / n - 0.61;
   k.box([x, 7.34, 0.23], [w, 3.68, 0.15], glass, j % 3 ? 'pane' : 'solid');
   for (const dx of [-1, 0, 1]) k.box([x + dx * w * 0.48, 7.34, 0.32], [0.08, 3.68, 0.11], iron);
   k.box([x, 8.47, 0.33], [w, 0.09, 0.13], iron);
   if (awning) {
    k.box([x, 9.04, 1.04], [w + 0.35, 0.12, 1.72], 0x973528);
    k.box([x, 8.86, 1.86], [w + 0.35, 0.31, 0.1], 0xa43b2c);
   }
  }
 });
}

export const place: Place = {draw: rivage, signs: () => paintedDetails('rivage')};
function rivage(k: Kit) {
 upper(k, [50.2, 169.3], [18.2, 171.7], 10);
 upper(k, [18.2, 171.7], [20.7, 153.4], 5);
 upper(k, [21.2, 153.4], [24.2, 131.2], 7, true);
 upper(k, [24.2, 131.2], [25.5, 121.1], 4, true);
 upper(k, [25.5, 121.1], [27.7, 105.6], 5);
 base(k, [50.5, 172.8], [18.7, 175.1], 9, true);
 base(k, [10.6, 170.7], [13.1, 152.3], 6);
 base(k, [21.2, 153.4], [27.7, 105.6], 15);
 front(k, [21.2, 153.4], [24.2, 131.2], L => {
  k.box([L / 2, 9.48, 2.69], [8.7, 0.24, 5.47], 0x465c5b);
  for (const side of [-1, 1]) k.post([L / 2 + side * 3.81, 7.32, 5.01], 0.099, 0.084, 4.26, iron);
  for (let i = -3; i <= 3; i++) k.box([L / 2 + i * 1.16, 9.63, 2.69], [0.087, 0.13, 5.48], iron);
 });
 // Patinated metal veranda and glazed transoms overlooking the terrace.
 front(k, [10.6, 170.7], [13.1, 152.3], L => {
  rail(k, L / 2, 10.37, L);
  k.box([L / 2, 9.45, 0.41], [L, 0.87, 0.57], 0x435e50);
  for (const h of [9.08, 9.83]) k.box([L / 2, h, 0.69], [L, 0.083, 0.16], 0xbc9a5e);
  const w = L / 6;
  for (let i = 0; i < 6; i++) {
   const x = w * (i + 0.5);
   k.box([x, 7.23, 0.42], [w - 0.21, 3.57, 0.104], 0x405560, 'pane');
   for (const s of [-1, 0, 1]) k.box([x + s * w * 0.254, 7.23, 0.53], [0.051, 3.57, 0.082], 0xc7b696);
   k.box([x, 8.31, 0.56], [w, 0.079, 0.093], cream);
   k.add(new T.BoxGeometry(w - 0.034, 0.093, 1.44).rotateX(0.32), [x, 8.82, 1.28], 0x607664);
   k.box([x, 8.51, 1.96], [w - 0.034, 0.224, 0.08], 0x405e51);
   k.box([x, 8.42, 2.01], [w - 0.034, 0.048, 0.04], cream);
  }
  for (let i = 0; i <= 6; i++) {
   k.post([i * w, 7.2, 0.71], 0.139, 0.102, 3.68, 0x344d45);
   for (const y of [5.62, 8.83]) k.box([i * w, y, 0.71], [0.39, 0.27, 0.41], stone);
  }
 });
 front(k, [1.4, 174.35], [4.34, 152.1], L => {
  k.box([L / 2, 4.96, -5.3], [L, 0.36, 10.6], 0xb6aa97);
  for (let i = 0; i < 4; i++) {
   k.box([(L * (i + 0.5)) / 4, 5.39, -0.51], [4.26, 0.49, 0.71], stone);
   k.box([(L * (i + 0.5)) / 4, 5.76, -0.51], [4.29, 0.44, 0.76], 0x56652d, 'leaves');
   k.fine(d => {
    for (let j = 0; j < 29; j++) {
     const x = (L * (i + 0.5)) / 4 + (j - 14) * 0.143;
     d.add(
      new T.IcosahedronGeometry(0.114, 0),
      [x, 5.96 + d.random() * 0.16, -0.61 + d.random() * 0.41],
      [0xc94046, 0xf4ccb3, 0x95283e, 0xe16a5e][j % 4]
     );
    }
   });
  }
 });
 front(k, [4.34, 152.1], [7.13, 131], L => {
  k.box([L / 2, 4.74, -9.5], [L, 0.74, 19], 0x988e80);
  for (const d of [1.2, 10.8]) k.box([L / 2, 5.11, -d], [L, 0.078, 0.22], cream);
 });
 for (let i = 0; i < 4; i++) cafe(k, 5.08 + i * 0.68, 171.36 - i * 5.07, 2.42, 0xfff4d6);
 for (const [x, z] of [
  [-50.5, 188.7],
  [-42, 188],
  [-33.3, 187.4],
  [-24.6, 186.5],
  [-15.8, 186],
  [-64.9, 163.9],
  [-63.7, 154.5],
  [-62.1, 145.1],
  [-60.9, 135.7]
 ]) {
  k.post([x, 5.43, z], 1.39, 1.59, 0.57, cream, 24);
  k.post([x, 5.73, z], 1.4, 1.4, 0.12, 0x657332, 24, 'leaves');
  k.trees.push([x, z, 1.03]);
 }
}
