import * as T from 'three';
import {type Kit, type Place, type XY, iron, stone, cream, oak, glass} from './shared/kit';
import {farFacades} from './distantFacades';
import {sash, front, cafe, terraceFront} from './shared/craft';
import {terraceDetail, fanlight} from './marketCraft';
import {cafeFronts, shopLettering} from './oldTown';
import {hallesPassWest} from './hallesPassFronts';

// Keep the café frontage on the three individual surveyed walls. The lowest
// eaves beside the Maison have pale, solid shutters and a dark green shop.
function westShop(k: Kit, a: XY, b: XY, top: number, wall: number, cloth: number, corner = false) {
 const base = k.height((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
 const trim = corner ? 0x29514a : 0x554036;
 front(k, a, b, L => {
  const n = Math.round(L / 3.14),
   pitch = L / n;
  k.box([L / 2, (base + top) / 2 - 0.27, 0.053], [L, top - base + 0.54, 0.15], wall);
  for (const x of [0.13, L - 0.13]) {
   for (let y = base + 0.19; y < top - 0.32; y += 0.46) k.box([x, y, 0.16], [0.31, 0.445, 0.135], stone);
  }
  for (const y of [top - 0.41, top - 0.19, top - 0.04])
   k.box([L / 2, y, 0.21], [L, 0.115, 0.38 + (y - top + 0.41) * 0.91], cream);
  for (let x = 0.25; x < L; x += 0.49) k.box([x, top - 0.33, 0.33], [0.108, 0.21, 0.24], stone);
  k.bar([0.08, top, 0.615], [L - 0.08, top, 0.615], 0.083, iron);
  k.bar([0.171, base, 0.34], [0.171, top, 0.34], 0.068, iron);
  k.box([L / 2, base + 3.36, 0.22], [L, 0.44, 0.35], trim);
  k.box([L / 2, base + 3.65, 0.27], [L, 0.15, 0.52], stone);
  for (let i = 0; i < n; i++) {
   const x = (i + 0.5) * pitch,
    w = pitch - 0.42;
   const rows = corner ? 2 : 3;
   for (let j = 0; j < rows; j++) {
    const y = base + 3.64 + ((j + 0.49) * (top - base - 4.04)) / rows;
    const shut = corner && ((j === 1 && i !== 1) || (j === 0 && i === 0));
    sash(k, x, y, 0.167, 1.16, 1.79, corner ? 0 : cloth);
    k.box([x, y + 1.035, 0.254], [1.59, 0.18, 0.245], stone);
    for (const d of [-1, 1]) {
     k.box([x + d * 0.67, y, 0.232], [0.15, 1.95, 0.18], stone);
     if (!corner) continue;
     const cx = x + d * (shut ? 0.293 : 1.054);
     k.box([cx, y, 0.431], [0.574, 1.86, 0.083], 0xf4f1df);
     for (const dy of [-0.71, 0.71]) {
      k.box([cx - d * 0.077, y + dy, 0.482], [0.36, 0.026, 0.028], iron);
      k.box([cx - d * 0.235, y + dy, 0.48], [0.037, 0.106, 0.036], iron);
     }
    }
   }
   const entrance = i === n - 1;
   k.box([x, base + 1.54, 0.196], [w + 0.23, 3.24, 0.21], trim);
   k.box([x, base + 1.61, 0.315], [w, 2.73, 0.054], glass, 'pane');
   fanlight(k, x, base + 2.74, 0.38, w, trim);
   for (const d of [-1, 1]) {
    const jamb = x + d * w * 0.5;
    k.box([jamb, base + 1.57, 0.36], [0.104, 3.14, 0.18], trim);
    k.box([jamb, base + 0.34, 0.396], [0.181, 0.67, 0.19], stone);
   }
   for (const y of [0.42, 2.47]) k.box([x, base + y, 0.355], [w, 0.103, 0.111], trim);
   if (entrance) {
    k.box([x, base + 1.37, 0.37], [0.085, 2.47, 0.106], trim);
    for (const d of [-1, 1]) k.box([x + d * 0.15, base + 1.16, 0.476], [0.037, 0.49, 0.045], 0xd1a361);
    k.box([x, base + 0.128, 0.417], [w, 0.191, 0.565], stone);
   } else {
    k.box([x, base + 0.79, 0.429], [w + 0.081, 0.085, 0.374], cream);
    for (let j = 0; j < 8; j++) {
     const u = x + ((j - 3.5) * w) / 10;
     k.post([u, base + 0.984, 0.472], 0.071, 0.067, 0.29, j % 2 ? 0x624537 : 0x455745, 7);
     k.post([u, base + 1.17, 0.472], 0.032, 0.024, 0.088, 0x395340, 6);
     k.post([u, base + 0.973, 0.472], 0.073, 0.073, 0.096, cream, 7);
    }
   }
   if (!corner) {
    const depth = 1.72;
    const panel = new T.BoxGeometry((pitch - 0.079) / 12, 0.076, depth).rotateX(0.29);
    for (let q = 0; q < 12; q++) {
     const u = x + ((q - 5.5) * (pitch - 0.079)) / 12;
     k.add(panel, [u, base + 3.077, 1.191], q % 2 ? cloth : 0xf1debb);
     k.box([u, base + 2.72, 2.004], [(pitch - 0.079) / 12, 0.196, 0.062], q % 2 ? cloth : 0xf1debb);
    }
    for (const d of [-1, 1])
     k.bar([x + d * w * 0.41, base + 2.25, 0.362], [x + d * w * 0.41, base + 2.79, 2], 0.027, iron);
   }
  }
  for (const x of n > 2 ? [L * 0.24, L * 0.76] : [L * 0.5]) {
   k.box([x, top + 0.69, -1.45], [1.62, 1.92, 2.38], corner ? 0x614736 : wall);
   k.box([x, top + 0.74, -0.21], [1.31, 1.47, 0.12], trim);
   k.box([x, top + 0.74, -0.131], [1.106, 1.281, 0.084], glass);
   for (const d of [-1, 0, 1]) k.box([x + d * 0.541, top + 0.74, -0.08], [0.056, 1.3, 0.087], cream);
   for (const d of [-1, 1]) k.box([x, top + 0.74 + d * 0.22, -0.08], [1.12, 0.054, 0.085], cream);
   k.add(new T.BoxGeometry(1.91, 0.157, 2.86).rotateX(0.145), [x, top + 1.79, -1.45], 0x6d4032);
  }
 });
}

export const place: Place = {
 draw: halles,
 far: farFacades.halles,
 signs: k => shopLettering(k, 'halles'),
 limestone: true
};
function halles(k: Kit) {
 cafeFronts(k);
 const blue = 0x475978,
  red = 0x8c3934,
  green = 0x37554c;
 westShop(k, [-10.8, -62.9], [-13.18, -52.66], 17.4, 0xc7bda4, green, true);
 westShop(k, [-13.18, -52.66], [-15.56, -43.19], 19.8, 0xdabab0, red);
 westShop(k, [-15.55, -43.19], [-17.31, -36.46], 18.6, 0xf3deba, green);
 westShop(k, [-9.5, -68.1], [-10.8, -62.9], 17.3, 0xc7bda4, green, true);
 // Slim gathered parasols stored near the corner storefront.
 for (const [x, z] of [
  [-8.68, -62.24],
  [-9.56, -58.17]
 ]) {
  const y = k.height(x, z) + 0.16;
  k.box([x, y + 0.09, z], [0.64, 0.17, 0.64], 0x706b63);
  k.post([x, y + 1.96, z], 0.046, 0.037, 3.92, oak);
  k.post([x, y + 2.94, z], 0.318, 0.059, 1.81, 0xc5b59b, 10);
  k.post([x, y + 1.8, z], 0.122, 0.318, 0.47, 0xbaab94, 10);
  for (let j = 0; j < 8; j++) {
   const a = (Math.PI * j) / 4;
   k.bar(
    [x + 0.308 * Math.sin(a), y + 2.04, z + 0.308 * Math.cos(a)],
    [x + 0.044 * Math.sin(a), y + 3.83, z + 0.044 * Math.cos(a)],
    0.022,
    cream,
    5
   );
  }
  k.post([x, y + 2.08, z], 0.32, 0.316, 0.079, 0x7d6a55, 10);
 }
 terraceFront(k, [8.73, -53.38], [9.62, -63.1], 23.4, 0xe3d2af, blue);
 terraceFront(k, [8.3, -48.03], [8.73, -53.38], 18.4, 0xdaa078, green);
 terraceFront(k, [7.55, -42.03], [8.3, -48.03], 18.3, 0xf0dec6, red);
 terraceFront(k, [5.76, -24.39], [7.55, -42.03], 19.1, 0xe9c68f, green, true);
 hallesPassWest(k);
 function frieze(width: number, y: number) {
  k.box([width / 2, y, 0.108], [width, 0.75, 0.23], 0xb98f5e);
  for (const dy of [-0.41, 0.41]) k.box([width / 2, y + dy, 0.16], [width + 0.08, 0.125, 0.33], cream);
  for (let x = 0.2; x < width - 0.1; x += 0.36) {
   k.add(new T.TorusGeometry(0.121, 0.025, 5, 14).scale(1.28, 0.78, 1), [x, y, 0.241], stone);
   k.add(new T.IcosahedronGeometry(0.071, 1), [x, y, 0.253], 0xd6b575);
   for (const d of [-1, 1]) {
    k.bar([x - 0.18, y, 0.25], [x, y + d * 0.27, 0.25], 0.023, cream);
    k.bar([x + 0.18, y, 0.25], [x, y + d * 0.27, 0.25], 0.023, cream);
   }
  }
 }
 front(k, [-1.58, -66.61], [-5.7, -67.37], L => {
  frieze(L, 10.31);
  for (const x of [L / 2 - 1.13, L / 2, L / 2 + 1.13]) sash(k, x, 12.06, 0.06, 0.855, 2.16);
  for (const x of [L * 0.269, L * 0.731]) {
   k.arch(x, 6.25, 0.135, 1.61, 2.86, false, oak);
   k.arch(x, 6.33, 0.217, 1.36, 2.61, false, 0x2f382e);
   k.box([x, 7.53, 0.31], [0.065, 2.4, 0.083], oak);
   k.box([x, 9.18, 0.235], [1.93, 0.14, 0.41], stone);
   for (const d of [-1, 1]) {
    k.bar([x + d * 0.94, 9.27, 0.39], [x, 9.82, 0.39], 0.075, stone);
    k.box([x + d * 0.84, 7.36, 0.189], [0.146, 2.23, 0.34], stone);
    k.box([x + d * 0.84, 8.32, 0.234], [0.23, 0.156, 0.41], cream);
    k.box([x + d * 0.13, 7.38, 0.328], [0.039, 0.37, 0.07], 0xc79c51);
   }
  }
  k.box([L / 2, 6.25, 0.38], [L, 0.21, 0.96], stone);
  k.box([L / 2, 13.56, 0.18], [L, 0.16, 0.41], stone);
  k.box([L / 2, 14.72, -0.61], [1.83, 2.61, 1.48], stone);
  sash(k, L / 2, 14.76, 0.17, 0.83, 1.46);
  for (const s of [-1, 1]) k.bar([L / 2 + s, 15.86, 0.14], [L / 2, 16.91, 0.14], 0.125, cream);
 });
 for (const [x, z, top] of [
  [-7.31, -68.21, 22.47],
  [0.03, -66.2, 19.63]
 ]) {
  k.post([x, top + 0.53, z], 0.045, 0.032, 1.45, iron);
  k.post([x, top + 0.36, z], 0.146, 0.105, 0.22, 0xd1953f);
  k.post([x, top + 1.14, z], 0.052, 0, 0.72, iron, 7);
  k.add(new T.SphereGeometry(0.085, 9, 6), [x, top + 0.78, z], 0xd19f41);
  k.box([x + 0.31, top + 0.996, z], [0.61, 0.117, 0.032], iron);
  k.box([x + 0.51, top + 0.996, z], [0.16, 0.27, 0.043], iron);
 }
 for (const [a, b, c, d] of [
  [0.36, -64.52, -0.99, -64.81],
  [1.53, -65.23, 0.36, -64.52],
  [1.83, -66.58, 1.53, -65.23],
  [-0.99, -64.81, -1.72, -65.97],
  [-5.76, -67.11, -7.71, -66.45],
  [-7.71, -66.45, -9.17, -67.73]
 ])
  front(k, [a, b], [c, d], L => {
   frieze(L, 10.31);
   const w = L * 0.65;
   sash(k, L / 2, 12.16, 0.04, w, 2.25);
   k.fine(d => {
    for (const s of [-1, 1]) {
     d.box([L / 2 + s * w * 0.25, 12.16, 0.298], [0.024, 2.24, 0.029], 0xb59e7a);
     d.post([L / 2 + s * (w / 2 + 0.09), 12.16, 0.24], 0.078, 0.066, 2.19, stone, 8);
     for (const y of [11.13, 13.19]) d.box([L / 2 + s * (w / 2 + 0.09), y, 0.23], [0.21, 0.166, 0.24], cream);
    }
    for (let i = -3; i <= 3; i++) d.box([L / 2, 12.16 + i * 0.28, 0.301], [w, 0.02, 0.031], 0xb59e7a);
   });
   if (a < -5) {
    k.box([L / 2, 14.85, 0.18], [L, 1.9, 0.2], 0xe9dfc9);
    if (a === -5.76) sash(k, L / 2, 14.81, 0.28, 0.71, 1.28);
   }
   for (const y of [10.9, 13.42, 13.63]) k.box([L / 2, y, 0.199], [L + 0.08, 0.119, 0.32], stone);
   for (const dx of [-0.32, 0, 0.32]) k.box([L / 2 + dx, 13.67, 0.24], [0.14, 0.225, 0.259], stone);
   if (a === 0.36) {
    k.add(new T.CircleGeometry(0.235, 16), [L / 2, 10.31, 0.312], blue);
    k.add(new T.TorusGeometry(0.229, 0.038, 6, 20), [L / 2, 10.31, 0.327], 0xd4ad59);
   }
   k.box([L / 2, 13.84, 0.15], [L, 0.16, 0.38], stone);
   for (const side of [0, L]) k.box([side, 12.2, 0.1], [0.114, 3.06, 0.22], stone);
  });
 k.post([0.02, 9.24, -66.12], 0.51, 2.04, 1.42, stone, 8);
 k.post([0.02, 8.41, -66.12], 0.31, 0.55, 0.29, cream, 8);
 // Carved ribs beneath the projecting window.
 for (let j = 0; j < 10; j++) {
  const a = (j * Math.PI) / 5;
  const curve = new T.QuadraticBezierCurve3(
   new T.Vector3(0, 0, 0),
   new T.Vector3(0.44 * Math.cos(a), 0.94, 0.44 * Math.sin(a)),
   new T.Vector3(1.99 * Math.cos(a), 1.61, 1.99 * Math.sin(a))
  );
  k.add(new T.TubeGeometry(curve, 10, 0.058, 6), [0.02, 8.35, -66.12], 0xb89665);
  k.add(
   new T.SphereGeometry(0.11, 8, 6).scale(1, 2.12, 1),
   [0.02 + 0.228 * Math.cos(a), 8.17, -66.12 + 0.228 * Math.sin(a)],
   stone
  );
 }
 k.post([0.02, 7.94, -66.12], 0.105, 0.22, 0.27, stone);
 front(k, [1.84, -72.3], [0.49, -67.89], L => {
  for (const x of [L * 0.25, L * 0.75]) {
   k.arch(x, 6.21, 0.14, 1.82, 3.42, false, 0x405158);
   k.box([x, 7.53, 0.22], [0.064, 2.64, 0.086], oak);
   k.box([x, 8.34, 0.23], [1.8, 0.07, 0.087], oak);
   sash(k, x, 12.11, 0.09, 1.39, 2.04);
  }
  frieze(L, 10.31);
 });
 for (const [x, z, r, c] of [
  [-6.7, -60.4, 2.27, cream],
  [-1.4, -59.5, 2.37, blue],
  [3.8, -58.1, 2.22, cream],
  [-8.33, -54.9, 2.14, cream],
  [-9.57, -49.9, 2.07, red],
  [4, -51.5, 2.15, blue],
  [3.63, -46.5, 1.9, cream],
  [-14, -31.5, 1.9, red],
  [-15.6, -27.4, 1.86, cream]
 ])
  cafe(k, x, z, r, c, 0.13, terraceDetail);
 for (const [x, z] of [
  [-11, -45],
  [4, -37.6], // Clear of the way into the covered passage.
  [-17, -23],
  [1, -26]
 ])
  k.lamp(x, k.height(x, z), z);
}
