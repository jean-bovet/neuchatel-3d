import type {Passage} from './passages';
import {Color} from 'three';
import type {CameraGround} from '../ground/cameraGround';
import {tunnelMesh} from './tunnelMesh.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors, steps 464078255, tunnel 114189053 and
// the first span of 114189051. Keep both ribbons beyond the fork.
export const ravinesPath = (id: number | undefined, span: number) =>
 id === 464078255 || (id === 114189051 && span === 1);

// SWISSIMAGE fixes the alignment only. swissALTI3D samples 485.1 m at
// the stair head, 478.4 at the north opening and 475.7 at the fork.
// Fit the estimated invert and rectangular section under the viewer's
// coarser 20 m surface, matching its levels at both open ends.
const head = 905.1,
 north = 931.48,
 south = 943.64,
 fork = 950.8;
const clearance = 2.55;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const centre = (z: number) =>
 z < north
  ? mix(-2660.61, -2660.19, (z - head) / (north - head))
  : z < south
    ? mix(-2660.19, -2657.8, (z - north) / (south - north))
    : mix(-2657.8, -2656.09, (z - south) / (fork - south));
const height = (z: number) =>
 z < north
  ? mix(56.62, 48.6, (z - head) / (north - head))
  : z < south
    ? mix(48.6, 47.4, (z - north) / (south - north))
    : mix(47.4, 48.04, (z - south) / (fork - south));

// Only cut the two open runs. The ballast and the terrain between
// the mouths keep their original triangles and camera surface.
const cut = (a: number, b: number) =>
 `if(metres.y>=${a}&&metres.y<=${b}&&abs(metres.x-mix(${centre(a)},${centre(b)},(metres.y-${a})/${(b - a).toFixed(2)}))<1.) discard;`;
export const ravinesOpening = cut(head, north) + cut(south, fork);

export function ravinesFloor(x: number, y: number, z: number) {
 if (z < head || z > fork || Math.abs(x - centre(z)) > 1) return;
 const h = height(z);
 if (z < north || z > south || y < h + clearance) return h;
}

export function ravinesPass(ground: Pick<CameraGround, 'height'>, face: Face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const lining: Face = (a, b, c, d, tint) => {
  const i = positions.length / 3;
  positions.push(...a, ...b, ...c, ...d);
  for (let j = 0; j < 4; j++) colors.push(tint.r, tint.g, tint.b);
  indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
 };
 const at = (z: number, w: number, y = height(z)): Point => [centre(z) + w, y, z];
 const stone = new Color(0xa79f92),
  tread = new Color(0xbeb7aa),
  riser = new Color(0x83786b);
 const roof = (z: number, w: number) => at(z, w, height(z) + clearance);
 const rim = (z: number, w: number) => at(z, w, ground.height(centre(z) + w, z) + 0.14);
 for (const z of [north, south]) face(roof(z, -1), roof(z, 1), rim(z, 1), rim(z, -1), stone);
 // The normal 1 m camera near plane reaches through a side wall when
 // turning. Back the returns and the lining inside the bank.
 const back = (z: number, w: number) => at(z, w * 2, ground.height(centre(z) + w * 2, z) - 0.04);
 for (const w of [-1, 1]) {
  for (const [a, b] of [
   [head, 910],
   [910, 930],
   [930, north],
   [south, 950],
   [950, fork]
  ]) {
   face(at(a, w, height(a) - 0.2), at(b, w, height(b) - 0.2), rim(b, w), rim(a, w), stone);
   face(at(a, w * 2, height(a) - 0.5), at(b, w * 2, height(b) - 0.5), back(b, w), back(a, w), stone);
  }
  lining(at(north, w), at(south, w), roof(south, w), roof(north, w), new Color(0x756f65));
 }
 lining(at(north, -1), at(north, 1), at(south, 1), at(south, -1), new Color(0x544e48));
 lining(roof(north, -1), roof(north, 1), roof(south, 1), roof(south, -1), new Color(0x383530));
 for (const w of [-1, 1])
  lining(at(north, w * 2), at(south, w * 2), back(south, w), back(north, w), new Color(0x645e56));
 lining(back(north, -1), back(north, 1), back(south, 1), back(south, -1), new Color(0x383530));
 face(at(south, -1), at(south, 1), at(fork, 1), at(fork, -1), tread);
 // The following ribbon starts perpendicular to the sloping centreline.
 const corner: Point = [-2657.064, ground.height(-2657.064, 951.032) + 0.08, 951.032];
 face(at(fork, -1), at(fork, 0), corner, at(fork, -1), tread);
 // Estimated 17 cm risers. Camera follows the continuous pitch line.
 for (let i = 0; i < 47; i++) {
  const a = mix(head, north, i / 47),
   b = mix(head, north, (i + 1) / 47);
  const left = at(b, -1, height(a)),
   right = at(b, 1, height(a));
  const l = at(b - 0.05, -1, height(a)),
   r = at(b - 0.05, 1, height(a));
  face(at(a, -1), at(a, 1), r, l, tread);
  face(l, r, right, left, riser);
  face(left, right, at(b, 1), at(b, -1), riser);
 }
 return tunnelMesh('Ravines-Dessus', positions, colors, indices);
}

export const passage: Passage = {
 floor: [26, ravinesFloor],
 opening: [12, ravinesOpening],
 gap: [6, (road, i) => ravinesPath(road.id, i)],
 draw: [22, ravinesPass, 200]
};
