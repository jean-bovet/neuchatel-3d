import * as T from 'three';
import {type Kit, type Place, stone, cream, oak, iron, glass} from './shared/kit';
import {paintedDetails} from './paintedDetails';
import {front, sash} from './shared/craft';
import {strip} from './shared/ground';

export const place: Place = {draw: mah, signs: () => paintedDetails('mah'), limestone: true};
function mah(k: Kit) {
 const ochre = 0xc6a275,
  gold = 0xd9b16d;
 const joint = new T.PlaneGeometry(0.027, 0.51);
 function courses(L: number) {
  k.box([L / 2, 8, 0.085], [L, 8.4, 0.28], ochre);
  for (let i = 0; i < 12; i++) k.box([L / 2, 5.2 + i * 0.542, 0.251], [L, 0.045, 0.046], 0x78553b);
  for (const y of [5.42, 11.83, 12.27, 19.37, 19.94]) k.box([L / 2, y, 0.19], [L + 0.12, 0.32, 0.65], stone);
  k.box([L / 2, 4.65, 0.23], [L, 1.34, 0.4], 0xb4aa96);
  k.box([L / 2, 5.35, 0.38], [L, 0.21, 0.44], cream);
  k.box([L / 2, 11.47, 0.24], [L, 0.14, 0.46], 0x97734f);
  k.box([L / 2, 19.71, 0.26], [L, 0.16, 0.62], cream);
  k.fine(f => {
   for (let i = 0; i < 12; i++)
    for (let x = i % 2 ? 0.72 : 1.44; x < L; x += 1.44) f.add(joint, [x, 5.47 + i * 0.542, 0.241], 0x967353);
  });
 }
 function barred(x: number, w = 1.59) {
  k.box([x, 8.81, 0.38], [w + 0.29, 3.41, 0.26], 0x855e41);
  k.box([x, 8.81, 0.548], [w, 3.16, 0.13], glass, 'pane');
  k.box([x, 7.14, 0.53], [w + 0.36, 0.19, 0.5], cream);
  k.box([x, 9.58, 0.65], [w, 0.12, 0.11], stone);
  k.box([x, 10.64, 0.36], [w + 0.58, 0.21, 0.45], stone);
  k.box([x, 6.32, 0.29], [w + 0.17, 1.31, 0.16], 0xb69062);
  for (const s of [-1, 1]) {
   k.box([x + s * (w / 2 + 0.18), 8.87, 0.34], [0.21, 3.35, 0.42], stone);
   if (w > 2) k.box([x + (s * w) / 6, 8.81, 0.64], [0.104, 3.16, 0.12], stone);
  }
  k.fine(f => {
   const count = Math.round(w / 0.2);
   for (let i = 1; i < count; i++) f.box([x + w * (i / count - 0.5), 8.39, 0.74], [0.042, 2.32, 0.05], iron);
   for (const y of [7.54, 9.17]) f.box([x, y, 0.75], [w, 0.065, 0.067], iron);
  });
 }
 for (const [a, b, c, d, pavilion] of [
  [516.8, -112.1, 503.8, -103.6, 0],
  [542.2, -129, 529.6, -120.6, 0],
  [504.5, -102.5, 494.7, -96, 1],
  [552.4, -134.4, 543.2, -128.3, 1]
 ]) {
  front(k, [a, b], [c, d], L => {
   courses(L);
   k.box([L / 2, 15.85, 0.043], [L, 7.5, 0.28], pavilion ? 0xecdfc4 : 0xe3d4b8);
   const n = pavilion ? 1 : 2;
   for (let i = 0; i < n; i++) barred(((i + 0.5) * L) / n, 3.65);
   k.box([L / 2, 13.06, 0.21], [L, 0.14, 0.28], stone);
   if (pavilion) {
    sash(k, L / 2, 15.51, 0.19, 1.86, 4.25);
    k.add(new T.TorusGeometry(2.51, 0.15, 5, 20, Math.PI).scale(1, 0.65, 1), [L / 2, 20.04, 0.36], cream);
    k.add(new T.CircleGeometry(2.51, 20, 0, Math.PI).scale(1, 0.65, 1), [L / 2, 20.04, 0.32], stone);
    k.box([L / 2, 17.88, 0.35], [3.34, 0.19, 0.57], stone);
    for (const s of [-1, 1]) k.bar([L / 2 + s * 1.55, 17.89, 0.49], [L / 2, 18.81, 0.49], 0.17, gold);
    for (const x of [0.52, L - 0.52])
     for (let j = 0; j < 14; j++) k.box([x, 12.65 + j * 0.48, 0.26], [j % 2 ? 0.89 : 1.16, 0.447, 0.22], stone);
   } else {
    for (const h of [17.15, 18.56]) k.box([L / 2, h, 0.24], [L, 0.16, 0.32], cream);
    // Six mosaic medallions on each wing.
    for (let i = 0; i < 6; i++) {
     const x = (L * (i + 0.5)) / 6;
     k.add(new T.TorusGeometry(0.545, 0.067, 6, 24), [x, 17.86, 0.28], cream);
     k.add(new T.CircleGeometry(0.536, 24), [x, 17.86, 0.29], [0x4f5864, 0x954935, 0x416969][i % 3]);
     k.add(new T.SphereGeometry(0.209, 10, 8).scale(0.78, 1.11, 0.24), [x, 17.974, 0.339], gold);
     k.add(new T.SphereGeometry(0.298, 10, 8).scale(1, 0.53, 0.17), [x, 17.671, 0.334], cream);
     for (const s of [-1, 1]) {
      k.bar([x + s * 0.58, 17.56, 0.29], [x + s * 1.14, 18.17, 0.29], 0.074, gold);
      k.bar([x + s * 0.58, 18.17, 0.29], [x + s * 1.14, 17.56, 0.29], 0.052, ochre);
     }
    }
   }
  });
 }
 for (const [a, b, c, d] of [
  [531.2, -118.3, 527.7, -116],
  [521.8, -112.1, 518.3, -109.8]
 ]) {
  front(k, [a, b], [c, d], L => {
   courses(L);
   barred(L / 2);
   k.box([L / 2, 16.6, 0.15], [L, 9, 0.54], stone);
   k.arch(L / 2, 13.51, 0.47, 1.22, 4.47, false, 0x997047);
   k.box([L / 2, 13.54, 0.82], [1.61, 0.32, 1.14], cream);
   // Keep the original interpretive figures in shallow relief within the niches.
   const m = L / 2;
   k.add(new T.CylinderGeometry(0.22, 0.44, 1.68, 8).scale(1, 1, 0.48), [m, 14.56, 0.61], stone);
   k.add(new T.CylinderGeometry(0.39, 0.23, 0.76, 8).scale(1, 1, 0.51), [m, 15.75, 0.61], stone);
   k.add(new T.SphereGeometry(0.25, 8, 6).scale(0.84, 1.22, 0.65), [m, 16.38, 0.64], stone);
   for (const s of [-1, 1]) {
    k.bar([m + s * 0.31, 16, 0.66], [m + s * 0.41, 15.55, 0.72], 0.115, stone, 6);
    k.bar([m + s * 0.41, 15.55, 0.72], [m + s * 0.14, 15.36 + s * 0.29, 0.82], 0.093, stone, 6);
   }
   k.box([m, 20.76, 0.44], [L + 0.29, 0.37, 0.79], cream);
   k.box([m, 21.05, 0.43], [L + 0.45, 0.18, 1.04], stone);
   k.add(new T.TorusGeometry(1.89, 0.135, 5, 18, Math.PI).scale(1, 0.69, 1), [m, 21.1, 0.54], cream);
   k.add(new T.CircleGeometry(1.87, 18, 0, Math.PI).scale(1, 0.69, 1), [m, 21.1, 0.48], stone);
   k.fine(f => {
    for (let i = -2; i <= 2; i++) f.bar([m + i * 0.075, 15.39, 0.71], [m + i * 0.165, 13.8, 0.78], 0.042, cream, 5);
    for (const x of [0.28, L - 0.28]) {
     for (const s of [-1, 1]) f.add(new T.TorusGeometry(0.144, 0.052, 5, 10), [x + s * 0.235, 19.38, 1.08], cream);
     for (const h of [13.02, 19.02, 19.78]) f.box([x, h, 0.62], [0.91, 0.135, 0.95], cream);
    }
   });
   k.add(new T.TorusGeometry(0.94, 0.17, 7, 24, Math.PI), [L / 2, 17.46, 0.65], cream);
   for (const x of [0.28, L - 0.28]) {
    k.post([x, 15.94, 0.61], 0.337, 0.284, 7.41, cream);
    for (const y of [12.67, 19.42]) k.box([x, y, 0.61], [0.84, 0.55, 0.85], gold);
   }
  });
 }
 front(k, [527.3, -116.7], [521.3, -112.7], L => {
  const m = L / 2;
  courses(L);
  k.box([m, 18.53, 0.061], [L, 13.04, 0.34], stone);
  k.box([m, 8.76, 0.34], [3.46, 5.48, 0.29], oak);
  for (const x of [m - 0.74, m + 0.74]) for (const y of [7.64, 9.65]) k.box([x, y, 0.51], [1.25, 1.6, 0.1], 0x563522);
  for (let i = 0; i < 11; i++) k.box([m, 4.32 + i * 0.163, 5.04 - i * 0.382], [14.45, 0.33, 1.98], 0xbeb19d);
  // Glazed transom, stepped stone portal and the balcony's paired brackets.
  k.box([m, 10.92, 0.53], [2.83, 0.72, 0.12], glass, 'pane');
  k.box([m, 11.49, 0.64], [4.25, 0.24, 0.88], cream);
  for (const s of [-1, 1]) {
   k.box([m + s * 1.85, 8.74, 0.49], [0.29, 5.39, 0.53], cream);
   k.box([m + s * 2.1, 8.74, 0.37], [0.21, 5.39, 0.43], stone);
   k.box([m + s * 2.03, 11.06, 0.76], [0.58, 0.56, 0.74], stone);
   k.bar([m + s * 2.03, 10.57, 0.64], [m + s * 2.03, 11.67, 1.13], 0.19, cream, 6, 0.3);
  }
  k.fine(f => {
   for (const side of [-1, 1]) {
    const x = m + side * 4.58;
    for (const i of [0, 5, 10]) {
     const z = 5.78 - i * 0.382;
     f.post([x, 4.94 + i * 0.163, z], 0.042, 0.042, 0.96, iron, 6);
    }
    f.bar([x, 5.33, 5.99], [x, 7.1, 1.84], 0.052, iron, 6);
    f.bar([x, 7.1, 1.84], [x, 7.1, 1.23], 0.052, iron, 6);
    f.box([m + side * 1.63, 8.77, 0.783], [0.077, 5.32, 0.095], gold);
    f.add(new T.TorusGeometry(0.382, 0.064, 5, 16), [m + side * 0.74, 9.65, 0.68], oak);
   }
   for (let i = -7; i <= 7; i++) {
    const a = (i * Math.PI) / 16;
    f.add(
     new T.BoxGeometry(0.042, 0.32, 0.135).rotateZ(a),
     [m - 3.35 * Math.sin(a), 19.7 + 3.35 * Math.cos(a), 1.16],
     ochre
    );
   }
   for (let i = -13; i <= 13; i++) f.box([m + i * 0.266, 19.33, 1.13], [0.15, 0.17, 0.34], stone);
   for (const x of [m - 2.18, m, m + 2.18]) {
    f.box([x, 17.72, 0.73], [0.34, 0.46, 0.26], stone);
    for (const side of [-1, 1]) f.bar([x, 16.62, 0.54], [x + side * 0.63, 17.25, 0.54], 0.036, gold, 5);
   }
  });
  for (const x of [m - 2.18, m, m + 2.18]) {
   k.arch(x, 12.19, 0.31, 1.85, 5.41);
   for (const h of [13.02, 16.23]) k.box([x, h, 0.48], [1.92, 0.085, 0.1], gold);
   k.box([x, 14.48, 0.46], [0.074, 4.75, 0.1], stone);
  }
  for (let i = 0; i < 4; i++) k.post([m + (i - 1.5) * 2.18, 14.46, 0.54], 0.21, 0.167, 4.78, cream);
  k.box([m, 18.63, 0.36], [5.83, 1.02, 0.19], 0x994b36);
  for (let i = -10; i <= 10; i++) k.post([m + i * 0.297, 12.23, 0.94], 0.092, 0.067, 0.74, cream, 8);
  for (const h of [11.83, 12.66]) k.box([m, h, 0.85], [6.78, 0.181, 0.793], cream);
  for (const x of [m - 2.18, m, m + 2.18]) {
   k.add(new T.TorusGeometry(1.07, 0.14, 6, 22, Math.PI), [x, 16.62, 0.61], cream);
   for (const dx of [-0.48, 0.48]) k.box([x + dx, 14.62, 0.56], [0.044, 4.92, 0.074], gold);
   for (const h of [14.33, 15.59]) k.box([x, h, 0.55], [1.88, 0.061, 0.077], gold);
  }
  for (const d of [-1, 1]) k.box([m, 18.63 + d * 0.389, 0.491], [5.74, 0.073, 0.089], gold);
  for (const side of [-1, 1]) {
   k.box([m + side * 0.129, 8.41, 0.628], [0.084, 0.647, 0.134], gold);
   for (const h of [7.64, 9.65]) {
    const x = m + side * 0.74;
    for (const d of [-1, 1]) {
     k.box([x, h + d * 0.72, 0.599], [1.112, 0.056, 0.052], oak);
     k.box([x + d * 0.525, h, 0.599], [0.062, 1.42, 0.054], oak);
    }
    k.add(new T.BoxGeometry(0.551, 0.551, 0.07).rotateZ(Math.PI / 4), [x, h, 0.605], oak);
   }
  }
  // Project the lunette past the measured 0.79 m ledge.
  k.box([m, 21.39, 0.53], [7.14, 3.54, 0.92], stone);
  k.add(new T.CircleGeometry(3.18, 36, 0, Math.PI), [m, 19.7, 1.02], 0x426078);
  for (let j = 0; j < 60; j++) {
   const a = ((j + 0.5) * Math.PI) / 60;
   k.add(
    new T.BoxGeometry(0.114, 0.149, 0.065).rotateZ(a),
    [m + 2.89 * Math.cos(a), 19.7 + 2.89 * Math.sin(a), 1.09],
    j % 3 ? gold : cream
   );
  }
  for (const r of [3.19, 3.53]) k.add(new T.TorusGeometry(r, 0.164, 8, 32, Math.PI), [m, 19.7, 1.17], cream);
  k.box([m, 19.55, 0.73], [7.52, 0.26, 1.4], cream);
  const pediment = new T.Shape();
  pediment.moveTo(-4.03, 0);
  pediment.lineTo(0, 2.65);
  pediment.lineTo(4.03, 0);
  pediment.closePath();
  k.add(new T.ExtrudeGeometry(pediment, {depth: 1.45, bevelEnabled: false}), [m, 23.46, 0.94], stone);
  for (const s of [-1, 1]) k.bar([m + s * 4.03, 23.46, 2.43], [m, 26.11, 2.43], 0.253, cream);
  k.box([m, 23.44, 1.75], [8.38, 0.34, 1.72], cream);
  // Interpret the carved eagle and shield in low relief.
  for (const side of [-1, 1]) {
   for (let i = 0; i < 8; i++) {
    const feather = new T.SphereGeometry(0.177, 8, 6).scale(0.78, 3.65 - i * 0.22, 0.61).rotateZ(-side * 0.94);
    k.add(feather, [m + side * (0.53 + 0.23 * i), 24.704 - i * 0.078, 2.44], cream);
   }
   k.bar([m + side * 0.36, 24.44, 2.57], [m, 24.06, 2.57], 0.052, ochre);
  }
  k.add(new T.SphereGeometry(0.369, 12, 8).scale(1, 1.4, 0.55), [m, 24.88, 2.43], cream);
  k.add(new T.SphereGeometry(0.217, 10, 8), [m + 0.066, 25.27, 2.45], cream);
  k.bar([m + 0.19, 25.28, 2.507], [m + 0.433, 25.21, 2.508], 0.072, gold);
  k.add(new T.SphereGeometry(0.463, 14, 10).scale(0.89, 1.08, 0.32), [m, 24.32, 2.45], gold);
  k.add(new T.TorusGeometry(0.409, 0.058, 6, 20).scale(0.93, 1.12, 1), [m, 24.32, 2.576], cream);
  k.box([m, 23.41, 0.3], [8.1, 0.32, 0.62], cream);
 });
 strip(k, [499, -89], [557, -127], 11.2, 0xb4a797, 0.24);
 // Low planting under the existing tree groups. Leave the stone apron open.
 const bush = new T.IcosahedronGeometry(1, 0);
 for (const [a, b, c, d] of [
  [499, -92, 511, -100],
  [540, -119, 554, -128]
 ]) {
  const length = Math.hypot(c - a, d - b);
  strip(k, [a, b], [c, d], 2.65, 0x736648, 0.31);
  for (let i = 0; i <= length; i++) {
   const t = i / length,
    x = a + t * (c - a),
    z = b + t * (d - b);
   const h = 0.55 + 0.41 * Math.sin(i * 2.41) ** 2;
   k.add(bush, [x, k.height(x, z) + 0.34 + h * 0.45, z], [0x546436, 0x768047, 0x485f35][i % 3], 'solid', [
    1.12,
    h,
    1.12
   ]);
  }
 }
 for (const [x, z] of [
  [501, -94],
  [506, -96],
  [549, -124],
  [555, -129],
  [557, -121],
  [573, -127],
  [511, -82],
  [518, -85],
  [546, -102],
  [552, -106],
  [561, -112]
 ])
  k.trees.push([x, z, 3.77]);
 for (const [x, z] of [
  [515, -99],
  [541, -116]
 ])
  k.lamp(x, k.height(x, z) + 0.26, z, 4.7);
}
