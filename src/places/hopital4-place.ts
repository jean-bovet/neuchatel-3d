import {PlaneGeometry, Shape, ShapeGeometry} from 'three';
import {front} from './shared/craft';
import {type Kit, type Place, type XY, cream, glass, iron, oak} from './shared/kit';
import {withoutSides} from './shared/light';

// Street runs east to west. The centre bay group of each house steps
// forward in the survey. All other dimensions are estimates from the
// author's own ground photographs (private). See docs/places/hopital4.md.
const four: XY[][] = [
 [
  [228.44, -184.28],
  [236.58, -187.7]
 ],
 [
  [219.94, -180.95],
  [228.36, -184.47]
 ],
 [
  [211.96, -177.39],
  [220.02, -180.76]
 ]
];
const stone = 0xd1b17c,
 trim = 0xe6c690,
 shadow = 0x987854;

function draw(k: Kit, lite = false) {
 const flat = new PlaneGeometry();
 const arch = new Shape();
 arch.moveTo(-1, 0);
 arch.lineTo(1, 0);
 arch.absarc(0, 1.95, 1, 0, Math.PI, false);
 const opening = new ShapeGeometry(arch, 5);
 // Fold a strip around the spring line, from the stone face back to the glass.
 const surround = new PlaneGeometry(1, 1, 10, 2);
 for (let i = 0; i <= 10; i++) {
  const a = (i * Math.PI) / 10;
  for (const [row, radius, z] of [
   [0, 1.1, 0.31],
   [1, 0.89, 0.35],
   [2, 0.84, 0.17]
  ])
   surround.attributes.position.setXYZ(row * 11 + i, -radius * Math.cos(a), 1.2 * radius * Math.sin(a), z);
 }
 surround.computeVertexNormals();
 // Only the front and underside of these small ledges face the street.
 const ledge = new PlaneGeometry(1, 1, 1, 2);
 for (const i of [0, 1]) {
  ledge.attributes.position.setXYZ(i + 2, i - 0.5, -0.5, 0);
  ledge.attributes.position.setXYZ(i + 4, i - 0.5, -0.5, -1);
 }
 ledge.computeVertexNormals();
 const triangle = new Shape();
 triangle.moveTo(-4.63, 0);
 triangle.lineTo(4.63, 0);
 triangle.lineTo(0, 1.96);
 const cap = new Shape();
 cap.moveTo(-1.2, 0);
 cap.quadraticCurveTo(0, 1.05, 1.2, 0);
 const crown = new ShapeGeometry(cap, 8);

 function sash(x: number, y: number, w: number, h: number, z: number) {
  k.add(flat, [x, y, z], shadow, 'solid', [w + 0.25, h + 0.24, 1]);
  k.add(flat, [x, y, z + 0.02], glass, k.random() < 0.32 ? 'pane' : 'glass', [w, h, 1]);
  if (lite) return;
  k.fine(d => {
   d.add(ledge, [x, y - h / 2 - 0.09, z + 0.145], trim, 'solid', [w + 0.39, 0.14, 0.21]);
   d.add(flat, [x, y + h / 2 + 0.12, z + 0.03], trim, 'solid', [w + 0.41, 0.18, 1]);
   d.add(flat, [x, y, z + 0.05], cream, 'solid', [0.056, h, 1]);
   for (const s of [-1, 1]) {
    d.add(flat, [x, y + s * h * 0.21, z + 0.06], cream, 'solid', [w, 0.045, 1]);
    d.add(flat, [x + (s * w) / 2, y, z + 0.05], cream, 'solid', [0.05, h, 1]);
   }
  });
 }

 for (const [i, [a, b]] of four.entries())
  front(k, a, b, length => {
   const mid = length / 2;
   k.box([mid, 13.9, 0], [length, 15.8, 0.22], stone);
   k.box([mid, 8.35, 0.04], [length, 4.7, 0.22], 0xb8a68e);
   for (const y of [10.71, 14.45, 17.97, 21.47, 21.77])
    k.box([mid, y, 0.1], [length, y > 21 ? 0.23 : 0.12, y > 21 ? 0.67 : 0.33], trim);
   for (const j of [-1, 0, 1]) {
    const x = mid + j * length * 0.301;
    // The arch tops are visible. Estimate neutral glazing except at the official entrance.
    const door = i === 1 && j === 0;
    k.add(opening, [x, 6.9, 0.18], glass, door ? 'pane' : 'glass', [0.86, 1.2, 1]);
    if (door) k.add(flat, [x, 8.04, 0.2], oak, 'solid', [1.68, 2.4, 1]);
    if (!lite)
     k.fine(d => {
      d.add(surround, [x, 9.24, 0], trim);
      for (const s of [-1, 1]) {
       d.box([x + s * 0.97, 7.92, 0.24], [0.25, 2.64, 0.22], trim);
       d.add(flat, [x + s * 0.8, 8.04, 0.22], cream, 'solid', [0.1, 2.4, 1]);
       if (door) d.add(flat, [x + s * 0.38, 8.18, 0.23], 0x995c39, 'solid', [0.61, 1.74, 1]);
      }
      d.add(flat, [x, 9.24, 0.24], cream, 'solid', [1.7, 0.13, 1]);
      d.add(flat, [x, 8.56, 0.25], cream, 'solid', [0.075, 3.35, 1]);
      if (!door) d.add(flat, [x, 8.22, 0.23], cream, 'solid', [1.68, 0.06, 1]);
     });
    for (const y of [12.58, 16.11, 19.68]) sash(x, y, 1.21, y > 19 ? 2.08 : 2.37, 0.16);
   }
   for (const s of [-1, 1]) {
    if ((i === 0 && s > 0) || (i === 2 && s < 0)) continue;
    const x = mid + s * (mid - 0.23);
    k.box([x, 16, 0.17], [0.47, 10.5, 0.26], trim);
    if (!lite)
     k.fine(d => {
      for (let n = 1; n < 21; n++) d.add(flat, [x, 10.76 + n / 2, 0.31], shadow, 'solid', [0.47, 0.032, 1]);
     });
   }
   if (!lite)
    k.fine(d => {
     for (let n = 0; n < 14; n++)
      d.add(ledge, [((n + 0.5) * length) / 14, 21.24, 0.43], trim, 'solid', [0.25, 0.24, 0.32]);
    });
   if (i !== 1) return;
   k.add(new ShapeGeometry(triangle), [mid, 21.86, 0.28], stone);
   for (const s of [-1, 1]) k.bar([mid, 23.85, 0.3], [mid + s * 4.75, 21.84, 0.3], 0.16, trim, 6);
   if (!lite)
    k.fine(d => {
     d.post([mid, 22.61, 0.34], 0.35, 0.57, 1.07, trim, 7);
     for (const s of [-1, 1]) d.bar([mid + s * 0.47, 22.58, 0.38], [mid + s * 2.31, 22.19, 0.38], 0.11, trim, 5);
    });
  });

 // No. 6. The middle three bays stand 15 cm proud of the end bays.
 front(k, [236.57, -187.74], [252.85, -195.8], length => {
  const mid = length / 2;
  k.box([mid, 14.1, 0], [length, 16.2, 0.22], 0xdec194);
  k.box([mid, 14.1, 0.13], [10.54, 16.2, 0.23], stone);
  k.box([mid, 8.31, 0.08], [length, 4.62, 0.42], stone);
  for (const y of [10.69, 14.49, 21.74, 22.15]) k.box([mid, y, 0.14], [length, 0.22, 0.66], trim);
  // The survey includes the steep lower pitch in the wall mesh.
  k.box([mid, 24.24, 0.03], [length, 4.06, 0.33], 0x454850);
  for (const j of [-2, -1, 0, 1, 2]) {
   const end = Math.abs(j) === 2,
    x = mid + j * (end ? 3.57 : 3.15),
    z = end ? 0.15 : 0.28;
   if (end) k.box([x, 8.25, 0.31], [2.03, 3.99, 0.11], oak);
   else sash(x, 8.69, 1.44, 2.42, 0.33);
   sash(x, end ? 12.81 : 12.42, 1.44, end ? 2.1 : 2.98, z);
   sash(x, end ? 16.65 : 16.32, 1.39, end ? 2.27 : 2.91, z);
   sash(x, 20.05, 1.34, 2.04, z);
   k.box([x, 23.62, 0.21], [2.08, 2.86, 0.51], stone);
   k.add(crown, [x, 25, 0.49], trim);
   sash(x, 23.58, 1.26, 1.96, 0.48);
   if (!lite)
    k.fine(d => {
     d.box([x, 25, 0.38], [2.38, 0.15, 0.38], trim);
     if (end) {
      d.box([x, 10.23, 0.38], [2.38, 0.23, 0.34], trim);
      d.add(flat, [x, 9.69, 0.38], glass, 'solid', [1.67, 0.53, 1]);
      for (const s of [-1, 1]) {
       d.box([x + s * 1.04, 8.25, 0.36], [0.18, 3.94, 0.22], trim);
       d.add(flat, [x + s * 0.46, 8.09, 0.38], 0x945433, 'solid', [0.79, 2.31, 1]);
      }
     }
     for (const s of [-1, 1]) {
      d.box([x + s * 0.99, 21.37, 0.33], [0.32, 0.61, 0.47], trim);
      d.box([x + s * 0.98, 21.54, 0.41], [0.46, 0.17, 0.46], stone);
     }
     for (const y of end ? [15.88, 19.33] : [19.33]) {
      d.box([x, y, z + 0.12], [1.55, 0.05, 0.05], iron);
      for (let n = -4; n <= 4; n++) d.add(flat, [x + n * 0.18, y - 0.21, z + 0.12], iron, 'solid', [0.04, 0.46, 1]);
     }
    });
  }
  if (!lite)
   k.fine(d => {
    for (let n = 0; n < 8; n++) d.box([mid, 7.18 + 0.43 * n, 0.29], [length, 0.062, 0.04], shadow);
   });
  for (const [y, half] of [
   [10.69, 5.35],
   [14.49, 4.59]
  ]) {
   k.box([mid, y, 0.78], [2 * half, 0.27, 1.4], shadow);
   for (const dy of [0.26, 1.08]) k.box([mid, y + dy, 1.4], [2 * half, 0.06, 0.065], iron);
   for (const s of [-1, 1]) {
    k.box([mid + s * half, y + 1.08, 0.74], [0.065, 0.06, 1.39], iron);
    k.box([mid + s * half, y + 0.62, 1.39], [0.065, 0.98, 0.07], iron);
   }
   for (const j of [-1.5, -0.5, 0.5, 1.5]) {
    const x = mid + j * 3.03;
    k.bar([x, y - 1.17, 0.24], [x, y - 0.24, 1.18], 0.25, stone, 5);
    if (!lite)
     k.fine(d => {
      d.box([x, y - 0.37, 0.72], [0.61, 0.4, 1.12], trim);
      d.bar([x - 0.35, y - 0.51, 1.04], [x + 0.35, y - 0.51, 1.04], 0.27, stone, 9);
     });
   }
   if (!lite)
    k.fine(d => {
     for (let n = -24; n <= 24; n++) {
      const x = mid + (n * half) / 24;
      if (n % 6) d.add(flat, [x, y + 0.61, 1.41], iron, 'solid', [0.044, 0.96, 1]);
      else if (Math.abs(n) < 24) d.box([x, y + 0.62, 1.39], [0.055, 0.98, 0.07], iron);
     }
     for (const s of [-1, 1])
      for (let n = 0; n < 6; n++) d.box([mid + s * half, y + 0.6, 0.32 + n * 0.18], [0.045, 0.98, 0.045], iron);
    });
  }
 });
}

export const place: Place = {
 facade: true,
 draw: k => draw(k),
 light: withoutSides(k => draw(k)),
 far: k => draw(k, true)
};
