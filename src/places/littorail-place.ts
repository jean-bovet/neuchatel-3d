import * as T from 'three';
import {Kit, type Place, iron, type P} from './shared/kit';

import {west, east, railLine, champ, evole, gradeLittorail} from '../moving/littorailRoute';
import {serrieresStops} from './serrieresStops';
import {purySlab} from '../roads/puryPass';
// Build outside the proximity-loaded landmark, which disappears on phones
// when following the line west. Batch the long runs as indexed ribbons.
export function extensions(k: Kit) {
 for (const line of [west, east]) {
  const length = line.getLength(),
   n = Math.ceil(length / 2.8);
  function at(d: number) {
   const u = d / length,
    p = line.getPointAt(u),
    t = line.getTangentAt(u);
   return (v: number, h: number): P => [p.x - v * t.z, p.y + h, p.z + v * t.x];
  }
  const rows = Array.from({length: n + 1}, (_, j) => at((length * j) / n));
  function strip(a: number, b: number, y: number, h: number, color: number) {
   const vertices: number[] = [],
    indices: number[] = [];
   rows.forEach((point, i) => {
    vertices.push(...point(a, y), ...point(b, h));
    const j = 2 * i;
    if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
   });
   const geo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
   geo.setIndex(indices);
   geo.computeVertexNormals();
   k.add(geo, [0, 0, 0], color);
  }
  strip(-1.85, -1.22, -0.86, -0.21, 0x736b62);
  strip(-1.22, 1.22, -0.21, -0.21, 0x655f59);
  strip(1.22, 1.85, -0.21, -0.86, 0x736b62);
  if (line === west) {
   strip(-1.85, -1.85, -5, -0.86, 0x918779);
   strip(1.85, 1.85, -0.86, -5, 0x918779);
  }
  for (const v of [-0.534, 0.534]) {
   strip(v - 0.05, v - 0.035, -0.2, 0, 0x674b39);
   strip(v - 0.035, v + 0.035, 0, 0, 0xbfc0ba);
   strip(v + 0.035, v + 0.05, 0, -0.2, 0x604433);
  }
  const ties: number[] = [],
   index: number[] = [];
  for (let d = 0.35; d < length - 0.13; d += 0.69) {
   const a = at(d - 0.11),
    b = at(d + 0.11),
    j = ties.length / 3;
   ties.push(...a(-0.96, -0.16), ...a(0.96, -0.16), ...b(-0.96, -0.16), ...b(0.96, -0.16));
   index.push(j, j + 1, j + 2, j + 2, j + 1, j + 3);
  }
  const sleepers = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(ties, 3));
  sleepers.setIndex(index);
  sleepers.computeVertexNormals();
  k.add(sleepers, [0, 0, 0], 0x453c35);
  const spans = Math.ceil(length / 22);
  let previous = at(0);
  for (let i = 0; i <= spans; i++) {
   const d = (length * i) / spans,
    p = at(d);
   if (i) {
    const from = line === east && i === 1 ? 0.12 : 0;
    const to = line === west && i === spans ? -0.12 : 0;
    k.bar(previous(from, 5.36), p(to, 5.36), 0.019, iron, 4);
    const mid = at(d - length / spans / 2);
    k.bar(previous(0, 5.9), mid(0, 5.62), 0.014, iron, 4);
    k.bar(mid(0, 5.62), p(0, 5.9), 0.014, iron, 4);
   }
   previous = p;
   if (line === west ? i === spans : i === 0) continue;
   const side = line === west && (d > evole - 85 || Math.abs(d - champ) < 26) ? -1 : 1;
   k.bar(purySlab(p(side * 1.86, -5)), p(side * 1.86, 6.13), 0.095, iron, 6, 0.065);
   k.bar(p(side * 1.86, 5.9), p(-side * 0.42, 5.9), 0.046, iron, 5);
   k.bar(p(side * 1.86, 4.8), p(side * 0.5, 5.9), 0.035, iron, 4);
   k.bar(p(0, 5.9), p(0, 5.36), 0.025, iron, 4);
  }
  // Low boarding edge, tactile band and blue stop boards.
  if (line === west) serrieresStops(k, at);
  const stops = line === west ? [[evole - 2, 1]] : [[length - 36, -1]];
  for (const [centre, side] of stops)
   for (let i = -21; i < 21; i += 3) {
    const d = centre + i + 1.5,
     p = at(d),
     t = line.getTangentAt(d / length);
    k.at(p(0, 0), Math.atan2(-t.z, t.x), () => {
     k.box([0, -0.22, side * 2.24], [3.04, 0.88, 1.44], 0xbdb7a9);
     k.box([0, 0.23, side * 1.74], [3.02, 0.025, 0.155], 0xfff7d9);
     if (i === -18 || i === 15) {
      k.post([0, 1.56, side * 2.75], 0.052, 0.052, 2.8, iron, 6);
      k.box([0, 2.82, side * 2.75], [1.76, 0.45, 0.09], 0x154572);
      k.box([0, 2.82, side * 2.75], [1.2, 0.074, 0.1], 0xeceadb);
     }
    });
   }
 }
}

export const place: Place = {draw: littorail, grade: g => gradeLittorail(g.terrain)};
function littorail(k: Kit) {
 const length = railLine.getLength();
 // The rail top is the common reference for track hardware and rolling stock.
 function point(d: number, v: number, h: number): P {
  const u = T.MathUtils.clamp(d / length, 0, 1);
  const p = railLine.getPointAt(u),
   t = railLine.getTangentAt(u);
  return [p.x - v * t.z, p.y + h, p.z + v * t.x];
 }
 function strip(z0: number, y0: number, z1: number, y1: number, tint: number, gravel = false) {
  const v: number[] = [],
   index: number[] = [];
  for (let j = 0; j <= 140; j++) {
   const d = (length * j) / 140,
    a = j * 2;
   v.push(...point(d, z0, y0), ...point(d, z1, y1));
   if (j) index.push(a - 2, a - 1, a, a, a - 1, a + 1);
  }
  const geo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  // Keep the bed and rail heads visible across phone detail evictions.
  const layer = gravel || y0 === 0 ? k.pavement : k;
  layer.add(geo, [0, 0, 0], tint, gravel ? 'asphalt' : 'solid');
 }
 strip(-2.33, -0.66, -1.29, -0.225, 0x736b62, true);
 strip(-1.29, -0.225, 1.29, -0.225, 0x655f59, true);
 strip(1.29, -0.225, 2.33, -0.66, 0x736b62, true);
 const gravel = new T.IcosahedronGeometry(1, 0);
 for (const z of [-0.534, 0.534]) {
  strip(z - 0.074, -0.177, z + 0.074, -0.177, 0x624b39);
  strip(z - 0.029, -0.177, z - 0.029, -0.01, 0x684937);
  strip(z + 0.029, -0.01, z + 0.029, -0.177, 0x604433);
  strip(z - 0.034, 0, z + 0.034, 0, 0xc1c1b9);
 }
 const count = Math.round(length / 0.69);
 for (let i = 0; i < count; i++) {
  const d = ((i + 0.5) * length) / count,
   t = railLine.getTangentAt(d / length);
  k.at(point(d, 0, -0.233), Math.atan2(-t.z, t.x), () => {
   k.box([0, 0, 0], [0.23, 0.116, 1.91], i % 3 ? 0x55473b : 0x695643);
   for (let j = 0; j < 9; j++) {
    const r = 0.026 + 0.033 * k.random();
    k.add(
     gravel,
     [0.18 + 0.28 * k.random(), 0.014, k.random() * 2.44 - 1.22],
     [0x736962, 0x494744, 0x8f8474][j % 3],
     'solid',
     [r, 0.57 * r, r * 0.82]
    );
   }
   for (const side of [-1, 1]) k.box([0, 0.064, 0.534 * side], [0.181, 0.025, 0.272], 0x423d38);
  });
 }
 // Shorter spans on the curve keep the wire close to the track centre.
 const spans = Math.ceil(length / 19);
 for (let i = 0; i <= spans; i++) {
  const d = (length * i) / spans,
   prev = (length * (i - 1)) / spans;
  const offset = (i % 2 ? 1 : -1) * 0.12;
  k.post(point(d, -1.98, 2.74), 0.094, 0.067, 6.8, iron, 8);
  k.post(point(d, -1.98, -0.17), 0.173, 0.156, 0.86, 0x84837e, 8);
  k.bar(point(d, -1.98, 5.86), point(d, 0.56, 5.86), 0.036, iron);
  k.bar(point(d, -1.98, 4.65), point(d, -0.52, 5.86), 0.033, iron);
  k.bar(point(d, -1.98, 5.18), point(d, offset, 5.36), 0.026, iron);
  k.post(point(d, offset, 5.62), 0.023, 0.023, 0.52, iron, 5);
  for (const z of [-1.58, -1.45]) k.bar(point(d, z, 5.86), point(d, z + 0.077, 5.86), 0.079, 0x755040);
  if (i === 0) continue;
  k.bar(point(prev, -offset, 5.36), point(d, offset, 5.36), 0.016, 0x3c413e, 5);
  for (let j = 0; j < 4; j++) {
   const anchor = (n: number) =>
    point(prev + ((d - prev) * n) / 4, offset * (n / 2 - 1), 5.86 - 0.21 * Math.sin((n * Math.PI) / 4));
   k.bar(anchor(j), anchor(j + 1), 0.012, iron, 5);
   if (j === 2) k.bar(anchor(j), point((prev + d) * 0.5, 0, 5.36), 0.009, iron, 5);
  }
 }
}
