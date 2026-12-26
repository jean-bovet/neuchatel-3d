import * as T from 'three';
import {type Kit, type Place, type XY, iron, cream, glass} from './shared/kit';
import {front} from './shared/craft';
import {landing} from './landing';
import {portStage, quayOffsets} from './portStages';
import {portQuay} from './portQuay';
import {breakwater} from './breakwater';

// OSM pier axes in the project's LV95 frame, plus an inferred middle finger in the east basin.
const axes: XY[][] = [
 [
  [340.5, 3.9],
  [318.1, -29.9]
 ],
 [
  [363.8, -12.3],
  [341.8, -45.6]
 ],
 [
  [393.2, -31.6],
  [365.7, -73.2]
 ],
 [
  [417.4, -46.7],
  [390, -87.7]
 ],
 [
  [461.7, 5.9],
  [443.7, -22.1]
 ],
 [
  [483, -15.1],
  [522, 42.7]
 ],
 [
  [522, -14],
  [557, 39]
 ],
 [
  [548, -24.9],
  [586.3, 33.5]
 ],
 [
  [572.2, -44.7],
  [619.8, 28]
 ],
 [
  [597.2, -60.1],
  [644.1, 11.5]
 ],
 [
  [331.5, 39.6],
  [349.3, 66.1]
 ],
 [
  [345.9, 80.9],
  [387.7, 51.7]
 ],
 [
  [341.9, 19.9],
  [359.8, 47]
 ]
];
// Half breadths at stations from the transom. Share each strake around
// the hull, with a narrower waterline and rising sheer at the stem.
const stations = [
 [0, 0.36],
 [0.24, 0.45],
 [0.49, 0.45],
 [0.68, 0.37],
 [0.86, 0.21],
 [1, 0]
];
const outline = [...stations.map(([z, x]) => [z, -x]), ...stations.slice(0, -1).reverse()];
function hull(k: Kit, length: number, beam: number, sail: boolean, paint: number, roof: number) {
 const navy = [0x284960, 0x486978, 0x416564, 0x812f27, 0xede6d2][Math.floor(paint * 5)];
 const white = 0xf2efe4;
 const positions: number[] = [],
  indices: number[] = [],
  colors: number[] = [];
 const n = outline.length;
 function ring(y: number, r: number, color: number) {
  const tint = new T.Color(color);
  for (const [z, x] of outline) {
   positions.push(x * r * beam, y + Math.max(0, z - 0.6) ** 2 * (sail ? 1.1 : 0.65), z * length);
   colors.push(tint.r, tint.g, tint.b);
  }
 }
 for (const [low, high, r, R, color] of [
  [-0.31, 0.22, 0.62, 0.92, navy],
  [0.22, 0.31, 0.92, 0.95, cream],
  [0.31, 0.4, 0.95, 0.97, navy],
  [0.4, 0.7, 0.97, 1, white]
 ]) {
  const base = positions.length / 3;
  ring(low, r, color);
  ring(high, R, color);
  for (let i = 0; i < n; i++) {
   const a = base + i,
    b = base + ((i + 1) % n);
   indices.push(a, b, a + n, b, b + n, a + n);
  }
 }
 const top = positions.length / 3;
 ring(0.7, 1, white);
 for (let i = 1; i < n - 1; i++) indices.push(top, top + i, top + i + 1);
 const shell = new T.BufferGeometry().setIndex(indices);
 shell.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
 shell.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
 shell.computeVertexNormals();
 k.add(shell, [0, 0, 0], white);
 k.box([0, 0.725, length * 0.21], [beam * 0.63, 0.09, length * 0.28], 0xa68a6b);
 k.box([0, 0.88, length * 0.51], [beam * 0.64, 0.41, length * 0.32], white);
 k.box([0, 1.21, length * 0.5], [beam * 0.6, 0.35, length * 0.26], glass);
 k.box([0, 1.42, length * 0.49], [beam * 0.67, 0.14, length * 0.31], roof < 0.61 ? white : navy);
 k.fine(k => {
  for (const d of [-1, 1]) {
   for (const t of [0.39, 0.5, 0.61]) k.box([d * beam * 0.304, 1.22, length * t], [0.043, 0.36, 0.057], white);
   for (const t of [0.32, 0.6]) {
    k.post([d * beam * 0.456, 0.51, length * t], 0.108, 0.109, 0.52, cream, 8);
    k.bar([d * beam * 0.456, 0.72, length * t], [d * beam * 0.37, 1.02, length * t], 0.018, iron);
   }
   let last: [number, number, number] = [d * beam * 0.39, 1.08, 0.18];
   for (const [t, r] of [
    [0.3, 0.43],
    [0.59, 0.398],
    [0.78, 0.297],
    [0.92, 0.14],
    [0.986, 0]
   ]) {
    const tip: [number, number, number] = [d * beam * r, 1.07 + t * 0.14, t * length];
    k.bar(last, tip, 0.023, cream, 5);
    k.bar([tip[0], 0.679, tip[2]], tip, 0.019, iron, 5);
    last = tip;
   }
  }
 });
 // Use length as a stable variation key so fittings never reseed the moorings.
 const variant = Math.floor(length * 100) % 10;
 const canvas = [0x16366c, 0x275787, 0x254565, 0x476785, 0xadafa6][variant % 5];
 if (variant < 7) {
  const hood = new T.CylinderGeometry(1, 1, 0.31 * length, 10, 1, false, -Math.PI / 2, Math.PI);
  hood.rotateX(Math.PI / 2).scale(0.36 * beam, 0.83, 1);
  k.add(hood, [0, 0.79, 0.195 * length], canvas);
  for (const t of [0.09, 0.27]) {
   const hoop = new T.TorusGeometry(1, 0.021, 4, 10, Math.PI).scale(0.36 * beam, 0.84, 1);
   k.fine(local => local.add(hoop, [0, 0.79, t * length], 0xa5b7be));
  }
 } else {
  for (const x of [-0.24, 0.24]) k.box([x * beam, 0.86, 0.18 * length], [0.34, 0.2, length * 0.24], cream);
  k.add(new T.TorusGeometry(0.21, 0.057, 5, 14), [0, 0.89, -0.06], 0xd25928);
 }
 if (sail) {
  const h = length * (1.14 + 0.034 * variant),
   z = length * 0.56;
  k.post([0, h / 2 + 0.7, z], 0.068, 0.039, h, 0xdad9cf, 7);
  k.bar([-beam * 0.54, h * 0.65, z], [beam * 0.54, h * 0.65, z], 0.038, white);
  k.post([0, h + 0.74, z], 0.064, 0.064, 0.12, cream, 6, 'pane');
  k.bar([0, 2.02, z], [0, 2.02, 0.49], 0.14, canvas);
  k.fine(local => {
   local.bar([0, h + 0.67, z], [0, 2.02, 0.49], 0.012, iron, 4);
   for (const t of [0.23, 0.35, 0.47]) local.bar([0, 2.02, length * t], [0, 2.02, length * t + 0.045], 0.15, cream);
   for (const s of [-1, 1]) {
    const tip: [number, number, number] = [s * beam * 0.54, h * 0.65, z];
    local.bar([0, h + 0.68, z], tip, 0.014, iron, 4);
    local.bar(tip, [s * beam * 0.38, 0.75, length * 0.42], 0.016, iron, 4);
   }
   local.bar([0, h + 0.66, z], [0, 0.86, length * 0.98], 0.017, iron, 4);
  });
 } else if (variant >= 7) k.box([0, 1, length * 0.17], [beam * 0.37, 0.42, length * 0.13], navy);
}
function gangway(k: Kit) {
 const top = 3.064,
  low = 0.735,
  start = 3.34,
  run = 11.34;
 const grade = (top - low) / run,
  angle = -Math.atan(grade);
 const deck = new T.BoxGeometry(Math.hypot(run, top - low), 0.169, 1.779).rotateZ(angle);
 k.box([1.65, top - 0.099, 0], [3.5, 0.199, 1.789], 0xb2a383);
 k.add(deck, [start + run / 2, (top + low) / 2 - 0.084, 0], 0xac9876);
 const level = (x: number) => top - Math.max(0, x - start) * grade;
 for (const sign of [-1, 1]) {
  const z = sign * 0.844;
  for (const u of [0.8, start]) k.post([u, top + 0.5, z], 0.046, 0.046, 1, iron, 7);
  for (let i = 1; i <= 9; i++) {
   const x = start + (i * run) / 9;
   k.post([x, level(x) + 0.5, z], 0.039, 0.039, 1, iron, 6);
  }
  for (const h of [0.079, 0.531, 1]) {
   const colour = h === 1 ? cream : iron;
   k.bar([0.8, top + h, z], [start, top + h, z], 0.039, colour);
   k.bar([start, top + h, z], [start + run, low + h, z], 0.039, colour);
  }
  k.bar([start, top - 0.117, z], [start + run, low - 0.117, z], 0.096, iron);
 }
 k.fine(local => {
  for (let j = 0; j < 46; j++) {
   const x = start + ((j + 0.5) * run) / 46;
   local.add(new T.BoxGeometry(0.027, 0.022, 1.662).rotateZ(angle), [x, level(x) + 0.009, 0], 0xe0d9ca);
  }
 });
}

export function harbourDecks(k: Kit) {
 marina(k, true);
}
export const place: Place = {
 draw: harbour,
 far(k) {
  if (import.meta.env.VITE_PORT_PILOT !== '1') breakwater(k, true);
 }
};
export function harbour(k: Kit) {
 landing(k);
 portQuay(k);
 marina(k, false);
 harbourTrees(k);
 breakwater(k);
}
export function harbourTrees(k: Kit) {
 k.trees.push([464, 61, 3.4], [625, 29, 3.6], [640, 24, 4.1]);
 const inside = insideLake(k);
 for (const [x, z] of [
  [282, -1],
  [289, 10],
  [296, 21],
  [303, 32],
  [310, 43],
  [334.8, -48.3],
  [352, -60],
  [403, -91],
  [503, -73],
  [515, -81]
 ])
  if (!inside(x, z)) k.trees.push([x, z, 3.6]);
}
function insideLake(k: Kit) {
 const lake = k.g.water.reduce((a, b) => (a.length > b.length ? a : b));
 return (x: number, z: number) => {
  let yes = false;
  for (let i = 0, j = lake.length - 1; i < lake.length; j = i++) {
   const a = lake[i],
    b = lake[j];
   if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) yes = !yes;
  }
  return yes;
 };
}
function marina(k: Kit, simple: boolean) {
 const inside = insideLake(k),
  occupied: XY[] = [];
 for (const [i, [a, b]] of axes.entries())
  front(k, a, b, L => {
   const dx = (a[0] - b[0]) / L,
    dz = (a[1] - b[1]) / L;
   const ramp = i >= 7 && i <= 9;
   const {width, offset} = deck(k, L, i);
   if (!simple) {
    if (ramp) gangway(k);
    if (i < 4) k.at([offset, 0, 0], 0, () => portStage(k, i, L - offset));
    k.fine(local => {
     for (let u = 0.6 + offset; u < L; u += 0.44) local.box([u, 0.706, 0], [0.023, 0.016, width], 0x837b68);
     // Recovery ladder on the open end, clear of the side berths.
     for (const z of [-0.24, 0.24]) {
      local.post([L + 0.21, 0.31, z], 0.036, 0.036, 2.22, cream, 7);
      local.bar([L + 0.21, 1.42, z], [L - 0.22, 1.42, z], 0.036, cream);
      local.post([L - 0.22, 1.06, z], 0.036, 0.036, 0.72, cream, 7);
     }
     for (let j = 0; j < 5; j++) local.box([L + 0.21, 0.55 - 0.29 * j, 0], [0.12, 0.046, 0.52], 0xa9b3ad);
    });
    for (const s of [-1, 1]) {
     k.box([(L + offset) / 2, 0.44, width * 0.5 * s], [L - offset, 0.18, 0.113], iron);
     for (let u = ramp ? 16 : i < 4 ? offset + 8.6 : 2.2; u < L; u += 4.2) {
      k.post([u, 0.768, width * 0.413 * s], 0.059, 0.052, 0.15, iron, 6);
      k.box([u, 0.856, width * 0.413 * s], [0.33, 0.056, 0.082], iron);
     }
    }
    for (let u = 1; u < L; u += 8.4) {
     if (u < offset || (i < 4 && u < offset + 8)) continue;
     for (const d of [-1, 1]) k.post([u, 0.15, d * width * 0.49], 0.15, 0.14, 1.91, iron, 8);
     if ((u < 2 && !ramp) || u > L - 9) {
      k.lamp(u, 0.7, 0, 2.6);
      k.add(new T.TorusGeometry(0.29, 0.077, 6, 16), [u, 1.43, 0.14], 0xcf5325);
     }
    }
   }
   for (let u = 3; u < L - 2; u += 4.2)
    for (const side of [-1, 1]) {
     if (k.random() < (i < 4 ? 0.69 : 0.14)) continue;
     const length = 5.6 + 3.65 * k.random(),
      beam = length * 0.31,
      off = width / 2 + 0.66;
     const footprint: XY[] = [];
     for (const v of [0, length * 0.5, length]) {
      const x = b[0] + dx * u - dz * (off + v) * side,
       z = b[1] + dz * u + dx * (off + v) * side;
      for (const d of [-1, 1]) footprint.push([x + (dx * d * beam) / 2, z + (dz * d * beam) / 2]);
     }
     if (footprint.some(([x, z]) => !inside(x, z) || occupied.some(([a, b]) => Math.hypot(x - a, z - b) < 0.98)))
      continue;
     occupied.push(...footprint);
     // Keep the passenger berth and the approaches clear without reseeding
     // the rest of the marina. Each hull uses three palette/type draws.
     if ((i < 4 && (i > 0 || side < 0 || u < offset + 9)) || (ramp && u < 14.7)) {
      k.random();
      k.random();
      k.random();
      continue;
     }
     // Keep the same seeded sequence in the full and phone batches.
     const paint = k.random(),
      roof = k.random();
     const mast = k.random() < (i >= 4 && i <= 9 ? 0.21 : 0.43);
     if (simple) {
      k.box([u, 0.36, side * (off + length * 0.45)], [beam * 0.86, 0.78, length * 0.9], 0xf2efe4);
      k.box([u, 1.07, side * (off + length * 0.42)], [beam * 0.68, 0.65, length * 0.46], 0x506781);
      if (mast) k.box([u, length * 0.65, side * (off + length * 0.56)], [0.1, length * 1.29, 0.1], cream);
      continue;
     }
     k.at([u, 0, side * off], side > 0 ? 0 : Math.PI, () => hull(k, length, beam, mast, paint, roof));
     k.fine(local => {
      for (const d of [-1, 1]) {
       const x = u + d * 1.46,
        z = side * (width / 2 - 0.14);
       local.box([x, 0.76, z], [0.1, 0.15, 0.1], iron);
       local.box([x, 0.84, z], [0.29, 0.05, 0.085], cream);
       local.bar([u + d * beam * 0.31, 0.68, side * off], [x, 0.8, z], 0.024, 0xc7b38e, 4);
      }
     });
    }
  });
}
function deck(k: Kit, L: number, i: number) {
 const width = i < 4 ? 3.5 : 1.8,
  offset = quayOffsets[i] ?? (i >= 7 && i <= 9 ? 3 : 0);
 k.box([(L + offset) / 2, 0.29, 0], [L - offset, 0.58, width], 0x6c726d);
 k.box([(L + offset) / 2, 0.63, 0], [L - offset, 0.14, width + 0.11], 0xc4b69c);
 return {width, offset};
}
