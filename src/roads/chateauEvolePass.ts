import type {Passage} from './passages';
import {Color, type HemisphereLight, type MeshBasicMaterial, type Scene} from 'three';
import type {CameraGround} from '../ground/cameraGround';
import {afterDark} from '../rendering/evening.ts';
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
 * The mouth on Rue de l'Évole, measured on a photograph to about 0.2 m: a low
 * segmental arch, `rise` high over its jambs.
 */
export const evoleMouth = {width: 2.35, height: 2.2, rise: 0.45, stone: 0xdad7cc, rock: 0xb08b4e, paving: 0x8b8983};
/** How far the glass doors stand behind the face of the wall. */
const sill = 0.45;
/** Estimated: the lift doors stand under the house, 4 m short of its front. */
const depth = 34;

// Level of the pavement and of the tunnel, 435.55 m LN02.
export const evoleLevel = 6.55;
const floor = evoleLevel,
 half = evoleMouth.width / 2,
 head = floor + evoleMouth.height,
 // How far the second skins stand behind what the camera is held against.
 back = 1.4,
 bow = (half ** 2 + evoleMouth.rise ** 2) / (2 * evoleMouth.rise);
/** Height of the arch, `w` metres off its middle. */
export const evoleArch = (w: number) => head - bow + Math.sqrt(bow ** 2 - Math.min(Math.abs(w), half) ** 2);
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
 ceiling = head - 0.21,
 tunnelled = (x: number, z: number) => z < wall && Math.abs(side(x, z)) <= half && along(x, z) <= depth;
type Eye = {x: number; y: number; z: number};
const within = ({x, y, z}: Eye, closed = false) =>
 z < wall ? !closed && tunnelled(x, z) && y < head : x >= west && x <= east && z <= street && y < brim;
// Shut doors keep the camera 1.6 m off, as far as the corners of its view
// begin: the outline comes forward before them.
const step = 0.75,
 flank = 0.7;
const [hold, holdShut] = [
 [jamb(half), at(depth, half), at(depth, -half), jamb(-half)],
 [
  [jamb(half)[0] + flank, wall],
  [jamb(half)[0], wall + step],
  [jamb(-half)[0], wall + step],
  [jamb(-half)[0] - flank, wall]
 ] as XY[]
].map(mouth =>
 passageKeep(
  [[east, street], [east, wall], ...mouth, [west, wall], [west, street]],
  [7],
  () => Number.POSITIVE_INFINITY
 )
);
/**
 * Whether the glass doors are shut. By day they open for a camera within 5 m.
 * After dark they stay shut, but let out whoever is in the tunnel or the doorway.
 */
export function evoleShut({x, y, z}: Eye) {
 const w = Math.abs(side(x, z));
 if (z < wall ? tunnelled(x, z) && y < head : y < brim && z - wall < step * Math.min(1, 1 - (w - half) / flank) + 0.35)
  return false;
 return afterDark() || Math.hypot(x + 204.51, y - floor - 1.5, z - wall) > 5;
}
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
  // After dark the doors are a wall of the forecourt.
  closed = !!from && afterDark() && evoleShut(from),
  keep = closed ? holdShut : hold,
  jumped = placed && (!from || Math.hypot(x - from.x, z - from.z) > 5);
 if (from && !scripted && !jumped) {
  let was = within(from, closed);
  // The roof check may have slid a long step along the house: follow the asked line.
  if (!was && from.z >= street && goalZ < street) {
   // In from the street, however long the step: start where it crosses the line.
   const t = (from.z - street + 0.01) / (from.z - goalZ),
    line = {x: from.x + (goalX - from.x) * t, y: from.y + (y - from.y) * t, z: street - 0.01};
   was = within(line);
   if (was) keep(line, true);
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
   if (!closed && from.z >= wall && Math.abs(side(x, z)) <= half && (bare ? z < wall + 1 : z < from.z && y < brim))
    p.y = Math.min(y, ceiling + Math.max(0, Math.min(from.z, street) - wall));
   if (left && bare) p.y = Math.min(p.y, from.y);
   // Risen over the walls: from here on the bank carries the camera again.
   if (p.y < brim) {
    keep(p, false);
    if (p.z < wall) p.y = Math.min(p.y, ceiling);
   }
  } else if (!over && z < wall && chateauEvoleFloor(x, y, z) !== undefined) p.y = lid(z);
 }
 // An outline does not answer for a point exactly on it: never behind shut doors.
 if (closed && !scripted && !jumped && !evoleShut(p)) Object.assign(p, from);
 last = {x: p.x, y: p.y, z: p.z};
 out = !scripted && !!from && from.z < wall && p.z >= wall && within(p);
 // Remember the place for the next step, or forget it.
 for (const keep of [hold, holdShut]) keep(within(p) ? {...p} : {x: 0, y: 0, z: 0}, true);
 return p.x !== asked.x || p.y !== asked.y || p.z !== asked.z;
}

/** The bank in front of the measured wall, for the ground shader. It stays whole above the tunnel. */
export const chateauEvoleGround = `if(metres.x>${west - 0.02}&&metres.x<${east + 0.02}&&metres.y>${wall - 0.02}&&metres.y<${street.toFixed(1)})discard;
`;

/** Leaves out the square metres of courtyard paving, drawn near the camera, that reach into the forecourt. */
export const chateauEvoleOpen = (x: number, z: number) =>
 x > west - 0.5 && x < east + 0.5 && z > wall - 0.5 && z < street + 0.5;

// The bank over and beside the entrance stands for the rock of the photograph:
// yellow layers under ivy, thicker to the left and further up. Painted on the
// ground there and on the face below it, from the same position.
const cliff = {west: -214, east: -196.5, north: -60, south: -46.3};
/** Leaves out the paving relief on that bank. */
export const evoleBank = (x: number, z: number) =>
 x > cliff.west && x < cliff.east && z > cliff.north && z < cliff.south;
/** Its colours, for the shaders that already hold `clumps` and `grain`. */
export const evoleRock = `vec3 evoleRock(vec3 p,float pixel){
 vec2 q=vec2(p.x+.6*p.z,p.y);
 float h=p.y-${floor},near=1.-smoothstep(.03,.2,pixel),s=q.y+.13*q.x+.5*clumps(q*vec2(.45,1.1));
 float layer=clumps(vec2(q.x*.5,s*4.2)),crack=clumps(vec2(q.x*.9,s*9.))*near;
 vec3 rock=mix(vec3(.4,.27,.115),vec3(.36,.325,.25),smoothstep(-.1,.25,clumps(q*.55+9.)));
 rock*=1.05+.75*layer-.6*smoothstep(.14,.4,crack)+.3*grain(floor(q*vec2(9.,21.)))*near;
 float ivy=clumps(q*.8+3.)+.6*clumps(q*3.1)+.35*clumps(q*9.)*near+.3*(h-mix(4.7,2.1,1.-smoothstep(-209.5,-204.5,p.x)));
 vec3 leaf=mix(vec3(.022,.042,.014),vec3(.1,.155,.034),smoothstep(-.25,.4,clumps(q*6.5)*near+.6*clumps(q*1.7+5.)));
 return mix(rock,leaf*(1.+.7*grain(floor(q*17.))*near),smoothstep(-.04,.06,ivy));
}
`;
/** The bank, in the ground's shader. */
export const evoleCliff = `if(metres.x>${cliff.west}.&&metres.x<${cliff.east}&&metres.y>${cliff.north}.&&metres.y<${cliff.south}){
 vec2 rim=min(metres-vec2(${cliff.west}.,${cliff.north}.),vec2(${cliff.east},${cliff.south})-metres);
 float edge=min(min(rim.x,rim.y*.6),(courtHeight-${floor})*4.)+1.2*clumps(metres*1.3);
 diffuseColor.rgb=mix(diffuseColor.rgb,evoleRock(vec3(metres.x,courtHeight,metres.y),pixel),smoothstep(.4,1.1,edge));
}
`;
/** The face below, and the arch stones round the mouth, in the masonry's shader. The rest is drawn there as other walls are. */
export const evoleStone = `vec3 e=railStone-vec3(-204.51,${(head - bow).toFixed(3)},${wall});
if(abs(e.x)<8.&&e.z>-2.&&e.z<4.2&&vColor.b<vColor.r*.3)diffuseColor.rgb=evoleRock(railStone,length(fwidth(railStone)));
else if(abs(e.z)<.15&&vColor.b>.55&&e.y>${(bow * Math.cos(Math.asin(half / bow))).toFixed(3)}&&abs(e.x)<1.6&&length(e.xy)<${(bow + 0.42).toFixed(3)}){
 float a=atan(e.x,e.y)*${(bow / 0.36).toFixed(3)}+.5;
 diffuseColor.rgb*=1.+.16*grain(vec2(floor(a),7.))-.4*(1.-smoothstep(.01,.05,min(abs(fract(a+.5)-.5),(${(bow + 0.42).toFixed(3)}-length(e.xy))*2.)));
}else `;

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

/** `near` takes the faces that only an eye close to the entrance can make out. */
export function chateauEvolePass(ground: Ground, face: Face, near = face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const shade = 0x57534a,
  {stone, rock, paving} = evoleMouth;
 // The doors twice, before and after the rest: standing open, and shut.
 const folded: number[] = [],
  shut: number[] = [];
 let list = indices,
  // In shade by day: the opening reads darker than the wall around it.
  gloom = 0.5;
 // The contact shading pass draws fronts only: turn every face to its viewer.
 let eye: Point = [0, 0, 0];
 const turned = (a: Point, b: Point, c: Point, d: Point): [Point, Point, Point, Point] => {
  const [u, v, e] = [b, c, eye].map(p => p.map((n, i) => n - a[i]));
  const out =
   (u[1] * v[2] - u[2] * v[1]) * e[0] + (u[2] * v[0] - u[0] * v[2]) * e[1] + (u[0] * v[1] - u[1] * v[0]) * e[2];
  return out < 0 ? [a, d, c, b] : [a, b, c, d];
 };
 let draw = face;
 const built = (a: Point, b: Point, c: Point, d: Point, tint: number) => draw(...turned(a, b, c, d), new Color(tint));
 const lining = (a: Point, b: Point, c: Point, d: Point, tint: number) => {
  // Always drawn, unlike the lining: from afar they are the dark of the opening.
  if (tint === shade) return built(a, b, c, d, 0x1c1b18);
  const i = positions.length / 3,
   {r, g, b: blue} = new Color(tint).multiplyScalar(gloom);
  positions.push(...turned(a, b, c, d).flat());
  for (let j = 0; j < 4; j++) colors.push(r, g, blue);
  list.push(i, i + 1, i + 2, i, i + 2, i + 3);
 };
 const up = ([x, z]: XY, y: number): Point => [x, y, z];

 // The tunnel. Each skin starts at the front and hides what is behind it.
 eye = up(at(depth / 2, 0), floor + 1.5);
 const run = (w0: number, y0: number, w1: number, y1: number, tint: number, far = depth) =>
  lining(up(jamb(w0), y0), up(at(far, w0), y0), up(at(far, w1), y1), up(jamb(w1), y1), tint);
 const inner = (w0: number, y0: number, w1: number, y1: number, tint: number) =>
  lining(up(at(sill, w0), y0), up(at(depth, w0), y0), up(at(depth, w1), y1), up(at(sill, w1), y1), tint);
 const outer = half + back,
  // The skin over the ceiling rises with the bank, clear of a view up into it.
  over = [head + 0.5, head + 1.4],
  slope = 2;
 run(-half, floor, half, floor, 0x5d5b55);
 inner(-half, head, half, head, 0x8b877c);
 run(-outer, floor - 0.06, outer, floor - 0.06, shade, depth + back);
 const [low, high] = [-outer, outer].map(w => [up(at(0.2, w), over[0]), up(at(slope, w), over[1])]);
 lining(low[0], low[1], high[1], high[0], shade);
 lining(low[1], up(at(depth + back, -outer), over[1]), up(at(depth + back, outer), over[1]), high[1], shade);
 // The lower ceiling and the walls are nearer than the view begins: past them it
 // meets their colours again, not the dark of the skins.
 for (const [from, to, y0, y1] of [
  [sill, slope, over[0], over[1]],
  [slope, depth, over[1], over[1]]
 ])
  lining(
   up(at(from, -outer), y0 - 0.03),
   up(at(to, -outer), y1 - 0.03),
   up(at(to, outer), y1 - 0.03),
   up(at(from, outer), y0 - 0.03),
   0x8b877c
  );
 for (const s of [-1, 1]) {
  inner(s * half, floor, s * half, floor + 0.2, 0x605c53);
  inner(s * half, floor + 0.2, s * half, head, 0x989385);
  lining(
   up(at(0.2, s * outer), floor - 0.1),
   up(at(depth + back, s * outer), floor - 0.1),
   up(at(depth + back, s * outer), over[0]),
   up(at(0.2, s * outer), over[0]),
   shade
  );
  for (const [from, y] of [
   [sill, over[0]],
   [slope, over[1] - 0.03]
  ])
   lining(
    up(at(from, s * (outer - 0.02)), floor),
    up(at(depth, s * (outer - 0.02)), floor),
    up(at(depth, s * (outer - 0.02)), y),
    up(at(from, s * (outer - 0.02)), y),
    0x989385
   );
  const [first, bend] = s < 0 ? low : high,
   end = at(depth + back, s * outer);
  lining(first, bend, up(end, over[1]), up(end, over[0]), shade);
  // The return beside the opening, in front of the rough back of the wall.
  const [edge, rim] = [at(0.2, s * half), at(0.2, s * outer)];
  lining(up(edge, floor - 0.1), up(rim, floor - 0.1), up(rim, over[0]), up(edge, over[0]), shade);
 }
 inner(-0.06, head - 0.02, 0.06, head - 0.02, 0xffffff);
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

 // The wall over the arch, from inside.
 const chord = (i: number) => -half + (2 * half * i) / 10;
 for (let i = 0; i < 10; i++) {
  const [a, b] = [chord(i), chord(i + 1)];
  lining(
   up(at(sill, a), evoleArch(a)),
   up(at(sill, b), evoleArch(b)),
   up(at(sill, b), head),
   up(at(sill, a), head),
   0x989385
  );
 }

 // The glass doors. Shut, they are drawn as photographed: a middle leaf between
 // two panes. How they open is not visible: two halves folded back.
 gloom = 1;
 const [frame, glass] = [0x3a3f4a, 0x24282b];
 list = folded;
 for (const s of [-1, 1])
  for (const [w, s0, s1, y0, y1, tint] of [
   [0.04, 0, 1.1, 0.02, 1.95, frame],
   [0.05, 0.08, 1.02, 0.14, 1.87, glass]
  ]) {
   const [a, b] = [at(sill + 0.02 + s0, s * (half - w)), at(sill + 0.02 + s1, s * (half - w))];
   lining(up(a, floor + y0), up(b, floor + y0), up(b, floor + y1), up(a, floor + y1), tint);
  }
 list = shut;
 eye = [-204.5, floor + 1.5, street];
 /** An upright rectangle in the arch, `out` metres before the glass. */
 const pane = (out: number, w0: number, w1: number, y0: number, y1: number, tint: number) => {
  const n = y1 > evoleMouth.height - evoleMouth.rise ? Math.ceil((w1 - w0) / 0.24) : 1;
  for (let i = 0; i < n; i++) {
   const [a, b] = [i / n, (i + 1) / n].map(t => w0 + (w1 - w0) * t);
   const [p, q] = [a, b].map(w => Math.min(floor + y1, evoleArch(w)));
   lining(
    up(at(sill - out, a), floor + y0),
    up(at(sill - out, b), floor + y0),
    up(at(sill - out, b), q),
    up(at(sill - out, a), p),
    tint
   );
  }
 };
 // Behind the glass, for a view that begins past it.
 pane(-1.4, -half, half, 0, 3, glass);
 pane(0, -half, half, 0, 3, glass);
 for (const [out, w0, w1, y0, y1, tint] of [
  // The street and the sky in the glass.
  [0.005, -1.1, -0.56, 1.15, 3, 0x3b4146],
  [0.005, 0.62, 1.1, 0.95, 3, 0x33393e],
  [0.005, -0.35, 0.4, 0.7, 1.15, 0x2e3337],
  [0.03, -half, half, 0, 0.13, frame],
  [0.03, -half, -half + 0.08, 0, 3, frame],
  [0.03, half - 0.08, half, 0, 3, frame],
  [0.03, -0.54, -0.38, 0, 3, frame],
  [0.03, 0.46, 0.62, 0, 3, frame],
  [0.07, 0.34, 0.37, 0.28, 1.84, 0xb4b8bb],
  [0.035, -0.28, -0.05, 1.28, 1.58, 0xc9cccb],
  [0.035, -0.03, 0.17, 1.24, 1.44, 0x8f8a2a]
 ])
  pane(out, w0, w1, y0, y1, tint);
 for (let i = 0; i < 10; i++) {
  // The frame under the arch, deeper at its crown.
  const [a, b] = [chord(i), chord(i + 1)],
   low = (w: number) => evoleArch(w) - 0.07 - 0.09 * (1 - Math.abs(w) / half);
  lining(
   up(at(sill - 0.03, a), low(a)),
   up(at(sill - 0.03, b), low(b)),
   up(at(sill - 0.03, b), evoleArch(b)),
   up(at(sill - 0.03, a), evoleArch(a)),
   frame
  );
 }
 list = indices;

 // The forecourt, from the street's own pavement to the wall.
 const h = (x: number, z: number) => ground.height(x, z);
 eye = [-204.5, floor + 1.8, street];
 const {toe, edge, top} = evoleRamp;
 built([west, floor, toe], [east, floor, toe], [east, floor, wall], [west, floor, wall], paving);
 built([west, floor, toe], [east, floor, toe], [east, top(east), edge(east)], [west, top(west), edge(west)], paving);
 // Under the pavement, down to the ground that is left there.
 const [low0, low1] = [west, east].map(x => up([x, street + 0.05], h(x, street + 0.05) - 0.05));
 built([west, top(west), edge(west)], [east, top(east), edge(east)], low1, low0, paving);

 // The masonry: courses of 0.37 m, laid as the shader draws its joints, and
 // the number of them from the west end to `u` metres off the middle.
 const course = (n: number) => (18 + n) * 0.37;
 const steps = [
   [-5.3, 5],
   [-3.63, 6],
   [-1.68, 7],
   [-1.41, 8],
   [-0.81, 9],
   [0.26, 8],
   [0.56, 7],
   [1.66, 6],
   [1.86, 5],
   [2.84, 4],
   [3.47, 3],
   [4.1, 2],
   [4.6, 1]
  ],
  middle = -204.51,
  laid = (u: number) => course((u > -6.5 && steps.find(([to]) => u < to)?.[1]) || -20);
 const cuts = [west - middle, ...steps.map(([to]) => to), ...Array.from({length: 11}, (_, i) => chord(i))].sort(
  (a, b) => a - b
 );
 for (let i = 1; i < cuts.length; i++) {
  const [a, b] = [cuts[i - 1], cuts[i]];
  if (b - a < 1e-6) continue;
  const m = (a + b) / 2,
   crown = laid(m),
   foot = (u: number) => (Math.abs(m) < half ? evoleArch(u) : floor - 0.05);
  const on = (u: number, y: number, z = wall): Point => [middle + u, y, z];
  built(on(a, foot(a)), on(b, foot(b)), on(b, crown), on(a, crown), stone);
  draw = near;
  built(on(a, crown), on(b, crown), on(b, crown, wall - 0.2), on(a, crown, wall - 0.2), stone);
  // The stone of the arch, back to the doors.
  if (Math.abs(m) < half) {
   eye = [middle, floor + 1, wall];
   built(up(jamb(a), foot(a)), up(jamb(b), foot(b)), up(at(sill, b), foot(b)), up(at(sill, a), foot(a)), 0xb3afa3);
   eye = [-204.5, floor + 1.8, street];
  }
  draw = face;
 }
 draw = near;
 for (const s of [-half, half])
  built(up(jamb(s), floor), up(at(sill, s), floor), up(at(sill, s), evoleArch(s)), up(jamb(s), evoleArch(s)), 0xb3afa3);
 built(up(jamb(-half), floor), up(jamb(half), floor), up(at(sill, half), floor), up(at(sill, -half), floor), paving);
 // The glazed notice board to the left of the arch.
 for (const [out, u0, u1, y0, y1, tint] of [
  [0.1, -5.15, -2.98, 0.98, 2.1, 0x3c414d],
  [0.105, -5.08, -4.12, 1.06, 2.03, 0x35403d],
  [0.105, -4.01, -3.05, 1.06, 2.03, 0x35403d],
  [0.11, -5.03, -4.74, 1.62, 2, 0xb9b6ad],
  [0.11, -4.66, -4.32, 1.76, 1.98, 0x5b98bd],
  [0.11, -4.58, -4.22, 1.3, 1.55, 0xb08d80],
  [0.11, -3.96, -3.3, 1.7, 1.93, 0xc4c6c4],
  [0.11, -3.8, -3.46, 1.4, 1.64, 0xc4c6c4]
 ])
  built(
   [middle + u0, floor + y0, wall + out],
   [middle + u1, floor + y0, wall + out],
   [middle + u1, floor + y1, wall + out],
   [middle + u0, floor + y1, wall + out],
   tint
  );
 for (const [u0, y0, u1, y1] of [
  [-5.15, 0.98, -5.15, 2.1],
  [-2.98, 0.98, -2.98, 2.1],
  [-5.15, 2.1, -2.98, 2.1],
  [-5.15, 0.98, -2.98, 0.98]
 ])
  built(
   [middle + u0, floor + y0, wall],
   [middle + u1, floor + y1, wall],
   [middle + u1, floor + y1, wall + 0.1],
   [middle + u0, floor + y0, wall + 0.1],
   0x3c414d
  );

 draw = face;
 // The rock around it: a rough face over the cut in the bank, never further in
 // than the cut. Its relief is invented. Where stones stand it lies behind them.
 const rough = (i: number, j: number) => {
  const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return v - Math.floor(v);
 };
 const flanks = [-46, -46.6, -47.3, -48, -48.7, -49.3],
  /** Foot of the face, its direction towards the street, and metres off the middle. */
  posts = [
   ...flanks.map(z => [west, z, 1, 0, -9]),
   [west, wall, 0.7, 0.7, -5.9],
   ...[-5.2, -4.6, -4, -3.4, -2.8, -2.2, -1.75, -1.3, -0.65, 0, 0.65, 1.3, 1.75, 2.2, 2.7, 3.2, 3.7, 4.3, 4.75].map(
    u => [middle + u, wall, 0, 1, u]
   ),
   [east, wall, -0.7, 0.7, 9],
   ...flanks.map(z => [east, z, -1, 0, 9]).reverse()
  ];
 const rows = 5,
  face0 = posts.map(([x, z, nx, nz, u], i) => {
   const behind: XY = [x - nx * 0.35, z - nz * 0.35],
    crest = Math.max(
     Math.max(h(x, z), h(...behind)) + (z === street ? 0.02 : 0.12 + 0.45 * rough(i, 9)),
     Math.max(laid(u), laid(u - 0.5), laid(u + 0.5)) + 0.12
    ),
    low = floor - 0.1,
    // Clear of the opening. The rows keep the heights of the next post: a
    // slanted panel would come out in front of the stones.
    foot = Math.abs(u) < 1.4 ? head + 0.1 : low;
   const line = Array.from({length: rows + 1}, (_, k): Point => {
    const y = Math.max(foot, low + ((crest - low) * (k + (k % rows ? 0.5 * rough(i, k + 20) - 0.25 : 0))) / rows);
    // Behind the stones, then out from under them by degrees.
    const gap = [0, 0.25, 0.5, 0.75].find(d => y < Math.max(laid(u - d), laid(u + d)) + 0.05 + d) ?? 1.1,
     out =
      Math.max(Math.abs(u) < 2 ? -0.015 : -0.07, Math.min(0.4 * (gap - 0.6), 0.05 + 0.27 * rough(i, k))) *
      (k === rows ? 0.4 : 1);
    return [x + nx * out, y, z + nz * out];
   });
   return {line, back: up(behind, h(...behind) - 0.06)};
  });
 for (let i = 1; i < posts.length; i++) {
  const [a, b] = [face0[i - 1], face0[i]];
  // It faces the way it stands out, however rough.
  const [x, z, nx, nz] = posts[i];
  eye = [x + 99 * nx, floor + 1.8, z + 99 * nz];
  for (let k = 0; k < rows; k++) built(a.line[k], b.line[k], b.line[k + 1], a.line[k + 1], rock);
  eye = [-204.5, 60, street];
  built(a.line[rows], b.line[rows], b.back, a.back, rock);
  eye = [-204.5, floor + 1.8, street];
 }

 // Behind the face a second skin under the bank: the view starts 1 m ahead.
 draw = near;
 const cap = 0.35,
  crest = (x: number, z: number, dx: number, dz: number) => Math.min(h(x, z), h(x + dx, z + dz)) - 0.06;
 const stretch = (a: XY, b: XY, dx: number, dz: number, base = floor - 0.12, stones = base) => {
  const y = [a, b].map(([x, z]) => crest(x, z, dx * cap, dz * cap)),
   off = ([x, z]: XY, d: number): XY => [x + dx * d, z + dz * d];
  const low = [a, b].map(([x, z]) => h(x + dx * back, z + dz * back));
  // Behind stones it shows stones, for a view that begins past the wall.
  const skin = (y0: number, y1: number, y2: number, tint: number) =>
   built(up(off(a, back), y0), up(off(b, back), y0), up(off(b, back), y2), up(off(a, back), y1), tint);
  if (stones > base) skin(base, stones, stones, stone);
  skin(stones, low[0], low[1], rock);
  // The lid lies close under the rim, then falls in with the bank.
  built(up(a, y[0]), up(b, y[1]), up(off(b, cap), y[1]), up(off(a, cap), y[0]), rock);
  const under = (p: XY, d: number) => up(off(p, d), h(...off(p, d)) - 0.06);
  for (let i = 0; i < 3; i++) {
   const [d0, d1] = [cap + ((back - cap) * i) / 3, cap + ((back - cap) * (i + 1)) / 3];
   built(under(a, d0), under(b, d0), under(b, d1), under(a, d1), rock);
  }
  if (base < floor) built(up(a, base), up(b, base), up(off(b, back), base), up(off(a, back), base), rock);
 };
 const [[l], [r]] = [jamb(-half), jamb(half)],
  across = [west, -210, -206, l, -204.5, r, -202, -200.8, east];
 for (let i = 1; i < across.length; i++) {
  const [a, b] = [across[i - 1], across[i]];
  // Back along the tunnel, which is not quite square to the wall. Over the
  // opening the skin goes on from the one above the ceiling.
  stretch([a, wall], [b, wall], ux, uz, ...(a >= l && b <= r ? [head + 0.3] : [undefined, laid((a + b) / 2 - middle)]));
 }
 // The dark skins round the tunnel, covered towards the wall.
 for (const w of [-1, 1]) {
  const [a, b, c] = [at(0.18, w * half), at(0.18, w * (outer + 0.02)), at(back + 0.1, w * (outer + 0.02))];
  built(up(a, floor - 0.1), up(b, floor - 0.1), up(b, over[0]), up(a, over[0]), stone);
  eye = up(at(0.5, w * 9), floor + 1.8);
  built(up(b, floor - 0.1), up(c, floor - 0.1), up(c, over[0]), up(b, over[0]), stone);
  eye = [-204.5, floor + 1.8, street];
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
  built([x - d * 0.1, base, s], [e, base, s], [e, sunk(e, s), s], [x - d * 0.1, sunk(x, s), s], rock);
  const last = street - 0.02;
  built([x, base, last], [e, base, last], [e, h(e, last), last], [x, h(x, last), last], rock);
  built([e, base, wall], [e, base, s], [e, sunk(e, s), s], [e, sunk(e, wall), wall], rock);
  for (let i = 0; i < 9; i++) {
   const [u0, u1] = [i % 3, (i % 3) + 1].map(k => x + ((e - x) * k) / 3),
    [v0, v1] = [Math.floor(i / 3), Math.floor(i / 3) + 1].map(k => wall + ((s - wall) * k) / 3);
   built([u0, sunk(u0, v0), v0], [u1, sunk(u1, v0), v0], [u1, sunk(u1, v1), v1], [u0, sunk(u0, v1), v1], rock);
  }
  built([x, base, wall], [e, base, wall], [e, base, s], [x, base, s], rock);
 }

 draw = face;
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
   draw = near;
   built(
    ring(i, radius, 0.09),
    ring(i, radius + 0.2, 0.09),
    ring(i + 1, radius + 0.2, 0.09),
    ring(i + 1, radius, 0.09),
    0xc6a670
   );
   draw = face;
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

 const mesh = tunnelMesh('Ascenseur de la Tour des Prisons', positions, colors, folded.concat(indices, shut));
 // The lining dims with the sky light, 1.1 by day and 0.285 at night, and
 // squared, to end as dark as the wall around the mouth. The contact pass
 // swaps the material, so hold on to the painted one.
 const paint = mesh.material as MeshBasicMaterial;
 let sky: HemisphereLight | undefined;
 mesh.onBeforeRender = (_, scene, camera) => {
  const away = evoleShut(camera.position);
  mesh.geometry.setDrawRange(away ? folded.length : 0, indices.length + (away ? shut : folded).length);
  sky ??= (scene as Scene).getObjectByProperty('isHemisphereLight', true) as HemisphereLight | undefined;
  paint.color.setScalar(Math.min(1, (sky?.intensity ?? 1.1) / 1.1) ** 2);
 };
 return mesh;
}

export const passage: Passage = {
 floor: [41, chateauEvoleFloor],
 keep: [6, chateauEvoleKeep],
 opening: [20, chateauEvoleGround],
 draw: [35, (ground, face, _, near) => chateauEvolePass(ground, face, near), 500],
 details: {rock: evoleRock, stone: evoleStone, cliff: evoleCliff, stairs: chateauEvolePath}
};
