import {type Kit, type Place, stone, cream, iron, type XY} from './shared/kit';
import {BoxGeometry, CircleGeometry, IcosahedronGeometry, RingGeometry} from 'three';
import {southGarden} from './southGarden';

export const place: Place = {draw: cloister, live: true};
function cloister(k: Kit) {
 southGarden(k);
 // Inner roof edge of the measured cloister. Columns stand in front of
 // the solid survey walls, with a dark backing to suggest gallery depth.
 const corners: XY[] = [
  [-191.3, -191.99],
  [-176.6, -200.1],
  [-168.92, -184.65],
  [-182.7, -177.03]
 ];
 corners.forEach(([x, z], side) => {
  const [u, v] = corners[(side + 1) % 4],
   span = Math.hypot(u - x, v - z),
   count = 4;
  const step = span / count;
  k.at([x, 44.1, z], Math.atan2(z - v, u - x), () => {
   k.box([span / 2, 0.19, 0.44], [span, 0.5, 1], stone);
   k.box([span / 2, 0.48, 0.44], [span, 0.13, 1.09], cream);
   for (let i = 0; i < count; i++) {
    const cx = (i + 0.5) * step;
    // Three lancets beneath a plain circular opening.
    k.box([cx, 2.49, 0.32], [step, 4.66, 0.42], 0xe0cda1);
    k.arch(cx, 0.54, 0.565, step - 0.21, 3.97, true, stone);
    k.arch(cx, 0.54, 0.591, step - 0.46, 3.81, true, 0xd3b77e);
    const pitch = (step - 0.45) / 3;
    for (const j of [-1, 0, 1]) k.arch(cx + j * pitch, 0.54, 0.693, pitch - 0.088, 2.52, true, 0x28251d);
    for (const j of [-0.5, 0.5]) {
     const X = cx + j * pitch;
     k.post([X, 1.36, 0.802], 0.094, 0.087, 1.72, cream);
     for (const h of [0.62, 2.13, 2.23]) k.post([X, h, 0.802], 0.147, 0.159, 0.093, stone, 10);
     k.post([X, 2.32, 0.802], 0.13, 0.222, 0.145, cream, 8);
    }
    k.add(new CircleGeometry(0.41, 28), [cx, 3.535, 0.703], 0x211d15);
    k.add(new RingGeometry(0.39, 0.497, 28), [cx, 3.535, 0.716], 0x997941);
    k.add(new RingGeometry(0.47, 0.528, 28), [cx, 3.535, 0.754], cream);
    k.box([i * step, 1.414, 0.82], [0.43, 2.92, 1.182], stone);
    k.add(new BoxGeometry(0.536, 0.16, 1.4).rotateX(0.58), [i * step, 2.938, 0.914], cream);
    for (let j = 0; j < 9; j++) {
     const a = i * step + 0.24 + (j * (step - 0.48)) / 8;
     for (let m = 0; m < 4; m++) {
      const r = 0.17 + 0.063 * Math.sin(5 * a + m);
      k.add(
       new IcosahedronGeometry(r, 0).scale(1.32, 1.46, 1.23),
       [a + 0.19 * Math.cos(2 * m), 0.21 + 0.1 * m + 0.068 * Math.cos(a * 3), 1.49 + 0.21 * Math.sin(2 * m)],
       [0x36542c, 0x5b7038, 0x667e3a, 0x466236][(m + j) % 4],
       'leaves'
      );
     }
     for (let d = 0; d < 3; d++) {
      const h = 0.61 + 0.24 * Math.sin(j * 8 + d * 1.24) + d * 0.15;
      k.bar([a, 0.27, 1.46], [a + 0.124 * (d - 1), h, 1.59], 0.012, 0x435c31, 4);
      k.add(new IcosahedronGeometry(0.064), [a + 0.124 * (d - 1), h, 1.59], j % 4 ? 0xf6eedc : 0xb65173, 'leaves');
     }
    }
   }
   k.box([span / 2, 4.85, 0.32], [span, 0.28, 0.76], stone);
   k.box([span / 2, 5.05, 0.37], [span, 0.117, 0.83], iron);
  });
 });
 // Mapped central garden circle and paths.
 const y = k.height(-180.3, -190.3);
 k.post([-180.3, y + 0.17, -190.3], 0.77, 0.73, 0.4, stone, 12);
 k.post([-180.3, y + 0.44, -190.3], 0.76, 0.87, 0.18, cream, 12);
 k.post([-180.3, y + 0.55, -190.3], 0.68, 0.68, 0.065, 0x335659, 24);
 for (const [x, z] of [
  [-215, -167],
  [-201, -172],
  [-188, -146],
  [-171, -154]
 ])
  k.bench(x, k.height(x, z), z, -0.49);
 // Courtyard stone benches either side of the open approach.
 for (const x of [-114, -119]) k.bench(x, k.height(x, -201), -201, -1.96);
 // Local x follows the north wing, local z points into the courtyard.
 k.at([-139.6, 43, -211.9], 0.4364, () => {
  const timber = 0x503420;
  // Tile dormers project from the pitched roof behind the eave.
  for (const x of [2.45, 7.75, 15.37, 19.05]) {
   k.box([x, 12.37, -1.53], [2.73, 1.54, 1.42], timber);
   for (const dx of [-0.85, 0, 0.85]) {
    k.box([x + dx, 12.46, -0.8], [0.68, 0.88, 0.11], 0x283036, 'pane');
    k.box([x + dx, 12.49, -0.73], [0.69, 0.048, 0.06], timber);
    k.box([x + dx, 12.49, -0.73], [0.044, 0.91, 0.06], timber);
   }
   k.add(new BoxGeometry(3.04, 0.18, 2.33).rotateX(0.24), [x, 13.33, -1.65], 0x583829);
  }
  // Lean-to roof and timber supports.
  for (const x of [0.54, 3.16, 5.78, 8.4]) {
   k.box([x, 1.55, 1.93], [0.155, 3.24, 0.155], timber);
   k.box([x, 0.19, 1.93], [0.31, 0.46, 0.31], stone);
   k.bar([x, 2.25, 1.93], [x, 3.41, 0.86], 0.076, timber);
  }
  k.box([4.46, 3.06, 1.93], [8.62, 0.18, 0.21], timber);
  for (let i = 0; i < 10; i++) {
   k.add(
    new BoxGeometry(8.92, 0.108, 0.277).rotateX(0.31),
    [4.46, 3.87 - i * 0.075, i * 0.232 + 0.09],
    i % 2 ? 0x894d34 : 0x77402c
   );
  }
  for (const x of [2.03, 6.64]) {
   k.box([x, 1.31, 0.086], [1.98, 2.72, 0.18], stone);
   k.box([x, 1.26, 0.187], [1.6, 2.54, 0.072], timber);
   k.box([x, 1.26, 0.242], [0.04, 2.54, 0.04], iron);
  }
  // Narrow stair turret at the break between the two surveyed wall runs.
  k.at([12.43, 0, 0.68], 0, () => {
   k.post([0, 7.59, 0], 1.3, 1.3, 15.62, 0x897658, 8);
   for (const y of [0.32, 15.19, 15.42]) k.post([0, y, 0], 1.39, 1.39, 0.16, stone, 8);
   for (let j = -3; j < 3; j++)
    k.at([0, 0, 0], ((j + 0.5) * Math.PI) / 4, () => {
     for (let row = 0; row < 50; row++) {
      const split = 0.48 + 0.19 * Math.sin(row * 53 + j * 19);
      for (const [left, right] of [
       [-0.5, split - 0.5],
       [split - 0.5, 0.5]
      ]) {
       const palette = [0xb49f78, 0xab946c, 0xae9b77, 0xb7a282, 0xa49273];
       k.box(
        [(left + right) / 2, 0.155 + row * 0.307, 1.197],
        [right - left - 0.009, 0.295, 0.029],
        palette[Math.abs(row * 7 + Math.round(left * 17) + j) % palette.length]
       );
      }
     }
     if (j === -3 || j === 2) return;
     for (const y of [1.86, 4.56, 7.26, 9.96, 12.66, 14.56]) {
      k.box([0, y, 1.22], [0.49, 1.09, 0.07], stone);
      k.box([0, y, 1.27], [0.333, 0.93, 0.04], 0x252324);
      k.box([0, y, 1.31], [0.34, 0.042, 0.035], iron);
      k.box([0, y - 0.525, 1.261], [0.55, 0.084, 0.153], stone);
     }
    });
   for (let j = 0; j < 18; j++) {
    const r = 1.58 * (1 - j / 18);
    k.post([0, 15.58 + j * 0.186, 0], r, r - 0.088, 0.204, j % 2 ? 0x6e4130 : 0x764638, 8);
   }
   k.post([0, 19.22, 0], 0.041, 0.027, 0.89, iron);
   k.add(new IcosahedronGeometry(0.133, 1), [0, 18.99, 0], iron);
  });
 });
}
