import * as T from 'three';
import {type Kit, cream, stone, iron, glass, oak} from './shared/kit';

const brass = 0xc9974c;
const stripe = new T.PlaneGeometry(1, 1.51).rotateX(0.28 - Math.PI / 2);

// Work in the same bays as the east terrace. Keep the fascia level while
// each entrance and display case meets its own stretch of sloping pavement.
export function shopBay(
 k: Kit,
 x: number,
 w: number,
 y: number,
 base: number,
 paint: number,
 shop: number,
 door: boolean
) {
 const top = y + 3.36;
 for (const s of [-1, 1]) {
  const u = x + s * (w / 2 - 0.14);
  k.box([u, (base + top) / 2, 0.34], [0.235, top - base, 0.27], paint);
  k.box([u, base + 0.15, 0.37], [0.266, 0.42, 0.36], stone);
  k.box([u, top - 0.16, 0.39], [0.27, 0.15, 0.33], brass);
  k.bar([u, y + 2.37, 0.41], [u, y + 2.8, 1.58], 0.023, iron, 5);
  const dx = x + s * (w / 2 - 0.49);
  k.add(stripe, [dx, y + 3.09, 0.929], cream, 'solid', [0.19, 1, 1]);
  k.box([dx, y + 2.71, 1.68], [0.19, 0.24, 0.024], cream);
 }
 k.box([x, y + 2.33, 0.37], [w - 0.45, 0.088, 0.13], brass);
 k.box([x, y + 2.62, 1.69], [w - 0.12, 0.046, 0.036], cream);
 if (door) {
  k.box([x, base - 0.06, 0.48], [w, 0.19, 0.96], stone);
  for (const s of [-1, 1]) {
   const u = x + s * 0.51;
   k.box([u, (base + top - 1) / 2, 0.377], [0.968, top - 1 - base, 0.13], paint);
   k.box([u, (base + top - 0.74) / 2, 0.452], [0.792, top - 1.53 - base, 0.041], glass);
   k.box([u, base + 0.164, 0.47], [0.79, 0.153, 0.052], brass);
   k.box([x + s * 0.14, base + 1.06, 0.527], [0.041, 0.53, 0.119], brass);
  }
 } else {
  k.box([x, base + 0.19, 0.375], [w - 0.42, 0.49, 0.41], paint);
  for (let row = 0; row < 2; row++) {
   const h = base + 0.45 + row * 0.72;
   k.box([x, h, 0.45], [w - 0.55, 0.07, 0.39], oak);
   k.box([x, h + 0.045, 0.635], [w - 0.55, 0.028, 0.026], brass);
   for (let m = -3; m <= 3; m++) {
    const u = x + (m * (w - 0.91)) / 7;
    const color = [cream, 0xa54c34, 0x537369, brass, 0x814854][(m + 3 + row + shop) % 5];
    if (shop === 2) {
     const height = 0.31 + 0.15 * Math.cos(m * 3 + row + x);
     k.box([u, h + 0.035 + height / 2, 0.475], [0.21, height, 0.23], color);
     k.box([u, h + 0.12, 0.598], [0.17, 0.035, 0.018], cream);
    } else if (shop === 1) {
     k.post([u, h + 0.16, 0.47], 0.083, 0.116, 0.26, 0x995138, 6);
     k.add(new T.IcosahedronGeometry(0.157), [u, h + 0.38, 0.47], m % 2 ? 0xc94539 : 0xe2b646);
    } else {
     k.post([u, h + 0.123, 0.48], 0.116, 0.116, 0.18, color, 8);
     k.post([u, h + 0.217, 0.48], 0.121, 0.121, 0.035, cream, 8);
    }
   }
  }
 }
}

// Low iron balconies above the bookshop, inset between the shutters.
export function balconies(k: Kit, L: number) {
 for (const y of [11.75, 18.27]) {
  k.box([L / 2, y, 0.561], [L * 0.62, 0.174, 1.1], stone);
  for (const h of [0.23, 1]) k.box([L / 2, y + h, 1.04], [L * 0.61, 0.068, 0.09], iron);
  for (let j = -20; j <= 20; j++) k.box([L / 2 + j * L * 0.015, y + 0.55, 1.04], [0.036, 0.92, 0.036], iron);
  for (const s of [-1, 1]) {
   const u = L * (0.5 + s * 0.3);
   k.box([u, y + 1, 0.6], [0.08, 0.08, 0.96], iron);
   for (let j = 1; j < 5; j++) k.box([u, y + 0.55, 1.04 - j * 0.19], [0.036, 0.92, 0.036], iron);
  }
  for (const t of [0.22, 0.4, 0.6, 0.78]) k.bar([L * t, y - 0.56, 0.13], [L * t, y - 0.07, 0.96], 0.056, iron);
 }
}
