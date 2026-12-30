import type {Passage} from './passages';
import {Color} from 'three';
import type {CameraGround} from '../ground/cameraGround';
import {tunnelMesh} from './tunnelMesh.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors, 146813574 → 146813577 → 146813581.
// SWISSIMAGE shows the switchback. swissALTI3D gives about 478.5 and
// 479 LN02 just outside the bridge. Width and rectangular section estimated.
const length = Math.hypot(8.83, 8.36),
 u = 8.83 / length,
 v = 8.36 / length;
const along = (x: number, z: number) => (2148.27 - x) * u - (1532.55 + z) * v;
const across = (x: number, z: number) => (x - 2148.27) * v - (1532.55 + z) * u;
const level = (s: number) => 49.5 + (0.45 * s) / length + Math.max(0, s - length) * 0.19;
const at = (s: number, w: number, y = level(s)): Point => [2148.27 - u * s + v * w, y, -1532.55 - v * s - u * w];

const step = 20 / 7,
 west = 2130 + 2 * step,
 north = -1550 + 2 * step;
export function bouvierCells(add: (x: number, z: number) => void) {
 for (const x of [2130, 2150]) for (const z of [-1550, -1530]) add(x, z);
}
export function bouvierCut(x: number, z: number, w = 1, h = 1) {
 return (
  x < west + 6 * step - 0.01 && x + w * step > west + 0.01 && z < north + 6 * step - 0.01 && z + h * step > north + 0.01
 );
}

export function bouvierDeck(x: number, z: number) {
 if (Math.abs(x - 2144) > 7 || Math.abs(z + 1537) > 7) return;
 const s = along(x, z),
  w = Math.abs(across(x, z));
 if (Math.abs(s - 6) < 4 && w < 4.4) return 53.3;
 if (s >= -0.001 && s <= length + 0.001 && w <= 1.001) return 53.17;
}

export function bouvierFloor(x: number, y: number, z: number) {
 if (x < 2135 || x > 2154 || z < -1546 || z > -1527 || y >= 52.5) return;
 const s = along(x, z);
 if (s >= -5 && s <= length + 4 && Math.abs(across(x, z)) <= 1.001) return level(s);
}

// Only adjust the ends of the two existing ribbons, before the first turn.
export function bouvierPath(id: number | undefined, x: number, z: number) {
 if (id !== 146813574 && id !== 146813581) return;
 const s = along(x, z);
 if (s >= -5 && s <= length + 4 && Math.abs(across(x, z)) < 1.1) return level(s) + 0.025;
}

export function bouvierPass(ground: Pick<CameraGround, 'height'>, face: Face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const stone = new Color(0xa69e90),
  bank = new Color(0x496642),
  gravel = new Color(0x817d72);
 const ceiling = 52.5,
  top = 53.17;
 const lining = (w: number, h: number, q: number, k: number, tint: number) => {
  const i = positions.length / 3,
   c = new Color(tint);
  for (const s of [0, 5, length]) {
   positions.push(...at(s, w, h || level(s)), ...at(s, q, k || level(s)));
   const light = s === 5 ? 0.51 : 1;
   for (let j = 0; j < 2; j++) colors.push(c.r * light, c.g * light, c.b * light);
  }
  for (const n of [i, i + 2]) indices.push(n, n + 1, n + 2, n + 1, n + 2, n + 3);
 };
 lining(-1, 0, 1, 0, 0x73695d);
 lining(-1, ceiling, 1, ceiling, 0x474340);
 // In orbit mode the metre-deep near plane can pass through the soffit.
 lining(-1, 53, 1, 53, 0x474340);
 face(at(0, -1, top), at(0, 1, top), at(length, 1, top), at(length, -1, top), gravel);
 const rim = (i: number, j: number): Point => {
  const x = west + i * step,
   z = north + j * step;
  return [x, ground.height(x, z), z];
 };
 for (const w of [-1, 1]) {
  lining(w, 0, w, 50.12, 0x62594e);
  lining(w, 50.12, w, ceiling, 0x978d7e);
  // Back the lining outside the near plane of a camera against the wall.
  const back = 2.12 * w;
  face(at(0, back, 49), at(length, back, 49), at(length, back, 52.1), at(0, back, 52.1), stone);
  face(at(0, back, 52.1), at(length, back, 52.1), at(length - 2, back, 52.8), at(2, back, 52.8), stone);
  const corner = w > 0 ? rim(6, 0) : rim(0, 6);
  const mid = at(6, w, top);
  for (const s of [0, length]) {
   const end = s ? length + 3.45 : -4,
    foot = at(end, w),
    lip = at(s, w, top),
    n = s ? 0 : 6,
    edge = (i: number) => ((s ? w > 0 : w < 0) ? rim(i, n) : rim(n, i));
   face(at(s, w), foot, foot, lip, stone);
   face(at(s, back, 49), at(end, back, 49), at(end, back, foot[1] - 0.8), at(s, back, 52.1), stone);
   face(mid, lip, corner, mid, gravel);
   // Return to every vertex of the original graded grid around the cut.
   for (let j = 0; j < 6; j++) {
    const a = s ? j : 6 - j,
     b = s ? j + 1 : 5 - j;
    const p = j < 2 ? foot : lip;
    face(p, edge(a), edge(b), p, bank);
    if (j === 2) face(foot, edge(a), lip, foot, bank);
   }
  }
 }
 for (const s of [0, length]) {
  const end = s ? length + 3.45 : -4,
   corner = s ? rim(0, 0) : rim(6, 6);
  face(at(s, -1, ceiling), at(s, 1, ceiling), at(s, 1, top), at(s, -1, top), stone);
  face(at(s, -1), at(s, 1), at(end, 1), at(end, -1), gravel);
  face(at(end, -1), at(end, 1), corner, corner, gravel);
 }
 return tunnelMesh('Paul-Bouvier', positions, colors, indices);
}

export const passage: Passage = {
 floor: [23, bouvierFloor],
 minimum: [3, bouvierDeck],
 cells: [1, bouvierCells],
 portal: [3, cut => cut.open, bouvierCut],
 join: [2, bouvierPath],
 draw: [19, bouvierPass, 200]
};
