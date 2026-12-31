import * as T from 'three';
import {type Kit, cream, iron, stone, oak, glass, type XY} from './shared/kit';
import {front, sash} from './shared/craft';
import {walk, sidewalk} from './shared/ground';
import {seyonWalls} from './seyon-place';
import {balconies, shopBay} from './puryShops';

// Survey wall ends, eave, paint and shutter colour. The shop trades are
// illustrative, independent of current tenants.
const fronts = [
 [-44.6, -137.18, -53.14, -138.25, 28.13, 0xe3c48e, 0x445c50],
 [-53.14, -138.25, -58.82, -141.93, 28.34, 0xd69f82, 0x73403a],
 // Escalier du Château 2 keeps just its two pavement runs.
 [-58.82, -141.93, -63.07, -144.67],
 [-63.07, -144.67, -68.14, -148.09],
 [-42.03, -127.69, -31.21, -131.54, 24.31, 0xeadac3, 0x455959]
];
const retail = [
 [69.52, 12.92, 66.88, 5.33],
 [71.07, 18.65, 69.52, 12.92],
 [75.34, 33.57, 71.07, 18.65],
 [78.15, 43.35, 75.34, 33.57]
];
const cafes = [
 [-10.8, -62.9, -13.18, -52.66],
 [-13.18, -52.66, -15.56, -43.19],
 [-15.55, -43.19, -17.31, -36.46]
];
const paint = [0x8d4534, 0x385845, 0x283f53, 0x843b3a];
const plates: [number[], number, number, number, number, number][] = [
 [cafes[2], 1.22, 3.92, 0.69, 1.69, 3],
 [[-17.31, -36.46, -30.1, -41.6], Math.hypot(12.79, 5.14) - 1.36, 3.8, 0.36, 2.05, 4]
];
function windowBox(k: Kit, x: number, y: number, z: number) {
 k.box([x, y, z], [1.39, 0.24, 0.39], 0x965742);
 k.summer(b => {
  for (let i = -4; i <= 4; i++) {
   const u = x + i * 0.14,
    h = y + 0.26 + 0.061 * Math.sin(i * 9);
   b.add(new T.IcosahedronGeometry(0.141), [u, y + 0.189, z + 0.064], i % 2 ? 0x4a672f : 0x375331, 'leaves');
   b.add(new T.IcosahedronGeometry(0.089), [u, h, z + 0.15], i % 3 ? 0xbc2839 : cream);
  }
 });
}
function board(k: Kit, x: number, y: number, z: number) {
 k.box([x, y + 0.76, z], [0.82, 1.06, 0.109], oak);
 k.box([x, y + 0.76, z + 0.064], [0.71, 0.96, 0.044], 0x263635);
 for (const s of [-1, 1])
  for (const t of [-1, 1]) k.bar([x + s * 0.37, y, z + t * 0.32], [x + s * 0.37, y + 1.33, z], 0.035, oak);
 k.box([x, y + 1.08, z + 0.091], [0.45, 0.037, 0.012], 0xe6ba78);
 for (let i = 0; i < 5; i++) {
  const h = y + 0.945 - i * 0.122;
  k.box([x - 0.092, h, z + 0.091], [i % 2 ? 0.29 : 0.38, 0.014, 0.012], cream);
  k.box([x + 0.224, h, z + 0.091], [0.093, 0.014, 0.012], cream);
 }
}
export function ruechateau(k: Kit) {
 for (const wall of fronts) sidewalk(k, wall, 1.81, 0.289, 0xb8aa96);
 const route: XY[] = [
  [-35.73, -133.01],
  [-48.3, -131.8],
  [-62.68, -137.28],
  [-67.15, -139.5]
 ];
 walk(k, route, [11.8, 14.9, 12.7, 8.2], 0x9c9182, 0.11, 'solid', 0.54);
 for (const s of [-1, 1]) {
  const path: XY[] = route.map(([x, z]) => [x, z + s * 1.78]);
  path[path.length - 1] = [-70, -140.5 + s * 1.78];
  walk(k, path, 0.265, 0x7d7469, 0.135);
  walk(k, path, 0.097, 0x554f49, 0.148);
 }
 for (const [i, [a, b, c, d, top, wall, colour]] of fronts.entries())
  front(k, [a, b], [c, d], L => {
   // Preserve the next house's evening lights. Five sashes on the lower
   // pavement and four on the upper one used to consume these draws.
   if (top === undefined) {
    for (let j = 0; j < (i === 2 ? 5 : 4); j++) k.random();
    return;
   }
   const n = Math.max(2, Math.round(L / 2.84)),
    w = L / n;
   const base = k.height((a + c) / 2, (b + d) / 2) + 0.24;
   k.box([L / 2, (base + top) / 2 - 1, 0.082], [L, top - base + 2, 0.24], wall);
   k.box([L / 2, top - 0.23, 0.26], [L, 0.25, 0.72], stone);
   for (let j = 0; j < n; j++) {
    const x = w * (j + 0.5),
     t = x / L,
     y = k.height(c + (a - c) * t, d + (b - d) * t) + 0.24;
    k.box([x, y - 0.19, 0.24], [w, 1.64, 0.25], 0xb6a284);
    if (j === 0) {
     k.arch(x, y, 0.39, 1.69, 3.18, false, oak);
     for (const s of [-1, 1]) {
      k.box([x + s * 0.4, y + 1.31, 0.48], [0.65, 1.99, 0.14], 0x533328);
      k.box([x + s * 0.4, y + 1.67, 0.57], [0.49, 1.01, 0.064], glass);
     }
     k.box([x, y, 0.49], [2.09, 0.207, 0.85], stone);
     k.box([x, y - 0.141, 0.74], [2.26, 0.147, 1.05], stone);
     k.box([x, y + 2.41, 0.518], [1.65, 0.134, 0.136], stone);
     k.box([x, y + 3.18, 0.5], [0.34, 0.48, 0.34], cream);
    } else {
     sash(k, x, y + 1.98, 0.31, 1.54, 2.08);
     if (i % 2 === 0) windowBox(k, x, y + 0.94, 0.83);
    }
    for (let h = top - 1.99; h > y + 4.11; h -= 3.04) {
     sash(k, x, h, 0.24, 1.16, 1.91, w > 2.66 ? colour : 0);
     k.box([x, h + 1.064, 0.439], [1.61, 0.15, 0.34], stone);
    }
   }
   k.bar([0.163, base, 0.36], [0.163, top, 0.36], 0.071, iron);
   if (i % 2 === 0) {
    k.bar([0.61, base + 3.93, 0.24], [0.61, base + 3.93, 1.13], 0.046, iron);
    k.post([0.61, base + 3.56, 1.08], 0.16, 0.23, 0.56, 0xffdd93, 6, 'lamp');
    k.post([0.61, base + 3.88, 1.08], 0.32, 0.071, 0.167, iron, 6);
   }
  });
}
export function cafeFronts(k: Kit) {
 for (const [[a, b, c, d], x, h, z, w] of plates) {
  const y = k.height((a + c) / 2, (b + d) / 2) + h;
  front(k, [a, b], [c, d], () => {
   k.box([x, y, z], [w, 0.4, 0.072], cream);
   k.box([x, y, z + 0.043], [w - 0.045, 0.355, 0.028], 0x193556);
  });
 }
 for (const [i, [a, b, c, d]] of cafes.entries())
  front(k, [a, b], [c, d], L => {
   const y = k.height((a + c) / 2, (b + d) / 2);
   k.box([L / 2, y + 3.92, 0.483], [L - 0.59, 0.63, 0.33], paint[(i + 1) % 4]);
   for (const dy of [-0.316, 0.316]) k.box([L / 2, y + 3.92 + dy, 0.54], [L - 0.47, 0.068, 0.421], 0xd5b469);
   board(k, L * 0.3, y + 0.22, 2.21);
   windowBox(k, L * 0.72, y + 0.76, 0.76);
  });
}
export function marketDetails(k: Kit) {
 for (const wall of retail) sidewalk(k, wall, 3.28, 0.309, 0xb1a796);
 for (const wall of cafes) sidewalk(k, wall, 1.91, 0.268, 0xb4a993);
 for (const wall of seyonWalls) sidewalk(k, wall, 1.74, 0.262, 0xb6ab99);
 for (const [i, [a, b, c, d]] of retail.entries())
  front(k, [a, b], [c, d], L => {
   const y = k.height((a + c) / 2, (b + d) / 2),
    n = Math.round(L / 3.02),
    w = L / n;
   k.box([L / 2, y + 3.65, 0.442], [L, 0.56, 0.22], paint[i]);
   for (const h of [3.36, 3.94]) k.box([L / 2, y + h, 0.465], [L, 0.063, 0.29], 0xc9974c);
   if (i === 2) balconies(k, L);
   for (let j = 0; j < n; j++) {
    const x = w * (j + 0.5);
    const base = k.height(c + ((a - c) * x) / L, d + ((b - d) * x) / L) + 0.309;
    shopBay(k, x, w, y, base, paint[i], i, j === Math.floor(n / 2));
    if (j % 2 === 0) windowBox(k, x, y + 4.416, 0.539);
   }
  });
}
// Phones load the two districts independently. Split the original 1024 by
// 2048 atlas evenly so signs follow their walls with the same total pixel count.
export function shopLettering(k: Kit, place: 'halles' | 'puryest') {
 const halles = place === 'halles';
 const cv = document.createElement('canvas');
 cv.width = cv.height = 1024;
 const ctx = cv.getContext('2d')!,
  pos: number[] = [],
  uv: number[] = [],
  idx: number[] = [];
 const labels = halles
  ? ['CAFÉ DES HALLES', 'BRASSERIE', 'LE MARCHÉ', 'Place des Halles', 'Rue du Coq-d’Inde']
  : ['PÂTISSERIE', 'FLEURS', 'LIBRAIRIE', 'CONFISERIE', 'MODE', 'LIVRES', 'BIJOUX'];
 const row = halles ? 188 : 146;
 ctx.fillStyle = '#fff0cb';
 ctx.textAlign = 'center';
 ctx.textBaseline = 'middle';
 labels.forEach((name, i) => {
  ctx.font =
   halles && i >= 3 ? 'bold 100px sans-serif' : halles ? 'bold 90px Georgia, serif' : 'bold 75px Georgia, serif';
  ctx.save();
  ctx.translate(512, row * (i + 0.5));
  ctx.scale(944 / ctx.measureText(name).width, 1);
  ctx.fillText(name, 0, 0);
  ctx.restore();
 });
 function sign([a, b, c, d]: number[], x: number, h: number, z: number, w: number, id: number, half = 0.276) {
  const L = Math.hypot(a - c, b - d),
   dx = (a - c) / L,
   dz = (b - d) / L,
   start = pos.length / 3;
  const y = k.height((a + c) / 2, (b + d) / 2) + h;
  const width = Math.min(w, labels[id].length * 0.245);
  for (const v of [-1, 1])
   for (const u of [-1, 1]) {
    pos.push(c + dx * (x + (u * width) / 2) - dz * z, y + v * half, d + dz * (x + (u * width) / 2) + dx * z);
    uv.push(0.5 + u * 0.5, 1 - (row * (id + 0.5) - v * (halles ? 85 : 71)) / cv.height);
   }
  idx.push(start, start + 1, start + 2, start + 1, start + 3, start + 2);
 }
 if (halles) for (const [p, x, h, z, w, id] of plates) sign(p, x, h, z + 0.069, w - 0.12, id, 0.17);
 for (const [i, p] of (halles ? cafes : retail).entries()) {
  const w = Math.hypot(p[0] - p[2], p[1] - p[3]);
  sign(p, w / 2, halles ? 3.92 : 3.65, halles ? 0.676 : 0.568, w - 0.68, i);
 }
 if (!halles)
  for (const [i, p] of seyonWalls.entries()) {
   const L = Math.hypot(p[0] - p[2], p[1] - p[3]),
    n = Math.max(1, Math.round(L / 7.85));
   for (let j = 0; j < n; j++) sign(p, (L * (j + 0.5)) / n, 3.71, 0.631, L / n - 1.43, 4 + ((i + j) % 3));
  }
 const g = new T.BufferGeometry();
 g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
 g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
 g.setIndex(idx);
 g.computeVertexNormals();
 const map = new T.CanvasTexture(cv);
 map.colorSpace = T.SRGBColorSpace;
 map.anisotropy = 4;
 return new T.Mesh(g, new T.MeshStandardMaterial({map, alphaTest: 0.35}));
}
