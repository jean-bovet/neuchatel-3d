import type {Passage} from './passages';
import {Color, type HemisphereLight, ShapeUtils, Triangle, Vector2, Vector3} from 'three';
import type {CameraGround} from '../ground/cameraGround';
import {passageKeep, within} from './passageOutline.ts';
import {tunnelMesh} from './tunnelMesh.ts';

type XY = [number, number];
type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors, way 413192330, and its steps 413192329. Two
// photographs show a covered drive through the old brewery at Quai
// Philippe-Godet 20, open at both ends: docs/places/perrierPass.md. The
// swissBUILDINGS3D walls give its sides and the court mouth, swissSURFACE3D
// the floor of the light well at the bend and the two flights to Évole.
// Widths at the quay, headroom and finishes are interpreted.
const hall: XY = [-508.34, 134.85],
 wide = 7.64,
 step = 3,
 lane = 5.9,
 deep = 13.2,
 soffit = 8.7;
/** Ceiling of the quay hall and of the lane to the court. */
export const perrierCeilings = [8.05, soffit];
const at = (p: number, q: number, y = 0): Point => [
 hall[0] - 0.647 * p + 0.763 * q,
 y,
 hall[1] - 0.763 * p - 0.647 * q
];
/** Metres in from the quay along the party wall, and east of it. */
export const perrierHall = (x: number, z: number): XY => [
 (hall[0] - x) * 0.647 + (hall[1] - z) * 0.763,
 (x - hall[0]) * 0.763 - (z - hall[1]) * 0.647
];
const flat = ([x, , z]: Point): XY => [x, z];
const [inner, turn, end, nook] = [at(deep, 0), at(deep, lane), at(deep, wide), at(0.8, wide)].map(flat);
const front: XY = [-501.83, 130.56],
 tower: XY = [-524.55, 115.7],
 // In front of a surveyed pier.
 corner: XY = [-519.35, 110.56],
 niche: XY = [-521, 108.99],
 west: XY = [-512.47, 100.53],
 gateWest: XY = [-510.5, 98.9],
 gateEast: XY = [-507.95, 101.6],
 east: XY = [-515.76, 110.31],
 bend: XY = [-516.75, 112.7];
/** What can be walked, anticlockwise from the quay. Both mouths are edges. */
export const perrierRoom: XY[] = [
 hall,
 inner,
 tower,
 corner,
 niche,
 west,
 gateWest,
 gateEast,
 east,
 bend,
 turn,
 flat(at(0.8, lane)),
 nook,
 front
];
const mouths = [6, 13];

// The last 1.8 m of ground outside each mouth, where the wall check of the
// roofs would already stop the camera.
const apron = ([a, b]: XY, [c, d]: XY): XY[] => {
 const l = 1.8 / Math.hypot(c - a, d - b);
 return [
  [a, b],
  [c, d],
  [c + (d - b) * l, d - (c - a) * l],
  [a + (d - b) * l, b - (c - a) * l]
 ];
};
const aprons = [apron(gateWest, gateEast), apron(front, hall)];
const clamp = (t: number) => Math.min(1, Math.max(0, t));

/** The drawn floor: a ramp from the quay beside a platform, level at the bend, then up to the court. */
export function perrierLevel(x: number, z: number) {
 const [p, q] = perrierHall(x, z);
 if (p < deep) {
  const ramp = 4.25 + 0.95 * clamp((p + 0.9) / 10);
  return q < step ? Math.max(ramp, 4.35 + 0.85 * clamp((p - 0.4) / 1.5)) : ramp;
 }
 return 5.2 + 0.35 * clamp(((x + 518.2) * 0.62 - (z - 111.45) * 0.784) / 14.4);
}

// The two flights lie square to the north wall of the house: t metres along
// it from the Évole corner, d out from it.
const yard = (x: number, z: number): XY => [
 (x + 528.53) * 0.747 + (z - 83.1) * 0.665,
 (x + 528.53) * 0.665 - (z - 83.1) * 0.747
];
const on = (t: number, d: number, y = 0): Point => [-528.53 + 0.747 * t + 0.665 * d, y, 83.1 + 0.665 * t - 0.747 * d];
// The top meets the drawn pavement, 0.55 m below the surveyed one.
const street = 11.25,
 landing = 9.7,
 foot = 6.02,
 edge = 1.7,
 far = 14;
const pad = (t: number) => foot - 0.018 * Math.max(0, t - 6.2);
/** The steps down from Évole and the paving at their foot, all in the open. */
export function perrierSteps(x: number, z: number) {
 const [t, d] = yard(x, z);
 if (t < 0 || t > far || d < 0 || d > 5.7) return;
 if (t < edge) return landing + (street - landing) * clamp((d - 1.5) / 2.6);
 if (d < 1.5 && t < 6.4) return landing + (foot - landing) * ((t - edge) / 4.7);
 return t < 6.2 || d < 3.2 ? pad(t) : undefined;
}

export function perrierFloor(x: number, y: number, z: number) {
 if (x < -531 || x > -498 || z < 74 || z > 138) return;
 if (z < 97) return y < 16 ? perrierSteps(x, z) : undefined;
 // Up to the ceiling: that is what stops a camera from rising.
 // The aprons end as low, or a zoom out would climb there and be pushed back in above it.
 if (y < (z > corner[1] ? 7.85 : soffit) && [perrierRoom, ...aprons].some(a => within(a, x, z)))
  return perrierLevel(x, z);
}

const lid = () => soffit;
/** Holds the camera in the drive, on its side of the platform's edge, and on the steps and at their foot. */
export const perrierKeeps = [
 passageKeep(perrierRoom, mouths, lid),
 passageKeep([at(0.4, step), at(7.5, step), at(7.5, lane), at(0.4, lane)].map(flat), [1, 3], lid),
 passageKeep([at(0.4, 0), at(0.4, step), at(7.5, step), at(7.5, 0)].map(flat), [0, 2], lid),
 passageKeep(
  [on(0, 0), on(6.4, 0), on(6.4, 1.5), on(edge, 1.5), on(edge, 5.7), on(0, 5.7), on(0, 4.1)].map(flat),
  [1, 5],
  (x, z) => (perrierSteps(x, z) ?? foot) + 3
 ),
 passageKeep([on(edge, 1.5), on(6.4, 1.5), on(6.2, 5.7), on(edge, 5.7)].map(flat), [1], () => foot + 3)
];

// The quay building stands across the hall with its front and its rear wall.
/** True where the surveyed walls are left out. */
export const perrierClear = (x: number, y: number, z: number) => {
 const [p, q] = perrierHall(x, z),
  s = -0.7 * (x - hall[0]) + 0.714 * (z - hall[1]) + 24.138,
  t = 0.714 * (x - hall[0]) + 0.7 * (z - hall[1]) + 24.869;
 return (
  y > 4.2 &&
  y < soffit &&
  ((p > -1.2 && p < 14.5 && q > -0.03 && q < wide + 0.03 && (p < 0.9 || y < 8.05)) ||
   // The buried walls beside the bend and the lane: the near plane of a camera held there would show them.
   (p > 14 && p < 29 && q > 0.38 - 0.07 * p && q < 9.5) ||
   (s > 0.35 && s < 14.7 && Math.abs(t) < 2.7))
 );
};
export const perrierOpening = `if(vCityPos.y>4.2&&vCityPos.y<${soffit}){vec2 v=vCityPos.xz-vec2(${hall});
float p=dot(v,vec2(-.647,-.763)),q=dot(v,vec2(.763,-.647));
float s=dot(v,vec2(-.7,.714))+24.138,t=dot(v,vec2(.714,.7))+24.869;
if(p>-1.2&&p<14.5&&q>-.03&&q<${wide + 0.03}&&(p<.9||vCityPos.y<8.05)||p>14.&&p<29.&&q>.38-.07*p&&q<9.5||s>.35&&s<14.7&&abs(t)<2.7)discard;}
`;
/** The bank the survey smooths over the steps and the foot of the house. */
export const perrierCut = (x: number, z: number) => {
 const [t, d] = yard(x, z);
 return t > 0 && t < far && d > -0.3 && d < (t < edge ? 4.1 : t < 6.2 ? 5.7 : 3.2);
};
export const perrierGround = `{vec2 v=metres-vec2(-528.53,83.1);float t=dot(v,vec2(.747,.665)),d=dot(v,vec2(.665,-.747));
if(t>0.&&t<${far}.&&d>-.3&&d<(t<${edge}?4.1:t<6.2?5.7:3.2))discard;}
`;
/** The same cut in the painted sheet over the court. */
export function perrierSheet(ctx: CanvasRenderingContext2D) {
 ctx.globalCompositeOperation = 'destination-out';
 ctx.beginPath();
 for (const [t, d] of [
  [0, -0.3],
  [0, 4.1],
  [edge, 4.1],
  [edge, 5.7],
  [6.2, 5.7],
  [6.2, 3.2],
  [far, 3.2],
  [far, -0.3]
 ])
  ctx.lineTo(...flat(on(t, d)));
 ctx.fill();
 ctx.globalCompositeOperation = 'source-over';
}
/** The handrail for the place to draw: along the top, the flights and the landing. */
export const perrierRail = [
 on(0, 5.7, street),
 on(edge, 5.7, street),
 on(edge, 4.1, street),
 on(edge, 1.5, landing),
 on(6.4, 1.5, foot)
];
/** Ceiling lights, interpreted. */
export const perrierLights: Point[] = [
 at(4, 4.5, 7.98),
 at(10, 4.5, 7.98),
 [-518.4, 8.62, 108.9],
 [-511.6, 8.62, 101.9]
];

const spot = new Vector3();
/** Whether a triangle shows its back to `eye`. */
const away = (a: Point, b: Point, c: Point, eye: Point) =>
 new Triangle(new Vector3(...a), new Vector3(...b), new Vector3(...c)).getNormal(spot).dot(new Vector3(...eye)) <
 spot.dot(new Vector3(...a));

export function perrierPass(ground: Pick<CameraGround, 'height'>, face: Face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const up = ([x, z]: XY, y: number): Point => [x, y, z];
 // Daylight falls off from the two mouths and the light well.
 const light = (x: number, z: number) =>
  Math.min(
   1,
   0.72 +
    [
     [-505, 132.7],
     [-509.2, 100.2],
     [-514.4, 104.8],
     [-521.4, 114.4]
    ].reduce((s, [a, b]) => s + 0.6 * Math.exp(-Math.hypot(x - a, z - b) / 4.5), 0)
  );
 function triangle(points: Point[], tint: number, glow = 0) {
  const i = positions.length / 3;
  for (const [x, y, z] of points) {
   const {r, g, b} = new Color(tint).multiplyScalar(glow || light(x, z));
   positions.push(x, y, z);
   colors.push(r, g, b);
  }
  indices.push(i, i + 1, i + 2);
 }
 // Contact shading draws fronts only: `eye` is on the side they are seen from.
 function quad(a: Point, b: Point, c: Point, d: Point, eye: Point, tint: number, glow = 0) {
  if (away(a, b, c, eye)) [b, d] = [d, b];
  triangle([a, b, c], tint, glow);
  triangle([a, c, d], tint, glow);
 }
 // A level patch, cut into triangles: seen from above, or from below.
 function patch(ring: XY[], height: (x: number, z: number) => number, tint: number, down = false, hole: XY[] = []) {
  const v = (r: XY[]) => r.map(p => new Vector2(...p)),
   all = [...ring, ...hole];
  for (const t of ShapeUtils.triangulateShape(v(ring), hole.length ? [v(hole)] : [])) {
   const [a, b, c] = t.map(i => all[i]),
    turned = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
   triangle(
    (turned === down ? [a, b, c] : [a, c, b]).map(p => up(p, height(...p))),
    tint
   );
  }
 }
 // An upright strip, seen from the side the room is on, in lengths that follow the light.
 function strip(a: XY, b: XY, low: number, high: number, tint: number, out = 0) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
   n = Math.ceil(l / 4),
   nx = (a[1] - b[1]) / l,
   nz = (b[0] - a[0]) / l;
  const p = (i: number, y: number): Point => [
   a[0] + ((b[0] - a[0]) * i) / n + nx * out,
   y,
   a[1] + ((b[1] - a[1]) * i) / n + nz * out
  ];
  for (let i = 0; i < n; i++)
   quad(p(i, low), p(i + 1, low), p(i + 1, high), p(i, high), [p(i, 0)[0] + nx, low, p(i, 0)[2] + nz], tint);
 }
 const floor = 0x6d6b66,
  blue = 0x2c6a8c,
  white = 0xb9b6ae,
  dark = 0x66757c,
  ochre = 0xb28d4e,
  [low, high] = perrierCeilings;
 const part = (ring: XY[]) => patch(ring, perrierLevel, floor);
 // The ramp, the bend and the lane up to the court.
 const back = (d: number): XY => flat(at(d, 0));
 const strips = [-0.95, 2, 5, 9.1, deep];
 for (let i = 1; i < strips.length; i++) {
  const [a, b] = [strips[i - 1], strips[i]];
  part([
   i > 1 ? flat(at(a, step)) : [hall[0] + (front[0] - hall[0]) * 0.385, hall[1] + (front[1] - hall[1]) * 0.385],
   flat(at(b, step)),
   flat(at(b, wide)),
   i > 1 ? flat(at(a, wide)) : front
  ]);
 }
 const elbow = [inner, tower, corner, bend, turn],
  passage = [corner, niche, west, gateWest, gateEast, east, bend];
 part(elbow);
 part(passage);
 // The platform to the concert hall, up six steps from the quay.
 const tread = (p: number, y: number, k = p) =>
  quad(at(p, 0, y), at(k, 0, y), at(k, step, y), at(p, step, y), at(-9, 1, 20), 0x7d7c78);
 patch([hall, flat(at(0.4, 0)), flat(at(0.4, step)), flat(at(-0.36, step))], () => 4.27, floor);
 for (let i = 0; i < 6; i++) {
  const p = 0.4 + i * 0.3,
   y = 4.35 + i * 0.17;
  quad(at(p, 0, y - 0.17), at(p, step, y - 0.17), at(p, step, y), at(p, 0, y), at(-9, 1, 5), blue);
  tread(p, y, i < 5 ? p + 0.3 : 7);
 }
 tread(7, 5.2, deep);
 quad(at(0.4, step, 4.2), at(9.1, step, 5.1), at(9.1, step, 5.2), at(1.9, step, 5.2), at(3, 5, 5), blue);
 quad(at(0.4, step, 4.2), at(1.9, step, 4.4), at(1.9, step, 5.2), at(0.4, step, 4.35), at(3, 5, 5), blue);
 // The raised walk along the shops, with its railing.
 const walk = 5.65;
 quad(at(0.8, lane, 4.2), at(0.8, wide, 4.2), at(0.8, wide, walk), at(0.8, lane, walk), at(-9, 7, 5), blue);
 strip(turn, flat(at(0.8, lane)), 4.2, walk, blue);
 quad(at(0.8, lane, walk), at(0.8, wide, walk), at(deep, wide, walk), at(deep, lane, walk), at(5, 7, 9), 0x85847f);
 for (const h of [0.08, 0.94]) strip(turn, flat(at(0.8, lane)), walk + h, walk + h + 0.05, white);
 for (let p = 0.8; p < deep; p += 0.62) strip(flat(at(p + 0.04, lane)), flat(at(p, lane)), walk, walk + 0.95, white);
 // Side walls: from, to, ceiling and tint. Behind each stands a second skin:
 // the near plane of a camera held at a wall lies a metre out. It ends the
 // given metres beyond either corner: past an outer turn, short of an inner one.
 const skin = 0x55534d;
 for (const [a, b, h, c, m, n] of [
  [hall, inner, low, blue, -0.2, 1.25],
  [inner, tower, low, dark, 1.25, 1.25],
  [tower, corner, low, blue, 1.25, -0.1],
  [corner, niche, high, white, -0.1, 1.25],
  [niche, west, high, 0x8d8a80, 1.25, 0.4],
  [west, gateWest, high, white, 0.4, -0.6],
  [gateEast, east, high, ochre, -0.4, 0],
  [east, bend, high, ochre, 0, 0.6],
  [bend, turn, high, 0x6f7f86, 0, 0],
  [turn, end, low, white, -0.27, 1.25],
  // Slightly askew to the ceiling, so it goes on above it.
  [end, front, high, white, 1.25, 0]
 ] as [XY, XY, number, number, number, number][]) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
   on = (t: number): XY => [a[0] + ((b[0] - a[0]) * t) / l, a[1] + ((b[1] - a[1]) * t) / l];
  strip(a, b, 4.2, h, c);
  strip(on(-m), on(l + n), 4, h + 1, skin, -1.15);
 }
 // At the front the soffit is higher.
 strip(hall, back(0.9), low, high, blue);
 // What is painted on them.
 strip(tower, corner, 6.7, 7.7, 0x9fb0b0, 0.02);
 strip(niche, west, 5.2, 6.4, 0x3d8186, 0.02);
 // Cast-iron columns set in the plaster.
 for (const t of [0.12, 0.34, 0.56, 0.78]) {
  const p = (s: number): XY => [gateEast[0] + (east[0] - gateEast[0]) * s, gateEast[1] + (east[1] - gateEast[1]) * s];
  strip(p(t), p(t + 0.028), 5.2, high, 0x24221f, 0.02);
 }
 strip(end, nook, walk + 0.75, 7.75, 0x3b474b, 0.02);
 for (let p = 1.6; p < deep; p += 2.8) strip(flat(at(p + 0.16, wide)), flat(at(p, wide)), walk, low, white, 0.04);
 // Ceilings, with the light well and three roof lights that let in the day.
 // The roof above stays closed: the well ends in a pane just under it.
 const well: XY[] = [
  [-521.3, 112.8],
  [-523.4, 115],
  [-521.6, 116.5],
  [-519.5, 114.3]
 ];
 const sky = 0xe6eef2;
 // A metre higher the second skin again.
 for (const more of [0, 1]) {
  patch([flat(at(0.5, 0)), inner, turn, end, flat(at(-0.43, wide))], () => low + more, more ? skin : white, true);
  patch(elbow, () => low + more, more ? skin : 0x8f8d86, true, well);
  patch(passage, () => high + more, more ? skin : 0x9b988f, true);
 }
 strip(bend, corner, low, high, white);
 patch(well, () => 10.05, sky, true);
 for (let i = 0; i < 4; i++) strip(well[(i + 1) % 4], well[i], low, 10.05, white);
 for (const [x, z] of [
  [-512, 102.4],
  [-514.4, 104.8],
  [-516.9, 107.4]
 ]) {
  const c = (a: number, b: number): Point => [x + 0.7 * (a + b), high - 0.03, z + 0.7 * (a - b)];
  quad(c(-1.3, -0.8), c(1.3, -0.8), c(1.3, 0.8), c(-1.3, 0.8), [x, 0, z], sky, 0.9);
 }
 for (let p = 1.4; p < 12; p += 2.1)
  for (const q of [1.2, 3.6, 6])
   quad(
    at(p, q - 0.8, low - 0.02),
    at(p, q + 0.8, low - 0.02),
    at(p + 0.8, q + 0.8, low - 0.02),
    at(p + 0.8, q - 0.8, low - 0.02),
    at(p, q, 0),
    0x55554f
   );

 // The two mouths and the steps are out in the daylight.
 const tint = (c: number) => new Color(c);
 const outer = (a: Point, b: Point, c: Point, d: Point, eye: Point, t: Color) => {
  if (away(a, b, c, eye)) [b, d] = [d, b];
  face(a, b, c, d, t);
 };
 // Metres east along the front from its corner at the theatre, and out from it.
 const quay = (d: number, y: number, o = 0.05): Point => [
  -509.09 + 0.834 * d + 0.551 * o,
  y,
  135.35 - 0.551 * d + 0.834 * o
 ];
 const lake: Point = [-480, 6, 170];
 for (const [a, b, l, h, c, o] of [
  [0, 0.9, 4, soffit, blue, 0.05],
  [8.7, 9.5, 4, soffit, 0xd5d2ca, 0.05],
  [0, 9.5, soffit, 9.6, 0xd5d2ca, 0.05],
  // The signboard under the soffit, half a metre in: blue, then dark red.
  [0.9, 6.5, low, soffit, 0x1f6d9c, -0.5],
  [6.5, 8.7, low, soffit, 0x7c1f36, -0.5]
 ])
  outer(quay(a, l, o), quay(b, l, o), quay(b, h, o), quay(a, h, o), lake, tint(c));
 outer(
  quay(0.9, soffit),
  quay(8.7, soffit),
  quay(8.7, soffit, -0.5),
  quay(0.9, soffit, -0.5),
  at(0, 3),
  tint(0xa9a69e)
 );
 outer(quay(0.9, 4), quay(8.7, 4), quay(8.7, 4.26, 0), quay(0.9, 4.26, 0), lake, tint(floor));
 // The lintel over the court mouth, up to the surveyed roof.
 const post: XY = [-510.62, 98.76],
  jamb: XY = [-507.85, 101.57],
  court: Point = [-500, 7, 88],
  plaster = tint(0xb9b2a4);
 for (const [a, b, l, h] of [
  [post, jamb, soffit, 10.25],
  [post, gateWest, 5.4, soffit],
  [jamb, gateEast, 5.4, soffit],
  [gateWest, gateEast, 5.3, 5.56]
 ] as [XY, XY, number, number][])
  outer(up(a, l), up(b, l), up(b, h), up(a, h), court, l < 5.35 ? tint(floor) : plaster);
 outer(up(post, soffit), up(jamb, soffit), up(gateEast, soffit), up(gateWest, soffit), [-509, 0, 100], plaster);

 // Nine steps from the street to the landing, twenty-two along the house.
 const stone = tint(0xb3aa98),
  nose = tint(0x8d8679),
  masonry = tint(0xc2b79f),
  paving = tint(0xa7a094),
  above: Point = [-520, 40, 80];
 const level = (a: XY, b: XY, y: number, c = stone) =>
  outer(on(a[0], a[1], y), on(b[0], a[1], y), on(b[0], b[1], y), on(a[0], b[1], y), above, c);
 const plate = (a: XY, b: XY, l: number, m: number, h: number, k: number, eye: Point, c = masonry) =>
  outer(on(...a, l), on(...b, m), on(...b, k), on(...a, h), eye, c);
 const down = on(20, 10, 8),
  rise = (t: number, d: number) => ground.height(...flat(on(t, d)));
 // `side` gives the two ends of a nosing, from the foot of the flight (0) to its top (1).
 const flight = (n: number, y: number, top: number, eye: Point, side: (s: number) => [XY, XY]) => {
  for (let i = 0; i < n; i++) {
   const [a, b] = side(i / n),
    [c, d] = side((i + 1) / n),
    h = y + ((top - y) * (i + 1)) / n,
    l = h - (top - y) / n;
   plate(a, b, l, l, h, h, eye, nose);
   outer(on(...a, h), on(...b, h), on(...d, h), on(...c, h), above, stone);
  }
 };
 flight(9, landing, street, on(1, -9, 11), s => [
  [0, 1.5 + s * 2.6],
  [edge, 1.5 + s * 2.6]
 ]);
 flight(22, foot, landing, down, s => [
  [6.4 - s * 4.7, 0],
  [6.4 - s * 4.7, 1.5]
 ]);
 level([0, 0], [edge, 1.5], landing);
 // The top, flush with the pavement.
 outer(on(0, 4.1, rise(0, 4.1)), on(edge, 4.1, street), on(edge, 5.7, street), on(0, 5.7, rise(0, 5.7)), above, paving);
 // Retaining walls, each with a raised string beside the steps.
 plate([edge, 1.5], [edge, 4.1], 5.8, 5.8, landing + 0.25, street + 0.25, down);
 plate([edge, 1.5], [edge, 4.1], landing, street, landing + 0.25, street + 0.25, on(0, 3, 12));
 plate([edge, 4.1], [edge, 5.7], 5.8, 5.8, street, street, down);
 plate([edge, 1.5], [6.4, 1.5], 5.8, 5.8, landing + 0.25, foot + 0.2, down);
 plate([edge, 1.5], [6.4, 1.5], landing, foot, landing + 0.25, foot + 0.2, on(4, 0, 9));
 plate([0.55, 0.3], [0.55, 5.7], 5.8, 5.8, landing - 0.2, street - 0.2, down);
 // The parapet towards the street.
 for (const [t, eye] of [
  [0, on(9, 2, 12)],
  [-0.25, on(-9, 2, 12)]
 ] as [number, Point][])
  plate([t, -0.05], [t, 4.1], 9.6, 9.6, 12.55, 12.55, eye);
 level([-0.25, -0.05], [0, 4.1], 12.55);
 // Its other end closes against the corner of the house.
 plate([-0.25, -0.05], [0.05, -0.05], 9.6, 9.6, 12.55, 12.55, on(-1, -9, 12));
 plate([-0.25, 4.1], [0, 4.1], 11, 11, 12.55, 12.55, on(0, 9, 12));
 // The top of the steps shows a wall to the falling bank beside it.
 plate([0, 5.7], [edge, 5.7], 9.6, 9.6, rise(0, 5.7), street, on(0, 20, 12));
 // The cut bank beyond, along the drawn ground, and its second skin buried in it.
 for (let t = edge; t < 6.1; t += 0.75)
  for (const [d, y, h] of [
   [5.7, 5.8, 0.12],
   [6.8, 5, -0.4]
  ])
   plate([t, d], [t + 0.75, d], y, y, rise(t, d) + h, rise(t + 0.75, d) + h, on(4, 0, 9));
 // Paving at the foot, level with the court along its open edge.
 const rim = (t: number, d: number) => rise(t, d) + 0.02;
 level([edge, 1.5], [5, 5.7], foot, paving);
 outer(on(5, 1.5, foot), on(6.2, 1.5, foot), on(6.2, 5.7, rim(6.2, 5.7)), on(5, 5.7, foot), above, paving);
 for (let t = 6.2; t < far - 0.1; t += 1.3) {
  const s = t + 1.3,
   y = s > far - 0.1 ? rim(far, 0.4) : pad(s);
  outer(on(t, 0, pad(t)), on(s, 0, y), on(s, 2, y), on(t, 2, pad(t)), above, paving);
  outer(on(t, 2, pad(t)), on(s, 2, y), on(s, 3.2, rim(s, 3.2)), on(t, 3.2, rim(t, 3.2)), above, paving);
 }

 const mesh = tunnelMesh('Quai Louis-Perrier', positions, colors, indices);
 let sun: HemisphereLight | undefined;
 mesh.onBeforeRender = (_, scene) => {
  sun ??= scene.getObjectByProperty('isHemisphereLight', true) as HemisphereLight | undefined;
  // The sky light falls from 1.1 by day to 0.285 at night, the walls outside further.
  mesh.material.color.setScalar(Math.min(1, (sun?.intensity ?? 1.1) / 1.1) ** 1.5);
 };
 return mesh;
}

export const passage: Passage = {
 floor: [43, perrierFloor],
 keep: [10, perrierKeeps],
 opening: [22, perrierGround],
 draw: [37, perrierPass, 1200]
};
