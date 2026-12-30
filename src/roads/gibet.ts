import type {Passage} from './passages';
import {Color} from 'three';
import {gibet} from './rail';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, color: Color) => void;
type Portal = (x: number, y: number, z: number, dx: number, dz: number, width: number) => void;

const {legs, length, level, width} = gibet;
const [west, east] = legs;

// The western 20 m grid spans both grassy banks. Cut only the track
// trough and the ramp up to the crown. Leave the street above intact.
export const gibetOpening = legs
 .map(({x, z, dx, dz, start, end}, i) => {
  const f = (v: number) => v.toFixed(7);
  return `{
 vec2 p=metres-vec2(${f(x)},${f(z)});
 vec2 axis=vec2(${f(dx)},${f(dz)});
 float d=dot(p,axis)+${f(start)};
 if(d>${f(i ? start - 0.01 : -64)} && d<${f(i ? length + 18 : end + 0.01)}
 && abs(dot(p,vec2(-axis.y,axis.x)))<(d<0.?5.8:${f(width + 0.08)})
 && courtHeight<${f(level(0) + 7.35)}-d*${f((level(0) - level(length)) / length)}) discard;
}`;
 })
 .join('\n');

export function lineGibet(
 face: Face,
 portal: Portal,
 stone: Color,
 bed: Color,
 inside: Color,
 grass: Color,
 ground: {height(x: number, z: number): number}
) {
 function at(u: number, h: number, d: number): Point {
  const b = d < east.start ? west : east;
  return [b.x + b.dx * (d - b.start) - b.dz * u, level(d) + h, b.z + b.dz * (d - b.start) + b.dx * u];
 }
 portal(...at(0, 0, 0), west.dx, west.dz, width);
 portal(...at(0, 0, length), -east.dx, -east.dz, width);
 // Inferred grass banks. Bridge the coarse western grid over the roof
 // until the measured ground clears the crown, then tuck under it.
 for (const side of [-1, 1]) {
  let prev: Point[] = [];
  for (const [d, h] of [
   [-65, 0.3],
   [-48, 2],
   [-29, 4.8],
   [-20, 4.2],
   [-9, 4.7],
   [-3, 6.5],
   [0, 7.8],
   [0.12, 8.51],
   [6, 8.78],
   [12, 8.1],
   [17, 7.6],
   [23, 7.2]
  ]) {
   const row: Point[] = [];
   if (d > 0) row.push(at(0, h, d), at(side * 4.45, h, d));
   else row.push(at(side * 2.8, 0.25, d), at(side * 4.45, h * 0.45, d));
   row.push(at(side * 6.5, d > 0 ? h - 0.55 : h, d));
   const [x, , z] = at(side * 13, 0, d);
   row.push([x, ground.height(x, z) - 0.35, z]);
   if (prev.length)
    for (let j = 0; j < 3; j++) {
     if (j === 0 && d === 0.12) continue;
     face(prev[j], prev[j + 1], row[j + 1], row[j], grass);
    }
   prev = row;
  }
 }
 const strip = (u: number, h: number, v: number, k: number, a: number, b: number, color: Color) =>
  face(at(u, h, a), at(v, k, a), at(v, k, b), at(u, h, b), color);
 for (const {start, end} of legs) {
  strip(-width, -0.09, width, -0.09, start, end, inside);
  for (const s of [-width, width]) strip(s, -0.1, s, 4, start, end, inside);
  for (let i = 0; i < 16; i++) {
   const a = (i * Math.PI) / 16,
    b = ((i + 1) * Math.PI) / 16;
   strip(width * Math.cos(a), 4 + 3.25 * Math.sin(a), width * Math.cos(b), 4 + 3.25 * Math.sin(b), start, end, inside);
  }
 }
 // Approximate retaining toes and shoulders beside the single line.
 for (const [a, b] of [
  [-65, 0],
  [length, length + 19]
 ]) {
  strip(-3.15, -0.09, 3.15, -0.09, a, b, bed);
  for (const s of [-1, 1]) strip(s * 2.8, -0.12, s * 2.8, 0.35, a, b, stone);
 }
}

export const passage: Passage = {
 opening: [1, gibetOpening],
 structure: [
  3,
  ({ground, face, arch, lining, stone}) =>
   lineGibet(face, arch, stone, lining, new Color(0x161619), new Color(0x7f905f), ground)
 ]
};
