import {BufferGeometry, Float32BufferAttribute} from 'three';
import {Kit, iron} from './shared/kit';

// From the NW corner of the surveyed roof, u runs lakeward, v out to Pury.
// Keep the actual walls and barrel vault. Only their fittings are local.
export function depot(k: Kit) {
 k.at([-432.46, 0, 107.65], Math.atan2(0.832, -0.554), () => {
  const sand = 0xc69c64,
   trim = 0xe1bc80,
   metal = 0x454842;
  function box(u: number, y: number, v: number, w: number, h: number, d: number, color: number) {
   k.box([-u, y, v], [w, h, d], color);
  }
  for (const [u, w] of [
   [5.4, 7.1],
   [15.42, 10.65],
   [25.45, 7.04]
  ]) {
   const high = w > 9,
    top = high ? 12.18 : 10.8;
   box(u, 9.1, -0.23, w, 1.06, 0.29, 0xdedbd2);
   box(u, (top + 9.63) / 2, -0.2, w, top - 9.63, 0.35, trim);
   box(u, top, -0.09, w + 0.3, 0.16, 0.7, metal);
   box(u, 10.32, -0.04, w, 0.13, 0.24, sand);
   const n = high ? 10 : 6;
   box(u, 6.22, -0.27, w, 4.74, 0.31, 0x151b1b);
   for (let i = 0; i < n; i++) {
    const x = u + w * ((i + 0.5) / n - 0.5);
    box(x, 6.21, -0.113, w / n - 0.055, 4.64, 0.07, 0x324445);
    box(x, 5.72, -0.067, w / n - 0.16, 1.07, 0.035, 0x16232a);
    box(x, 6.31, -0.06, w / n - 0.04, 0.06, 0.06, iron);
    if (i === n / 2) box(x - (w / n) * 0.4, 5.1, -0.01, 0.055, 0.45, 0.08, 0xb4aa95);
   }
  }
  for (const [u, w] of [
   [1, 1.8],
   [9.53, 1.2],
   [21.33, 1.2],
   [29.55, 1.2]
  ]) {
   box(u, 7.2, -0.09, w, 7.3, 0.45, sand);
   box(u, 4.55, 0.03, w + 0.09, 1.45, 0.46, 0xd7cec0);
   for (let i = 0; i < 15; i++) box(u, 5.55 + i * 0.35, 0.13, w, 0.322, 0.09, trim);
   box(u, 10.77, 0, w + 0.32, 0.23, 0.95, metal);
   if (w > 1.5 || u > 29) {
    box(u, 11.02, 0, 1.12, 0.28, 0.89, iron);
    k.post([-u, 11.94, 0], 0.062, 0.04, 1.7, iron, 6);
    for (const side of [-1, 1]) k.bar([-u + 0.42 * side, 11.15, 0], [-u, 11.79, 0], 0.04, iron);
   }
  }
  // Two rows of lanterns astride the ridge, circular lights on the flat
  // aisle and transverse bands on the lower adjoining workshop.
  for (let i = 0; i < 9; i++) {
   const v = -5 - i * 7.05;
   for (const u of [12.96, 17.94]) {
    box(u, 12.42, v, 3.54, 0.47, 1.95, 0xb6b4ab);
    box(u, 12.69, v, 3.29, 0.1, 1.72, 0x879298);
   }
   box(37.55, 10.02, v, 14.8, 0.19, 2.38, 0xb3b7b5);
   for (let j = 0; j < 7; j++) box(31.25 + 2.1 * j, 10.14, v, 2.02, 0.09, 2.12, 0x364651);
   for (const u of [24, 27]) for (const dv of [0, -3.52]) k.post([-u, 11.04, v + dv], 0.75, 0.58, 0.34, 0xc4c8c4, 8);
  }
  for (const u of [33, 39, 49, 55]) {
   box(u, 6.42, -1.56, 5.57, 5.71, 0.37, 0x566261);
   for (let i = -2; i <= 2; i++) box(u + i, 6, -1.35, 0.9, 1, 0.07, 0x273333);
  }
  for (let i = 0; i < 12; i++) box(53, 10.89, -7 - 5.3 * i, 1.69, 0.21, 2.01, 0xb7bcbd);
  yard(k);
 });
}

function yard(k: Kit) {
 // Shallow paved grade rising into the existing Littorail ballast.
 // Meet the rail head at y=5.22 and the first staggered contact at y=10.58.
 const level = (v: number) => 4.05 + 0.003 * v + Math.max(0, v - 69) * 0.02419;
 const wire = (v: number) => level(v) + 5.04 + 0.354 * Math.max(0, (v - 69) / 34.173);
 const main = (v: number) => -1.25 + 9.699 * (Math.max(0, v) / 103.173) ** 3;
 function strip(rows: number[][], color: number) {
  const p: number[] = [],
   indices: number[] = [];
  for (const [v, left, right, h, drop = 0] of rows) {
   const i = p.length / 3,
    y = level(v) + h;
   p.push(-left, y, v, -right, y - drop, v);
   if (i) indices.push(i - 2, i - 1, i, i, i - 1, i + 1);
  }
  const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(p, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  k.add(g, [0, 0, 0], color, color === 0xa39789 ? 'asphalt' : 'solid');
 }
 const apron = [
  [-0.4, 30],
  [10, 30],
  [25, 24],
  [40, 17],
  [55, 12],
  [69, 8],
  [80, 7],
  [90, 7.7],
  [97, 9],
  [103.173, 9.74]
 ];
 const surface = apron.map(([v, u]) => [v, main(v) - 1.3, u, 0]);
 strip(surface, 0xa39789);
 for (const side of [1, 2])
  strip(
   surface.map(r => [r[0], r[side], r[side], 0, 1.4]),
   0x817972
  );

 // Each siding joins its neighbour tangentially at a common turnout.
 type Path = (v: number) => number;
 function track(path: Path, start: number, end: number) {
  const count = Math.ceil((end - start) / 2);
  for (const s of [-1, 1]) {
   const rows = Array.from({length: count + 1}, (_, i) => {
    const v = start + ((end - start) * i) / count,
     u = path(v) + s * 0.534;
    return [v, u - 0.119, u + 0.119, 0.017];
   });
   // Leave the steel band clear of the groove to avoid depth flicker.
   for (const edge of [0, 0.158])
    strip(
     rows.map(([v, a]) => [v, a + edge, a + edge + 0.08, 0.017]),
     0x433c36
    );
   strip(
    rows.map(([v, a, b]) => [v, a + 0.08, b - 0.08, 0.034]),
    0xb8b6aa
   );
  }
  let last = start;
  for (const v of [12, 34, 56, 77, 94, end])
   if (v <= end && v > last) {
    k.bar([-path(last), wire(last), last], [-path(v) + (v > 103 ? 0.12 : 0), wire(v), v], 0.021, iron, 4);
    last = v;
   }
 }
 track(main, -0.35, 103.173);
 const paths: [Path, number][] = [[main, 104]];
 function branch(u: number, end: number, parent: Path) {
  const path = (v: number) => {
   const t = Math.min(1, Math.max(0, v / end));
   return u + (parent(v) - u) * t * t * (3 - 2 * t);
  };
  track(path, -0.35, end);
  paths.push([path, end]);
  for (const side of [-1, 1]) {
   const blade = [end - 6, end - 4, end - 2, end].map(v => {
    const u = path(v) + side * 0.534 - side * (end - v) * 0.043;
    return [v, u - 0.035, u + 0.035, 0.042];
   });
   strip(blade, 0x686661);
  }
  return path;
 }
 branch(3.6, 32, main);
 branch(7.3, 24, branch(12.95, 56, main));
 const outer = branch(23.5, 83, main);
 branch(17.9, 34, outer);
 branch(27.4, 41, outer);
 for (const [v, right] of [
  [12, 30],
  [34, 20],
  [56, 12],
  [77, 8],
  [94, 9]
 ]) {
  const left = main(v) - 1.65,
   y = level(v);
  for (const u of [left, right]) k.post([-u, y + 2.65, v], 0.105, 0.072, 7.05, iron, 7);
  k.bar([-left, y + 5.82, v], [-right, y + 5.82, v], 0.029, iron, 5);
  for (const [path, end] of paths) if (v < end) k.bar([-path(v), y + 5.82, v], [-path(v), wire(v), v], 0.031, iron, 5);
 }
}
