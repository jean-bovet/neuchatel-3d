import * as T from 'three';
import {type Kit, type Place, type XY, cream, stone, iron, glass} from './shared/kit';
import {front} from './shared/craft';
import {walk} from './shared/ground';

const plaster = 0xeee7d7,
 limestone = 0xd4c6ac,
 slate = 0x37414f;

// Garden front of AFEF11. Keep the roof and offsets of the survey shell.
function balcony(k: Kit, x: number, y: number, w: number, z: number) {
 k.box([x, y, z - 0.42], [w, 0.23, 1.26], limestone);
 k.box([x, y + 1, z], [w, 0.12, 0.18], stone);
 const n = Math.ceil(w / 0.26);
 k.fine(d => {
  for (let i = 0; i <= n; i++) d.post([x - w / 2 + (i * w) / n, y + 0.53, z], 0.085, 0.055, 0.87, cream, 6);
  for (const s of [-1, 1]) {
   d.box([x + (s * w) / 2, y + 1, z - 0.44], [0.14, 0.12, 0.95], stone);
   d.bar([x + s * (w / 2 - 0.26), y - 0.87, z - 0.84], [x + s * (w / 2 - 0.26), y - 0.12, z], 0.16, stone, 6);
  }
 });
}

function villa(k: Kit) {
 front(k, [-615.08, -27.6], [-627.64, -22.68], L => {
  k.box([L / 2, 58, 0.06], [L, 13.3, 0.21], plaster);
  for (const y of [55.5, 59.64, 63.98, 64.45]) k.box([L / 2, y, 0.24], [L, 0.21, 0.56], limestone);
  // Two recessed bays beside the three-window pedimented projection.
  const mid = L - 3.68;
  k.box([mid, 59.7, 0.24], [7.26, 9.76, 0.34], cream);
  for (const dx of [-3.54, 3.54]) {
   k.box([mid + dx, 59.66, 0.49], [0.39, 9.48, 0.37], stone);
   k.bar([mid + dx, 64.19, 0.55], [mid, 65.87, 0.55], 0.15, stone, 6);
  }
  k.add(
   new T.ShapeGeometry(new T.Shape([new T.Vector2(-3.6, 0), new T.Vector2(3.6, 0), new T.Vector2(0, 1.67)])),
   [mid, 64.15, 0.47],
   limestone
  );
  for (const x of [1.6, 4.54, mid - 2, mid, mid + 2]) {
   const z = x < 6 ? 0.24 : 0.52;
   for (const y of [57.57, 61.77]) {
    k.box([x, y, z], [1.66, 3.29, 0.23], stone);
    k.box([x, y, z + 0.14], [1.36, 2.95, 0.1], glass, 'pane');
    k.box([x, y, z + 0.21], [0.07, 2.97, 0.08], cream);
    k.box([x, y + 0.84, z + 0.21], [1.37, 0.076, 0.08], cream);
   }
  }
  balcony(k, mid, 60.15, 6.64, 1.46);
  k.box([L / 2, 54.36, 1.73], [L, 2.67, 3.76], limestone);
  for (let i = 0; i < 6; i++)
   k.box([mid, 54.38 - i * 0.09, 3.76 + i * 0.38], [5.7, 2.65 - i * 0.18, 0.49], i % 2 ? limestone : stone);
  balcony(k, 3, 55.59, 6, 3.55);
  balcony(k, L - 0.44, 55.59, 0.86, 3.55);
 });
 for (const [a, b, c, d] of [
  [-618.68, -36.79, -615.08, -27.6],
  [-635.01, -21.53, -638.1, -29.46]
 ]) {
  front(k, [a, b], [c, d], L => {
   k.box([L / 2, 59, 0.09], [L, 11.37, 0.24], plaster);
   for (const y of [55.5, 59.64, 64.45]) k.box([L / 2, y, 0.24], [L, 0.2, 0.52], limestone);
   for (const y of [57.57, 61.77])
    for (const x of [L * 0.25, L * 0.75]) {
     k.box([x, y, 0.26], [1.66, 3.29, 0.23], stone);
     k.box([x, y, 0.4], [1.36, 2.95, 0.1], glass);
    }
  });
 }
 // The high corner pavilion has a single broad opening on each storey.
 for (const [a, b, wide] of [
  [[-626.54, -19.88], [-633.53, -17.14], true],
  [[-628.21, -24.12], [-626.54, -19.88], false],
  [[-633.53, -17.14], [-635.19, -21.39], false]
 ] as const) {
  front(k, [...a], [...b], L => {
   const x = L / 2,
    w = wide ? 3.3 : 1.77;
   k.box([x, 60.49, 0.05], [L, 15.26, 0.24], limestone);
   k.box([x, 63.67, 0.16], [L, 7.2, 0.18], 0xd7b37f);
   for (let i = 0; i < 12; i++) k.box([x, 54.76 + i * 0.44, 0.21], [L, 0.417, 0.22], limestone);
   for (const y of [54.96, 59.92, 66.92, 67.78, 68.05]) k.box([x, y, 0.29], [L + 0.32, 0.2, 0.75], cream);
   for (const [y, h] of [
    [55.36, 3.94],
    [60.87, 5.11]
   ]) {
    k.arch(x, y, 0.39, w, h);
    k.box([x, y + h / 2, 0.48], [0.098, h, 0.095], plaster);
    k.box([x, y + h - w / 2, 0.48], [w, 0.11, 0.1], plaster);
   }
   if (wide) {
    balcony(k, x, 55.28, 3.75, 0.94);
    balcony(k, x, 60.76, 4.26, 1.42);
    k.box([x, 69.21, -0.55], [2.14, 2.29, 1.57], stone);
    k.box([x, 69.12, 0.26], [1.39, 1.9, 0.1], glass);
    k.box([x, 69.12, 0.35], [0.08, 1.9, 0.11], cream);
    for (const s of [-1, 1]) {
     k.bar([x + s * 1.3, 70.32, 0.36], [x, 70.95, 0.36], 0.12, cream, 6);
     k.post([x + s * 1.51, 73.32, -3.39], 0.079, 0.026, 1.42, iron, 6);
     const stack = x + s * 2.92;
     k.box([stack, 69.71, -3.42], [0.76, 3.91, 0.8], stone);
     for (let j = 0; j < 5; j++) k.box([stack, 69.54 + j * 0.52, -3.42], [0.79, 0.21, 0.83], cream);
     k.box([stack, 71.83, -3.42], [0.98, 0.23, 1.03], limestone);
    }
   }
   k.fine(d => {
    for (let i = 0.27; i < L; i += 0.48) d.box([i, 67.43, 0.41], [0.19, 0.32, 0.49], stone);
    for (const u of [0.69, L - 0.69]) {
     d.box([u, 63.43, 0.34], [0.64, 6.63, 0.26], cream);
     d.box([u, 63.06, 0.48], [0.43, 4.59, 0.07], stone);
     d.box([u, 66.51, 0.42], [0.88, 0.32, 0.45], limestone);
    }
   });
  });
 }
}

// Faceted curtain wall between villa and hall. Each edge follows the measured octagons.
function institute(k: Kit) {
 const edges: XY[] = [
  [-615.13, -44.59],
  [-616.41, -47.98],
  [-614.86, -51.56],
  [-611.21, -52.96],
  [-607.72, -51.37],
  [-606.02, -47.71],
  [-607.68, -43.98],
  [-611.49, -42.52],
  [-615.13, -44.59]
 ];
 const south: XY[] = [
  [-611.98, -35.74],
  [-610.34, -32.11],
  [-606.8, -30.5],
  [-603.19, -31.95],
  [-601.63, -35.43],
  [-602.85, -38.98],
  [-606.51, -40.93],
  [-610.32, -39.47],
  [-611.98, -35.74]
 ];
 for (const ring of [edges, south])
  for (let i = 1; i < ring.length; i++) {
   const [a, b] = ring === south ? [ring[i], ring[i - 1]] : [ring[i - 1], ring[i]];
   front(k, a, b, L => {
    k.box([L / 2, 54.21, 0.06], [L + 0.08, 3.32, 0.22], slate);
    k.box([L / 2, 60.16, 0.08], [L + 0.09, 8.95, 0.24], 0x456172, 'glass');
    for (const y of [55.78, 58.61, 61.54, 64.61]) k.box([L / 2, y, 0.25], [L + 0.22, 0.18, 0.22], iron);
    for (const x of [0, L / 2]) k.box([x, 60.16, 0.25], [0.14, 9, 0.21], slate);
   });
  }
 front(k, [-611.56, -29.24], [-615.17, -27.83], L => {
  k.box([L / 2, 57.39, 0.13], [L, 6.25, 0.31], glass, 'glass');
  for (const x of [0, L / 2, L]) k.box([x, 57.39, 0.32], [0.14, 6.25, 0.19], iron);
  k.box([L / 2, 58.07, 1], [L + 0.22, 0.22, 2], slate);
 });
 front(k, [-610.34, -32.11], [-611.56, -29.24], L => {
  k.box([L / 2, 57.39, 0.12], [L, 6.25, 0.34], glass);
  k.box([L / 2, 58.07, 0.32], [L, 0.17, 0.15], iron);
 });
}

function exhibition(k: Kit) {
 const corners: XY[] = [
  [-600.44, -39.19],
  [-577.1, -48.26],
  [-583.02, -63.57],
  [-606.45, -54.52],
  [-600.44, -39.19]
 ];
 for (let i = 1; i < corners.length; i++)
  front(k, corners[i], corners[i - 1], L => {
   k.box([L / 2, 56.69, 0.05], [L + 0.17, 13.32, 0.22], 0xd6d5d1);
   k.box([L / 2, 63.38, 0.14], [L + 0.26, 0.13, 0.35], slate);
   if (i === 1) {
    for (let row = 0; row < 3; row++)
     for (let col = 0; col < 8; col++) k.box([5 + col * 1.86, 63.49, -1.65 - row * 1.77], [1.81, 0.16, 1.72], slate);
    for (const [x, y, w, h] of [
     [3.12, 60.39, 4.12, 2.57],
     [12.1, 57.19, 2.51, 3.59],
     [21.86, 60.32, 1.61, 3.46],
     [17.44, 54.16, 3.14, 3.04]
    ]) {
     k.box([x, y, 0.18], [w + 0.17, h + 0.17, 0.19], iron);
     k.box([x, y, 0.29], [w, h, 0.06], 0x627885, 'pane');
    }
   }
   // Leave the north mural blank beneath its projecting frame.
   if (i === 3) {
    k.box([L / 2, 63.22, 1.67], [L, 0.32, 3.45], plaster);
    for (const x of [0.15, L - 0.15]) k.box([x, 58.32, 1.67], [0.3, 10, 3.45], plaster);
   }
  });
}

function park(k: Kit) {
 // Widen only the forecourt. The mapped walk, steps, drive and mature
 // trees are already in the city layers.
 walk(
  k,
  [
   [-635, -15],
   [-628, -17.6],
   [-621, -19],
   [-614, -22],
   [-608, -26],
   [-601, -32],
   [-595, -37]
  ],
  [4, 5, 6, 8, 7, 6, 4],
  0xa39b8d,
  0.12,
  'solid',
  0.8
 );
 const outline = k.g.water.find(r => Math.hypot(r[0][0] + 629.44, r[0][1] - 14.34) < 0.1);
 if (outline) {
  // A horizontal basin with a deep skirt to meet the descending garden.
  const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)));
  const bank = new T.ExtrudeGeometry(shape, {depth: 1.65, bevelEnabled: false}).rotateX(-Math.PI / 2);
  k.add(bank, [0, 46.24, 0], 0x898679);
  k.add(new T.ShapeGeometry(shape).rotateX(-Math.PI / 2), [0, 47.92, 0], 0x356761, 'glass');
  for (let i = 1; i < outline.length; i++) {
   const [x, z] = outline[i - 1],
    [a, b] = outline[i];
   k.bar([x, 47.98, z], [a, 47.98, b], 0.15, limestone, 7);
  }
 }
 const bush = new T.SphereGeometry(1, 7, 5);
 for (const [x, z, r] of [
  [-631, 20, 1.45],
  [-629, 22, 1.2],
  [-626, 23, 1.1],
  [-623, 22.6, 0.95],
  [-620, 21.8, 0.89],
  [-628, -12, 1.03],
  [-626, -12, 1.31],
  [-624, -12, 1.15],
  [-622, -12, 0.91]
 ]) {
  for (const dx of [-0.56, 0.04, 0.6]) {
   const dz = z + k.random() - 0.5;
   k.add(bush, [x + dx, k.height(x + dx, dz) + 0.22, dz], k.random() > 0.5 ? 0x435835 : 0x526938, 'leaves', [
    r * 0.87,
    r * (0.36 + k.random() * 0.34),
    r * 0.75
   ]);
  }
 }
 // Open grille leaves beside the lodge, aligned with the drive.
 for (const s of [-1, 1]) {
  const x = -553 + s * 1.78,
   z = 10.2 - s * 1.78;
  k.at([x, k.height(x, z), z], Math.PI / 4, () => {
   k.box([0, 1.21, 0], [0.75, 3.65, 0.75], limestone);
   k.box([0, 2.95, 0], [0.96, 0.27, 0.96], cream);
   k.post([0, 3.28, 0], 0.33, 0.14, 0.44, stone, 8);
   k.box([s * 1.35, -0.08, 0], [2.09, 1.13, 0.48], limestone);
   k.box([s * 1.35, 1.58, 0], [2.09, 0.09, 0.09], iron);
   for (let j = 0; j < 12; j++) k.box([s * (0.44 + j * 0.17), 1.17, 0], [0.055, 1.42, 0.055], iron);
   for (const y of [0.52, 2.22]) k.box([0, y, -1.46], [0.09, 0.09, 2.3], iron);
   for (let j = 0; j < 13; j++) k.box([0, 1.46, -0.42 - j * 0.18], [0.055, 2.11, 0.055], iron);
  });
 }
}

export const place: Place = {draw: ethno};
function ethno(k: Kit) {
 villa(k);
 institute(k);
 exhibition(k);
 park(k);
}
