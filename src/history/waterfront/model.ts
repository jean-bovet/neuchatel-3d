import * as T from 'three';
import {arms, coast, land, roads, roofs, type Point} from './trace.ts';

type Vertex = [number, number, number];
const deck = 2;
const stone = 0xe4cfaa;
const ink = 0x455459;

// A single flat-shaded mesh, including the cut edges of the model.
export function model() {
 const positions: number[] = [],
  colours: number[] = [];
 const colour = new T.Color();
 const shallows = new T.Color(0x509f99),
  deep = new T.Color(0x1a5e75);
 let seed = 1946;
 function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
 }
 function face(tint: number, a: Vertex, b: Vertex, c: Vertex, d?: Vertex) {
  colour.setHex(tint);
  for (const [x, y, z] of d ? [a, b, c, a, c, d] : [a, b, c]) {
   positions.push(x - 275, y, z - 150);
   if (tint === 0x327f89) colour.lerpColors(shallows, deep, (z - 5) / 290);
   colours.push(colour.r, colour.g, colour.b);
  }
 }
 function slab(p: Point[], y: number, h: number, tint: number, side = tint) {
  const top = p.map<Vertex>(([x, z]) => [x, y + h, z]);
  for (const [a, b, c] of T.ShapeUtils.triangulateShape(
   p.map(v => new T.Vector2(...v)),
   []
  ))
   face(tint, top[c], top[b], top[a]);
  if (h)
   p.forEach(([x, z], i) => {
    const j = (i + 1) % p.length;
    face(side, [x, y, z], [p[j][0], y, p[j][1]], top[j], top[i]);
   });
 }
 function box(x: number, z: number, w: number, d: number, y: number, h: number, tint: number) {
  slab(
   [
    [x, z],
    [x + w, z],
    [x + w, z + d],
    [x, z + d]
   ],
   y,
   h,
   tint
  );
 }
 function line([x, z]: Point, [u, v]: Point, width: number, y: number, h: number, tint: number) {
  const k = width / (2 * Math.hypot(u - x, v - z)),
   a = k * (z - v),
   b = k * (u - x);
  slab(
   [
    [x === 0 ? x : x + a, z + b],
    [x === 0 ? x : x - a, z - b],
    [u === 550 ? u : u - a, v - b],
    [u === 550 ? u : u + a, v + b]
   ],
   y,
   h,
   tint
  );
 }
 box(0, 5, 550, 290, -12, 2, 0x644f42);
 box(0, 5, 550, 290, -10, 1, 0xcda469);
 slab(
  [
   [0, 5],
   [550, 5],
   [550, 295],
   [0, 295]
  ],
  -9,
  9,
  0x327f89,
  0x245564
 );
 // Static glints and a pale band along the masonry.
 for (let i = 0; i < 1360; i++) {
  const x = random() * 542,
   z = 101 + random() * 193;
  box(x, z, 1 + random() * 6, 0.15 + random() * 0.35, 0.05, 0, [0x408d94, 0x599fa3, 0x2c7584, 0x86bcba][i % 4]);
 }
 for (let i = 1; i < coast.length; i++) {
  const a = coast[i - 1],
   b = coast[i];
  for (const [w, y, c] of [
   [9, 0.08, 0x449999],
   [4, 0.12, 0x67b5ae],
   [1, 0.16, 0xd0dfc6]
  ]) {
   line(a, b, w, y, 0, c);
  }
 }
 slab(land, 0, deck, 0xdac8aa, 0x967b63);
 for (let i = 1; i < coast.length; i++) line(coast[i - 1], coast[i], 1.3, 1.7, 0.65, stone);
 for (const arm of arms) {
  for (let i = 1; i < arm.length; i++) {
   line(arm[i - 1], arm[i], 5, 0, 1.15, 0x937f6d);
   line(arm[i - 1], arm[i], 3, 1.15, 0.48, stone);
  }
 }
 for (const [x, z, w, d] of [
  [0, 103, 125, 51],
  [142, 32, 55, 29],
  [350, 26, 79, 52],
  [458, 26, 85, 43],
  [351, 116, 86, 28],
  [450, 115, 97, 27],
  [306, 99, 18, 75],
  [354, 154, 196, 12]
 ]) {
  box(x, z, w, d, 2.05, 0, 0x9da46b);
 }
 roads.forEach(([width, ...path], i) => {
  for (let j = 1; j < path.length; j++) line(path[j - 1], path[j], width, 2.09 + i * 0.007, 0, 0xb4a796);
 });
 box(211, 21, 108, 26, 2.07, 0, 0xe7d6b9);
 box(353, 159, 197, 4, 2.09, 0, stone);

 roofs.forEach(([x, z, w, d, height, rise], i) => {
  const y = deck + height,
   tile = [0xad5741, 0xb96745, 0x9d4536, 0x725d58, 0xbc7552][i % 5];
  box(x, z, w, d, deck, height, [0xead1a0, 0xe2b77f, 0xf3deb5, 0xdec69f][i % 4]);
  const a: Vertex = [x - 0.45, y, z - 0.45],
   b: Vertex = [x + w + 0.45, y, z - 0.45],
   c: Vertex = [x + w + 0.45, y, z + d + 0.45],
   e: Vertex = [x - 0.45, y, z + d + 0.45];
  const dx = Math.max(w - d * 0.7, 0) / 2,
   dz = Math.max(d - w * 0.7, 0) / 2;
  const l: Vertex = [x + w / 2 - (w >= d ? dx : 0), y + rise, z + d / 2 - (d > w ? dz : 0)];
  const r: Vertex = [x + w / 2 + (w >= d ? dx : 0), y + rise, z + d / 2 + (d > w ? dz : 0)];
  if (w >= d) {
   face(tile, a, b, r, l);
   face(tile, c, e, l, r);
   face(tile, b, c, r);
   face(tile, e, a, l);
  } else {
   face(tile, a, b, l);
   face(tile, b, c, r, l);
   face(tile, c, e, r);
   face(tile, e, a, l, r);
  }
  if (height >= 8) {
   for (let j = 4; j < w - 1; j += 12)
    box(x + j, z + d * 0.46, 1.5, 1.3, y + rise * 0.44, rise * 0.56 + 1.35, 0xd9bd98);
   for (let k = 0; k < 4; k++) {
    const [u, v] = [
      [x, z],
      [x + w, z],
      [x + w, z + d],
      [x, z + d]
     ][k],
     sx = [1, 0, -1, 0][k],
     sz = [0, 1, 0, -1][k];
    const count = Math.floor((k % 2 ? d : w) / 3.6);
    for (let j = 0; j < count; j++) {
     const t = ((j + 0.5) * (k % 2 ? d : w)) / count;
     const p = u + sx * t + sz * 0.09,
      q = v + sz * t - sx * 0.09;
     for (let f = deck + 1; f < y - 2; f += 3.35) {
      const h = f === deck + 1 && j === Math.floor(count / 2) ? f - 1 : f;
      face(
       ink,
       [p - sx * 0.68, h, q - sz * 0.68],
       [p + sx * 0.68, h, q + sz * 0.68],
       [p + sx * 0.68, f + 1.95, q + sz * 0.68],
       [p - sx * 0.68, f + 1.95, q - sz * 0.68]
      );
     }
    }
   }
  }
 });
 // Clipped avenue crowns and looser groups in the gardens.
 const crown = new T.IcosahedronGeometry(1).getAttribute('position');
 function tree(x: number, z: number, r: number) {
  box(x - 0.26, z - 0.26, 0.52, 0.52, deck, 4.7, 0x705740);
  const h = deck + 3.6 + r;
  const vertex = (i: number): Vertex => [x + r * crown.getX(i), h + r * 1.24 * crown.getY(i), z + r * crown.getZ(i)];
  const leaf = [0x667b42, 0x85944b, 0x536e45, 0x738b58][Math.floor(random() * 4)];
  for (let i = 0; i < crown.count; i += 3) face(leaf, vertex(i), vertex(i + 1), vertex(i + 2));
 }
 for (const [x, z, n, dx, dz, r] of [
  [5, 151, 16, 8, 0, 4],
  [131, 88, 10, 0, 7, 3.5],
  [140, 72, 9, 7, 0, 3.6],
  [242, 73, 9, 8, 0, 3],
  [313, 98, 8, 1, 10, 4],
  [357, 156, 24, 8, 0, 3.7],
  [356, 168, 24, 8, -0.18, 4],
  [355, 82, 8, 10, 0, 4],
  [355, 46, 4, 0, 9, 3],
  [426, 44, 4, 0, 9, 3],
  [466, 139, 9, 9, 0, 3],
  [100, 60, 3, 8, 0, 6],
  [36, 117, 3, 8, 0, 5],
  [47, 136, 2, 6, 0, 5]
 ]) {
  for (let i = 0; i < n; i++) tree(x + i * dx, z + i * dz, r * (0.84 + 0.32 * random()));
 }
 for (const x of [200, 226, 248]) {
  box(x, 99, 3.5, 42, 0, 1.45, 0xab8257);
  for (let z = 104; z < 142; z += 6) {
   for (const u of [x - 0.3, x + 3.2]) box(u, z, 0.6, 0.6, 0, 2.3, 0x694831);
  }
 }
 for (let z = 106; z < 191; z += 9) {
  for (const x of [146, 298]) box(x, z, 0.8, 0.8, deck, 0.85, ink);
 }
 line([147, 185], [182, 190], 4, 0, 1.5, 0xad845c);
 function boat(x: number, z: number, w: number, d: number) {
  slab(
   [
    [x - w / 2, z],
    [x + w / 2, z],
    [x + w / 2, z + d * 0.78],
    [x, z + d],
    [x - w / 2, z + d * 0.78]
   ],
   0,
   1.6,
   0xeacda0,
   ink
  );
  box(x - w * 0.37, z + d * 0.1, w * 0.74, d * 0.57, 1.6, w * 0.28, 0xfff1d5);
  if (d > 20) {
   box(x - w * 0.27, z + d * 0.32, w * 0.54, 4, 1.6 + w * 0.28, 2.5, stone);
   box(x - 0.8, z + 6, 1.6, 2, 1.6 + w * 0.28, 4, ink);
  }
 }
 boat(211, 103, 9, 33);
 boat(235, 103, 8, 30);
 boat(218, 112, 4, 29);
 for (let i = 0; i < 6; i++) boat(292, 108 + 13 * i, 3, 9);
 for (let i = 0; i < 4; i++) boat(265 + i * 5, 172 - i * 1.3, 4, 14);
 for (let i = 0; i < 5; i++) boat(154 + i * 6, 103, 4, 8);
 const geometry = new T.BufferGeometry();
 geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
 geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
 geometry.computeVertexNormals();
 return geometry;
}
