import * as T from 'three';
import {Kit, type Place, cream, iron, oak, stone} from './shared/kit';
import {front, terraceFront, sash} from './shared/craft';
import {strip} from './shared/ground';
import type {Geography} from '../data/geography';

export const place: Place = {draw: marche};
function marche(k: Kit) {
 const sage = 0x47645a,
  claret = 0x843b36;
 terraceFront(k, [-22.61, -18.49], [-32.52, 3.24], 20.07, 0xe8cba8, sage);
 terraceFront(k, [-2.4, 1.55], [0.59, -7.94], 15.27, 0xf2debe, claret);
 terraceFront(k, [1.88, -12.04], [4.08, -19.16], 15.44, 0xd4b38e, sage);
 // The gable over Rue du Coq-d'Inde rises above the wall ends.
 front(k, [-17.31, -36.46], [-30.1, -41.6], L => {
  const y = k.height(-21, -38);
  k.box([L / 2, (y + 18.3) / 2, 0.06], [L, 18.9 - y, 0.18], 0xd8ac89);
  for (const h of [y + 3.8, 17.84]) k.box([L / 2, h, 0.145], [L, 0.24, 0.38], stone);
  for (let i = 0; i < 4; i++) {
   const x = (L * (i + 0.5)) / 4;
   k.arch(x, y + 0.08, 0.24, 2.44, 3.27);
   k.box([x, y + 1.46, 0.32], [0.085, 2.69, 0.1], oak);
   for (const h of [11.54, 15.24]) sash(k, x, h, 0.14, 1.28, 2.04, sage);
  }
  sash(k, L / 2, 19.09, 0.1, 1.28, 1.26);
 });
 for (const [a, b, c, d] of [
  [-27, 4, -16, -20],
  [-16, -20, -7, -62],
  [-9, 10, 1, -21],
  [1, -21, 5, -62]
 ]) {
  // Pale edging on both sides of the narrow, darker channel.
  strip(k, [a, b], [c, d], 0.52, 0xbcb4a5, 0.143);
  strip(k, [a, b], [c, d], 0.26, 0x6e6960, 0.155);
 }
 // Carved jambs and raised panels at the base of the Renaissance front.
 front(k, [-5.76, -67.11], [-7.71, -66.45], L => {
  sash(k, L / 2, 15.42, 0.094, 0.61, 1.12);
  k.box([L / 2, 16.93, 0.131], [L, 0.122, 0.316], stone);
 });
 front(k, [-7.71, -66.45], [-9.17, -67.73], L => {
  k.box([L / 2, 16.93, 0.131], [L, 0.122, 0.316], stone);
 });
 front(k, [-1.58, -66.61], [-5.7, -67.37], L => {
  for (const d of [-1, 1]) {
   const x = L / 2 + d * 0.744;
   k.box([x, 7.42, 0.203], [1.441, 2.41, 0.161], 0x4e3125);
   for (const h of [6.91, 7.99]) k.box([x, h, 0.303], [1.12, 0.83, 0.089], oak);
   k.box([x - d * 0.54, 7.38, 0.411], [0.056, 0.39, 0.083], 0xd7ac56);
   k.box([L / 2 + d * 1.79, 8.12, 0.237], [0.22, 3.84, 0.297], stone);
  }
  for (let i = 0; i <= 18; i++) {
   const a = (i * Math.PI) / 18;
   k.add(
    new T.BoxGeometry(0.32, 0.24, 0.18).rotateZ(a),
    [L / 2 + 1.72 * Math.cos(a), 7.97 + 1.72 * Math.sin(a), 0.236],
    i % 2 ? stone : cream
   );
  }
  for (const d of [-1, 1]) {
   k.bar([L / 2 + d * 0.52, 8.65, 0.189], [L / 2, 9.44, 0.189], 0.033, iron);
   k.post([L / 2 + d * 0.748, 16.34, 0.184], 0.064, 0.047, 0.89, stone, 8);
   k.add(new T.SphereGeometry(0.107, 8, 6), [L / 2 + d * 0.748, 16.86, 0.184], cream);
  }
  k.post([L / 2, 17.16, 0.15], 0.069, 0.038, 0.77, iron, 8);
  k.add(new T.SphereGeometry(0.109, 8, 6), [L / 2, 17.58, 0.15], 0xbb9042);
 });
 for (const [x, z] of [
  [-26, 2],
  [-8, 6],
  [-4, -11],
  [-22, -12]
 ])
  k.lamp(x, k.height(x, z) + 0.12, z, 3.8);
}

// Market activity is a removable illustration, independent of the solar date.
export function createMarket(g: Geography, night: {value: number}) {
 const k = new Kit(g),
  colours = [0x335878, 0x9b4131, 0x3b6252, 0xb1834d];
 const produce = [0xb73621, 0xf1ac33, 0x609437, 0x823953, 0xd7cd66, 0x679647];
 function stall(x: number, z: number, yaw: number, id: number) {
  k.at([x, k.height(x, z) + 0.11, z], yaw, () => {
   const cloth = colours[id % 4];
   for (const s of [-1, 1]) {
    for (const u of [-1.96, 1.96]) {
     k.post([u, 1.23, s * 1.14], 0.042, 0.041, 2.56, iron, 6);
     k.bar([u, 2.43, s * 1.14], [u, 3.12, 0], 0.037, iron);
    }
    for (let j = 0; j < 12; j++) {
     const fabric = j % 2 && id % 3 !== 2 ? cream : cloth,
      u = (j - 5.5) * 0.376;
     k.add(new T.BoxGeometry(0.378, 0.048, 1.737).rotateX(s * 0.409), [u, 2.82, s * 0.784], fabric);
     k.box([u, 2.367, s * 1.57], [0.378, 0.251, 0.048], fabric);
    }
   }
   k.box([0, 0.45, 0.755], [3.81, 0.87, 0.91], cloth);
   k.box([0, 0.911, 0.755], [3.99, 0.086, 1.04], 0xb58956);
   k.box([0, 0.63, -0.774], [3.72, 1.26, 0.57], oak);
   for (let j = 0; j < 5; j++) {
    const u = (j - 2) * 0.756;
    k.box([u, 1.028, 0.77], [0.719, 0.19, 0.84], 0xc49864);
    k.box([u, 1.124, 0.77], [0.653, 0.021, 0.78], 0x533624);
    for (let row = 0; row < 4; row++)
     for (let col = 0; col < 4; col++) {
      k.add(
       new T.IcosahedronGeometry(0.079 + k.random() * 0.024),
       [u + (col - 1.5) * 0.153, 1.187 + k.random() * 0.057, 0.77 + (row - 1.5) * 0.181],
       produce[(id + j) % 6]
      );
     }
    for (let n = 0; n < 2; n++) {
     k.box([u, 1.37 + n * 0.206, -0.784], [0.7, 0.19, 0.53], 0xb68a57);
     k.box([u, 1.38 + n * 0.206, -0.51], [0.41, 0.044, 0.02], oak);
    }
    if (j % 2 === 0) k.box([u, 1.315, 1.157], [0.202, 0.128, 0.025], cream);
   }
  });
 }
 for (const [id, [x, z, yaw]] of [
  [-21.1, -6, 1.15],
  [-18.9, -10.98, 1.15],
  [-16.7, -16, 1.15],
  [-7.48, -4, -1.92],
  [-5.69, -9.3, -1.92],
  [-3.87, -14.6, -1.92],
  [-1.1, -24.9, -1.76],
  [-0.08, -30.7, -1.76],
  [0.93, -36.35, -1.76]
 ].entries())
  stall(x, z, yaw, id);
 return k.build('Market stalls', night);
}
