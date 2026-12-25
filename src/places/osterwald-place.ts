import * as T from 'three';
import {type Kit, type Place, cream, iron} from './shared/kit';
import {front} from './shared/craft';
import type {Geography} from '../data/geography';

// The DEM blends the shore into the lake. Recover the walkable bench on dry cells
// without changing the water mask or the surveyed heights farther inland.
// The esplanade's place calls levelQuay: the two overlap, and the quay goes first.
export const place: Place = {draw: osterwald};
export function levelQuay(g: Geography) {
 g.surfaceAreaIds?.add(39750461);
 const t = g.coreTerrain;
 if (!t) return;
 for (let i = 0; i < t.heights.length; i++) {
  const x = t.minX + ((i % t.columns) * t.width) / (t.columns - 1) - 116;
  const z = t.minZ + (Math.floor(i / t.columns) * t.depth) / (t.rows - 1) - 194;
  const u = x * 0.83945 - z * 0.54346,
   v = x * 0.54346 + z * 0.83945;
  if (u < 0 || u > 206 || v < -22 || v > -4 || t.waterMask?.[i]) continue;
  t.heights[i] = T.MathUtils.lerp(t.heights[i], 433.83, Math.min(1, (22 + v) / 5, u / 7, (206 - u) / 7));
 }
}
function osterwald(k: Kit) {
 // Local metres from the west end. SWISSIMAGE shows a long landing
 // and a shorter one near the beach. Keep both clear through the coping.
 const access = [104, 204];
 front(k.pavement, [289, 82], [116, 194], L => {
  // Stop short of the oblique cut into the Utopie pier.
  k.pavement.box([L / 2, 4.66, -13.75], [L, 0.69, 9.7], 0xaaa497);
  k.pavement.box([L / 2 + 0.95, 4.66, -6.45], [L - 1.9, 0.69, 4.9], 0xaaa497);
 });
 front(k, [289, 82], [116, 194], L => {
  k.box([L / 2 + 0.55, 2.17, -4.39], [L - 1.1, 5.41, 1.06], 0x88857b);
  k.box([L / 2 + 0.95, 4.94, -5.48], [L - 1.9, 0.14, 2.92], 0x908d83);
  k.box([L / 2, 4.94, -14.94], [L, 0.14, 2.86], 0x898780);
  for (const v of [-7, -13.46, -16.42]) k.box([L / 2 + 0.95, 4.97, v], [L - 1.9, 0.086, 0.12], 0xc5bfae);
  let start = 1.1;
  for (const end of [...access.map(x => x - 1.14), L]) {
   const count = Math.ceil((end - start) / 1.56),
    w = (end - start) / count;
   for (let i = 0; i < count; i++)
    k.box([start + (i + 0.5) * w, 4.92, -4], [w - 0.018, 0.31, 1.03], i % 3 ? 0xbeb8a9 : cream);
   start = end + 2.28;
  }
  // Stagger the riprap and vary each facet without separating shared corners.
  let seed = 621;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const tones = [0x918878, 0x8a8073, 0xa89f8f, 0x777774, 0x736f69];
  for (let row = 0; row < 6; row++) {
   for (let u = rand(); u < L; u += 0.92 + rand() * 0.67) {
    if (access.some(x => Math.abs(u - x) < 2.37)) continue;
    const v = row * 0.79 + rand() * 0.55 - 0.24,
     r = 0.64 + rand() * 0.51;
    const rock = new T.DodecahedronGeometry(r),
     p = rock.attributes.position;
    for (let j = 0; j < p.count; j++) {
     const scale = 0.92 + 0.16 * Math.sin(13 * p.getX(j) + 7 * p.getZ(j) + p.getY(j) * 9 + u);
     p.setXYZ(j, p.getX(j) * scale, p.getY(j) * scale, p.getZ(j) * scale);
    }
    rock
     .scale(1.23, 0.68, 0.93)
     .rotateZ(rand() - 0.5)
     .rotateY(rand() * 3);
    rock.computeVertexNormals();
    const tone = new T.Color(tones[Math.floor(rand() * tones.length)]);
    if (v > 2.66) tone.lerp(new T.Color(0x354339), Math.min(0.81, (v - 2.66) * 0.69));
    k.add(rock, [u, 3.58 - v * 0.95, -3.28 + v * 1.04], tone.getHex());
   }
  }
  // Uneven groups of shrubs along the lake side, with seating in the gaps.
  const bush = new T.IcosahedronGeometry(1, 1).scale(0.69, 0.55, 0.58);
  for (const [u, n] of [
   [7, 3],
   [24, 4],
   [40, 4],
   [64, 3],
   [69, 7],
   [79, 4],
   [91, 2],
   [112, 4],
   [125, 2],
   [145, 3],
   [153, 2],
   [166, 5],
   [175, 5],
   [188, 4],
   [197, 3]
  ]) {
   k.box([u, 5.16, -5.62], [n + 0.2, 0.33, 1.24], 0xa59c8e);
   k.box([u, 5.33, -5.62], [n, 0.04, 1.06], 0x554a37);
   for (let j = 0; j < n * 2; j++) {
    k.add(
     bush,
     [u + (j + 0.5) * 0.5 - n / 2, 5.51 + rand() * 0.39, -5.62 + rand() * 0.43 - 0.21],
     j % 3 ? 0x587337 : 0x405834,
     'leaves'
    );
   }
  }
  for (const u of [4, 14, 20, 30, 36, 47, 53, 59, 85, 97, 108, 119, 131, 137, 141, 149, 159, 184, 193]) {
   k.bench(u, 5.01, -6.54, 0);
   for (const s of [-0.7, 0.7]) k.box([u + s, 5.69, -6.56], [0.062, 0.053, 0.53], iron);
  }
  // Walkers span -11.6 to -9, cyclists -15.55 to -14.33.
  for (let u = 6; u < L; u += 18.3) k.lamp(u, 5, -12.71, 4.16);
  for (const x of access) {
   for (const s of [-1, 1])
    k.add(new T.BoxGeometry(0.26, 0.65, 8.64).rotateX(0.514), [x + s * 1.17, 2.53, -0.31], 0x88857b);
   for (let i = 0; i < 24; i++) {
    k.box([x, 4.89 - i * 0.18, -4 + i * 0.319], [2.22, 0.27, 0.34], 0xb5ada1);
   }
   for (const s of [-1, 1]) {
    k.bar([x + s, 5.94, -4], [x + s, 1.8, 3.36], 0.047, iron);
    for (const i of [0, 5, 10, 15, 20, 23])
     k.post([x + s, 5.42 - i * 0.18, -4 + i * 0.319], 0.038, 0.038, 1.07, iron, 6);
    k.box([x + s, 0.49, 5.21], [0.15, 0.2, 3.55], iron);
    k.post([x + s, 0.11, 6.8], 0.122, 0.12, 1.78, iron);
   }
   for (let i = 0; i < 18; i++) k.box([x, 0.68, 3.65 + i * 0.184], [2.24, 0.25, 0.168], 0xa58865);
  }
 });
 // Rounded mapped stations with the east end interpolated from the canopy.
 for (const u of [8, 17, 26, 35, 45, 53, 62, 71, 81, 90, 99, 109, 122, 132, 141, 150, 160, 169, 179, 188, 198]) {
  const x = 116 + u * 0.83945 - 10.1,
   z = 194 - u * 0.54346 - 15.6;
  k.trees.push([x, z, 4.21 + k.random() * 0.85, 1]);
  k.at([x, 5.014, z], Math.atan2(112, 173), () => k.box([0, 0, 0], [2.04, 0.032, 1.98], 0x625648));
 }
}
