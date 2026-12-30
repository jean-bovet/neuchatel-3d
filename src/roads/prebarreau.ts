import type {Passage} from './passages';
import * as T from 'three';
import type {CameraGround} from '../ground/cameraGround';
import {boreLength as length, borePoint as at, prebarreau, tunnelFloor} from './rail';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: T.Color) => void;

// The surveyed axis runs uphill from Évole. Keep the published semicircular
// cross-section vertical, with the footways just inside the springing.
export function prebarreauTunnel(ground: CameraGround, face: Face) {
 const segments = 20;
 const arch = (i: number, r: number, d: number) =>
  at(-r * Math.cos((i * Math.PI) / segments), r * Math.sin((i * Math.PI) / segments), d);
 const concrete = new T.Color(0x807d74),
  edge = new T.Color(0x85827a),
  bank = new T.Color(0x998d75);
 const moss = new T.Color(0x556040),
  retaining = new T.Color(0x706f62);
 for (const [, , , sign, west, front] of prebarreau) {
  const start = sign > 0 ? 0 : length;
  // South: a projecting, obliquely cut concrete hood. North: a nearly
  // flush ring with a reinforced retaining wall above the bridge.
  const lip = (i: number, r: number) =>
   arch(i, r, start - sign * (sign > 0 ? 2.1 : 0.35) * Math.sin((i * Math.PI) / segments));
  const back = (i: number) => arch(i, 7.8, start + sign * 1.4);
  const shelf = (i: number) => at(i - 10, sign > 0 ? 8.1 : 14.2, start + sign * 1.4);
  const rim = (i: number, high = true): Point => {
   const a = west + i,
    z0 = front - (high ? sign * 4 : 0);
   return [a, ground.height(a, z0), z0];
  };
  for (let i = 0; i < segments; i++) {
   const j = i + 1;
   face(lip(i, 6.95), lip(j, 6.95), lip(j, 7.8), lip(i, 7.8), i % 4 ? concrete : edge);
   face(lip(i, 7.8), lip(j, 7.8), back(j), back(i), concrete);
   face(lip(i, 6.95), lip(j, 6.95), arch(j, 6.95, start), arch(i, 6.95, start), bank);
   face(back(i), back(j), shelf(j), shelf(i), sign > 0 ? bank : retaining);
   face(shelf(i), shelf(j), rim(j), rim(i), moss);
  }
  for (const i of [0, segments]) {
   const foot = rim(i, false);
   face(foot, rim(i), shelf(i), back(i), sign > 0 ? bank : moss);
   face(foot, back(i), lip(i, 7.8), lip(i, 7.8), bank);
   face(foot, lip(i, 7.8), lip(i, 6.95), [foot[0], foot[1] - 1, foot[2]], bank);
  }
  if (sign < 0) {
   const rib = (left: number, right: number, low: number, high: number, d: number) => {
    const a = at(left, low, d),
     b = at(right, low, d),
     c = at(right, high, d),
     e = at(left, high, d);
    face(a, b, c, e, edge);
    face(e, c, at(right, high, length - 1.4), at(left, high, length - 1.4), concrete);
    for (const u of [left, right])
     face(at(u, low, d), at(u, high, d), at(u, high, length - 1.4), at(u, low, length - 1.4), concrete);
   };
   for (let u = -8; u <= 8; u += 4)
    rib(u - 0.19, u + 0.19, Math.sqrt(Math.max(0, 7.8 ** 2 - u * u)), 14.2, length - 0.9);
   for (const h of [8.1, 11, 13.8]) rib(-10, 10, h, h + 0.4, length - 1);
   // Concrete parapet along the east edge of the bridge.
   const end = length + 14;
   face(at(6.9, -0.4, length), at(6.9, 1, length), at(6.9, 1.3, end), at(6.9, -0.4, end), concrete);
   face(at(6.9, 1, length), at(7.2, 1, length), at(7.2, 1.3, end), at(6.9, 1.3, end), concrete);
   face(at(7.2, -0.4, length), at(7.2, 1, length), at(7.2, 1.3, end), at(7.2, -0.4, end), concrete);
   face(at(6.9, -0.4, end), at(6.9, 1.3, end), at(7.2, 1.3, end), at(7.2, -0.4, end), edge);
  } else {
   const paint = new T.Color(0xe0dfce);
   for (const u of [1.56, 1.82, -1.83]) {
    const d = u < 0 ? -4 : -9;
    const line = (a: number, b: number): Point => {
     const p = at(a, 0, b);
     p[1] = ground.height(p[0], p[2]) + 0.154;
     return p;
    };
    for (let j = 0; j > d; j--) face(line(u, j), line(u + 0.14, j), line(u + 0.14, j - 1), line(u, j - 1), paint);
   }
  }
 }

 // The rock blocks direct sunlight. Bake the light falloff from both
 // ends into one interior mesh, including the two strips of lamps.
 const vertices: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 function quad(a: Point, b: Point, c: Point, d: Point, tint: number, l = 1, r = l) {
  const i = vertices.length / 3,
   color = new T.Color(tint);
  vertices.push(...a, ...b, ...c, ...d);
  for (const f of [l, l, r, r]) colors.push(color.r * f, color.g * f, color.b * f);
  indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
 }
 const strip = (u: number, v: number, h: number, a: number, b: number, tint: number, l = 1, r = l) =>
  quad(at(u, h, a), at(v, h, a), at(v, h, b), at(u, h, b), tint, l, r);
 const light = (d: number) => 0.22 + 0.49 * Math.exp(-Math.min(d, length - d) / 7);
 const cuts = [0, 2, 6, 13, 25, length - 25, length - 13, length - 6, length - 2, length];
 for (let k = 1; k < cuts.length; k++) {
  const a = cuts[k - 1],
   b = cuts[k],
   l = light(a),
   r = light(b);
  for (let i = 0; i < segments; i++) {
   const n = Math.min(i, segments - 1 - i);
   const tint = n < 4 ? 0xc9c8c2 : n === 6 ? 0x353737 : 0x797872;
   // Face inward so the desktop occlusion pass sees the lining too.
   quad(arch(i + 1, 6.95, a), arch(i, 6.95, a), arch(i, 6.95, b), arch(i + 1, 6.95, b), tint, l, r);
  }
  strip(-5.25, 5.25, 0, a, b, 0x646566, l, r);
  for (const s of [-1, 1]) {
   const u = s * 5.25;
   strip(Math.min(u, s * 6.95), Math.max(u, s * 6.95), 0.16, a, b, 0x999589, l, r);
   quad(at(u, 0, a), at(u, 0.16, a), at(u, 0.16, b), at(u, 0, b), 0xc8c3b7, l, r);
   strip(1.75 + s * 0.13 - 0.065, 1.75 + s * 0.13 + 0.065, 0.018, a, b, 0xe2e1d6, l, r);
  }
 }
 for (let d = 0; d < length - 3; d += 7) {
  strip(-1.83, -1.67, 0.02, d, d + 3, 0xe2e1d6, light(d), light(d + 3));
  for (const i of [6.5, 13.5])
   quad(
    arch(i - 0.12, 6.88, d),
    arch(i + 0.12, 6.88, d),
    arch(i + 0.12, 6.88, d + 1.8),
    arch(i - 0.12, 6.88, d + 1.8),
    0xfff5d8,
    3
   );
 }
 const geo = new T.BufferGeometry();
 geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
 geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
 geo.setIndex(indices);
 geo.computeVertexNormals();
 const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({vertexColors: true, side: T.DoubleSide}));
 mesh.name = 'Tunnel de Prébarreau';
 return mesh;
}

export const passage: Passage = {
 floor: [0, tunnelFloor],
 structure: [0, ({group, ground, face}) => group.add(prebarreauTunnel(ground, face))],
 details: {mouths: prebarreau}
};
