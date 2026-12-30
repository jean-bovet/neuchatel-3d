import type {Passage} from './passages';
import {Color, type HemisphereLight} from 'three';
import {passageKeep} from './passageOutline.ts';
import {tunnelMesh} from './tunnelMesh.ts';

type XY = [number, number];
type Point = [number, number, number];
interface Mouth {
 /** The surveyed street wall, north end first. */
 wall: [XY, XY];
 /** The opening, in metres from the north end. */
 from: number;
 to: number;
 /** Springing and crown of the arch above the floor. */
 spring: number;
 crown: number;
}

// © OpenStreetMap contributors, way 42713439 (tunnel=building_passage).
// Two press photographs of 17 January 2024 (docs/sources.md) show a public
// covered passage, open at both ends: a segmental arch in the northern bay
// of Place des Halles 11 and of Rue du Seyon 1, against the party wall.
// The mouths stand on the swissBUILDINGS3D street walls. Their widths and
// heights, the straight run between them and the flat ceiling are
// interpreted from the two photographs. swissALTI3D reads 434.7 and 434.6
// LN02 at the mouths, so the floor is level with both pavings.
export const hallesMouths: Record<'west' | 'east', Mouth> = {
 west: {
  wall: [
   [7.55, -42.03],
   [5.76, -24.39]
  ],
  from: 0.35,
  to: 2.35,
  spring: 2.15,
  crown: 2.7
 },
 east: {
  wall: [
   [36.31, -38.93],
   [37.75, -20.74]
  ],
  from: 0.5,
  to: 3.2,
  spring: 2.2,
  crown: 2.8
 }
};
/** Width each mouth takes of the ground floor: the place dresses the rest. */
export const hallesBays = [2.955, 3.55];
/** Floor at the two mouths, on the Halles setts and the Seyon paving. */
export const hallesLevels = [5.82, 5.84];
const ceiling = 2.95,
 apron = 1.6;

export function along([[ax, az], [bx, bz]]: [XY, XY], d: number): XY {
 const l = Math.hypot(bx - ax, bz - az);
 return [ax + ((bx - ax) * d) / l, az + ((bz - az) * d) / l];
}
const {west, east} = hallesMouths;
const [nw, sw, ne, se] = [
 along(west.wall, west.from),
 along(west.wall, west.to),
 along(east.wall, east.from),
 along(east.wall, east.to)
];
const origin: XY = [(nw[0] + sw[0]) / 2, (nw[1] + sw[1]) / 2],
 length = Math.hypot((ne[0] + se[0]) / 2 - origin[0], (ne[1] + se[1]) / 2 - origin[1]),
 ux = ((ne[0] + se[0]) / 2 - origin[0]) / length,
 uz = ((ne[1] + se[1]) / 2 - origin[1]) / length;
// Metres along the passage from the west mouth, and to the south of its axis.
const local = (x: number, z: number): XY => [
 (x - origin[0]) * ux + (z - origin[1]) * uz,
 (z - origin[1]) * ux - (x - origin[0]) * uz
];
const [a, b, c, d] = [nw, sw, ne, se].map(([x, z]) => local(x, z));
const mix = (p: number, q: number, t: number) => p + (q - p) * t;
const clamp = (t: number) => Math.min(1, Math.max(0, t));
export const hallesLength = length;

// Where a point lies between the two side walls: metres along, share of
// the width from the north wall, and the two street walls on that line.
function across(x: number, z: number) {
 const [s, w] = local(x, z),
  t = clamp(s / length),
  north = mix(a[1], c[1], t),
  south = mix(b[1], d[1], t);
 // Three centimetres more than the lining, which then hides every cut edge.
 if (w <= north - 0.03 || w >= south + 0.03) return;
 // Each mouth lies on its own wall, a little askew to the passage.
 const u = (w - north) / (south - north);
 return [s, u, mix(a[0], b[0], u), mix(c[0], d[0], u)];
}
/** Height of the opening over a point, above the floor: 0 outside it. */
export function hallesPassRoom(x: number, z: number, reach = 0) {
 const [s, u, start, end] = across(x, z) ?? [0, 0, 1, 0];
 if (s < start - reach || s > end + reach) return 0;
 const mouth = s < start + 1.2 ? west : s > end - 1.2 ? east : null;
 return mouth ? mouth.spring + (mouth.crown - mouth.spring) * (1 - (2 * u - 1) ** 2) : ceiling;
}
export const hallesPassLevel = (x: number, z: number) =>
 mix(hallesLevels[0], hallesLevels[1], clamp(local(x, z)[0] / length));

// Metres inside each street wall, read between the jambs, and the two side
// walls at that place.
function bounds(s: number, w: number) {
 const t = clamp(s / length),
  north = mix(a[1], c[1], t),
  south = mix(b[1], d[1], t),
  u = clamp((w - north) / (south - north));
 return {west: s - mix(a[0], b[0], u), east: mix(c[0], d[0], u) - s, north, south};
}
// The camera walks in from either pavement: the roofs above would stop it
// at the wall. Outside, it stands on the ground under the setts and the
// paving, 0.12 and 0.26 m lower: the last 1.6 m climb to the floor, and
// spread out so that nobody leaving at an angle catches on the street wall.
// Never answers above the ceiling.
export function hallesPassFloor(x: number, y: number, z: number) {
 if (x < 5 || x > 39.5 || z < -46 || z > -32) return;
 const [s, w] = local(x, z),
  {west, east, north, south} = bounds(s, w),
  out = Math.max(-west, -east, 0),
  side = 0.03 + 2 * out;
 if (out > apron || w <= north - side || w >= south + side) return;
 const h = hallesPassLevel(x, z) - ((west < 0 ? 0.12 : 0.26) * out) / apron;
 if (y < h + ceiling) return h;
}

/** Holds a hand-moved camera off the side walls until it leaves by a mouth. */
export const hallesPassKeep = passageKeep([nw, ne, se, sw], [1, 3], (x, z) => hallesPassLevel(x, z) + ceiling);

// Between the two skins, 0.4 m inside each street wall.
function behind(x: number, z: number) {
 const [s, w] = local(x, z),
  {west, east, north, south} = bounds(s, w);
 return west > 0.4 && east > 0.4 && w > north - 1.1 && w < south + 1.1;
}
/**
 * True where the surveyed walls are left out: in the passage, and behind its
 * lining as far as the second skin, from 0.4 m inside each street wall.
 */
export const hallesPassClear = (x: number, y: number, z: number) => {
 const h = y - hallesPassLevel(x, z),
  room = hallesPassRoom(x, z, 0.6);
 if (behind(x, z)) return h > -0.02 && h < ceiling + 0.5;
 return room > 0 && h > -0.02 && h < room;
};
const f = (v: number) => v.toFixed(3);
// The ground under the houses is not level: it would rise through the
// floor by the west mouth. Leave it out under the floor, 4 cm inside each
// street wall, so the setts and the paving outside stay as they were.
export const hallesPassCut = (x: number, z: number) => hallesPassRoom(x, z, -0.04) > 0 || behind(x, z);
export const hallesPassGround = `if(abs(metres.x-22.)<16.&&abs(metres.y+38.7)<5.){vec2 q=metres-vec2(${f(origin[0])},${f(origin[1])});
float s=dot(q,vec2(${f(ux)},${f(uz)})),w=dot(q,vec2(${f(-uz)},${f(ux)})),t=clamp(s/${f(length)},0.,1.);
float n=mix(${f(a[1])},${f(c[1])},t),o=mix(${f(b[1])},${f(d[1])},t),u=clamp((w-n)/(o-n),0.,1.);
float e=s-mix(${f(a[0])},${f(b[0])},u),g=mix(${f(c[0])},${f(d[0])},u)-s,b=min(e,g)>.4?1.1:.03;
if(w>n-b&&w<o+b&&e>.04&&g>.04)discard;}
`;
// The same rule as hallesPassClear, for the wall shader.
export const hallesPassOpening = `{vec2 q=vCityPos.xz-vec2(${f(origin[0])},${f(origin[1])});
float s=dot(q,vec2(${f(ux)},${f(uz)})),w=dot(q,vec2(${f(-uz)},${f(ux)}));
if(abs(s-${f(length / 2)})<${f(length / 2 + 1)}&&abs(w)<2.5){
float t=clamp(s/${f(length)},0.,1.),n=mix(${f(a[1])},${f(c[1])},t),o=mix(${f(b[1])},${f(d[1])},t),u=clamp((w-n)/(o-n),0.,1.);
float e=mix(${f(a[0])},${f(b[0])},u),g=mix(${f(c[0])},${f(d[0])},u),r=1.-(2.*u-1.)*(2.*u-1.);
float top=s<e+1.2?${f(west.spring)}+${f(west.crown - west.spring)}*r:s>g-1.2?${f(east.spring)}+${f(east.crown - east.spring)}*r:${f(ceiling)};
float h=vCityPos.y-mix(${f(hallesLevels[0])},${f(hallesLevels[1])},t);
float b=.03;if(s>e+.4&&s<g-.4){b=1.1;top=${f(ceiling + 0.5)};}
if(w>n-b&&w<o+b&&s>e-.6&&s<g+.6&&h> -.02&&h<top)discard;}}
`;

/** A point of the passage: metres along it, south of its axis and above the floor. */
export const hallesPassAt = (s: number, w: number, h: number): Point => [
 origin[0] + ux * s - uz * w,
 mix(hallesLevels[0], hallesLevels[1], clamp(s / length)) + h,
 origin[1] + uz * s + ux * w
];
export const hallesPassYaw = Math.atan2(-uz, ux);

// Baked colours, interpreted, as in the other passages: no sunlight reaches
// the run. They dim with the daylight, so that at night the passage is as
// dark as the walls around it and only its lights show.
export function hallesPass() {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 // A corner of the section: side 0 north, 1 south, pushed out by `back`.
 const at = (end: number, side: number, h: number, back = 0): Point => {
  const [x, z] = [nw, sw, ne, se][end * 2 + side],
   out = (side ? 1 : -1) * back,
   inset = back ? (end ? -0.4 : 0.4) : 0;
  return [x - uz * out + ux * inset, hallesLevels[end] + h, z + ux * out + uz * inset];
 };
 // Every face is wound to look into the walking space: the contact
 // shading pass draws fronts only, and would shade the houses behind a back.
 const run = (side: number, h0: number, far: number, h1: number, tint: number, back = 0, flip = side === far) => {
  const start = at(0, side, h0, back),
   end = at(1, side, h0, back),
   top = at(0, far, h1, back),
   last = at(1, far, h1, back);
  // Interpolate along the surveyed edges, including the skew of both thresholds.
  const point = (a: Point, b: Point, t: number) => a.map((v, j) => mix(v, b[j], t));
  const panel = (a: number, b: number, c: number) => {
   const i = positions.length / 3,
    color = new Color(c),
    quad = [point(start, end, a), point(start, end, b), point(top, last, b), point(top, last, a)];
   // As written, a wall looks south and a level face looks down.
   if (flip ? side : h0 <= 0) quad.reverse();
   positions.push(...quad.flat());
   for (let j = 0; j < 4; j++) colors.push(color.r, color.g, color.b);
   indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  if (back) return panel(0, 1, tint);
  const bay = !flip ? (h0 ? 0xba885a : 0xe2d4bb) : h0 ? 0xffebca : 0xb99e77;
  panel(0, 0.025, flip ? 0xcab18a : bay);
  if (side && h0) {
   for (let j = 0; j < 3; j++) {
    const a = 0.025 + j * 0.04;
    panel(a, a + 0.004, 0x43372a);
    panel(a + 0.004, a + 0.04, j === 1 ? 0x8a9c9e : 0x60787f);
   }
  } else panel(0.025, 0.145, bay);
  panel(0.145, 0.16, flip ? 0xcab18a : bay);
  panel(0.16, 1, tint);
 };
 run(0, 0, 1, 0, 0x47463f);
 // Its edge under the skins below, for the same reason as theirs.
 run(0, -0.02, 1, -0.02, 0x47463f, 1.1);
 run(0, ceiling, 1, ceiling, 0x696459);
 for (const side of [0, 1]) {
  run(side, 0, side, 0.3, 0x5a554c);
  run(side, 0.3, side, ceiling, 0x7d7668);
  // A second skin behind each wall and above the ceiling: a camera held
  // against the lining looks at it and not into the houses. The view starts
  // 1 m ahead of the eye, 1.4 m in its corners.
  run(side, -0.1, side, ceiling + 0.5, 0x5a554c, 1.1);
 }
 run(0, ceiling + 0.5, 1, ceiling + 0.5, 0x5a554c, 1.1);
 const mesh = tunnelMesh('Passage des Halles', positions, colors, indices);
 let sky: HemisphereLight | undefined;
 mesh.onBeforeRender = (_, scene) => {
  sky ??= scene.getObjectByProperty('isHemisphereLight', true) as HemisphereLight | undefined;
  // The sky light falls from 1.1 by day to 0.285 at night.
  mesh.material.color.setScalar(Math.min(1, (sky?.intensity ?? 1.1) / 1.1));
 };
 return mesh;
}

export const passage: Passage = {
 floor: [40, hallesPassFloor],
 keep: [3, hallesPassKeep],
 opening: [19, hallesPassGround],
 draw: [34, hallesPass, 1200]
};
