import * as T from 'three';
import {Kit, type Place, stone, cream, iron, oak, glass} from './shared/kit';
import {sash} from './shared/craft';

const yellow = 0xe4bd80,
 light = 0xefd6a6,
 slate = 0x45464a;

function gable(k: Kit, x: number, y: number, z: number, r: number) {
 const s = new T.Shape();
 s.moveTo(-r, 0);
 s.lineTo(r, 0);
 s.lineTo(0, r * 0.44);
 s.closePath();
 k.add(new T.ExtrudeGeometry(s, {depth: 0.21, bevelEnabled: false}), [x, y, z], stone);
 for (const side of [-1, 1]) {
  k.bar([x + side * r, y, z + 0.26], [x, y + r * 0.44, z + 0.26], r * 0.026, cream, 8);
  if (r > 3)
   for (let i = 1; i <= 11; i++)
    k.box([x + side * i * 0.37, y + 2.02 - i * 0.163, z + 0.23], [0.18, 0.18, 0.21], light);
 }
 k.box([x, y, z + 0.18], [r * 2 + 0.2, 0.19, 0.46], cream);
}

function facade(k: Kit, w: number, central = false) {
 const top = central ? 20.86 : 19.46;
 k.box([0, 6.02, 0], [w, 2.68, 0.44], 0xcac2ac);
 k.box([0, (7.32 + top) / 2, 0], [w, top - 7.32, 0.42], central ? yellow : light);
 for (let i = 0; i < 9; i++) k.box([0, 7.71 + i * 0.59, 0.24], [w, 0.553, 0.15], yellow);
 for (const y of [7.31, 12.96, 13.28, top - 0.42, top]) k.box([0, y, 0.32], [w + 0.24, 0.21, 0.58], cream);
 for (let i = 0; i < Math.floor(w / 0.39); i++)
  k.box([i * 0.39 - w / 2 + 0.2, top - 0.22, 0.47], [0.2, 0.23, 0.26], stone);
}

function bay(k: Kit, x: number) {
 sash(k, x, 6.21, 0.32, 1.42, 1.36);
 sash(k, x, 10.21, 0.34, 1.59, 3.15);
 sash(k, x, 15.98, 0.29, 1.56, 3.27);
 k.box([x, 17.93, 0.43], [2.18, 0.2, 0.48], cream);
}

function dormer(k: Kit, x: number, y: number) {
 k.box([x, y, -0.98], [1.61, 1.94, 1.7], slate);
 k.box([x, y, -0.09], [1.32, 1.65, 0.13], glass);
 k.box([x, y, 0.02], [1.4, 0.077, 0.06], 0x818380);
 k.box([x, y + 1, -0.89], [1.78, 0.12, 1.85], slate);
}

function portal(k: Kit) {
 facade(k, 17.2, true);
 for (const side of [-1, 1]) {
  bay(k, side * 5.38);
  for (const dx of [3.42, 7.28, 8.02]) {
   const x = side * dx;
   k.box([x, 10.13, 0.4], [0.91, 5.71, 0.6], yellow);
   k.post([x, 16.84, 0.78], 0.356, 0.279, 6.3, light, 16);
   for (const [y, r] of [
    [13.67, 0.48],
    [14, 0.414],
    [19.71, 0.39],
    [20, 0.49]
   ])
    k.post([x, y, 0.78], r, r, 0.21, cream);
   k.box([x, 20.14, 0.72], [1, 0.21, 1], stone);
  }
  const x = side * 1.18;
  k.arch(x, 14, 0.54, 2.22, 4.38);
  for (const dx of [-0.6, 0, 0.6]) k.box([x + dx, 15.95, 0.61], [0.06, 3.88, 0.08], iron);
  k.box([x, 17.25, 0.62], [2.17, 0.1, 0.09], stone);
  k.box([x, 15.5, 0.62], [2.17, 0.06, 0.09], stone);
  dormer(k, side * 5.22, 22.28);
 }
 k.arch(0, 7.45, 0.51, 2.94, 4.86, false, 0x39251b);
 const arc = new T.CircleGeometry(1.43, 32, 0, Math.PI);
 k.add(arc, [0, 10.84, 0.63], glass, 'pane');
 for (let i = 0; i < 13; i++) {
  const a = (i * Math.PI) / 13;
  const voussoir = new T.RingGeometry(1.47, i === 6 ? 1.94 : 1.76, 4, 1, a + 0.005, Math.PI / 13 - 0.01);
  k.add(voussoir, [0, 10.84, 0.77], i === 6 ? cream : i % 2 ? light : stone);
 }
 for (let i = 1; i < 8; i++) {
  const a = (i * Math.PI) / 8;
  k.bar([0, 10.84, 0.72], [1.44 * Math.cos(a), 10.84 + 1.44 * Math.sin(a), 0.72], 0.036, iron);
 }
 k.add(new T.TorusGeometry(0.56, 0.045, 6, 20, Math.PI), [0, 10.84, 0.74], oak);
 k.box([0, 10.84, 0.75], [3.24, 0.14, 0.21], oak);
 for (const side of [-1, 1]) {
  const x = side * 1.62;
  k.box([x, 9.14, 0.57], [0.29, 3.4, 0.37], light);
  for (const h of [7.68, 10.78]) k.box([x, h, 0.6], [0.51, 0.22, 0.49], cream);
  k.bar([side * 2.24, 10, 0.36], [side * 2.24, 10, 1.06], 0.047, iron);
  k.post([side * 2.24, 10.32, 1.04], 0.15, 0.23, 0.55, 0xffe5ac, 6);
  k.post([side * 2.24, 10.69, 1.04], 0.29, 0.04, 0.2, iron, 6);
  k.box([side * 0.695, 9.16, 0.61], [1.33, 3.48, 0.14], oak);
  for (const h of [8.18, 9.94])
   k.box([side * 0.695, h, 0.71], [0.97, 1.28, 0.11], h < 9 ? 0x5b321a : glass, h < 9 ? 'solid' : 'pane');
  k.post([side * 0.16, 9.22, 0.84], 0.045, 0.045, 0.52, stone);
 }
 for (const y of [13.27, 13.98]) k.box([0, y, 0.93], [5.16, 0.18, 1.14], cream);
 for (let i = -8; i <= 8; i++) k.post([i * 0.286, 13.62, 1.35], 0.111, 0.07, 0.62, yellow, 8);
 gable(k, 0, 21, 0.7, 5.27);
 // Paired scrolls and foliage around the stone cartouche.
 for (const s of [-1, 1]) {
  for (let j = 0; j < 8; j++) {
   k.add(
    new T.SphereGeometry(0.158, 8, 6).scale(1, 2.65 - j * 0.19, 0.78).rotateZ(-s * 0.89),
    [s * (0.77 + j * 0.32), 21.84 - j * 0.072, 1.12],
    cream
   );
  }
  for (const dx of [3.42, 7.28, 8.02]) {
   const u = s * dx;
   for (const offset of [-0.29, 0.29]) k.add(new T.TorusGeometry(0.15, 0.05, 6, 14), [u + offset, 19.86, 1.14], stone);
   for (let j = -2; j <= 2; j++) k.post([u + j * 0.113, 19.55, 1.054], 0.052, 0.091, 0.46, cream, 7);
  }
  const x = s * 1.18;
  k.add(new T.TorusGeometry(1.127, 0.122, 6, 24, Math.PI), [x, 17.27, 0.73], light);
  for (let j = 1; j < 8; j++) {
   const a = (j * Math.PI) / 8;
   k.bar([x, 17.27, 0.72], [x + 1.08 * Math.cos(a), 17.27 + 1.08 * Math.sin(a), 0.72], 0.03, iron);
  }
  for (let i = 0; i < 9; i++)
   for (const dx of [3.42, 7.28]) k.box([s * dx, 7.97 + i * 0.546, 0.708], [0.9, 0.035, 0.067], 0xa48154);
  for (const u of [4.75, 6.02]) k.box([s * u, 10.23, 0.56], [0.075, 3.15, 0.17], cream);
 }
 k.add(new T.CylinderGeometry(0.53, 0.53, 0.16, 18).rotateX(Math.PI / 2), [0, 21.89, 1.01], light);
 k.add(new T.TorusGeometry(0.49, 0.065, 6, 24), [0, 21.89, 1.12], cream);
 for (let i = 0; i < 8; i++) {
  const a = (i * Math.PI) / 4;
  k.bar([0, 21.89, 1.14], [0.32 * Math.cos(a), 21.89 + 0.32 * Math.sin(a), 1.14], 0.075, stone);
 }
 for (let i = 0; i < 14; i++) {
  const h = 5.33 + i * 0.161;
  k.box(
   [0, (4.8 + h) / 2, 6.64 - i * 0.399],
   [i < 6 ? 15.96 : 11.66 - i * 0.45, h - 4.8, 0.441],
   i % 2 ? stone : 0xcba974
  );
 }
 k.box([0, 6.21, 0.85], [5.88, 2.44, 1.49], stone);
 for (const side of [-1, 1]) {
  k.bar([side * 4.12, 6.95, 4.44], [side * 2.82, 8.22, 0.91], 0.049, iron);
  for (const t of [0, 0.5, 1])
   k.post([side * (4.12 - 1.3 * t), 6.49 + t * 1.27, 4.44 - 3.53 * t], 0.044, 0.044, 0.95, iron);
 }
}

// Coordinates in the Premier-Mars façade plane, derived from the north wall vertices.
export const place: Place = {draw: uni, limestone: true};
function uni(k: Kit) {
 k.at([765.35, 0, -392.3], Math.atan2(-0.544, -0.839), () => {
  k.box([0, 4.89, 1.74], [69, 0.68, 10.96], 0xbeb2a0);
  portal(k);
  for (const side of [-1, 1]) {
   k.at([side * 17.18 - 0.18, 0, -4.05], 0, () => {
    facade(k, 16.69);
    for (let i = -2; i <= 2; i++) {
     bay(k, i * 3.23);
     if (i === 0) gable(k, 0, 18, 0.4, 1.23);
     dormer(k, i * 3.23, 20.97);
    }
   });
   k.at([side * 29.96 - 0.19, 0, -2.62], 0, () => {
    facade(k, 8.94);
    for (let i = -1; i <= 1; i++) bay(k, i * 2.69);
    dormer(k, 0, 20.97);
   });
   k.lamp(side * 19, 5.24, 5.36, 4.18);
  }
 });
}
