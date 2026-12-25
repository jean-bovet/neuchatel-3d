import * as T from 'three';
import {type Kit, type Place, iron, stone, cream, glass} from './shared/kit';
import {front, sash} from './shared/craft';
import {concert} from './concert';
import {banner} from './shared/flags';

export const place: Place = {draw: ville, limestone: true, live: true};
function ville(k: Kit) {
 concert(k);
 const limestone = 0xd0c5af,
  ochre = 0xd1ac74;
 function elevation(L: number, east: boolean, gable: boolean) {
  const bays = gable ? 7 : 5,
   spacing = (L - 2.2) / bays;
  k.box([L / 2, 10.04, 0.053], [L, 6.48, 0.27], limestone);
  k.box([L / 2, 19, 0.061], [L, 11.67, 0.28], ochre);
  if (east) k.box([L / 2, 18.41, 0.22], [L - 1.27, 9.41, 0.079], 0xb28d58);
  for (let j = 0; j < 11; j++) k.box([L / 2, 7.79 + 0.47 * j, 0.204], [L, 0.04, 0.056], 0xa19683);
  for (let j = 0; j < 19; j++) k.box([L / 2, 13.64 + 0.546 * j, 0.208], [L, 0.031, 0.041], 0xb49367);
  for (const h of [8.2, 12.99, 13.4, 23.27, 24.71])
   k.box([L / 2, h, 0.37], [L + 0.13, 0.27, 0.85], h < 14 ? limestone : stone);
  for (let i = 0; i < bays; i++) {
   const x = 1.1 + spacing * (i + 0.5);
   if (east) {
    const radius = i % 2 ? 1.29 : 1.52;
    for (let j = 0; j <= 12; j++) {
     const a = (j * Math.PI) / 12;
     k.add(
      new T.BoxGeometry(j === 6 ? 0.68 : 0.41, 0.29, 0.26).rotateZ(a),
      [x + radius * Math.cos(a), 11.2 + radius * Math.sin(a), 0.358],
      j % 2 ? limestone : 0xe1d9c9
     );
    }
    for (const s of [-1, 1])
     for (let j = 0; j < 6; j++) k.box([x + s * radius, 8.53 + j * 0.46, 0.29], [0.41, 0.425, 0.28], limestone);
   }
   if (i % 2 === 1) {
    k.arch(x, 8.21, 0.26, 2.1, 4.2, false, 0x302923);
    for (let j = 0; j < 9; j++) k.box([x + (j - 4) * 0.21, 9.84, 0.42], [0.044, 3.22, 0.045], iron);
   } else {
    k.box([x, 9.5, 0.32], [1.65, 2.54, 0.16], glass);
    k.add(new T.CircleGeometry(0.462, 24), [x, 11.8, 0.38], glass);
    k.add(new T.TorusGeometry(0.51, 0.083, 7, 24), [x, 11.8, 0.4], cream);
    k.add(new T.TorusGeometry(1.38, 0.155, 7, 28, Math.PI), [x, 11.16, 0.38], cream);
    for (let j = 0; j < 7; j++) k.box([x + (j - 3) * 0.224, 9.5, 0.43], [0.051, 2.56, 0.06], iron);
   }
   sash(k, x, 16.27, 0.22, 1.53, 3.84);
   sash(k, x, 21.15, 0.22, 1.41, 1.96);
   if (east) {
    for (let j = -6; j <= 6; j++) k.box([x + j * 0.245, 14.04, 1.49], [0.042, 1.19, 0.061], iron);
    k.box([x, 14.62, 1.49], [spacing, 0.067, 0.085], iron);
   }
  }
  for (let i = 0; i <= bays; i++) {
   const x = 1.1 + spacing * i;
   if (east) {
    k.post([x, 18.96, 1.04], 0.54, 0.468, 8.86, ochre, 20);
    for (let j = 0; j < 10; j++)
     k.post([x, 14.78 + j * 0.87, 1.04], 0.55 - j * 0.007, 0.55 - j * 0.007, 0.025, 0xad8d5e, 20);
    k.box([x, 13.89, 0.93], [1.3, 1.35, 1.52], stone);
    k.post([x, 23, 1.04], 0.57, 0.67, 0.4, stone);
    k.fine(d => {
     for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6;
      d.add(
       new T.SphereGeometry(0.127, 6, 5).scale(1, 2.22, 1),
       [x + 0.51 * Math.sin(a), 22.85, 1.04 + 0.51 * Math.cos(a)],
       cream
      );
     }
     for (const s of [-1, 1]) d.add(new T.TorusGeometry(0.178, 0.057, 6, 14), [x + s * 0.51, 23.07, 1.61], cream);
     for (const h of [14.64, 22.42]) d.post([x, h, 1.04], 0.61, 0.61, 0.155, cream, 18);
    });
   } else k.box([x, 18.48, 0.31], [0.8, 9.87, 0.35], stone);
   k.box([x, 23.36, east ? 0.95 : 0.33], [1.35, 0.36, east ? 1.56 : 0.64], cream);
  }
  if (gable) {
   const m = L / 2,
    tri = new T.Shape();
   tri.moveTo(0, 0);
   tri.lineTo(m, 4.64);
   tri.lineTo(L, 0);
   tri.closePath();
   k.add(new T.ExtrudeGeometry(tri, {depth: 1.5, bevelEnabled: false}), [0, 24.74, 0.17], stone);
   for (const s of [-1, 1]) k.bar([m + s * m, 24.77, 1.77], [m, 29.48, 1.77], 0.26, cream);
   for (let u = 0.41; u < L; u += 0.47) k.box([u, 24.39, 1.17], [0.26, 0.37, 0.84], cream);
   k.box([m, 24.78, 0.89], [L + 0.75, 0.34, 2.11], stone);
   // Shallow paired allegories with drapery, a wreath and a fluted frieze.
   k.add(new T.CircleGeometry(1.18, 32), [m, 26.61, 1.714], 0xb29362);
   k.add(new T.TorusGeometry(1.05, 0.12, 8, 32), [m, 26.61, 1.87], cream);
   const shield = new T.Shape();
   shield.moveTo(-0.59, 0.59);
   shield.lineTo(0.59, 0.59);
   shield.quadraticCurveTo(0.65, -0.51, 0, -0.81);
   shield.quadraticCurveTo(-0.65, -0.51, -0.59, 0.59);
   k.add(new T.ExtrudeGeometry(shield, {depth: 0.148, bevelEnabled: false}), [m, 26.61, 1.84], stone);
   for (const dx of [-0.23, 0, 0.23]) k.box([m + dx, 26.61, 2.02], [0.138, 1.06, 0.12], cream);
   for (let i = -2; i <= 2; i++) k.post([m + i * 0.24, 27.99, 1.92], 0.139, 0.044, 0.39, cream, 6);
   k.box([m, 27.81, 1.92], [1.27, 0.19, 0.29], cream);
   for (let j = 0; j < 24; j++) {
    const a = (j * Math.PI) / 12;
    k.add(
     new T.SphereGeometry(0.157, 7, 5).scale(1, 1.51, 0.64).rotateZ(a + 0.35),
     [m + 1.1 * Math.cos(a), 26.61 + 1.1 * Math.sin(a), 1.99],
     cream
    );
   }
   for (const s of [-1, 1]) {
    const relief = (x: number, y: number, w: number, h: number, r: number, z = 1.87) => {
     k.add(new T.SphereGeometry(1, 12, 8).scale(w, h, 0.24).rotateZ(s * r), [m + s * x, y, z], cream);
    };
    relief(2.52, 27.16, 0.295, 0.367, 0.24);
    relief(2.635, 27.42, 0.344, 0.217, 0.18);
    relief(2.687, 26.859, 0.168, 0.252, 0.46);
    relief(2.242, 27.13, 0.091, 0.072, -0.49, 1.965);
    for (let j = 0; j < 7; j++) relief(2.697 + 0.17 * Math.sin(j * 0.78), 27.44 - j * 0.069, 0.126, 0.101, 0.44, 2.049);
    relief(2.95, 26.32, 0.512, 0.871, 0.582);
    relief(2.244, 26.502, 0.656, 0.166, -0.081);
    relief(1.701, 26.79, 0.184, 0.435, -0.44);
    relief(3.591, 26.41, 0.182, 0.56, 0.764);
    relief(4.21, 26.142, 0.573, 0.165, -0.118);
    relief(3.885, 25.753, 1.184, 0.411, 0.113);
    relief(5.624, 25.77, 0.918, 0.263, -0.191);
    relief(6.569, 25.58, 0.307, 0.166, 0.252);
    for (let j = 0; j < 9; j++)
     relief(3.04 + j * 0.214, 25.76 + 0.128 * Math.cos(j * 0.71), 0.127, 0.445 - j * 0.019, 0.691 - j * 0.067, 2.036);
    for (let j = 0; j < 7; j++) {
     relief(6.935 + j * 0.376, 25.51, 0.111, 0.413 - j * 0.037, -0.929);
     relief(6.935 + j * 0.376, 25.41, 0.099, 0.351 - j * 0.037, 0.939);
    }
    relief(8.528, 25.47, 1.899, 0.049, -0.067);
    const x = m + s * 1.624;
    k.add(new T.TorusGeometry(0.279, 0.049, 6, 17, Math.PI).rotateZ(Math.PI), [x, 26.135, 2.126], cream);
    for (let j = -2; j <= 2; j++) k.box([x + j * 0.139, 26.317, 2.129], [j % 2 ? 0.021 : 0.031, 0.713, 0.055], cream);
    k.box([x, 26.688, 2.129], [0.717, 0.068, 0.083], cream);
   }
   for (let j = 0; j <= 14; j++) {
    const x = 1.1 + (spacing * j) / 2;
    k.box([x, 23.946, 0.667], [0.62, 0.76, 1.14], stone);
    for (const dx of [-0.202, 0, 0.202]) k.box([x + dx, 23.94, 1.254], [0.093, 0.652, 0.116], cream);
   }
  }
  if (east) {
   for (let i = 0; i < 5; i++) k.box([L / 2, 7.46 + i * 0.163, 2.24 - i * 0.37], [L + 0.38, 0.29, 1.02], limestone);
   for (const x of [1.1 + spacing * 3, 1.1 + spacing * 4]) {
    k.bar([x, 14.67, 0.27], [x, 14.67, 1.49], 0.071, iron);
    k.bar([x, 14.67, 1.49], [x, 17.77, 3.86], 0.046, iron);
    k.add(new T.SphereGeometry(0.094, 10, 8), [x, 17.77, 3.86], 0xc29b4e);
    k.bar([x, 17.66, 3.81], [x, 16.43, 3.81], 0.018, 0xd2b277);
    k.bar([x, 16.43, 3.81], [x, 15.91, 2.44], 0.011, 0xc8b697);
    k.attach(banner(1.23, 1.16), [x, 17.04, 3.81]);
   }
  }
 }
 front(k, [172.9, -162.1], [181.3, -137], L => elevation(L, true, true));
 front(k, [159.3, -129.5], [150.8, -155], L => elevation(L, false, true));
 front(k, [181.3, -132.2], [162.4, -126], L => elevation(L, false, false));
 front(k, [151.2, -159.7], [170.1, -166], L => elevation(L, false, false));
 // Short returns on either side of the columned front.
 for (const [a, b, c, d] of [
  [181.3, -137, 181.3, -132.2],
  [170.1, -166, 171.5, -161.7]
 ]) {
  front(k, [a, b], [c, d], L => {
   k.box([L / 2, 10.1, 0.12], [L, 6.15, 0.38], limestone);
   k.box([L / 2, 18.98, 0.12], [L, 11.59, 0.38], ochre);
   for (const h of [8.2, 13.36, 23.26, 24.77]) k.box([L / 2, h, 0.34], [L + 0.08, 0.34, 0.62], cream);
   for (let i = 0; i < 11; i++) k.box([L / 2, 7.84 + i * 0.47, 0.332], [L, 0.034, 0.044], 0xa19683);
   for (const h of [10.34, 16.49, 21.32]) sash(k, L / 2, h, 0.31, 1.37, h === 16.49 ? 3.37 : 1.85);
  });
 }
}
