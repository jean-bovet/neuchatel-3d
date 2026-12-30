import type {Passage} from './passages';
import type {CameraGround} from '../ground/cameraGround';
import {champAxis, champLevel} from './rail';
import {vault, type lineRailBores} from './railBores';

const x = 2965.55,
 z = champAxis(x),
 y = champLevel(x);
const dx = 30.47 / Math.hypot(30.47, 20.82),
 dz = (-20.82 / 30.47) * dx;
const width = 2.65;

// The 20 m terrain bridges the rock cutting. Preserve the surface beyond
// the portal and cut only the open approach, up to the plane of the arch.
export const champOpening = `
 if (metres.x > 2749.6 && metres.x < 2968.) {
  vec2 p=metres-vec2(2965.55,-2028.13);
  float u=metres.x<2862.11 ? metres.y+1948.91+(metres.x-2862.11)*.70874 : p.y+p.x*.76585;
  if(abs(u)<min(4.16,2.15+(metres.x-2749.6)*.112) && dot(p,vec2(.82565,-.56418))<0.) discard;
 }`;

type Point = [number, number, number];
export function champreveyres(
 ground: CameraGround,
 ...[face, portal, lining, ballast]: Parameters<typeof lineRailBores>
) {
 const lip = (u: number, h: number): Point => [x - dz * u, y + h, z + dx * u];
 // Skew the last ring to the tile edge. The eastern portal is outside it.
 const edge = (u: number, h: number): Point => [2990, champLevel(2990) + h, champAxis(2990) + u / dx];
 portal(x, y, z, dx, dz, width);
 vault((u, h, v, k) => face(lip(u, h), lip(v, k), edge(v, k), edge(u, h), lining), width);
 face(lip(-3, -0.09), lip(3, -0.09), edge(3, -0.09), edge(-3, -0.09), lining);
 // Occlude distant scenery at the map cut, 30 m inside the hill.
 face(edge(-3, -0.2), edge(3, -0.2), edge(3, 7.4), edge(-3, 7.4), lining.clone().multiplyScalar(0.07));
 const stone = ballast.clone().multiplyScalar(1.55);
 // Close the gap between the coping and the steep ground on the high side.
 for (let i = -4; i < 4; i++) {
  const bank = (u: number): Point => {
   const [px, , pz] = lip(u, 0);
   return [px, Math.max(y + 8.45, ground.height(px, pz) + 0.06), pz];
  };
  face(lip(i, 8.43), lip(i + 1, 8.43), bank(i + 1), bank(i), stone);
 }

 // Approximate exposed rock and the shoulders of the ballast. Return the
 // top into the sampled slope on each side, including over low grid cells.
 for (const side of [-1, 1]) {
  let previous: Point[] = [];
  for (let i = 0; i <= 72; i++) {
   const a = 2749.6 + ((x - 2749.6) * i) / 72;
   // Taper the shoulders into the narrower existing embankment.
   const point = (u: number, h: number): Point =>
    i === 72 ? lip(u * side, h) : [a, champLevel(a) + h, champAxis(a) + u * side * (0.65 + Math.min(6, i) * 0.1)];
   const [px, base, pz] = point(3.5, 0);
   const h = Math.max(0.2, ground.height(px, pz) - base + 0.65);
   const joint = Math.sin(i * 31.7 + side);
   const row = [
    point(0, -0.09),
    point(3.1, -0.09),
    point(3.1, -5),
    point(3.05, 0.12),
    point(3.19 + joint * 0.18, h * (0.36 + 0.12 * joint)),
    point(3.48 - joint * 0.13, h * 0.85),
    point(3.63, h),
    point(4.2, h - 0.5),
    point(4.2, -5)
   ];
   if (!previous.length) {
    face(row[0], row[1], row[2], point(0, -5), ballast);
    face(row[2], row[3], row[6], row[8], stone);
   } else
    for (let j = 1; j < row.length; j++)
     face(
      previous[j - 1],
      previous[j],
      row[j],
      row[j - 1],
      j <= 2 ? ballast : j === 3 ? stone : ballast.clone().multiplyScalar(1 + 0.14 * Math.cos(i * 3.6 + j * 7))
     );
   previous = row;
  }
 }
}

export const passage: Passage = {
 opening: [2, champOpening],
 structure: [2, ({ground, face, arch, iron, lining}) => champreveyres(ground, face, arch, iron, lining)]
};
