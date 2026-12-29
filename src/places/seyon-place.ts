import * as T from 'three';
import {type Kit, type Place, cream, stone, iron, glass, oak} from './shared/kit';
import {front, sash} from './shared/craft';
import {walk} from './shared/ground';
import {hallesPassEast} from './hallesPassFronts';
import {hallesBays} from '../roads/hallesPass';

// Endpoints of street-facing swissBUILDINGS3D wall charts, with eave heights.
// Shorter segments on long charts break the shopfronts into separate units.
// A sixth number picks the shops, a seventh is the width a passage takes of
// the ground floor at the first end.
const walls = [
 [18.75, -141.95, 19.67, -138.05, 19.9],
 [19.67, -138.05, 20.84, -133.05, 22.47],
 [20.84, -133.05, 21.81, -128.84, 19.95],
 [21.81, -128.84, 25.05, -115.19, 24.55],
 [25.05, -115.19, 27.9, -103, 22.84],
 [27.9, -103, 30.77, -91.08, 22.77],
 [31.35, -84.93, 33.13, -69.59, 21.34],
 [33.13, -69.59, 34.01, -61.26, 23.9],
 [34.01, -61.26, 34.45, -52.04, 22.55],
 [34.54, -51.97, 35.22, -46.27, 19.72],
 [35.52, -46.29, 36.31, -38.93, 19.88],
 [36.31, -38.93, 37.75, -20.74, 23.49, 11, hallesBays[1]],
 [37.75, -20.74, 38.78, -8.85, 19.08],
 [31.22, -140.21, 30.03, -146.16, 24.18],
 [35.39, -116.64, 30.66, -139.03, 24.06],
 [37.15, -107.86, 35.52, -116, 24.05],
 [38.67, -100.65, 37.15, -107.86, 23.98],
 [44.25, -73.69, 42.31, -83.19, 20.97],
 [48.25, -53.56, 45.65, -67.29, 20.45],
 [52.65, -29.34, 48.25, -53.56, 21.32],
 [54.74, -18.5, 52.65, -29.34, 20.98],
 [57.45, -2.39, 55.15, -16.24, 21.19]
];
const plaster = [0xe5c396, 0xd9b7a2, 0xefdcb9, 0xd8ceba, 0xd8a376, 0xe4d3b4, 0xe9d6bb];
const fabric = [0x304d46, 0x933c32, 0x344766, 0x815032, 0x416053, 0x873b43];
const brass = 0xd0a568;

// Reuse a curved canvas hem across the striped awnings. The plane is
// double sided, with fewer faces than a box for each stripe.
const hem = new T.Shape();
hem.moveTo(-0.5, 0);
hem.lineTo(0.5, 0);
hem.lineTo(0.5, -0.16);
hem.quadraticCurveTo(0, -0.34, -0.5, -0.16);
hem.closePath();
const valance = new T.ShapeGeometry(hem, 6);

function display(k: Kit, x: number, w: number, paint: number, shop: number) {
 const floor = 0.42;
 k.box([x, 1.77, 0.28], [w, 3.13, 0.27], paint);
 k.box([x, 1.92, 0.43], [w - 0.24, 2.44, 0.08], glass);
 k.box([x, 2.92, 0.54], [w - 0.27, 0.063, 0.16], brass, 'pane');
 k.box([x, floor, 0.48], [w, 0.29, 0.45], stone);
 k.box([x, 0.745, 0.56], [w - 0.25, 0.12, 0.29], cream);
 const n = Math.max(1, Math.floor((w - 0.38) / 0.65));
 for (let j = 0; j < n; j++) {
  const u = x + ((j - (n - 1) / 2) * (w - 0.32)) / n;
  if (shop % 3 === 0) {
   // Hanging garments on a rail.
   const c = fabric[(shop + j) % fabric.length];
   k.bar([u, 2.41, 0.57], [u, 2.21, 0.57], 0.017, brass);
   k.post([u, 1.77, 0.571], 0.268, 0.171, 0.91, c, 6);
   k.box([u, 2.09, 0.56], [0.51, 0.21, 0.11], c);
  } else if (shop % 3 === 1) {
   for (const h of [1.08, 1.68, 2.28]) {
    k.box([u, h, 0.594], [0.6, 0.061, 0.25], oak);
    for (const dx of [-0.16, 0, 0.16]) {
     const size = 0.19 + k.random() * 0.21;
     k.box(
      [u + dx, h + 0.034 + size / 2, 0.566],
      [0.135, size, 0.12],
      [brass, cream, 0xaa5742, 0x81989b][Math.floor(k.random() * 4)]
     );
    }
   }
  } else {
   k.box([u, 1.02, 0.576], [0.46, 0.45, 0.22], cream);
   k.add(new T.TorusGeometry(0.175, 0.029, 5, 14), [u, 1.41, 0.579], brass);
  }
 }
 for (const d of [-1, 1]) k.box([x + d * (w / 2 - 0.084), 1.76, 0.633], [0.103, 3.16, 0.16], paint);
 k.box([x, 2.49, 0.66], [w - 0.15, 0.061, 0.12], paint);
 // Brass glazing bars and a recessed timber kick panel.
 k.box([x, 0.405, 0.713], [w - 0.22, 0.18, 0.047], oak);
 k.box([x, 0.542, 0.732], [w - 0.19, 0.032, 0.052], brass);
 for (let i = 1; i < Math.ceil(w / 1.22); i++) {
  const u = x + w * (i / Math.ceil(w / 1.22) - 0.5);
  k.box([u, 2.71, 0.62], [0.036, 0.402, 0.06], brass);
 }
}
export {walls as seyonWalls};
export const seyonPots = [
 [37, -70],
 [43.3, -60],
 [37.8, -54],
 [46.1, -42],
 [40, -33],
 [49, -21],
 [31, -112],
 [26, -125]
];
// `cut` metres at the far end make way for a passage. The rest stays in place.
function shopfront(k: Kit, L: number, id: number, cut = 0) {
 const paint = fabric[id % fabric.length],
  door = 1.39,
  w = (L - door - 0.44) / 2,
  end = L - cut,
  sides = cut ? [-1] : [-1, 1];
 k.box([end / 2, 1.65, 0.165], [end, 3.85, 0.2], paint);
 for (const s of sides) display(k, L / 2 + (s * (door + w)) / 2, w, paint, id);
 k.box([L / 2, 1.54, 0.327], [door - 0.18, 2.88, 0.13], oak);
 k.box([L / 2, 1.65, 0.41], [door - 0.4, 2.14, 0.06], glass, 'pane');
 k.box([L / 2 + 0.39, 1.45, 0.498], [0.044, 0.51, 0.06], brass);
 k.box([end / 2, 3.48, 0.382], [end, 0.45, 0.47], paint);
 for (const x of [0.17, L - 0.17, (L - door) / 2, (L + door) / 2]) {
  if (x > end) continue;
  k.box([x, 1.66, 0.589], [0.172, 3.11, 0.207], paint);
  k.box([x, 1.66, 0.701], [0.034, 2.71, 0.023], brass);
  for (const y of [0.238, 3.105]) k.box([x, y, 0.6], [0.25, 0.142, 0.28], cream);
 }
 for (const s of sides) {
  const x = L / 2 + (s * (door + w)) / 2;
  k.box([x, 2.46, 0.642], [w - 0.26, 0.067, 0.09], 0xffde9b, 'lamp');
  k.box([x, 0.55, 0.61], [w - 0.14, 0.19, 0.33], paint);
 }
 for (const h of [3.22, 3.71]) k.box([end / 2, h, 0.56], [end, 0.063, 0.19], brass);
 if (id % 4 !== 2) {
  const count = Math.ceil(L / 0.45);
  for (let i = 0; i < count; i++) {
   const c = id % 3 !== 0 && i % 2 ? cream : paint,
    u = ((i + 0.5) * L) / count;
   if (u > end) break;
   k.add(new T.BoxGeometry(L / count, 0.067, 1.58).rotateX(0.293), [u, 3.01, 1.21], c);
   k.add(valance, [u, 2.787, 1.966], c, 'solid', [L / count, 1, 1]);
  }
  for (const u of [0.19, end - 0.19]) k.bar([u, 2.14, 0.66], [u, 2.76, 1.93], 0.038, iron);
 }
 // Projecting enamel sign with a simple gilded motif.
 const x = 0.58;
 k.box([x, 4.61, 0.98], [0.074, 0.087, 1.62], iron);
 k.bar([x, 4.12, 0.22], [x, 4.61, 1.15], 0.034, iron);
 k.post([x, 4.43, 1.33], 0.031, 0.031, 0.45, iron, 6);
 k.at([x, 3.95, 1.33], Math.PI / 2, () => {
  k.add(new T.CylinderGeometry(0.45, 0.45, 0.104, 28).rotateX(Math.PI / 2), [0, 0, 0], paint);
  for (const s of [-1, 1]) {
   k.add(new T.TorusGeometry(0.386, 0.023, 5, 24), [0, 0, 0.06 * s], brass);
   const z = 0.092 * s;
   if (id % 3 === 0) {
    // Tailor's shears.
    for (const d of [-1, 1]) {
     k.add(new T.TorusGeometry(0.071, 0.019, 6, 18), [d * 0.088, -0.151, z], cream);
     k.bar([d * 0.079, -0.102, z], [-d * 0.132, 0.218, z], 0.023, cream, 6);
    }
    k.add(new T.SphereGeometry(0.037, 8, 5), [0, 0.023, z], brass);
   } else if (id % 3 === 1) {
    for (const d of [-1, 1]) {
     k.add(new T.BoxGeometry(0.194, 0.305, 0.019).rotateZ(d * 0.132), [d * 0.116, 0, z], cream);
     for (const y of [-0.066, 0.01, 0.083])
      k.add(new T.BoxGeometry(0.127, 0.013, 0.008).rotateZ(d * 0.132), [d * 0.116, y, z + 0.017 * s], paint);
    }
   } else {
    k.add(new T.TorusGeometry(0.147, 0.034, 6, 22), [0, -0.052, z], cream);
    k.add(new T.CircleGeometry(0.092, 5), [0, 0.161, z], brass);
   }
  }
 });
}
export function shoppingStreet(
 k: Kit,
 fronts: number[][],
 custom?: (k: Kit, length: number, index: number) => boolean
) {
 for (const [i, [a, b, c, d, top, style = i, bay = 0]] of fronts.entries())
  front(k, [a, b], [c, d], L => {
   const y = k.height((a + c) / 2, (b + d) / 2) + 0.23;
   const paint = plaster[i % plaster.length];
   k.box([(L - bay) / 2, (top + y) / 2 - 0.35, 0.046], [L - bay, top - y + 0.7, 0.164], paint);
   if (bay) k.box([L - bay / 2, (y + 3.6 + top) / 2, 0.046], [bay, top - y - 3.6, 0.164], paint);
   for (const h of [y + 3.92, top - 0.37]) k.box([L / 2, h, 0.203], [L, 0.22, 0.39], stone);
   const bays = Math.max(1, Math.round(L / 3.06)),
    floors = Math.floor((top - y - 3.92) / 3.02);
   for (let f = 0; f < floors; f++) {
    const h = y + 3.92 + ((f + 0.5) * (top - y - 3.92)) / floors;
    for (let j = 0; j < bays; j++) {
     const u = (L * (j + 0.5)) / bays;
     sash(k, u, h, 0.164, 1.15, 1.89, i % 3 === 1 && L / bays > 2.75 ? fabric[i % 6] : 0);
     if (f === 0 && i % 2 === 0) {
      k.box([u, h - 0.96, 0.53], [1.82, 0.15, 0.94], stone);
      k.box([u, h - 0.021, 0.937], [1.69, 0.068, 0.071], iron);
      for (let v = -0.8; v < 0.85; v += 0.16) k.box([u + v, h - 0.49, 0.939], [0.03, 0.91, 0.044], iron);
     }
    }
   }
   if (custom) {
    let done = false;
    k.at([0, y, 0], 0, () => {
     done = custom(k, L, i);
    });
    if (done) return;
   }
   const shops = Math.max(1, Math.round(L / 7.85));
   for (let j = 0; j < shops; j++)
    k.at([(L * j) / shops, y, 0], 0, () => shopfront(k, L / shops, style + j, j === shops - 1 ? bay : 0));
  });
}
function cycleStand(k: Kit, x: number, z: number, yaw: number, paint: number) {
 k.at([x, k.height(x, z) + 0.225, z], yaw, () => {
  for (const u of [-0.38, 0.38]) k.post([u, 0.39, -0.13], 0.027, 0.027, 0.78, iron, 6);
  k.bar([-0.38, 0.78, -0.13], [0.38, 0.78, -0.13], 0.027, iron, 6);
  for (const u of [-0.54, 0.54]) {
   k.add(new T.TorusGeometry(0.321, 0.026, 5, 18), [u, 0.347, 0], 0x222526);
   for (let j = 0; j < 4; j++) {
    const a = (j * Math.PI) / 4,
     dx = 0.31 * Math.cos(a),
     dy = 0.31 * Math.sin(a);
    k.bar([u - dx, 0.347 - dy, 0], [u + dx, 0.347 + dy, 0], 0.006, 0xaaa99e, 3);
   }
  }
  for (const [a, b, c, d] of [
   [-0.54, 0.347, -0.04, 0.3],
   [-0.54, 0.347, -0.17, 0.79],
   [-0.04, 0.3, -0.19, 0.91],
   [-0.16, 0.76, 0.36, 0.79],
   [-0.04, 0.3, 0.36, 0.74],
   [0.54, 0.347, 0.31, 1.02]
  ])
   k.bar([a, b, 0], [c, d, 0], 0.024, paint, 5);
  k.box([-0.2, 0.91, 0], [0.245, 0.068, 0.135], oak);
  k.bar([0.31, 1.02, -0.245], [0.31, 1.02, 0.245], 0.022, iron);
 });
}

export const place: Place = {draw: seyon};
function seyon(k: Kit) {
 shoppingStreet(k, walls);
 hallesPassEast(k);
 // Keep the centre clear for pedestrians. Small fittings are local to this view.
 k.fine(local => {
  cycleStand(local, 36.9, -58, 1.72, 0x965341);
  cycleStand(local, 37.58, -58, 1.72, 0x386172);
  local.bench(43.48, k.height(43.48, -53.8) + 0.225, -53.8, -1.4);
  for (const [x, z] of [
   [38.6, -47],
   [45.2, -48],
   [34.3, -77],
   [40.3, -78]
  ]) {
   const y = k.height(x, z) + 0.225;
   local.post([x, y + 0.39, z], 0.088, 0.071, 0.78, iron, 8);
   local.post([x, y + 0.7, z], 0.078, 0.078, 0.054, cream, 8);
   local.post([x, y + 0.803, z], 0.082, 0.05, 0.055, iron, 8);
  }
 });
 for (const [i, [a, b, c, d, top]] of walls.entries())
  front(k, [a, b], [c, d], L => {
   const base = k.height((a + c) / 2, (b + d) / 2) + 0.23;
   const count = Math.max(1, Math.round(L / 3.06)),
    floors = Math.floor((top - base - 3.92) / 3.02);
   k.bar([L - 0.146, base, 0.294], [L - 0.146, top - 0.041, 0.294], 0.063, 0x655b4b);
   for (let y = base + 0.62; y < top - 0.45; y += 2.14) k.box([L - 0.146, y, 0.292], [0.167, 0.046, 0.178], iron);
   if (i % 2 || !floors) return;
   const y = base + 3.92 + (0.5 * (top - base - 3.92)) / floors;
   for (let j = 0; j < count; j++) {
    const x = (L * (j + 0.5)) / count;
    for (const d of [-1, 1]) {
     k.bar([x + d * 0.81, y - 0.895, 0.91], [x + d * 0.81, y - 1.49, 0.211], 0.057, iron, 6);
     k.box([x + d * 0.812, y - 0.03, 0.576], [0.069, 0.062, 0.751], iron);
     for (let m = 0; m < 2; m++)
      k.add(new T.TorusGeometry(0.151, 0.017, 5, 14), [x + d * (0.162 + 0.336 * m), y - 0.45, 0.974], iron);
    }
    if ((i + j) % 3 === 1) continue;
    k.box([x, y - 0.134, 1.045], [1.26, 0.196, 0.296], 0x9e593b);
    k.summer(b => {
     for (let n = 0; n < 9; n++) {
      const u = x + (n - 4) * 0.136;
      b.add(new T.IcosahedronGeometry(0.131), [u, y + 0.025, 1.06], n % 2 ? 0x3c6239 : 0x527337, 'leaves');
      b.add(
       new T.IcosahedronGeometry(0.079),
       [u, y + 0.125 + 0.047 * Math.cos(n * 2.2), 1.12],
       (i + j) % 4 ? 0xbd2942 : cream,
       'leaves'
      );
     }
    });
   }
  });
 for (const [a, b, c, d] of [
  [35.76, -40.3, 50.11, -42.5],
  [33.2, -67.3, 45.8, -69.6],
  [27, -106, 37.3, -108.6]
 ]) {
  const x = (a + c) / 2,
   z = (b + d) / 2,
   h = k.height(x, z) + 5.89;
  const path = new T.QuadraticBezierCurve3(
   new T.Vector3(a, h + 0.67, b),
   new T.Vector3(x, h - 0.67, z),
   new T.Vector3(c, h + 0.67, d)
  );
  k.add(new T.TubeGeometry(path, 16, 0.018, 5), [0, 0, 0], iron);
  k.post([x, h - 0.151, z], 0.039, 0.034, 0.302, iron);
  k.post([x, h - 0.386, z], 0.335, 0.094, 0.194, iron, 12);
  k.post([x, h - 0.526, z], 0.211, 0.278, 0.125, cream, 12, 'lamp');
 }
 // Taper the paving and both drainage channels through the same stations.
 // Upper centre and widths follow cross sections of the swissBUILDINGS3D
 // walls, interpolated across side streets. Channel offsets are estimates.
 const line = [
  [-53, -323, 3.5],
  [-30, -280, 3.5],
  [0, -205, 3],
  [22, -149, 3.31],
  [36, -88, 3.44],
  [41, -51, 4.14],
  [48, 0, 5.44]
 ];
 walk(
  k,
  line.map(([x, z]) => [x, z]),
  [14, 14, 12, 11.92, 12.9, 15.3, 16.91],
  0xb6ab99,
  0.223,
  'solid',
  2
 );
 for (const side of [-1, 1]) {
  // One backing strip leaves a 9 cm stone border on each side.
  const channel: [number, number][] = line.map(([x, z, u]) => [x + side * u, z]);
  walk(k, channel, 0.5, cream, 0.251, 'solid', 2);
  walk(k, channel, 0.32, 0x807a71, 0.262, 'solid', 2);
 }
 for (const [x, z] of seyonPots) {
  const y = k.height(x, z) + 0.25;
  k.post([x, y + 0.35, z], 0.31, 0.42, 0.71, 0x906249, 10);
  k.post([x, y + 0.93, z], 0.057, 0.039, 0.64, oak, 7);
  for (let j = 0; j < 7; j++) {
   const a = j * 2.4,
    r = 0.31 * Math.sin(j * 0.51);
   k.add(
    new T.IcosahedronGeometry(0.363, 1),
    [x + Math.cos(a) * r, y + 1.34 + j * 0.102, z + Math.sin(a) * r],
    j % 2 ? 0x466135 : 0x57723d,
    'leaves'
   );
  }
 }
 for (const [x, z] of [
  [35.5, -79],
  [43.2, -65],
  [38.3, -48],
  [48, -27],
  [30, -97],
  [33, -118]
 ])
  k.lamp(x, k.height(x, z) + 0.24, z, 4.58);
}
