import * as T from 'three';
import type {Kit, Place} from './shared/kit';
import {front} from './shared/craft';
import {walk} from './shared/ground';
import {beachPark} from './jeunesRives';
import type {XY} from './shared/kit';

// Lake edge and the corresponding top of the graded beach.
const strips = [
 [790.4, -65.4, 781, -72],
 [798.6, -75.4, 790, -87],
 [807.7, -86.6, 798, -95],
 [810.2, -89.6, 801, -98],
 [824, -105.5, 813, -109],
 [827.9, -107.3, 818, -113],
 [839.7, -119.8, 830, -124],
 [849.1, -125.5, 839, -133],
 [863.1, -140.8, 851, -144],
 [872.3, -140.7, 862, -155],
 [876, -143.4, 870, -162],
 [890.6, -152.8, 882, -168],
 [902.1, -152.6, 896, -173],
 [917.5, -157.9, 912, -174]
];

function gravel(k: Kit) {
 const canvas = document.createElement('canvas');
 canvas.width = canvas.height = 256;
 const ctx = canvas.getContext('2d')!;
 ctx.fillStyle = '#978670';
 ctx.fillRect(0, 0, 256, 256);
 const palette = ['#ded1b6', '#d0bda4', '#b1a188', '#f0e3c7', '#bdb6a4', '#ddcfbd'];
 for (let i = 0; i < 4900; i++) {
  const x = k.random() * 256,
   y = k.random() * 256;
  ctx.beginPath();
  ctx.ellipse(x, y, 1.53 + 2.1 * k.random(), 1.17 + k.random(), k.random() * Math.PI, 0, 2 * Math.PI);
  ctx.fillStyle = palette[Math.floor(k.random() * palette.length)];
  ctx.fill();
 }
 const map = new T.CanvasTexture(canvas);
 map.wrapS = map.wrapT = T.RepeatWrapping;
 map.colorSpace = T.SRGBColorSpace;
 map.anisotropy = 4;
 return map;
}

export const place: Place = {draw: galets, live: true};
function galets(k: Kit) {
 const path: XY[] = [
  [705, -32],
  [770.4, -59.44],
  [812.21, -107.88],
  [823.7, -119.12],
  [842.79, -137.75],
  [881.06, -174.97],
  [913.7, -206.6],
  [947.92, -226.86],
  [1028, -260.1]
 ];
 walk(k, path, 4.31, 0xc9bda5, 0.256, 'solid', 1.25, 2.05);
 walk(k, path, 3.86, 0xb2a999, 0.305, 'asphalt', 1.25, 2.05);
 for (let j = 1; j < path.length; j++) {
  const [x, z] = path[j - 1],
   [u, v] = path[j],
   len = Math.hypot(u - x, v - z);
  const dx = (u - x) / len,
   dz = (v - z) / len;
  const count = Math.round(len / 1.43);
  for (let i = 0; i < count; i++) {
   const d = ((i + 0.5) * len) / count,
    a = x + dx * d + dz * 2.123,
    b = z + dz * d - dx * 2.123;
   k.at([a, k.height(a, b), b], Math.atan2(-dz, dx), () => {
    k.box([0, 0.164, 0], [len / count - 0.02, 0.352, 0.232], i % 3 ? 0xbcb39f : 0xc7bda7);
   });
   if (i % 15 === 6 && i < count - 3) k.lamp(a + dz * 0.51, k.height(a, b) + 0.09, b - dx * 0.51, 3.64);
  }
 }
 beachPark(k);
 const vertices: number[] = [],
  uv: number[] = [],
  tints: number[] = [],
  indices: number[] = [];
 const rows = 12;
 function section(a: number[], b: number[], t: number) {
  const [x, z, u, v] = a.map((value, i) => T.MathUtils.lerp(value, b[i], t));
  const start = vertices.length / 3;
  for (let j = 0; j <= rows; j++) {
   const f = j / rows;
   const px = T.MathUtils.lerp(x, u, f),
    pz = T.MathUtils.lerp(z, v, f);
   const y = Math.max(k.height(px, pz) + 0.08, -0.14 + 2.32 * (1 - (1 - f) ** 1.55));
   vertices.push(px, y, pz);
   uv.push(px / 3, pz / 3);
   const tone = 0.357 + 0.529 * T.MathUtils.smoothstep(f, 0.06, 0.36) + 0.062 * k.random();
   tints.push(tone, tone, tone);
   const n = start + j;
   if (j > 0 && start) indices.push(n - rows - 2, n - 1, n, n, n - rows - 1, n - rows - 2);
  }
 }
 section(strips[0], strips[1], 0);
 for (let i = 1; i < strips.length; i++) {
  const a = strips[i - 1],
   b = strips[i],
   n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]));
  for (let j = 1; j <= n; j++) section(a, b, j / n);
 }
 const geo = new T.BufferGeometry();
 geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
 geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
 geo.setAttribute('color', new T.Float32BufferAttribute(tints, 3));
 geo.setIndex(indices);
 geo.computeVertexNormals();
 const mesh = new T.Mesh(
  geo,
  new T.MeshStandardMaterial({map: gravel(k), vertexColors: true, roughness: 1, side: T.DoubleSide})
 );
 mesh.name = 'Jeunes-Rives gravel';
 mesh.receiveShadow = true;
 k.attach(mesh, [0, 0, 0]);
 for (const [x, z, a, b] of [
  [805.9, -91.2, 820.6, -76],
  [823.4, -110.5, 839.8, -93],
  [847.7, -129.4, 863.8, -112.9],
  [869.3, -146, 885.8, -128.6]
 ]) {
  front(k, [a, b], [x, z], L => {
   // Timber over sheet piles. Carry the boards back across the pebbles.
   const h = 0.84,
    steel = 0x606565;
   const steps = Math.ceil(L / 0.26);
   for (let i = 0; i < steps; i++) {
    const u = (L * (i + 0.5)) / steps;
    k.box([u, h - 0.064, 0], [L / steps - 0.01, 0.128, 3.92], i % 4 ? 0xaf9172 : 0xa4896c);
   }
   k.box([L / 2, 0.22, 0], [L - 0.08, 0.99, 3.78], 0x49413a);
   k.fine(local => {
    for (const s of [-1, 1])
     for (let i = 0; i < steps; i += 2)
      local.box([((i + 0.5) * L) / steps, 0.32, s * 1.9], [0.24, 0.77, 0.1], 0x574e43);
   });
   for (const s of [-1, 1]) {
    const v = 0.365 * s;
    k.bar([L - 0.714, 0.8, v], [L - 0.714, 1.492, v], 0.038, steel);
    k.bar([L - 0.714, 1.492, v], [L + 0.193, 1.492, v], 0.038, steel);
    k.bar([L + 0.193, 1.492, v], [L + 0.193, -0.59, v], 0.038, steel);
   }
   for (let j = 0; j < 4; j++) k.box([L + 0.193, 0.686 - 0.253 * j, 0], [0.117, 0.036, 0.744], 0x989690);
  });
 }
 // The showers are on the lawn, clear of both the gravel and promenade.
 for (const [x, z] of [
  [831, -131],
  [801, -102],
  [867, -165]
 ]) {
  k.at([x, k.height(x, z) + 0.2, z], 0.756, () => {
   k.post([0, -0.445, 0], 1.156, 1.083, 0.91, 0xc4b7a1, 16);
   k.post([0, 1.122, 0], 0.089, 0.084, 2.244, 0x888d8c);
   k.bar([0, 2.192, 0], [0, 2.241, 0.471], 0.044, 0xbabfbd);
   k.post([0, 2.183, 0.472], 0.115, 0.038, 0.096, 0x565e5d);
   k.bar([0, 1.1, 0], [0, 1.1, 0.123], 0.048, 0x56635c);
  });
 }
}
