import type {Passage} from './passages';
import {Color} from 'three';
import type {CameraGround} from '../ground/cameraGround';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;
type Ground = Pick<CameraGround, 'height'>;

// The public arcade under Faubourg de l'Hôpital 1, 3 and 5, mapped as way
// 129222128 (© OpenStreetMap contributors) up to Passage Max-Meuron.
// The three street fronts are the surveyed walls, each [x, z, x, z, soffit].
// Photographs show square bays at number 1 and a round arch at the eastern
// corner. Interpreted: level soffits about 3.3 m above the pavement, the
// pier spacing, round arches along 3 as well, shop windows on the back wall
// and both ends open. The depth is the surveyed 3.86 m return at the western
// corner. The two mapped ways east of the passage are not opened: no
// photograph places an arcade there.
const fronts = [
 [183.88, -178.05, 210.48, -188.25, 11.1],
 [211.16, -188.05, 223.93, -193.13, 10.8],
 [223.75, -193.53, 246.59, -203.69, 10.5]
];
const depth = 3.86,
 length = Math.hypot(62.71, 25.64),
 ux = 62.71 / length,
 uz = -25.64 / length;
// Metres along the chord of the front and into the building from it.
const along = (x: number, z: number) => (x - 183.88) * ux + (z + 178.05) * uz,
 into = (x: number, z: number) => (x - 183.88) * uz - (z + 178.05) * ux;
const starts = fronts.map(([x, z]) => along(x, z)),
 run = (s: number) => (s < starts[1] ? 0 : s < starts[2] ? 1 : 2);
// Each front as a line in that frame: into = lines[i][0] + lines[i][1] * along.
const lines = fronts.map(([x, z, a, b], i) => {
 const slope = (into(a, b) - into(x, z)) / (along(a, b) - starts[i]);
 return [into(x, z) - slope * starts[i], slope];
});
const front = (i: number, s: number) => lines[i][0] + lines[i][1] * s;
/** The soffit over a point of the walk, undefined anywhere else. */
export function meuronSoffit(x: number, z: number, margin = 0, back = margin) {
 const s = along(x, z),
  w = into(x, z);
 if (s < -margin || s > length + margin || w > depth + back) return;
 const i = run(s);
 if (w >= front(i, s) - margin) return fronts[i][4];
}
/** Where the surveyed walls are not drawn: fronts, returns and party walls below the soffit. */
export const meuronOpen = (x: number, y: number, z: number) => y < (meuronSoffit(x, z, 0.3, 0) ?? -1);
const n = (v: number) => v.toFixed(4);
/** The same test for the wall shader, joined to `wallOpenings`. */
export const meuronOpening = `{vec2 o=vCityPos.xz-vec2(183.88,-178.05);float s=dot(o,vec2(${n(ux)},${n(uz)})),w=dot(o,vec2(${n(uz)},${n(-ux)}));
vec3 r=${lines.map(([c, m], i) => (i < 2 ? `s<${n(starts[i + 1])}?` : '') + `vec3(${n(c)},${n(m)},${n(fronts[i][4])})`).join(':')};
if(s>-.3&&s<${n(length + 0.3)}&&w<${n(depth)}&&w>r.x+r.y*s-.3&&vCityPos.y<r.z)discard;}
`;

let drawn: Ground | undefined;
/**
 * The pavement under the arcade is the graded ground itself. A camera moved
 * by hand stops a metre before a building, so the walk starts 1.6 m out.
 */
export function meuronFloor(x: number, y: number, z: number) {
 if (!drawn || x < 180 || x > 249 || z > -175 || z < -210) return;
 const soffit = meuronSoffit(x, z, 1.6, 0);
 if (soffit !== undefined && y < soffit) return drawn.height(x, z);
}
const corner = (s: number, w: number): [number, number] => [183.88 + ux * s + uz * w, -178.05 + uz * s - ux * w];
/**
 * A camera walked in by hand stays 1.2 m off the shop wall and round both its
 * ends: the view starts 1 m ahead of the eye, and would open the wall.
 */
export function meuronKeep(p: {x: number; y: number; z: number}, free: boolean) {
 if (free || meuronFloor(p.x, p.y, p.z) === undefined) return;
 const s = along(p.x, p.z),
  past = s - Math.max(0, Math.min(length, s)),
  off = into(p.x, p.z) - depth - 1e-6,
  push = 1.2 / Math.hypot(past, off) - 1;
 if (push > 0) [p.x, p.z] = corner(s + past * push, depth + off * (1 + push));
}

export function meuronPass(ground: Ground, face: Face) {
 drawn = ground;
 const stone = new Color(0xc2b9a0),
  shade = new Color(0x9d9684),
  ceiling = new Color(0xa39d8c),
  glass = new Color(0x2a3037);
 const at = (s: number, w: number, y?: number): Point => {
  const [x, z] = corner(s, w);
  return [x, y ?? ground.height(x, z) - 0.4, z];
 };
 const lift = ([x, , z]: Point, y: number): Point => [x, y < 4 ? ground.height(x, z) + y : y, z];
 // Foot below the pavement, head at the soffit, or a band between two heights.
 const wall = (a: Point, b: Point, top: number, foot?: number, tint = stone) =>
  face(foot ? lift(a, foot) : a, foot ? lift(b, foot) : b, lift(b, top), lift(a, top), tint);
 fronts.forEach(([x, z, a, b, soffit], i) => {
  const from = starts[i],
   to = i ? along(a, b) : 29.05,
   bays = Math.round(Math.hypot(a - x, b - z) / (i ? 3.3 : 4)),
   pitch = (along(a, b) - from - 0.8) / bays;
  // Neither end wall is square to the front: stop the shop wall on each.
  const west = i ? from : 0.13,
   east = i > 1 ? to - 0.43 : to;
  face(
   at(from, front(i, from), soffit),
   at(to, front(i, to), soffit),
   at(east, depth, soffit),
   at(west, depth, soffit),
   ceiling
  );
  wall(at(west, depth), at(east, depth), soffit, undefined, shade);
  // The beam where the next, lower soffit starts.
  if (i) wall(at(from, front(i, from)), at(from, depth), fronts[i - 1][4], soffit);
  for (let k = 0; k <= bays; k++) {
   const s = from + 0.4 + pitch * k,
    corners = [
     [-0.4, 0],
     [0.4, 0],
     [0.4, 0.6],
     [-0.4, 0.6]
    ].map(([u, v]) => at(s + u, front(i, s + u) + v));
   corners.forEach((c, n) => wall(c, corners[(n + 1) % 4], soffit));
   if (!k) continue;
   wall(at(s - pitch + 1, depth - 0.05), at(s - 1, depth - 0.05), 2.7, 0.5, glass);
   // Round arches at 3 and 5, in six chords, with their 0.6 m reveal.
   const r = pitch / 2 - 0.4,
    arc = (n: number, v = 0): Point => {
     const t = s - pitch / 2 - r * Math.cos((n * Math.PI) / 6);
     return at(t, front(i, t) + v, soffit - 0.12 - r + r * Math.sin((n * Math.PI) / 6));
    };
   for (let n = 0; i && n < 6; n++) {
    for (const v of [0, 0.6])
     face(arc(n, v), arc(n + 1, v), lift(arc(n + 1, v), soffit), lift(arc(n, v), soffit), v ? shade : stone);
    face(arc(n), arc(n + 1), arc(n + 1, 0.6), arc(n, 0.6), shade);
   }
  }
 });
}

export const passage: Passage = {
 floor: [11, meuronFloor],
 keep: [1, meuronKeep],
 structure: [10, ({ground, face}) => meuronPass(ground, face)]
};
