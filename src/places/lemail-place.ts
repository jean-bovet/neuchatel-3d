import {type Kit, type Place, glass} from './shared/kit';
import {mailGrounds, yaw} from './lemailGrounds';

const blue = 0x24548a,
 metal = 0x334451,
 concrete = 0xbabbb4,
 trim = 0xe0dfd4;
const north = Math.PI,
 east = north / 2,
 west = -east;

// F44E2F2E in a frame parallel to the long walls. Each row gives the
// midpoint, outward rotation, length, parapet level and number of bands.
const faces = [
 [-36, -26.8, north, 32.6, 71.7, 3],
 [-36.2, -23, north, 25, 75.9, 1],
 [-36.2, -19, north, 16.7, 79.5, 1],
 [-13.65, -22.6, north, 12, 70.6, 2],
 [-7.6, -12.8, east, 19.6, 70.6, 2],
 [-11.5, -6.4, east, 25.4, 74.5, 1],
 [-15.5, -6.35, east, 16.9, 78.6, 1],
 [-60.5, -2.3, west, 32.5, 68.4, 1],
 [-56.6, -0.35, west, 28.7, 72.7, 1],
 [-52.6, 1.5, west, 25, 76.5, 1],
 [-48.7, 1.7, west, 16.8, 81, 1],
 [-28, 18.1, 0, 24.4, 73.6, 2],
 [-28, 14, 0, 17, 77.4, 1],
 [-28, 10.2, 0, 8.9, 81.8, 1],
 [16, -6.65, north, 15.6, 71.2, 2],
 [8, -4.6, west, 4.2, 71.2, 2],
 [34, 1.5, north, 19.2, 71.2, 2],
 [16, 17.9, 0, 32.4, 73.9, 2],
 [40.6, 13.8, 0, 16.2, 71.2, 1],
 [72, -19, north, 32.6, 71.8, 3],
 [71.9, -15.1, north, 25.1, 75.7, 1],
 [72, -11.3, north, 16.8, 79.8, 1],
 [43.5, -6.8, west, 15.8, 71, 2],
 [47.2, 1.4, west, 24.8, 74.9, 1],
 [51.3, 1.4, west, 16.8, 78.8, 1],
 [64, 26.1, 0, 24.5, 74.1, 2],
 [64, 22.4, 0, 17, 78, 1],
 [64, 18.1, 0, 8.7, 81.8, 1],
 [96.6, 5.55, east, 32.7, 68.7, 1],
 [92.6, 7.5, east, 28.8, 73, 1],
 [88.5, 9.5, east, 24.9, 76.9, 1],
 [84.6, 9.5, east, 17.1, 80.7, 1]
];

function ribbon(k: Kit, width: number, far: boolean) {
 k.box([0, -0.53, 0.04], [width, 1.06, 0.31], blue);
 k.box([0, -2.27, 0.04], [width, 2.42, 0.2], far ? 0x384958 : glass);
 if (far) return;
 k.box([0, -0.06, 0.21], [width + 0.1, 0.12, 0.13], trim);
 k.box([0, -1.14, 0.19], [width, 0.16, 0.23], metal);
 k.box([0, -3.54, 0.09], [width, 0.21, 0.36], concrete);
 const n = Math.round(width / 1.48);
 for (let i = 0; i <= n; i++)
  k.box([(i / n - 0.5) * (width - 0.12), -2.33, 0.18], [i % 3 ? 0.075 : 0.16, 2.3, 0.14], i % 3 ? metal : trim);
}

function entrance(k: Kit) {
 // Looking south from the north court. Broad steps meet the rising bank.
 k.at([0, 63.72, -2.48], north, () => {
  k.box([0, 1.65, 0.06], [15.2, 3.3, 0.24], metal);
  for (let i = -5; i <= 5; i++) {
   const door = Math.abs(i) < 2,
    x = i * 1.32;
   k.box([x, 1.38, 0.21], [1.24, 2.7, 0.1], door ? glass : 0x405967);
   k.box([x, 2.97, 0.23], [1.24, 0.38, 0.1], glass);
   k.box([x, 0.85, 0.28], [1.25, 0.08, 0.06], door ? 0xf3c95f : trim);
   if (door) {
    k.box([x, 0.14, 0.28], [1.24, 0.27, 0.07], blue);
    k.bar([x + 0.48, 0.95, 0.37], [x + 0.48, 1.43, 0.37], 0.035, trim);
   }
  }
  for (let i = 0; i < 5; i++)
   k.box([0, -0.55 - i * 0.15, 1.1 + i * 0.42], [8.4, 1.1, 2.3 + i * 0.84], i % 2 ? concrete : 0xc7c7be);
  for (const x of [-3.8, 3.8]) {
   k.box([x, 1.43, 2], [0.18, 2.9, 0.2], metal);
   for (const z of [2.4, 3.7]) {
    const top = 0.98 - (z - 1.95) * 0.215;
    k.post([x, top - 0.56, z], 0.04, 0.04, 1.12, metal);
   }
   k.bar([x, 0.98, 1.95], [x, 0.55, 3.95], 0.05, metal);
  }
  k.box([0, 2.92, 1.4], [8.6, 0.18, 2.9], trim);
  k.box([0, 3.16, 2.8], [8.6, 0.48, 0.18], blue);
  // Raised lettering on the canopy, drawn on a 2 by 3 grid.
  const L = [0, 3, 0, 0, 2, 0];
  for (const [offset, ...points] of [
   [-11, ...L],
   [-7, 2, 3, 0, 3, 0, 0, 2, 0],
   [-7, 0, 1.5, 1.5, 1.5],
   [-1, 0, 0, 0, 3, 1, 1.4, 2, 3, 2, 0],
   [3, 0, 0, 1, 3, 2, 0],
   [3, 0.4, 1, 1.6, 1],
   [7, 0, 0, 0, 3],
   [9, ...L]
  ])
   for (let i = 2; i < points.length; i += 2)
    k.bar(
     [(offset + points[i - 2]) * 0.1, 3 + points[i - 1] * 0.1, 2.91],
     [(offset + points[i]) * 0.1, 3 + points[i + 1] * 0.1, 2.91],
     0.023,
     0xffffff
    );
  for (const x of [-2, 0, 2]) k.box([x, 2.82, 1.5], [1.45, 0.035, 0.18], 0xffefcb, 'lamp');
 });
 k.at([0, 70.9, -2.48], north, () => ribbon(k, 15.2, false));
}

export const place: Place = {draw: k => lemail(k), far: k => lemail(k, true)};
function lemail(k: Kit, far = false) {
 k.at([1742, 0, -1180], yaw, () => {
  for (const [x, z, angle, width, top, count] of faces)
   for (let i = 0; i < count; i++) k.at([x, top - i * 3.75, z], angle, () => ribbon(k, width, far));
  // The survey records only the top of the south covered walk.
  k.box([26, 70.46, 19.85], [51.6, 0.27, 4], concrete);
  k.box([26, 70.43, 21.86], [51.6, 0.32, 0.12], blue);
  for (let x = 2; x <= 50; x += 6) k.box([x, 67.72, 21], [0.28, 5.35, 0.28], metal);
  if (!far) entrance(k);
 });
 if (!far) mailGrounds(k);
}
