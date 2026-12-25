import * as T from 'three';
import {type Kit, type Place, cream, stone, glass, oak, iron} from './shared/kit';
import {front} from './shared/craft';
import {strip} from './shared/ground';

export const place: Place = {draw: temple, limestone: true};
function temple(k: Kit) {
 const limestone = 0xd3aa69,
  copper = 0x589189;
 function opening(x: number) {
  k.add(new T.TorusGeometry(0.823, 0.104, 6, 22, Math.PI), [x, 15.44, 0.224], limestone);
  for (const s of [-1, 1]) k.box([x + s * 0.823, 13.56, 0.187], [0.163, 3.84, 0.24], limestone);
  k.fine(d => {
   for (let j = -3; j <= 3; j++) d.box([x + j * 0.195, 13.63, 0.205], [0.026, 3.93, 0.03], iron);
   for (let j = 1; j < 16; j++) d.box([x, 11.63 + j * 0.262, 0.207], [1.42, 0.026, 0.04], iron);
  });
  k.arch(x, 11.62, 0.085, 1.48, 4.56, false, glass);
  k.box([x, 11.61, 0.15], [1.82, 0.14, 0.33], stone);
  for (const d of [-1, 1]) k.box([x + d * 0.25, 13.64, 0.13], [0.046, 4.01, 0.061], cream);
  for (let i = 1; i < 8; i++) k.box([x, 11.62 + i * 0.54, 0.139], [i === 7 ? 1.32 : 1.46, 0.045, 0.06], cream);
  for (const d of [-1, 1]) k.bar([x, 15.45, 0.16], [x + d * 0.46, 15.98, 0.16], 0.027, cream);
 }
 function door(x: number) {
  for (let i = 0; i < 11; i++) {
   const a = (i * Math.PI) / 11;
   k.add(new T.RingGeometry(0.94, 1.19, 3, 1, a + 0.01, 0.265), [x, 8.91, 0.43], i % 2 ? stone : limestone);
  }
  for (const s of [-1, 1]) k.box([x + s * 1.19, 9.93, 0.43], [0.61, 0.33, 0.59], stone);
  k.box([x, 8.17, 0.12], [2.49, 4.73, 0.28], stone);
  k.arch(x, 5.82, 0.302, 1.87, 4.02, false, 0x472818);
  for (const s of [-1, 1]) {
   k.box([x + s * 1.23, 8.04, 0.309], [0.27, 4.38, 0.35], limestone);
   for (const h of [6.66, 8.08]) k.box([x + s * 0.445, h, 0.334], [0.73, 1.17, 0.06], oak);
   k.box([x + s * 0.11, 7.19, 0.39], [0.06, 0.19, 0.11], iron);
  }
  for (const h of [10.16, 10.49]) k.box([x, h, 0.31], [3.1, 0.17, 0.68], stone);
  k.box([x, 5.82, 0.52], [3.09, 0.28, 1.23], cream);
 }
 for (const [a, b, c, d, count] of [
  [100.2, -75.8, 127.1, -88.3, 6],
  [107.7, -59.6, 100.2, -75.8, 3],
  [134.6, -72.2, 107.7, -59.6, 6],
  [127.5, -87.4, 134.4, -90.7, 1],
  [140.8, -76, 134.2, -73, 1]
 ]) {
  front(k, [a, b], [c, d], L => {
   k.box([L / 2, 11.45, -0.05], [L, 11.31, 0.21], 0xd5cdb9);
   k.box([L / 2, 17.48, 0.27], [L + 0.93, 0.25, 1.13], 0x493c32);
   k.box([L / 2, 17.32, 0.32], [L + 0.86, 0.111, 0.86], 0x937759);
   k.box([L / 2, 5.09, 0.066], [L + 0.11, 1.21, 0.31], 0xb4a794);
   for (const [h, size] of [
    [5.83, 0.56],
    [10.9, 0.146],
    [17.11, 0.21],
    [17.39, 0.23]
   ])
    k.box([L / 2, h, 0.095], [L + 0.17, size, 0.45], h < 6 ? cream : limestone);
   for (const u of [0.3, L - 0.3])
    for (let i = 0; i < 19; i++) {
     k.box([u, 6.33 + i * 0.57, 0.105], [i % 2 ? 0.71 : 0.59, 0.556, 0.28], i % 3 ? limestone : stone);
    }
   for (let i = 0; i < count; i++) {
    const x = (L * (i + 0.5)) / count;
    opening(x);
    if ((count === 3 && i === 1) || (count === 6 && (i === 1 || i === 4))) door(x);
    else {
     k.add(new T.CircleGeometry(0.616, 24), [x, 8.62, 0.093], glass);
     k.add(new T.TorusGeometry(0.656, 0.119, 8, 24), [x, 8.62, 0.164], limestone);
     for (const dx of [-0.34, 0, 0.34]) k.box([x + dx, 8.62, 0.177], [0.046, 1.04, 0.059], stone);
     k.box([x, 8.62, 0.175], [1.14, 0.046, 0.047], stone);
    }
   }
   if (L > 10) k.post([L * 0.62, 11.46, 0.187], 0.077, 0.076, 11.63, 0x685043, 8);
  });
 }
 // Surveyed roof apex and octagonal copper lantern.
 k.at([109.25, 0, -70.19], 0, () => {
  for (const h of [27.2, 27.49, 29.89, 30.25]) k.post([0, h, 0], 1.84, 1.81, 0.16, copper, 8);
  for (let i = 0; i < 8; i++)
   k.at([0, 0, 0], (i * Math.PI) / 4 + Math.PI / 8, () => {
    k.box([0, 28.68, 1.576], [1.26, 2.3, 0.12], copper);
    k.arch(0, 27.57, 1.68, 0.75, 1.97, false, iron);
    for (let j = 0; j < 10; j++) k.box([0, 27.72 + j * 0.159, 1.712], [0.71, 0.055, 0.074], 0x55706b);
   });
  k.post([0, 32.98, 0], 0.069, 0.059, 0.96, copper);
  k.add(new T.SphereGeometry(0.32, 12, 8), [0, 33.36, 0], copper);
 });
 strip(k, [97, -80], [126, -93], 10.1, 0xb6aea0, 0.09);
 strip(k, [96, -79], [105, -59], 5.97, 0xb2a894, 0.109);
 strip(k, [109, -57], [136, -69], 5.43, 0xb4aba0, 0.123);
 for (const [x, z] of [
  [107, -84.5],
  [113, -87],
  [119, -89.6]
 ]) {
  k.trees.push([x, z, 2.43]);
  k.bench(x, k.height(x, z) + 0.18, z + 1.31, 0.43);
 }
 for (const [x, z] of [
  [101, -81.8],
  [122, -89],
  [106, -58]
 ])
  k.lamp(x, k.height(x, z) + 0.13, z, 3.95);
}
