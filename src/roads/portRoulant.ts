import type {Passage} from './passages';
import * as T from 'three';
import {tunnelMesh} from './tunnelMesh.ts';
import type {Geography} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: T.Color) => void;

// OSM 37323360 (© OpenStreetMap contributors). Distance from the SW
// mouth and offset towards the lake, in metres. Stop in the open cut.
const x = -1521.62,
 z = 883.96,
 length = Math.hypot(36.33, 45.87);
const east = 36.33 / length,
 north = 45.87 / length;
const plan = (d: number, u = 0) => [x + east * d + north * u, z - north * d + east * u];
const level = (d: number) =>
 d < 0
  ? -2.2 - d * 0.017
  : d < length
    ? -2.2 + (0.13 * d) / length
    : -2.07 + 0.014 * (d - length) + 0.00014 * (d - length) ** 2;
const width = 5,
 height = 4.85;

export function roulantApproach(road: Geography['roads'][number]) {
 // Keep one straight segment at each seam so roadOffsets has the same normal.
 if (road.id === 35406654) return {...road, points: [...road.points.slice(0, -3), plan(-64), plan(-60)]};
 if (road.id === 37323361) return {...road, points: [plan(120), plan(124), ...road.points.slice(2)]};
 return road;
}

// The lake reflector extends inland, above the surveyed carriageway.
// Continue the same footprint to the existing road's zero crossings,
// so the reflector cannot poke up through either below-datum join.
export function roulantOpening(water = false) {
 return `{
 vec2 delta=${water ? 'p' : 'metres'}-vec2(${x},${z});
 vec2 direction=vec2(${east.toFixed(8)},-${north.toFixed(8)});
 float along=dot(delta,direction);
 if(along>${water ? '-83.' : '-60.'} && along<${water ? '139.' : '120.'} && abs(dot(delta,vec2(-direction.y,direction.x)))<${width}.
 ${water ? '' : '&& (along<0. || along>' + length.toFixed(6) + ' || courtHeight<3.1)'}) discard;
 }`;
}

export function roulantFloor(a: number, y: number, b: number) {
 if (a < -1565 || a > -1440 || b < 785 || b > 936) return;
 const d = (a - x) * east - (b - z) * north,
  u = (a - x) * north + (b - z) * east;
 const h = level(d);
 if (d >= -60 && d <= 120 && Math.abs(u) < width && y >= h - 1 && y < h + height) return h;
}

export function portRoulant(ground: CameraGround, face: Face) {
 const stone = new T.Color(0x525452),
  edge = new T.Color(0x82837e),
  green = new T.Color(0x536341);
 const point = (d: number, u: number, h: number): Point => {
  const [a, b] = plan(d, u);
  return [a, h, b];
 };
 const rim = (d: number, u: number) => {
  const [a, b] = plan(d, u);
  return ground.height(a, b);
 };
 // Flat concrete lintel in the 2008 SW approach photograph. Approximate
 // dimensions and NE profile. SWISSIMAGE gives only the rounded plan.
 for (const [d, s] of [
  [0, -1],
  [length, 1]
 ]) {
  const top = level(d) + height;
  const lip = (u: number, h: number) => point(d + s * (s > 0 ? 1.6 : 0.55) * (1 - (u / width) ** 2), u, top + h);
  for (let u = -width; u < width; u += 2.5) {
   const v = u + 2.5;
   face(point(d, u, top), point(d, v, top), lip(v, 0), lip(u, 0), stone);
   face(lip(u, 0), lip(v, 0), lip(v, 0.78), lip(u, 0.78), edge);
   face(lip(u, 0.78), lip(v, 0.78), point(d - s * 16, v, 3.32), point(d - s * 16, u, 3.32), green);
  }
  for (const u of [-width, width]) {
   const back = d - s * 16;
   face(lip(u, 0.78), point(back, u, 3.32), point(back, u, top - 0.1), lip(u, 0), stone);
  }
 }
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const rows = [-60, -40, -26, -12, 0, 8, length - 8, length, 70, 82, 95, 106, 115, 120];
 for (let i = 1; i < rows.length; i++) {
  const a = rows[i - 1],
   b = rows[i],
   inside = a >= 0 && b <= length;
  function strip(u: number, v: number, h: number, k: number, tint: number, lamp = false, start = a, end = b) {
   const j = positions.length / 3,
    c = new T.Color(tint);
   for (const d of [start, end]) {
    const f = lamp ? 1.8 : 0.72 - 0.46 * Math.max(0, Math.min(1, d / 8, (length - d) / 8));
    for (const [offset, lift] of [
     [u, h],
     [v, k]
    ]) {
     const join = d === -60 || d === 120;
     positions.push(...point(d, offset, (join ? rim(d, offset) + 0.115 : level(d)) + lift));
     colors.push(c.r * f, c.g * f, c.b * f);
    }
   }
   indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3);
  }
  if (i === 1 || i === rows.length - 1) {
   // Match the centre vertex as well as the shoulders of the network ribbon.
   strip(-3.5, 0, 0, 0, 0x616367);
   strip(0, 3.5, 0, 0, 0x616367);
  } else strip(-3.5, 3.5, 0, 0, 0x616367);
  for (let start = Math.ceil(a / 10) * 10; start < b; start += 10)
   strip(-0.07, 0.07, 0.028, 0.028, 0xedece4, false, start, Math.min(start + 3, b));
  if (inside) {
   strip(width, -width, height, height, 0x55544e);
   strip(-3.1, -3.26, height - 0.04, height - 0.04, 0xffe9bb, true);
  }
  for (const s of [-1, 1]) {
   const u = width * s,
    v = 3.5 * s;
   strip(v, u, 0, 0.1, 0x878982);
   strip(3.2 * s - 0.07, 3.2 * s + 0.07, 0.018, 0.018, 0xe2dfd2);
   if (inside) strip(u, u, s < 0 ? height : 0.1, s < 0 ? 0.1 : height, 0xbfbdb6);
   else {
    const crest = (d: number) =>
     Math.max(level(d) + 0.8, rim(d, u) + 0.28, d === length || (d === 0 && s > 0) ? level(d) + height + 0.78 : -2);
    const wall = (d: number) => point(d, u, crest(d));
    const foot = (d: number) => point(d, u, Math.min(level(d), rim(d, u)) - 0.3);
    face(foot(a), foot(b), wall(b), wall(a), stone);
    const base = (d: number, lift: number) => point(d, u - s * 0.04, level(d) + lift);
    face(base(a, -0.1), base(b, -0.1), base(b, 0.75), base(a, 0.75), edge);
    face(wall(a), wall(b), point(b, u + s * 0.35, crest(b)), point(a, u + s * 0.35, crest(a)), edge);
   }
  }
 }
 return tunnelMesh('Port-Roulant', positions, colors, indices);
}

export const passage: Passage = {
 floor: [33, roulantFloor],
 opening: [4, roulantOpening],
 approach: [8, roulantApproach],
 structure: [6, ({group, ground, face}) => group.add(portRoulant(ground, face))]
};
