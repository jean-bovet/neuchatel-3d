import {Color, type HemisphereLight, type MeshBasicMaterial, type Scene} from 'three';
import type {CameraGround} from '../ground/cameraGround';
import {passageKeep} from './passageOutline.ts';
import {tunnelMesh} from './tunnelMesh.ts';

type XY = [number, number];
type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;
type Ground = Pick<CameraGround, 'height'>;

// © OpenStreetMap contributors, way 114540667 (tunnel=yes, lit=yes): not a
// footway through the hill but the public lift of the Tour des Prisons. A
// level tunnel leads from Rue de l'Évole (435.5 m LN02) to a lift, which goes
// up 24 m to the arcaded house at Rue Jehanne-de-Hochberg 3 (460 m).
// Sources and estimates: docs/sources.md.

/**
 * The mouth on Rue de l'Évole. ESTIMATED: no photograph of it could be
 * consulted. `rise` rounds the head of the opening, 0 keeps it flat.
 */
export const evoleMouth = {width: 2.4, height: 2.5, rise: 0, wall: 0xa9a08c, coping: 0xbdb5a2, paving: 0x8b8983};
/** Estimated too: the lift doors stand under the house, 4 m short of its front. */
const depth = 34;

// Level of the pavement and of the tunnel, 435.55 m LN02.
export const evoleLevel = 6.55;
const floor = evoleLevel,
 half = evoleMouth.width / 2,
 head = floor + evoleMouth.height,
 // How far the second skins stand behind what the camera is held against.
 back = 1.4;
// The 4 m ground turns the measured wall along the pavement into a bank. It is
// cut back to that wall between two rows of the mapped pavement beside it.
export const evoleCourt = {west: -210.32, east: -199.38, wall: -49.9, street: -46};
const {west, east, wall, street} = evoleCourt;
// The street's pavement is drawn sloping up to its back edge, as the old bank
// did, 0.2 to 0.5 m over the forecourt. The paving climbs to it from here.
export const evoleRamp = {
 toe: -48.6,
 edge: (x: number) => -46.32 + 0.03 * (x + 209.5),
 top: (x: number) => 7.07 - 0.03 * (x + 209.5)
};

// Along the mapped line from the mouth, and to the east of it.
const length = Math.hypot(1.68, 39.01),
 ux = 1.68 / length,
 uz = -39.01 / length;
const at = (s: number, w: number): XY => [-204.51 + ux * s - uz * w, wall + uz * s + ux * w];
const side = (x: number, z: number) => (z - wall) * ux - (x + 204.51) * uz;
const along = (x: number, z: number) => (x + 204.51) * ux + (z - wall) * uz;
/** A side wall of the tunnel where it meets the front, `out` metres further out. */
const jamb = (w: number): XY => at((-w * ux) / uz, w);

// Before the house begins there is only soil over the tunnel. The camera's
// roof check takes the edge of the floor for a ceiling there and stops at it,
// so the floor reaches up into the soil, never as high as an eye on the bank.
const soil = wall - 9,
 lid = (z: number) => (z > soil ? Math.min(head + 2, floor + 4.4 + 1.3 * (wall - z)) : head),
 // Above any eye on the old bank: from there one comes down to the paving.
 open = floor + 6.5;
/** The floor of the open forecourt, and of the tunnel for anything below its ceiling. */
export function chateauEvoleFloor(x: number, y: number, z: number) {
 if (x < west || x > east || z > street || z < wall - depth - 1) return;
 if (z >= wall ? y < open : y < lid(z) && Math.abs(side(x, z)) <= half && along(x, z) <= depth) return floor;
}

/** The open forecourt holds a camera up to this height. Above it, one is over the wall. */
const brim = floor + 3.3,
 /** An eye on the bank where it meets the wall. */
 bank = floor + 5.2,
 // The eye stays this far under the ceiling, and comes down to it at 45° on the way in.
 ceiling = head - 0.25,
 tunnelled = (x: number, z: number) => z < wall && Math.abs(side(x, z)) <= half && along(x, z) <= depth;
type Eye = {x: number; y: number; z: number};
const within = ({x, y, z}: Eye) =>
 z < wall ? tunnelled(x, z) && y < head : x >= west && x <= east && z <= street && y < brim;
const hold = passageKeep(
 [
  [east, street],
  [east, wall],
  jamb(half),
  at(depth, half),
  at(depth, -half),
  jamb(-half),
  [west, wall],
  [west, street]
 ],
 [7],
 () => Number.POSITIVE_INFINITY
);
let last: Eye | undefined,
 // The last move came out by the mouth.
 out = false;
/**
 * Holds a hand-moved camera off the walls and under the ceiling. It leaves by
 * the street, or by rising above the wall. The first 8 m have no house above
 * them, so no roof stops a step there: `handY` tells such a step from a
 * scripted one, which is left alone.
 */
export function chateauEvoleKeep(p: Eye, free = false, placed = false, handY?: number, goalX = p.x, goalZ = p.z) {
 const from = last,
  asked = {x: p.x, y: p.y, z: p.z};
 let {x, y, z} = p;
 last = undefined;
 const left = out;
 out = false;
 const scripted = free && handY === undefined,
  jumped = placed && (!from || Math.hypot(x - from.x, z - from.z) > 5);
 if (from && !scripted && !jumped) {
  let was = within(from);
  // The roof check may have slid a long step along the house: follow the asked line.
  if (!was && from.z >= street && goalZ < street) {
   // In from the street, however long the step: start where it crosses the line.
   const t = (from.z - street + 0.01) / (from.z - goalZ),
    line = {x: from.x + (goalX - from.x) * t, y: from.y + (y - from.y) * t, z: street - 0.01};
   was = within(line);
   if (was) hold(line, true);
  }
  // A long rising step may aim over the wall and still meet it, or the bank
  // on it, lower down. It is held by the wall, or ends on top of it: further
  // on, the ground would lift the camera up the whole hill at once.
  let over = false;
  if (from.z >= wall && goalZ < wall && y >= brim) {
   const t = (from.z - wall + 0.05) / (from.z - goalZ),
    met = from.y + (y - from.y) * t,
    cross = from.x + (goalX - from.x) * t;
   if (cross >= west && cross <= east && met < bank) {
    x = p.x = cross;
    z = p.z = wall - 0.05;
    over = !was || met >= brim;
    y = p.y = over ? Math.max(met, lid(z)) : met;
   }
  }
  if (was && !over) {
   if (from.z < wall) {
    // The roof check knows the ceiling and the walls only by the houses above,
    // and by a square metre of eaves over the soil. It stops a zoom out there,
    // which rises as it backs away. Go where the move was going, as far as the
    // street, and let the walls of the tunnel hold it.
    if (z <= street) {
     const t = goalZ > street ? (street - 0.1 - from.z) / (goalZ - from.z) : 1;
     p.x = from.x + (goalX - from.x) * t;
     p.z = from.z + (goalZ - from.z) * t;
    }
    p.y = Math.min(y, ceiling);
   }
   // Under the lintel at 45°. A bare rise in front of the opening is the end
   // of a zoom out that met a side wall: it does not climb the front.
   const bare = !placed && x === from.x && z === from.z;
   if (from.z >= wall && Math.abs(side(x, z)) <= half && (bare ? z < wall + 1 : z < from.z && y < brim))
    p.y = Math.min(y, ceiling + Math.max(0, Math.min(from.z, street) - wall));
   if (left && bare) p.y = Math.min(p.y, from.y);
   // Risen over the walls: from here on the bank carries the camera again.
   if (p.y < brim) {
    hold(p, false);
    if (p.z < wall) p.y = Math.min(p.y, ceiling);
   }
  } else if (!over && z < wall && chateauEvoleFloor(x, y, z) !== undefined) p.y = lid(z);
 }
 last = {x: p.x, y: p.y, z: p.z};
 out = !scripted && !!from && from.z < wall && p.z >= wall && within(p);
 // Remember the place for the next step, or forget it.
 hold(within(p) ? p : {x: 0, y: 0, z: 0}, true);
 return p.x !== asked.x || p.y !== asked.y || p.z !== asked.z;
}

/** The bank in front of the measured wall, for the ground shader. It stays whole above the tunnel. */
export const chateauEvoleGround = `if(metres.x>${west - 0.02}&&metres.x<${east + 0.02}&&metres.y>${wall - 0.02}&&metres.y<${street.toFixed(1)})discard;
`;

/** Leaves out the square metres of courtyard paving, drawn near the camera, that reach into the forecourt. */
export const chateauEvoleOpen = (x: number, z: number) =>
 x > west - 0.5 && x < east + 0.5 && z > wall - 0.5 && z < street + 0.5;

/** The mapped pavement and the link to it, where the forecourt replaces them. */
export const chateauEvolePath = (id: number | undefined, a: number, b: number) =>
 (id === 979818350 || id === 114540668) && (a + b) / 2 > west && (a + b) / 2 < east;

// The house front above, from its eastern corner to the tower. A photograph
// shows its two round-arched openings. Positions and sizes are read from it.
const front: [XY, XY] = [
 [-197.34, -89.74],
 [-206, -85.61]
];
/** Metres from the eastern corner to the middle, width, height and the shade inside. */
export const upperArches = [
 [1.4, 1.3, 2.8, 0x5f543f],
 [5.9, 1.7, 2.9, 0x25221e]
];

export function chateauEvolePass(ground: Ground, face: Face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const shade = 0x57534a;
 // The contact shading pass draws fronts only: turn every face to its viewer.
 let eye: Point = [0, 0, 0];
 const turned = (a: Point, b: Point, c: Point, d: Point): [Point, Point, Point, Point] => {
  const [u, v, e] = [b, c, eye].map(p => p.map((n, i) => n - a[i]));
  const out =
   (u[1] * v[2] - u[2] * v[1]) * e[0] + (u[2] * v[0] - u[0] * v[2]) * e[1] + (u[0] * v[1] - u[1] * v[0]) * e[2];
  return out < 0 ? [a, d, c, b] : [a, b, c, d];
 };
 const built = (a: Point, b: Point, c: Point, d: Point, tint: number) => face(...turned(a, b, c, d), new Color(tint));
 const lining = (a: Point, b: Point, c: Point, d: Point, tint: number) => {
  // Always drawn, unlike the lining: from afar they are the dark of the opening.
  if (tint === shade) return built(a, b, c, d, 0x1c1b18);
  const i = positions.length / 3,
   // In shade by day: the opening reads darker than the wall around it.
   {r, g, b: blue} = new Color(tint).multiplyScalar(0.5);
  positions.push(...turned(a, b, c, d).flat());
  for (let j = 0; j < 4; j++) colors.push(r, g, blue);
  indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
 };
 const up = ([x, z]: XY, y: number): Point => [x, y, z];

 // The tunnel. Each skin starts at the front and hides what is behind it.
 eye = up(at(depth / 2, 0), floor + 1.5);
 const run = (w0: number, y0: number, w1: number, y1: number, tint: number, far = depth) =>
  lining(up(jamb(w0), y0), up(at(far, w0), y0), up(at(far, w1), y1), up(jamb(w1), y1), tint);
 const outer = half + back,
  // The skin over the ceiling rises with the bank, clear of a view up into it.
  over = [head + 0.5, head + 1.4],
  slope = 2;
 run(-half, floor, half, floor, 0x5d5b55);
 run(-half, head, half, head, 0x8b877c);
 run(-outer, floor - 0.06, outer, floor - 0.06, shade, depth + back);
 const [low, high] = [-outer, outer].map(w => [up(jamb(w), over[0]), up(at(slope, w), over[1])]);
 lining(low[0], low[1], high[1], high[0], shade);
 lining(low[1], up(at(depth + back, -outer), over[1]), up(at(depth + back, outer), over[1]), high[1], shade);
 for (const s of [-1, 1]) {
  run(s * half, floor, s * half, floor + 0.2, 0x605c53);
  run(s * half, floor + 0.2, s * half, head, 0x989385);
  run(s * outer, floor - 0.1, s * outer, over[0], shade, depth + back);
  const [near, bend] = s < 0 ? low : high,
   end = at(depth + back, s * outer);
  lining(near, bend, up(end, over[1]), up(end, over[0]), shade);
  // The return beside the opening, in front of the rough back of the wall.
  const [inner, rim] = [at(0.12, s * half), at(0.12, s * outer)];
  lining(up(inner, floor - 0.1), up(rim, floor - 0.1), up(rim, over[0]), up(inner, over[0]), shade);
 }
 run(-0.06, head - 0.02, 0.06, head - 0.02, 0xffffff);
 // Closed lift doors in the end wall.
 const panel = (s: number, w0: number, w1: number, y0: number, y1: number, tint: number) =>
  lining(
   up(at(s, w0), floor + y0),
   up(at(s, w1), floor + y0),
   up(at(s, w1), floor + y1),
   up(at(s, w0), floor + y1),
   tint
  );
 panel(depth + back, -outer, outer, -0.1, over[1] - floor, shade);
 panel(depth, -half, half, 0, evoleMouth.height, 0x89847a);
 panel(depth - 0.02, -0.6, 0.6, 0, 2.2, 0x45433f);
 for (const s of [-1, 1]) panel(depth - 0.04, s * 0.01, s * 0.52, 0, 2.12, 0x9ba0a1);
 panel(depth - 0.03, 0.78, 0.9, 1, 1.3, 0xc9c4b4);

 // The forecourt, from the street's own pavement to the wall.
 const h = (x: number, z: number) => ground.height(x, z);
 eye = [-204.5, floor + 1.8, street];
 const {toe, edge, top} = evoleRamp;
 built([west, floor, toe], [east, floor, toe], [east, floor, wall], [west, floor, wall], evoleMouth.paving);
 built(
  [west, floor, toe],
  [east, floor, toe],
  [east, top(east), edge(east)],
  [west, top(west), edge(west)],
  evoleMouth.paving
 );
 // Under the pavement, down to the ground that is left there.
 const [low0, low1] = [west, east].map(x => up([x, street + 0.05], h(x, street + 0.05) - 0.05));
 built([west, top(west), edge(west)], [east, top(east), edge(east)], low1, low0, evoleMouth.paving);
 // Tops of the walls: clear of the bank over the depth of their coping.
 const cap = 0.35,
  crest = (x: number, z: number, dx: number, dz: number) => Math.max(h(x, z), h(x + dx, z + dz)) + 0.1;
 // One stretch of wall, its coping, and behind it a skin under the bank.
 const stretch = (a: XY, b: XY, dx: number, dz: number, foot = [floor, floor]) => {
  const y = [a, b].map(([x, z]) => crest(x, z, dx * cap, dz * cap)),
   off = ([x, z]: XY, d: number): XY => [x + dx * d, z + dz * d];
  built(up(a, foot[0]), up(b, foot[1]), up(b, y[1]), up(a, y[0]), evoleMouth.wall);
  built(up(a, y[0]), up(b, y[1]), up(off(b, cap), y[1]), up(off(a, cap), y[0]), evoleMouth.coping);
  const low = [a, b].map(([x, z]) => h(x + dx * back, z + dz * back)),
   base = floor - 0.12;
  // Over the opening the skin goes on from the one above the ceiling.
  const from = foot[0] === floor ? base : head + 0.3;
  built(up(off(a, back), from), up(off(b, back), from), up(off(b, back), low[1]), up(off(a, back), low[0]), shade);
  // The lid lies close under the coping, then falls in with the bank.
  built(up(a, y[0] - 0.02), up(b, y[1] - 0.02), up(off(b, cap), y[1] - 0.02), up(off(a, cap), y[0] - 0.02), shade);
  const under = (p: XY, d: number) => up(off(p, d), h(...off(p, d)) - 0.06);
  for (let i = 0; i < 3; i++) {
   const [d0, d1] = [cap + ((back - cap) * i) / 3, cap + ((back - cap) * (i + 1)) / 3];
   built(under(a, d0), under(b, d0), under(b, d1), under(a, d1), shade);
  }
  built(up(off(a, cap), y[0]), up(off(b, cap), y[1]), under(b, cap), under(a, cap), evoleMouth.coping);
  built(up(a, base), up(b, base), up(off(b, back), base), up(off(a, back), base), shade);
 };
 const [[l], [r]] = [jamb(-half), jamb(half)],
  across = [west, -210, -206, l, -204.5, r, -202, -200.8, east];
 for (let i = 1; i < across.length; i++) {
  const [a, b] = [across[i - 1], across[i]];
  // Back along the tunnel, which is not quite square to the wall.
  if (a < l || b > r) stretch([a, wall], [b, wall], ux, uz);
 }
 // Over the opening, in short chords when it is rounded.
 const chords = evoleMouth.rise ? 10 : 1,
  arch = (u: number) => head - evoleMouth.rise * (2 * u - 1) ** 2;
 for (let i = 0; i < chords; i++) {
  const [a, b] = [i / chords, (i + 1) / chords];
  stretch([l + (r - l) * a, wall], [l + (r - l) * b, wall], ux, uz, [arch(a), arch(b)]);
 }
 for (const [x, d] of [
  [west, -1],
  [east, 1]
 ]) {
  for (let z = street; z > wall; z--) stretch([x, z], [x, Math.max(wall, z - 1)], d, 0);
  // The skins meet behind the corner, and end at the street.
  const [e, s] = [x + d * back, wall - back - 0.05],
   base = floor - 0.12,
   sunk = (u: number, v: number) => h(u, v) - 0.06;
  built([x - d * 0.1, base, s], [e, base, s], [e, sunk(e, s), s], [x - d * 0.1, sunk(x, s), s], shade);
  const last = street - 0.02;
  built([x, base, last], [e, base, last], [e, h(e, last), last], [x, h(x, last), last], shade);
  built([e, base, wall], [e, base, s], [e, sunk(e, s), s], [e, sunk(e, wall), wall], shade);
  for (let i = 0; i < 9; i++) {
   const [u0, u1] = [i % 3, (i % 3) + 1].map(k => x + ((e - x) * k) / 3),
    [v0, v1] = [Math.floor(i / 3), Math.floor(i / 3) + 1].map(k => wall + ((s - wall) * k) / 3);
   built([u0, sunk(u0, v0), v0], [u1, sunk(u1, v0), v0], [u1, sunk(u1, v1), v1], [u0, sunk(u0, v1), v1], shade);
  }
  built([x, base, wall], [e, base, wall], [e, base, s], [x, base, s], shade);
 }

 // Upper entrances: closed, 5 cm proud of the surveyed front.
 const [[ax, az], [bx, bz]] = front,
  l2 = Math.hypot(bx - ax, bz - az),
  tx = (bx - ax) / l2,
  tz = (bz - az) / l2;
 for (const [middle, width, height, tint] of upperArches) {
  const x = ax + tx * middle,
   z = az + tz * middle,
   base = h(x, z),
   radius = width / 2,
   spring = base + height - radius;
  const on = (t: number, y: number, out: number): Point => [x + tx * t - tz * out, y, z + tz * t + tx * out];
  eye = on(0, base + 1.7, 9);
  built(
   on(-radius, base - 0.4, 0.05),
   on(radius, base - 0.4, 0.05),
   on(radius, spring, 0.05),
   on(-radius, spring, 0.05),
   tint
  );
  const ring = (i: number, k: number, out: number) =>
   on(-Math.cos((i * Math.PI) / 10) * k, spring + Math.sin((i * Math.PI) / 10) * k, out);
  for (let i = 0; i < 10; i++) {
   built(on(0, spring, 0.05), ring(i, radius, 0.05), ring(i + 1, radius, 0.05), on(0, spring, 0.05), tint);
   built(
    ring(i, radius, 0.09),
    ring(i, radius + 0.2, 0.09),
    ring(i + 1, radius + 0.2, 0.09),
    ring(i + 1, radius, 0.09),
    0xc6a670
   );
  }
  for (const s of [-1, 1])
   for (const [y0, y1, stone] of [
    [base - 0.4, base + 0.6, 0xbdb8aa],
    [base + 0.6, spring, 0xc6a670]
   ])
    built(
     on(s * radius, y0, 0.09),
     on(s * (radius + 0.2), y0, 0.09),
     on(s * (radius + 0.2), y1, 0.09),
     on(s * radius, y1, 0.09),
     stone
    );
 }

 const mesh = tunnelMesh('Ascenseur de la Tour des Prisons', positions, colors, indices);
 // The lining dims with the sky light, 1.1 by day and 0.285 at night, and
 // squared, to end as dark as the wall around the mouth. The contact pass
 // swaps the material, so hold on to the painted one.
 const paint = mesh.material as MeshBasicMaterial;
 let sky: HemisphereLight | undefined;
 mesh.onBeforeRender = (_, scene) => {
  sky ??= (scene as Scene).getObjectByProperty('isHemisphereLight', true) as HemisphereLight | undefined;
  paint.color.setScalar(Math.min(1, (sky?.intensity ?? 1.1) / 1.1) ** 2);
 };
 return mesh;
}
