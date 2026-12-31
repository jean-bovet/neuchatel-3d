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

// SWISSIMAGE fixes the alignment only. Heights above 429 m LN02 follow the
// swissTLM3D 2026-02 path axes: 481.01 at the head of the short flight,
// 479.20 at its foot, 478.62 and 478.19 at the two mouths, under rails near
// 481.9. The top and the fork keep the viewer's coarser 20 m ground, 0.6 m
// and 1.3 m above the survey, so both ends join the mapped paths without a
// step. Step counts, the 2.5 m headroom and the section are estimates.
const head = 905.1,
 stairs = 924.57,
 ramp = 928.71,
 north = 931.48,
 south = 943.64,
 landing = 946,
 fork = 950.8;
const profile = [
 [head, 56.62],
 [stairs, 52.01],
 [ramp, 50.2],
 [north, 49.62],
 [south, 49.19],
 [landing, 48.04],
 [fork, 48.04]
];
const clearance = 2.5;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const centre = (z: number) =>
 z < north
  ? mix(-2660.61, -2660.19, (z - head) / (north - head))
  : z < south
    ? mix(-2660.19, -2657.8, (z - north) / (south - north))
    : mix(-2657.8, -2656.09, (z - south) / (fork - south));
function height(z: number) {
 let i = 1;
 while (i < profile.length - 1 && z > profile[i][0]) i++;
 const [a, p] = profile[i - 1],
  [b, q] = profile[i];
 return mix(p, q, (z - a) / (b - a));
}

// Metres south of the axis of the southern track (37136448). Its ballast is
// 1.35 m wide on either side and its shoulder reaches the ground at 1.78 m.
const shoulder = (x: number, z: number) => (x + 2640.62) * 0.2858 + (z - 933.26) * 0.9583;
const shoulderZ = (w: number, s: number) => {
 const a = shoulder(centre(north) + w, north),
  b = shoulder(centre(south) + w, south);
 return mix(north, south, (s - a) / (b - a));
};

// The 20 m ground falls away from the southern track 2 m too early, below
// the surveyed soffit. An estimated abutment carries the bank at 481.1 m from
// the shoulder to the south mouth. The track itself keeps its level.
const cover = 937.6,
 top = 52.1;
export function ravinesBank(x: number, z: number) {
 if (z < cover || z >= south || Math.abs(x - centre(z)) > 2.02 || shoulder(x, z) < 1.5) return;
 return top;
}

// Cut the two open runs, and the ground that dips below the soffit from
// under the southern ballast to the abutment. The ballast and the ground
// north of it keep their original triangles and camera surface.
const cut = (a: number, b: number) =>
 `if(metres.y>=${a}&&metres.y<=${b}&&abs(metres.x-mix(${centre(a)},${centre(b)},(metres.y-${a})/${(b - a).toFixed(2)}))<1.) discard;`;
export const ravinesOpening = cut(head, north) + cut(cover, south) + cut(south, fork);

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
 // The abutment, its wing walls and the south headwall share one top.
 const rim = (z: number, w: number) => at(z, w, z === south ? top + 0.1 : ground.height(centre(z) + w, z) + 0.14);
 for (const z of [north, south]) face(roof(z, -1), roof(z, 1), rim(z, 1), rim(z, -1), stone);
 // The normal 1 m camera near plane reaches through a side wall when
 // turning. Back the returns and the lining inside the bank.
 const back = (z: number, w: number) => at(z, w * 2, ground.height(centre(z) + w * 2, z) - 0.04);
 for (const w of [-1, 1]) {
  for (const [a, b] of [
   [head, 910],
   [910, stairs],
   [stairs, ramp],
   [ramp, 930],
   [930, north],
   [south, landing],
   [landing, 950],
   [950, fork]
  ]) {
   face(at(a, w, height(a) - 0.2), at(b, w, height(b) - 0.2), rim(b, w), rim(a, w), stone);
   face(at(a, w * 2, height(a) - 0.5), at(b, w * 2, height(b) - 0.5), back(b, w), back(a, w), stone);
   // The headwall, and a 40 cm wing wall that falls from the abutment
   // to the ground beside the steps.
   if (a === south) {
    const edge = (z: number, y = rim(z, w)[1]) => at(z, w * 1.4, y);
    face(rim(a, w), edge(a), edge(b), rim(b, w), stone);
    face(edge(a, height(a) - 0.5), edge(b, height(b) - 0.5), edge(b), edge(a), stone);
    face(at(a, w, height(a) - 0.5), at(a, w * 2, height(a) - 0.5), at(a, w * 2, top + 0.1), rim(a, w), stone);
   }
  }
  lining(at(north, w), at(south, w), roof(south, w), roof(north, w), new Color(0x756f65));
  // Abutment side, then a wall under the ballast shoulder for the 3 m
  // over which the rail bed returns to the ground.
  const cap = (z: number, y = top + 0.1): Point => at(z, w * 2, y),
   base = (x: number, z: number) => ground.height(x + w * 0.05, z) - 0.3;
  const a = shoulderZ(w * 2, 1.5),
   [x, , z] = cap(shoulderZ(w * 2, 1.8)),
   u = x + w * 3.07,
   v = z - w * 0.91;
  face(
   cap(a, base(centre(a) + w * 2, a)),
   cap(south, base(centre(south) + w * 2, south + 0.05)),
   cap(south),
   cap(a),
   stone
  );
  face([x, base(x, z), z], [u, base(u, v), v], [u, base(u, v) + 0.4, v], [x, top + 0.1, z], stone);
 }
 face(
  at(shoulderZ(-2, 1.5), -2, top + 0.1),
  at(shoulderZ(2, 1.5), 2, top + 0.1),
  at(south, 2, top + 0.1),
  at(south, -2, top + 0.1),
  new Color(0x8f897c)
 );
 lining(at(north, -1), at(north, 1), at(south, 1), at(south, -1), new Color(0x544e48));
 lining(roof(north, -1), roof(north, 1), roof(south, 1), roof(south, -1), new Color(0x383530));
 for (const [a, b] of [
  [north, cover],
  [cover, south]
 ]) {
  const shell = (z: number, w: number) => at(z, w * 2, z > cover ? top - 0.04 : back(z, w)[1]);
  for (const w of [-1, 1]) lining(at(a, w * 2), at(b, w * 2), shell(b, w), shell(a, w), new Color(0x645e56));
  lining(shell(a, -1), shell(a, 1), shell(b, 1), shell(b, -1), new Color(0x383530));
 }
 for (const [a, b] of [
  [head, stairs],
  [ramp, north],
  [landing, fork]
 ])
  face(at(a, -1), at(a, 1), at(b, 1), at(b, -1), tread);
 // The following ribbon starts perpendicular to the sloping centreline.
 const corner: Point = [-2657.064, ground.height(-2657.064, 951.032) + 0.08, 951.032];
 face(at(fork, -1), at(fork, 0), corner, at(fork, -1), tread);
 // Estimated risers of about 16.5 cm. Camera follows the continuous pitch line.
 for (const [from, to, n] of [
  [stairs, ramp, 11],
  [south, landing, 7]
 ])
  for (let i = 0; i < n; i++) {
   const a = mix(from, to, i / n),
    b = mix(from, to, (i + 1) / n);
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
 deck: [7, ravinesBank],
 opening: [12, ravinesOpening],
 gap: [6, (road, i) => ravinesPath(road.id, i)],
 draw: [22, ravinesPass, 200]
};
