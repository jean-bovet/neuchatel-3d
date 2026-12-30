import type {Passage} from './passages';
import {railBores} from './rail';
import type {Color} from 'three';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, color: Color) => void;
type Portal = (x: number, y: number, z: number, dx: number, dz: number, width: number) => void;

// Footway 32148378 crosses the north arch on the seam between grids.
// Grade after blending and drop the east bank outside the wing wall.
export function railCrown(x: number, z: number, height: number) {
 if (x < -986 || x > -966 || z < 66 || z > 70) return height;
 return Math.max(height, z === 70 ? 54.5 : 54.1 - Math.max(0, x + 974) * 0.38);
}

// The same local frame drives the cut and the lining. Keep the surveyed
// ground above the arch, including the footway and the road on the ridge.
export const railOpenings = railBores
 .map(b => {
  const f = (n: number) => n.toFixed(6);
  return `{
  vec2 p=metres-vec2(${f(b.x)},${f(b.z)});
  vec2 axis=vec2(${f(b.dx)},${f(b.dz)});
  float d=dot(p,axis);
  if(d > -12. && d < ${f(b.length + 12)} && abs(dot(p,vec2(-axis.y,axis.x))) < ${f(b.width + 0.12)}
     && (d < ${f(b.start)} || courtHeight < ${f(b.level(0) + 7.5)} + d*${f(b.level(1) - b.level(0))})) discard;
 }`;
 })
 .join('\n');

export function vault(strip: (u: number, h: number, v: number, k: number) => void, width: number) {
 for (const side of [-1, 1]) strip(side * width, -0.2, side * width, 4);
 for (let i = 0; i < 16; i++) {
  const a = (i * Math.PI) / 16,
   c = ((i + 1) * Math.PI) / 16;
  strip(width * Math.cos(a), 4 + 3.25 * Math.sin(a), width * Math.cos(c), 4 + 3.25 * Math.sin(c));
 }
}

export function lineRailBores(face: Face, portal: Portal, lining: Color, ballast: Color) {
 for (const b of railBores) {
  const {dx, dz, width, start, end} = b;
  const at = (u: number, h: number, d: number): Point => [b.x + dx * d - dz * u, b.level(d) + h, b.z + dz * d + dx * u];
  portal(...at(0, 0, start), dx, dz, width);
  portal(...at(0, 0, end), -dx, -dz, width);
  const strip = (u: number, h: number, v: number, k: number, from = start, to = end, color = lining) =>
   face(at(u, h, from), at(v, k, from), at(v, k, to), at(u, h, to), color);
  for (const [a, c] of [
   [-13, start],
   [start, b.length],
   [b.length, b.length + 13]
  ])
   strip(-width - 0.5, -0.09, width + 0.5, -0.09, a, c, a === start ? lining : ballast);
  vault(strip, width);
 }
}

export const passage: Passage = {
 opening: [0, railOpenings],
 structure: [1, ({face, arch, iron, lining}) => lineRailBores(face, arch, iron, lining)],
 details: {crown: railCrown}
};
