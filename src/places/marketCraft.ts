import {type Kit, cream, iron, oak} from './shared/kit';

const brass = 0xc49652;

// Work in the existing parasol frame so even rotated chairs keep their footprint.
export function terraceDetail(k: Kit, r: number, color: number) {
 k.post([0, 0.08, 0], 0.29, 0.25, 0.16, iron, 8);
 k.post([0, 1.82, 0], 0.087, 0.087, 0.14, brass, 8);
 for (let i = 0; i < 5; i++) {
  const a = (i * 2 * Math.PI) / 5;
  k.bar([0, 1.86, 0], [r * 0.86 * Math.sin(a), 2.14, r * 0.86 * Math.cos(a)], 0.018, oak, 4);
 }
 for (const side of [-1, 1]) {
  const x = side * r * 0.475;
  k.post([x, 0.065, 0], 0.236, 0.143, 0.08, iron, 8);
  k.post([x, 0.74, 0], 0.43, 0.43, 0.04, brass, 12);
  for (const s of [-1, 1]) {
   // Cane arms, woven centre and a coloured seat pad.
   k.box([x, 0.49, s * 0.775], [0.41, 0.043, 0.41], color);
   k.box([x, 0.745, s * 1.005], [0.36, 0.24, 0.032], 0xc59b69);
   for (const d of [-1, 1]) {
    const u = x + d * 0.205;
    k.bar([u, 0.48, s * 0.61], [u, 0.65, s * 0.68], 0.022, oak, 5);
    k.bar([u, 0.65, s * 0.68], [u, 0.68, s * 1.01], 0.022, oak, 5);
   }
  }
 }
}

export function fanlight(k: Kit, x: number, y: number, z: number, w: number, wood: number) {
 k.fine(d => {
  for (let i = -2; i <= 2; i++) d.box([x + (i * w) / 6, y, z], [0.037, 0.45, 0.065], wood);
  d.box([x, y + 0.22, z], [w, 0.046, 0.073], brass);
  for (const side of [-1, 1]) {
   const u = x + side * w * 0.32;
   d.bar([u, y - 0.22, z], [u, y - 0.56, z + 0.13], 0.014, iron, 4);
   d.post([u, y - 0.61, z + 0.13], 0.13, 0.046, 0.115, brass, 8);
   d.post([u, y - 0.69, z + 0.13], 0.081, 0.086, 0.071, cream, 8, 'lamp');
  }
 });
}
