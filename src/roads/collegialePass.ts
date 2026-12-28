import {Color} from 'three';
import {passageKeep} from './passageOutline.ts';

type Point = [number, number, number];
type Spot = [number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint?: Color) => void;

// © OpenStreetMap contributors, way 114541530 (tunnel=yes): the gatehouse of
// the Château, between the Collégiale forecourt and the castle courtyard.
// A photograph of July 2014 shows it open right through. Others show its two
// timber doors shut at the forecourt end, so the leaves are drawn, folded
// back. See docs/sources.md. Both arches stand on the surveyed walls. Their
// sizes are scaled from photographs against those walls. The depth of the
// portal, the plain room inside and its ceiling are interpreted.
interface Front {
 /** Middle of the opening on the wall, then unit vectors south along it and into the building. */
 at: Spot;
 along: Spot;
 into: Spot;
}
const west: Front = {at: [-140.7, -191.34], along: [0.5027, 0.8645], into: [0.8645, -0.5027]};
const east: Front = {at: [-135.752, -193.233], along: [0.4791, 0.8777], into: [-0.8777, 0.4791]};
export const collegialeFronts = {west, east};
/** Half widths and heights above the floor: the doorway, then the recess on the courtyard and the arch in it. */
export const collegialeDoor = {half: 1.275, spring: 2, crown: 3.4};
export const collegialeArch = {half: 1.165, spring: 2.6, crown: 2.85};
export const collegialeInner = {half: 1, spring: 1.55, crown: 2.62};
const door = collegialeDoor,
 arch = collegialeArch,
 inner = collegialeInner;
/** Light on the castle's dressed stones after dark, for their shaders. */
export const castleEvening = '.39,.251,.14';
/** Height of the room behind them. */
export const collegialeHead = 3.6;
const half = 1.55,
 deep = 0.75,
 recess = 0.18,
 reveal = 0.45,
 foot = {west: 43.2, east: 43.15};
// The portal steps out from the doorway in three orders round one centre.
const orders = [1.85, 1.66, 1.47, door.half];
// Both sides of a pointed arch are drawn from beyond its middle, this far.
const past = (a: typeof door) => ((a.crown - a.spring) ** 2 - a.half ** 2) / (2 * a.half);
const centre = past(door),
 tip = past(inner),
 sweep = ((arch.crown - arch.spring) ** 2 + arch.half ** 2) / (2 * (arch.crown - arch.spring));
/** Height of the pointed doorway, or of an order `r` wide around it, `u` metres off its middle. */
export const doorHead = (u: number, r = door.half) =>
 door.spring + Math.sqrt(Math.max(0, (r + centre) ** 2 - (Math.abs(u) + centre) ** 2));
/** Height of the pointed arch in the recess on the courtyard. */
export const innerHead = (u: number) =>
 inner.spring + Math.sqrt(Math.max(0, (inner.half + tip) ** 2 - (Math.abs(u) + tip) ** 2));
/** Height of the low segmental arch around that recess. */
export const archHead = (u: number, r = arch.half) =>
 arch.crown + r - arch.half - sweep + Math.sqrt(sweep * sweep - Math.min(Math.abs(u), arch.half) ** 2);

const spot = ({at, along, into}: Front, u: number, d: number): Spot => [
 at[0] + along[0] * u + into[0] * d,
 at[1] + along[1] * u + into[1] * d
];
const local = ({at, along, into}: Front, x: number, z: number): Spot => [
 (x - at[0]) * along[0] + (z - at[1]) * along[1],
 (x - at[0]) * into[0] + (z - at[1]) * into[1]
];

// The drawn ground along the axis, metres from the forecourt wall. It varies
// by 6 cm at most across the passage.
const profile = [
 [1, 43.2],
 [2, 43.23],
 [2.7, 43.28],
 [4.3, 43.295],
 [5, 43.21],
 [5.6, 43.08],
 [6.3, 43.02]
];
export function collegialeLevel(x: number, z: number) {
 const [u, s] = local(west, x, z);
 // The forecourt falls past the southern tower and rises to the north.
 if (s < 0) return 43.2 - 0.35 * Math.max(0, u - 2.2) + 0.09 * Math.max(0, -1.8 - u);
 let [a, h] = profile[0];
 for (const [b, top] of profile) {
  if (s < b) return b === a ? h : h + ((top - h) * (s - a)) / (b - a);
  [a, h] = [b, top];
 }
 return h;
}

const inside = (outline: Spot[], x: number, z: number) =>
 outline.reduce((odd, [a, b], i) => {
  const [c, d] = outline[(i + 1) % outline.length];
  return b > z !== d > z && x < a + ((z - b) * (c - a)) / (d - b) ? !odd : odd;
 }, false);
// Where the camera may walk under the roofs: between the jambs, and in the
// recess before each mouth. The roof map closes both recesses, so the outline
// runs as far as that map opens. It keeps a metre off the towers and wings: the
// view starts 1 m ahead of the eye and would open inside them.
const walk = [
 ...(
  [
   [-door.half, 0],
   [-door.half, -1.3],
   [-3.6, -2.5],
   [-3.6, -3.7],
   [3.2, -3.7],
   [3.2, -2.7],
   [door.half, -1.9],
   [door.half, 0]
  ] as Spot[]
 ).map(([u, d]) => spot(west, u, d)),
 ...(
  [
   [inner.half, 0],
   [inner.half, -1.3],
   [2.1, -2.4],
   [-2.3, -2.4],
   [-inner.half, -1.3],
   [-inner.half, 0]
  ] as Spot[]
 ).map(([u, d]) => spot(east, u, d))
];
// Lower under the pointed arch than in the room and outside.
const ceiling = (x: number, z: number) => {
 const d = local(east, x, z)[1];
 return collegialeLevel(x, z) + (d > -0.1 && d < reveal + 0.1 ? inner.crown - 0.2 : collegialeHead - 0.3);
};
/** The passage and the ground before both mouths, for anything below its ceiling. */
export function collegialeFloor(x: number, y: number, z: number) {
 if (x < -147 || x > -131 || z < -199 || z > -185) return;
 if (y < ceiling(x, z) && inside(walk, x, z)) return collegialeLevel(x, z);
}
const hold = passageKeep(walk, [2, 3, 4, 10], (x, z) => collegialeLevel(x, z) + collegialeHead - 0.3);
/** Holds a hand-moved camera off the jambs and walls until it leaves by an end. */
export const collegialeKeep = (p: {x: number; y: number; z: number}, free = false, placed = false) => {
 const moved = hold(p, free, placed);
 // A slide along the wall may end under the arch: duck there.
 if (moved && inside(walk, p.x, p.z)) p.y = Math.min(p.y, ceiling(p.x, p.z) - 0.01);
 return moved;
};
/** Inside the gatehouse: no kerb of the forecourt or buried window belongs there. */
export const collegialeClear = (x: number, z: number) => {
 const [u, d] = local(west, x, z),
  [v, e] = local(east, x, z);
 return d > 0 && e > -0.05 && Math.abs(u) < 2.6 && Math.abs(v) < 2.6;
};

const f = (v: number) => v.toFixed(4);
const frame = ({at, along, into}: Front) =>
 `vec2 v=vCityPos.xz-vec2(${f(at[0])},${f(at[1])});float u=abs(dot(v,vec2(${f(along[0])},${f(along[1])})));if(abs(dot(v,vec2(${f(into[0])},${f(into[1])})))<.3`;
// Three centimetres wider than the stonework, which covers the cut edges.
/** The two openings in the surveyed walls, for their shaders. */
export const collegialeOpening = `if(abs(vCityPos.x+138.2)<6.&&abs(vCityPos.z+192.3)<6.&&vCityPos.y>43.&&vCityPos.y<48.){
{${frame(west)}&&u<${f(orders[0] + 0.03)}&&vCityPos.y<${f(foot.west + door.spring)}+sqrt(max(0.,${f((orders[0] + 0.03 + centre) ** 2)}-(u+${f(centre)})*(u+${f(centre)}))))discard;}
{${frame(east)}&&u<${f(arch.half + 0.03)}&&vCityPos.y<${f(foot.east + arch.crown + 0.03 - sweep)}+sqrt(${f(sweep * sweep)}-u*u))discard;}}
`;

const glow = ({at, along, into}: Front, depth: number) =>
 `{vec2 v=railStone.xz-vec2(${f(at[0])},${f(at[1])});float d=dot(v,vec2(${f(into[0])},${f(into[1])}));if(abs(dot(v,vec2(${f(along[0])},${f(along[1])})))<2.&&d>-.1&&d<${f(depth + 0.01)})lit=1.-.65*smoothstep(0.,${f(depth)},d);}`;
/** The castle's evening light on the dressed stones of both openings, fading inwards. Zero by day. */
export const collegialeGlow = `if(vColor.r>.23&&abs(railStone.x+138.2)<6.&&abs(railStone.z+192.3)<6.&&railStone.y>43.&&railStone.y<48.){float lit=0.;
${glow(west, deep)}
${glow(east, reveal)}
totalEmissiveRadiance+=diffuseColor.rgb*vec3(${castleEvening})*lit*uEvening;}`;

type Rim = (u: number, r: number) => number;
/** Half the outline of an arch, foot to crown: metres off the middle and up. */
const rim = (head: Rim, r: number, spring: number, steps: number): Spot[] => [
 [r, -0.1],
 ...Array.from({length: steps + 1}, (_, i): Spot => {
  const u = i === steps ? 0 : r * Math.cos((i * Math.PI) / 2 / steps);
  return [u, i ? head(u, r) : spring];
 })
];

// Depth of the second skin behind both walls, past their corner stones.
const behind = 0.13;

export function collegialePass(ground: {height(x: number, z: number): number}, face: Face) {
 const [stone, joint, white, wall, roof, setts, timber, iron] = [
  0xc4a873, 0xa98d5c, 0xcfcabb, 0x7a6a4e, 0x52493a, 0x56534c, 0x4b3424, 0x2b2622
 ].map(c => new Color(c));
 // Contact shading only draws front faces: turn each one towards its viewer.
 let eye: Point = [0, 0, 0];
 const quad = (a: Point, b: Point, c: Point, d: Point, tint: Color) => {
  const u = [0, 1, 2].map(i => c[i] - a[i]),
   v = [0, 1, 2].map(i => d[i] - b[i]),
   out =
    (u[1] * v[2] - u[2] * v[1]) * (eye[0] - a[0]) +
    (u[2] * v[0] - u[0] * v[2]) * (eye[1] - a[1]) +
    (u[0] * v[1] - u[1] * v[0]) * (eye[2] - a[2]);
  if (out > 0) face(a, b, c, d, tint);
  else face(d, c, b, a, tint);
 };
 const on =
  (front: Front, base: number) =>
  (u: number, d: number, h: number): Point => {
   const [x, z] = spot(front, u, d);
   return [x, base + h, z];
  };
 const w = on(west, foot.west),
  e = on(east, foot.east);
 type At = typeof w;
 // A soffit follows an outline inwards. A ring joins two outlines at one depth.
 const soffit = (at: At, line: Spot[], d0: number, d1: number, tint: Color) => {
  for (const side of [-1, 1])
   for (let i = 1; i < line.length; i++) {
    const [[u, h], [v, k]] = [line[i - 1], line[i]];
    quad(at(side * u, d0, h), at(side * u, d1, h), at(side * v, d1, k), at(side * v, d0, k), tint);
   }
 };
 const ring = (at: At, line: Spot[], outer: Spot[], d: number, tint: Color) => {
  for (const side of [-1, 1])
   for (let i = 1; i < line.length; i++) {
    const p = [line[i - 1], line[i], outer[i], outer[i - 1]].map(([u, h]) => at(side * u, d, h));
    quad(p[0], p[1], p[2], p[3], tint);
   }
 };
 // From an arch out to a rectangle around it, corner included.
 const panel = (at: At, line: Spot[], width: number, top: number, d: number, tint: Color) => {
  const r = line[0][0],
   inner = [...line.slice(0, 2), line[1], ...line.slice(2)];
  ring(
   at,
   inner,
   inner.map(([u, h], i) => (i < 2 ? [width, h] : [(width * u) / r, top])),
   d,
   tint
  );
 };

 // The portal, seen from the forecourt.
 eye = w(0, -6, 1.6);
 const rims = [orders[0] + 0.1, ...orders].map(r => rim(doorHead, r, door.spring, 7));
 ring(w, rims[1], rims[0], -0.03, joint);
 eye = w(0, -0.1, 1.6);
 rims.slice(1).forEach((line, i) => {
  soffit(w, line, i ? i * 0.2 : -0.03, i < 3 ? i * 0.2 + 0.2 : deep, i % 2 ? joint : stone);
 });
 eye = w(0, -6, 1.6);
 rims.slice(2).forEach((line, i) => {
  ring(w, line, rims[i + 1], i * 0.2 + 0.2, i % 2 ? joint : stone);
 });
 // White guard stones at the foot of both jambs.
 for (const side of [-1, 1]) {
  const [a, b, c, d] = [
   [door.half + 0.02, 0.62],
   [1.58, -0.05],
   [1.96, -0.05],
   [1.96, 0.62]
  ].map(
   ([u, v]) =>
    (h: number) =>
     w(side * u, v, h)
  );
  eye = w(0, -2, 1.6);
  quad(a(-0.1), b(-0.1), b(0.46), a(0.46), white);
  quad(b(-0.1), c(-0.1), c(0.46), b(0.46), white);
  quad(a(0.46), b(0.46), c(0.46), d(0.46), white);
 }
 // The low arch on the courtyard, with its dressed stones.
 // The recess is shallow; a pointed arch leads on from its back.
 const low = rim(archHead, arch.half, arch.spring, 6),
  point = rim(innerHead, inner.half, inner.spring, 6);
 eye = e(0, -6, 1.6);
 ring(
  e,
  low,
  low.map(([u, h], i) => [i ? u * 1.17 : u + 0.2, i > 1 ? h + 0.24 : i ? h + 0.1 : h]),
  -0.03,
  stone
 );
 ring(e, point, low, recess, stone);
 eye = e(0, 0.2, 1.6);
 soffit(e, low, -0.03, recess, joint);
 soffit(e, point, recess, reveal, stone);

 // The room between them, seen from its middle.
 const middle = spot(west, 0, 2.6);
 eye = [middle[0], foot.west + 1.6, middle[1]];
 panel(w, rims[4], half, collegialeHead, deep, wall);
 const drop = foot.west - foot.east;
 panel(e, point, half, collegialeHead + drop, reveal, wall);
 const base = foot.west,
  run =
   (u: number, d: number, k = 0) =>
   (h: number, end: number) => {
    const [x, z] = end ? spot(east, u, d + k) : spot(west, u, d);
    return [x, base + h, z] as Point;
   };
 for (const side of [-1, 1]) {
  const a = run(side * half, deep, reveal - deep);
  quad(a(-0.2, 0), a(-0.2, 1), a(0.5, 1), a(0.5, 0), joint);
  quad(a(0.5, 0), a(0.5, 1), a(collegialeHead, 1), a(collegialeHead, 0), wall);
  // A second skin behind each wall: the view starts 1 m ahead of the eye, and
  // a camera held against the lining would look into the hollow survey shell.
  const b = run(side * 2.6, behind);
  quad(b(-0.2, 0), b(-0.2, 1), b(4.7, 1), b(4.7, 0), wall);
 }
 // The same inside the southern tower, which stands close beside the portal:
 // behind its side and, further in, behind its front.
 quad(w(2.6, behind, -0.2), w(2.6, -2.28, -0.2), w(2.6, -2.28, 4.7), w(2.6, behind, 4.7), white);
 quad(w(2.6, -1.3, -0.2), w(4.2, -1.5, -0.2), w(4.2, -1.5, 4.7), w(2.6, -1.3, 4.7), white);
 quad(w(4.2, -1.5, -0.2), w(4.2, -2.5, -0.2), w(4.2, -2.5, 4.7), w(4.2, -1.5, 4.7), white);
 for (const [u, d, h] of [
  [half, deep, collegialeHead],
  [2.6, behind, 4.7]
 ]) {
  const [a, b] = [-u, u].map(v => run(v, d, d === deep ? reveal - deep : 0));
  quad(a(h, 0), a(h, 1), b(h, 1), b(h, 0), roof);
 }
 panel(w, rim(doorHead, orders[0] + 0.005, door.spring, 7), 2.6, 4.7, behind, wall);
 panel(e, rim(archHead, arch.half + 0.005, arch.spring, 5), 2.6, 4.7 + drop, behind, wall);

 // Setts on the graded ground, from one wall to the other.
 const across = (t: number, v: number): Point => {
  const u = v * (t < 0.15 ? orders[0] : t > 0.9 ? arch.half : half),
   [a, b] = [spot(west, u, 0), spot(east, u, 0)],
   x = a[0] + (b[0] - a[0]) * t,
   z = a[1] + (b[1] - a[1]) * t;
  return [x, ground.height(x, z) + 0.02, z];
 };
 for (let i = 0; i < 12; i++)
  for (let j = -3; j < 3; j++) {
   const [t, s, v, r] = [i / 12, (i + 1) / 12, j / 3, (j + 1) / 3];
   quad(across(t, v), across(s, v), across(s, r), across(t, r), setts);
  }

 // Both leaves stand open against the side walls, hung from the doorway.
 for (const side of [-1, 1]) {
  const leaf = (t: number, h: number, off = 0): Point => {
   const [a, b] = [spot(west, side * (half - 0.12 - off), deep + 0.05), spot(east, side * (half - 0.12 - off), reveal)],
    k = (t * door.half) / Math.hypot(b[0] - a[0], b[1] - a[1]);
   return [a[0] + (b[0] - a[0]) * k, base + h, a[1] + (b[1] - a[1]) * k];
  };
  const top = (t: number) => doorHead(door.half * (1 - t)) - 0.03,
   steps = 6;
  for (let i = 0; i < steps; i++) {
   const [t, s] = [i, i + 1].map(k => 1 - Math.cos((k * Math.PI) / 2 / steps));
   quad(leaf(t, 0.1), leaf(s, 0.1), leaf(s, top(s)), leaf(t, top(t)), timber);
  }
  quad(leaf(1, 0.1), leaf(1, top(1)), leaf(1, top(1), -0.1), leaf(1, 0.1, -0.1), timber);
  for (const [t, s, h, k] of [
   [0, 1, 0.14, 0.32],
   [0, 1, 1.72, 1.86],
   [0.42, 0.5, 0.32, 1.72],
   [0.42, 0.5, 1.86, 2.8],
   [0.93, 1, 0.32, 3.2]
  ])
   quad(leaf(t, h, 0.02), leaf(s, h, 0.02), leaf(s, k, 0.02), leaf(t, k, 0.02), iron);
 }
}
