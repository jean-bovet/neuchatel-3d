import * as T from 'three';
import {type Kit, type Place, cream, stone, glass, iron} from './shared/kit';
import {farArcade, farWing} from './distantFacades';
import {sash} from './shared/craft';

const jaune = 0xd5af73,
 shade = 0x926940;
// The openings, sculpture and stair profiles are interpretations within the
// surveyed returns of the Collège Latin (ID_1FE475). +Z faces the lake.
function courses(k: Kit, w: number, top: number) {
 k.box([0, 13.64, 0.01], [w, top - 5.5, 0.2], jaune);
 k.box([0, 5.45, 0.12], [w, 2.6, 0.29], 0xbfb29d);
 for (const y of [6.79, 14.33, 14.61, top - 1.02, top - 0.52, top - 0.24])
  k.box([0, y, 0.18], [w, 0.19, y > 20 ? 0.88 : 0.52], stone);
 k.fine(d => {
  for (let x = -w / 2 + 0.31; x < w / 2; x += 0.59) d.box([x, top - 0.76, 0.32], [0.24, 0.34, 0.4], cream);
 });
}
function wing(k: Kit, w: number, n: number) {
 courses(k, w, 22.32);
 for (let i = 0; i < n; i++) {
  const x = w * ((i + 0.5) / n - 0.5);
  for (const [y, h] of [
   [8.85, 3.06],
   [12.53, 1.41],
   [17.18, 3.18]
  ]) {
   sash(k, x, y, 0.13, 1.56, h);
   k.box([x, y + h / 2 + 0.19, 0.28], [2.12, 0.18, 0.46], stone);
   if (y > 15) k.box([x, 19.12, 0.35], [2.32, 0.14, 0.68], cream);
  }
 }
}
function arcade(k: Kit, street: boolean) {
 courses(k, street ? 17.48 : 16.62, street ? 23 : 22.48);
 for (const x of [-3.34, 0, 3.34]) {
  for (const y of [7, 15.18]) {
   const door = street && y === 7,
    h = door ? 5.76 : y === 7 ? 5.27 : 4.63;
   const spring = y + h - 1.33;
   k.arch(x, y - 0.09, 0.16, 3.13, h + 0.32, false, shade);
   k.arch(x, y, 0.27, 2.66, h, false, door ? 0x39251e : glass);
   k.box([x, spring, 0.41], [2.75, 0.11, 0.16], cream);
   k.box([x, y + h + 0.17, 0.37], [0.31, 0.49, 0.36], cream);
   k.fine(d => {
    for (let i = -2; i <= 2; i++)
     d.box([x + i * 0.45, (y + spring) / 2, 0.36], [0.048, spring - y, 0.062], door ? 0x755139 : cream);
    for (let v = y + 0.56; v < spring; v += 0.56) d.box([x, v, 0.38], [2.66, 0.042, 0.058], door ? 0x755139 : cream);
    for (let i = 1; i < 8; i++) {
     const a = (i * Math.PI) / 8;
     d.bar([x, spring, 0.39], [x + 1.31 * Math.cos(a), spring + 1.31 * Math.sin(a), 0.39], 0.027, cream, 5);
    }
   });
   if (door) for (const s of [-1, 1]) k.box([x + s * 0.15, y + 1.33, 0.47], [0.072, 0.59, 0.11], 0xc29949);
  }
  k.box([x, 15.04, 0.46], [3.33, 0.21, 0.78], stone);
  k.box([x, 15.85, 0.72], [3.33, 0.092, 0.1], iron);
  for (let i = -7; i <= 7; i++) k.box([x + 0.214 * i, 15.45, 0.72], [0.042, 0.76, 0.048], iron);
 }
 for (const s of [-1, 1]) {
  const x = s * 6.51;
  for (const y of street ? [15.37] : [7.89, 15.37]) {
   k.arch(x, y, 0.19, 1.64, 3.79, false, shade);
   k.box([x, y, 0.42], [1.57, 0.22, 0.83], cream);
   k.post([x, y + 1.22, 0.43], 0.5, 0.29, 2.35, cream, 9);
   k.add(new T.SphereGeometry(0.287, 10, 8).scale(0.87, 1.22, 1), [x, y + 2.61, 0.46], cream);
   for (const side of [-1, 1])
    k.bar([x + side * 0.33, y + 2.14, 0.43], [x + side * 0.45, y + 1.34, 0.59], 0.113, stone);
  }
  if (!street) {
   k.add(new T.CircleGeometry(0.67, 20), [x, 12.94, 0.21], shade);
   k.add(new T.TorusGeometry(0.66, 0.085, 6, 20), [x, 12.94, 0.25], stone);
   k.add(new T.SphereGeometry(0.34, 10, 8).scale(0.87, 1.32, 1), [x, 13, 0.31], cream);
  }
  for (const dx of [5.24, 7.91]) {
   k.box([s * dx, 14.28, 0.23], [0.53, 15.34, 0.48], stone);
   for (const y of [7.36, 14.41, 20.92]) k.box([s * dx, y, 0.34], [0.84, 0.32, 0.74], cream);
  }
 }
 if (street) {
  for (let i = 0; i < 10; i++) k.box([0, 6.94 - i * 0.173, 1 + i * 0.344], [11.45, 0.19, 1.86], 0x9e998a);
  k.box([0, 14.14, 0.86], [17.46, 0.38, 1.73], stone);
  for (const x of [-4.99, -1.67, 1.67, 4.99]) {
   k.post([x, 10.63, 0.84], 0.425, 0.33, 6.95, stone);
   for (const y of [7.37, 13.72]) k.box([x, y, 0.84], [1.05, 0.44, 1.08], cream);
  }
 }
}
export const place: Place = {draw: k => latin(k), far: k => latin(k, farWing, farArcade), limestone: true};
function latin(k: Kit, drawWing = wing, drawArcade = arcade) {
 k.at([197.63, 0, 27.62], Math.atan2(0.5513, 0.8343), () => {
  k.at([0, 0, 24.28], 0, () => drawArcade(k, false));
  k.at([0, 0, 0], Math.PI, () => drawArcade(k, true));
  for (const s of [-1, 1]) {
   k.at([22.5 * s, 0, 24.28], 0, () => drawWing(k, 28.36, 7));
   k.at([17.84 * s, 0, 4.05], Math.PI, () => drawWing(k, 18.2, 5));
   k.at([31.81 * s, 0, 0], Math.PI, () => drawWing(k, 9.74, 3));
   k.at([36.73 * s, 0, 12.13], (s * Math.PI) / 2, () => drawWing(k, 24.26, 6));
  }
 });
}
