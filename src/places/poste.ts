import * as T from 'three';
import {type Kit, cream, stone, iron, glass, oak} from './shared/kit';
import {front, sash, cafe} from './shared/craft';
import {strip} from './shared/ground';

const ochre = 0xc19872,
 copper = 0x456c69,
 slate = 0x37343a;

export function postalClock() {
 const clock = clockHands();
 clock.dial.name = 'Hôtel des Postes · clock hands';
 clock.dial.rotation.y = Math.atan2(-7.6, 5);
 clock.dial.position.set(263.3, 22.86, -52.4);
 return clock;
}

export function clockHands() {
 const dial = new T.Group();
 const face = new T.MeshBasicMaterial({color: 0x172221});
 function hand(length: number, width: number, z: number) {
  const mesh = new T.Mesh(new T.BoxGeometry(width, length, 0.06).translate(0, length / 2, 0), face);
  mesh.position.z = z;
  dial.add(mesh);
  return mesh;
 }
 const minute = hand(1.07, 0.087, 0.8),
  hour = hand(0.76, 0.136, 0.89);
 return {
  dial,
  setTime(h: number) {
   minute.rotation.z = -2 * Math.PI * (h % 1);
   hour.rotation.z = (-Math.PI * (h % 12)) / 6;
  }
 };
}

function cornice(k: Kit, w: number, y: number) {
 for (const [dy, h, d] of [
  [-0.61, 0.19, 0.55],
  [0, 0.29, 0.96],
  [0.25, 0.18, 1.14]
 ])
  k.box([w / 2, y + dy, 0.22], [w + 0.18, h, d], stone);
 for (let x = 0.34; x < w; x += 0.64) k.box([x, y - 0.31, 0.46], [0.26, 0.4, 0.45], ochre);
}
function portal(k: Kit, x: number) {
 k.arch(x, 5.2, 0.43, 2.92, 5.16);
 for (const dx of [-0.68, 0.68]) k.box([x + dx, 7.09, 0.52], [0.086, 3.83, 0.12], oak);
 k.box([x, 8.92, 0.54], [2.92, 0.38, 0.14], 0x695446);
 k.fine(d => {
  for (let i = 1; i < 8; i++) {
   const a = (i * Math.PI) / 8;
   d.bar([x, 8.92, 0.58], [x + 1.43 * Math.cos(a), 8.92 + 1.43 * Math.sin(a), 0.58], 0.036, iron, 5);
  }
  for (const s of [-1, 1]) d.box([x + s * 1.55, 8.91, 0.56], [0.58, 0.21, 0.52], stone);
 });
 for (let i = 0; i < 13; i++) {
  const a = (i * Math.PI) / 12;
  k.add(
   new T.BoxGeometry(0.37, 0.33, 0.29).rotateZ(a),
   [x + 1.64 * Math.cos(a), 8.9 + 1.64 * Math.sin(a), 0.46],
   i % 2 ? stone : ochre
  );
 }
}
// Stroke inscriptions and details estimated from the supplied frontal study.
// Coordinates are local to each bay. Share the baked stone batch.
const strokes: Record<string, string> = {
 A: '618 35',
 C: '2068',
 E: '2068 35',
 F: '602 35',
 G: '206854',
 I: '17',
 L: '068',
 M: '60428',
 N: '6082',
 R: '60253 48',
 S: '203586',
 T: '02 17',
 U: '0682',
 V: '072',
 X: '08 26'
};
function inscription(k: Kit, word: string, x: number, y: number, z: number, h: number, angle = 0) {
 const step = h * 0.86;
 k.at([x, y, z], 0, () => {
  for (let i = 0; i < word.length; i++) {
   const u = (i - (word.length - 1) / 2) * step;
   for (const line of strokes[word[i]].split(' '))
    for (let j = 1; j < line.length; j++) {
     const a = Number(line[j - 1]),
      b = Number(line[j]);
     const dx = ((b % 3) - (a % 3)) * h * 0.32,
      dy = (Math.floor(a / 3) - Math.floor(b / 3)) * h * 0.5;
     const px = u + ((a % 3) - 1) * h * 0.32 + dx / 2,
      py = (1 - Math.floor(a / 3)) * h * 0.5 + dy / 2;
     const c = Math.cos(angle),
      s = Math.sin(angle);
     k.add(
      new T.PlaneGeometry(Math.hypot(dx, dy) + h * 0.05, h * 0.132).rotateZ(angle + Math.atan2(dy, dx)),
      [px * c - py * s, px * s + py * c, 0],
      0x352820
     );
    }
  }
 });
}

function bays(k: Kit, L: number, count: number, high: boolean, wing: number) {
 const step = L / count;
 k.box([L / 2, 13.48, 0.08], [L, 18.22, 0.25], ochre);
 for (let j = 0; j < 35; j++) k.box([L / 2, 5 + j * 0.48, 0.226], [L, 0.028, 0.05], 0xaa8153);
 for (let j = 0; j < 6; j++) k.box([L / 2, 4.62 + j * 0.44, 0.241], [L, 0.401, 0.23], 0xd2c8b6);
 for (const y of [11.38, 19.98, 21.1]) k.box([L / 2, y, 0.31], [L, 0.18, 0.51], stone);
 cornice(k, L, 22.2);
 for (let i = 0; i < count; i++) {
  const x = (i + 0.5) * step;
  portal(k, x);
  if (wing) {
   const name = ['FRANCE', 'RUSSIE', 'ALLEMAGNE', 'ITALIE'][(wing - 1) * 2 + i];
   k.box([x, 20.07, 0.58], [4.13, 0.66, 0.19], 0xd1ae89);
   inscription(k, name, x, 20.07, 0.69, 0.36);
   for (const dx of [-1.08, 0, 1.08]) {
    k.box([x + dx, 18.34, 0.37], [1.04, 2.35, 0.25], stone);
    k.box([x + dx, 18.34, 0.51], [0.83, 2.1, 0.08], glass);
    k.box([x + dx, 19.05, 0.57], [0.84, 0.069, 0.07], iron);
   }
   k.box([x, 14.25, 0.41], [3.37, 4.05, 0.2], 0x574437);
   k.box([x, 14.25, 0.53], [3.18, 3.87, 0.08], glass);
   for (const dx of [-0.79, 0.79]) k.box([x + dx, 14.25, 0.61], [0.094, 3.88, 0.12], 0x574437);
   k.box([x, 15.55, 0.62], [3.25, 0.1, 0.12], 0x574437);
   k.box([x, 16.95, 0.55], [3.53, 0.23, 0.24], stone);
   for (const dx of [-1.44, 1.44]) k.box([x + dx, 13.05, 0.98], [0.08, 0.92, 0.08], iron);
  } else {
   sash(k, x, 14.53, 0.35, 2.38, 3.59);
   sash(k, x, 18.67, 0.35, 2.33, 1.91);
   for (const dx of [-0.45, 0.45]) k.box([x + dx, 18.67, 0.58], [0.12, 2, 0.12], cream);
  }
  k.box([x, 12.56, 0.65], [2.95, 0.24, 0.76], stone);
  for (let u = -1.2; u <= 1.2; u += 0.2) k.box([x + u, 13.07, 0.99], [0.044, 0.88, 0.05], iron);
  k.box([x, 13.5, 0.99], [2.61, 0.062, 0.061], iron);
  k.fine(d => {
   d.add(new T.TorusGeometry(1.26, 0.105, 5, 18, Math.PI).scale(1, 0.38, 1), [x, 16.39, 0.61], stone);
   for (let j = -2; j <= 2; j++)
    d.add(new T.TorusGeometry(0.21, 0.021, 4, 10).scale(1, 1.57, 1), [x + j * 0.49, 13.07, 1.03], iron);
  });
  if (wing) {
   k.add(new T.TorusGeometry(0.296, 0.068, 4, 14), [x, 16.74, 0.77], stone);
   for (let j = 0; j < 7; j++) {
    const a = (j * Math.PI) / 3;
    k.add(
     new T.IcosahedronGeometry(j === 6 ? 0.11 : 0.084),
     [x + (j === 6 ? 0 : 0.17 * Math.sin(a)), 16.74 + (j === 6 ? 0 : 0.17 * Math.cos(a)), 0.79],
     ochre
    );
   }
  } else k.add(new T.IcosahedronGeometry(0.34, 1).scale(1, 1.18, 0.73), [x, 16.76, 0.52], cream);
  const u = i * step + 0.12;
  k.box([u, 16, 0.31], [0.41, 8.92, 0.34], stone);
  k.box([u, 20.36, 0.42], [0.79, 0.42, 0.63], cream);
  if (high && !wing) {
   k.box([x, 23.78, -0.52], [1.67, 2.38, 1.45], slate);
   sash(k, x, 23.61, 0.23, 1.14, 1.46);
   for (const s of [-1, 1]) k.bar([x + s, 24.91, 0.34], [x, 25.33, 0.34], 0.099, stone);
  }
 }
 if (wing) {
  k.box([L / 2, 22.78, 0.04], [L, 0.84, 0.66], stone);
  k.box([L / 2, 23.18, 0.07], [L, 0.15, 0.81], ochre);
  for (let j = 0; j < 3; j++) {
   const x = wing === 1 ? L - 1.78 - j * 2.84 : 1.78 + j * 2.84;
   k.box([x, 23.98, -2.36], [1.83, 2.44, 3.26], slate);
   k.box([x, 24.05, -0.69], [1.36, 1.68, 0.12], glass);
   k.box([x, 24.02, -0.58], [0.082, 1.72, 0.1], iron);
   k.box([x, 24.54, -0.57], [1.42, 0.12, 0.12], iron);
   for (const side of [-1, 1])
    k.add(new T.BoxGeometry(1.14, 0.14, 1.92).rotateZ(-side * 0.29), [x + 0.51 * side, 25.31, -1.37], iron);
  }
 }
}
function tower(k: Kit, L: number) {
 const m = L / 2;
 k.box([m, 19.47, 0.137], [L, 29.71, 0.37], ochre);
 for (let j = 0; j < 58; j++) k.box([m, 5 + j * 0.49, 0.336], [L, 0.034, 0.05], 0xb08a59);
 for (const s of [-1, 1]) {
  for (let j = 0; j < 48; j++)
   k.box([m + s * (m - 0.48), 5.35 + j * 0.55, 0.37], [j % 2 ? 0.93 : 0.74, 0.515, 0.38], j < 4 ? cream : stone);
  k.arch(m + s * 0.55, 11.7, 0.4, 0.89, 1.53);
 }
 portal(k, m);
 k.box([m, 7.05, 0.61], [2.86, 3.71, 0.19], 0x382c28);
 for (const s of [-1, 1]) {
  const x = m + s * 0.71;
  k.box([x, 7.57, 0.73], [1.18, 2.18, 0.08], glass);
  k.box([x, 5.99, 0.72], [1.13, 0.66, 0.07], oak);
  for (const q of [-1, 0, 1]) k.box([x + q * 0.31, 7.58, 0.79], [0.046, 2.19, 0.065], iron);
  k.box([m + s * 0.15, 6.98, 0.83], [0.076, 0.72, 0.12], 0xc6a161);
 }
 for (let j = 0; j <= 18; j++) {
  const a = (j * Math.PI) / 18;
  k.add(
   new T.BoxGeometry(j === 9 ? 0.86 : 0.55, 0.312, 0.53).rotateZ(a),
   [m + 1.98 * Math.cos(a), 8.9 + 1.98 * Math.sin(a), 0.56],
   j % 2 ? stone : 0xdfbd87
  );
 }
 for (let i = 0; i < 3; i++) k.box([m, 4.96 + 0.124 * i, 1.77 - 0.43 * i], [5, 0.19, 1.62], cream);
 for (const y of [11.14, 13.71, 25.43, 26.55, 31.81]) k.box([m, y, 0.44], [L + 0.12, 0.25, 0.65], stone);
 k.arch(m, 14.12, 0.47, 3.13, 10.32, false, glass);
 for (const h of [15.32, 17.41, 19.5, 21.59]) k.box([m, h, 0.565], [3.15, 0.125, 0.12], iron);
 for (const dx of [-0.58, 0.58]) k.box([m + dx, 17.83, 0.55], [0.092, 7.45, 0.123], iron);
 k.box([m, 20.58, 0.6], [3.07, 1.84, 0.14], 0x796b60);
 k.box([m, 14.11, 0.79], [4.34, 0.27, 1.21], stone);
 for (let i = -10; i <= 10; i++) k.box([m + i * 0.199, 14.65, 1.33], [0.043, 0.92, 0.05], iron);
 k.box([m, 15.1, 1.33], [4.15, 0.072, 0.074], iron);
 // Hands are separate so the clock follows the time control.
 k.add(new T.CircleGeometry(1.34, 48), [m, 22.86, 0.69], 0xbac3c5);
 k.add(new T.TorusGeometry(1.31, 0.089, 6, 40), [m, 22.86, 0.68], iron);
 k.add(new T.TorusGeometry(1.51, 0.094, 5, 32), [m, 22.86, 0.64], stone);
 for (let i = 0; i < 60; i++) {
  const a = (Math.PI * i) / 30;
  k.add(
   new T.BoxGeometry(0.028, 0.08, 0.041).rotateZ(-a),
   [m + 1.21 * Math.sin(a), 22.86 + 1.21 * Math.cos(a), 0.71],
   iron
  );
 }
 for (const s of [-1, 1]) {
  k.box([m + s * 1.78, 19.42, 0.49], [0.32, 10.54, 0.44], stone);
 }
 for (const [i, n] of ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].entries()) {
  const a = (i * Math.PI) / 6;
  inscription(k, n, m + 0.96 * Math.sin(a), 22.86 + 0.96 * Math.cos(a), 0.75, 0.224, -a);
 }
 k.add(new T.SphereGeometry(0.115, 10, 8), [m, 22.86, 0.88], iron);
 for (const x of [m - 1.66, m, m + 1.66]) {
  k.arch(x, 27.46, 0.46, 1.08, 2.7);
  for (const side of [-1, 1]) k.box([x + side * 0.63, 28.5, 0.58], [0.19, 2.17, 0.29], stone);
 }
 for (let i = -3; i <= 3; i++) {
  const x = m + i * 1.09;
  k.box([x, 31.63, 0.68], [0.49, 1.46, 0.84], stone);
  k.box([x, 32.11, 0.86], [0.68, 0.37, 0.91], cream);
 }
 cornice(k, L, 32.84);
 k.box([m, 34.08, 0.34], [L + 0.2, 0.41, 0.73], stone);
}
export function poste(k: Kit) {
 for (const [a, b, c, d, n, roof] of [
  [262.03, -56.97, 254.9, -67.66, 2, 1],
  [273.85, -39.22, 267.3, -49.05, 2, 1],
  [286.74, -47.81, 273.85, -39.22, 3, 0],
  [328.9, -75.89, 315.84, -67.19, 3, 0],
  [315.51, -67.69, 286.41, -48.3, 7, 0],
  [309.95, -104.34, 328.9, -75.89, 7, 0],
  [254.9, -67.66, 267.79, -76.25, 3, 0],
  [268.63, -74.98, 297.73, -94.37, 7, 1],
  [296.89, -95.64, 309.95, -104.34, 3, 0]
 ])
  front(k, [a, b], [c, d], L => bays(k, L, n, !!roof, n === 2 ? (a < 270 ? 1 : 2) : 0));
 front(k, [265.8, -48.6], [260.8, -56.2], L => tower(k, L));
 k.at([267.1, 0, -54.6], 0.588, () => {
  k.post([0, 35.52, 0], 3.59, 3.25, 2.47, slate, 8);
  for (let i = 0; i < 8; i++)
   k.at([0, 0, 0], ((i + 0.5) * Math.PI) / 4, () => {
    for (const u of [-0.74, 0, 0.74]) k.box([u, 35.77, 3.19], [0.51, 1.15, 0.13], glass, 'pane');
   });
  // Interpreted copper cupola: continuous swept profile rather than stacked cones.
  const profile = [
   [3.63, 36.75],
   [3.61, 37.02],
   [3.39, 37.31],
   [2.96, 37.65],
   [2.36, 38.03],
   [1.55, 38.39],
   [0.7, 38.69],
   [0.28, 38.94]
  ];
  k.add(
   new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y - 36.75)),
    24
   ),
   [0, 36.75, 0],
   copper
  );
  for (let j = 0; j < 8; j++)
   k.at([0, 0, 0], (j * Math.PI) / 4, () => {
    for (let i = 1; i < profile.length; i++) {
     const [r, y] = profile[i - 1],
      [s, h] = profile[i];
     k.bar([0, y, r], [0, h, s], 0.025, copper, 4);
    }
   });
  k.post([0, 39.19, 0], 0.28, 0.11, 0.5, copper, 12);
  k.post([0, 40.96, 0], 0.085, 0.035, 3.07, iron, 8);
 });
 strip(k, [250, -67], [271, -35], 9.4, 0xb0a58e, 0.16);
 strip(k, [247, -65], [267, -35], 0.31, 0xe0cfab, 0.197);
 strip(k, [275, -35], [325, -68], 6.7, 0xafaa98, 0.137);
 for (const [x, z] of [
  [258, -55],
  [265, -45]
 ])
  k.lamp(x, k.height(x, z) + 0.18, z, 4.28);
}

// Paving bands, benches and planting aligned to the orthophoto in LV95.
export function portplace(k: Kit) {
 strip(k, [318, -90], [419, -154], 37, 0xb5afa3, 0.134);
 for (let j = 0; j < 14; j++) {
  const x = 320 + j * 7.16,
   z = -108 - j * 4.54;
  strip(k, [x, z], [x + 19.64, z + 30.98], 0.16, 0xd3cabb, 0.165);
 }
 for (let j = 0; j < 10; j++) {
  const x = 350 + j * 7.25,
   z = -85 - j * 4.58;
  strip(k, [x, z], [x - 4.76, z - 7.48], 1.23, 0x918b7e, 0.19);
  for (const d of [1.54, 5.16]) {
   const a = x - d * 0.536,
    b = z - d * 0.844;
   k.at([a, k.height(a, b) + 0.21, b], -1.005, () => {
    k.box([0, 0.22, 0], [3.49, 0.44, 0.92], 0xa4a196);
    for (let i = -2; i <= 2; i++) k.box([0, 0.47, i * 0.174], [3.54, 0.07, 0.15], oak);
   });
  }
 }
 for (const [x, z] of [
  [281, -34],
  [288, -38],
  [294, -42],
  [300, -46],
  [306, -50],
  [311, -53],
  [376, -97],
  [382, -101],
  [389, -105],
  [395, -109],
  [401, -113],
  [410, -118],
  [356, -136],
  [369, -143],
  [397, -162]
 ]) {
  k.trees.push([x, z, 2.43]);
 }
 for (const [x, z] of [
  [337, -115],
  [342, -119],
  [347, -122]
 ])
  cafe(k, x, z, 2.24, cream);
 for (let i = 0; i < 7; i++) {
  const x = 338 + i * 12.53,
   z = -70 - i * 8.04;
  k.lamp(x, k.height(x, z) + 0.16, z, 5.6);
 }
}
