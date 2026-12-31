import type {Passage} from './passages';
import {Color} from 'three';
import type {CameraGround} from '../ground/cameraGround';
import {tunnelMesh} from './tunnelMesh.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors, 1505092668 with the platform accesses
// 579951163–579951167 and 579951157–579951161, the north steps 32078637
// and ramp 1222102214. swissALTI3D at 0.5 m (2021, © swisstopo) reads the
// open court: 475.6 m LN02 on the north landing, 479.1 at the top of the
// ramp and three flights with landings at 477.8 and 480.1 up to 482.2.
// The 6 m bore, 2.6 m headroom and wells, parapets and landings are approximate.
// The hall stairs, the west leg and the Fun'ambule link are indoors and not drawn.
const angle = Math.atan2(67.3, 135.7), // The station frame of rail.ts.
 C = Math.cos(angle),
 S = Math.sin(angle);
const P = (u: number, v: number, y: number): Point => [540 + C * u + S * v, y, -694 - S * u + C * v];
const floor = 46.6,
 deck = 50.915,
 soffit = floor + 2.6,
 lid = 50.5;
// Each island: offset across, then the mapped stair foot and top and ramp
// foot and top along the platforms. Half the well width and the bore walls.
type Island = number[];
const islands: Island[] = [
 [-16.4, 2.6, -7.95, 13, 46.5],
 [-31.04, 4.2, -7, 11.5, 43.4],
 [-45.32, 4.2, -6, 10.4, 42.3]
];
const W = 1.3,
 U0 = 4.2,
 U1 = 10.2;
// Where the platform closes over each access, for about 2.6 m of headroom.
const stairLid = ([, f, t]: Island) => f + 0.21 * (t - f),
 rampLid = ([, , , f, t]: Island) => f + 0.3 * (t - f);
// Across: the north wall, the ramp edge, the portal and the closed south end.
const N0 = -56.9,
 N1 = -53.7,
 mouth = -52.6,
 south = -0.5;
const rampEnd = -51.3,
 stairFoot = 2.6,
 ramp = 3.5,
 // The measured feet and heads of the three street flights of fourteen risers.
 flights = [
  [11.3, 15.6],
  [17.1, 21.6],
  [22.8, 27]
 ],
 stepsFoot = 11.3,
 stepsTop = 27,
 stepsEnd = 29.8,
 // The head landing reaches the modelled pavement, 1.4 m beyond the measured wall.
 exit = -59,
 street = 53.2,
 track = 50.14;
const clamp = (t: number) => Math.max(0, Math.min(1, t));
// Two inferred flights of thirteen risers with a landing between them.
const stair = ([, f, e]: Island, u: number) => {
 const t = clamp((f - u) / (f - e));
 return floor + ((deck - floor) * (Math.min(t, 0.4) + Math.max(0, t - 0.6))) / 0.8;
};
const access = (i: Island, u: number) =>
 u < U0 ? stair(i, u) : floor + (deck - floor) * clamp((u - i[3]) / (i[4] - i[3]));
const island = (v: number) => islands.find(i => Math.abs(v - i[0]) <= W);
const court = (u: number) =>
 u < stairFoot
  ? floor + ramp * clamp((stairFoot - u) / (stairFoot - rampEnd))
  : floor + ((street - floor) / 3) * flights.reduce((s, [a, b]) => s + clamp((u - a) / (b - a)), 0);

/** Mapped steps and ramps that this module draws instead of the network. */
export const stationWays = [32078637, 579951157, 579951159, 579951161, 579951163, 579951165, 579951167];
/** Platform openings above the stairs and ramps, along the station frame. */
export function inWell(u: number, v: number) {
 const i = island(v)!;
 return (u > i[2] && u < stairLid(i)) || (u > rampLid(i) && u < i[4]);
}
/** A stretch of an island that meets a well, its end parapet or the 3 m in front of its head. */
export function blocked(a: number, b: number, v: number) {
 const i = island(v)!;
 return (a < stairLid(i) + 0.3 && b > i[2] - 3) || (a < i[4] + 3 && b > rampLid(i) - 0.3);
}
/** Roof posts of an island, and its shelters moved to the nearest spot clear of the wells and of single posts. */
export function roofBays(start: number, end: number, v: number) {
 const bays = Math.ceil((end - start) / 9.5),
  step = (end - start) / bays;
 const posts = Array.from({length: bays}, (_, i) => start + (i + 0.5) * step);
 const free = (b: number) =>
  !blocked(b - 1.85, b + 1.85, v) && !posts.some(u => Math.abs(u - b) < 2.15 && !blocked(u, u, v));
 const shelters = posts
  .filter((_, i) => i % 3 === 0 && i < bays - 1)
  .map(u => {
   let d = 0;
   while (!free(u + step / 2 + d)) d = d > 0 ? -d : 0.25 - d;
   return u + step / 2 + d;
  });
 return {posts, shelters};
}
/** Centre strips of an island deck: start, end and whether it spans a covered landing. */
export function deckParts(a: number, b: number, v: number) {
 const i = island(v)!;
 return [
  [a, i[2], 0],
  [stairLid(i), rampLid(i), 1],
  [i[4], b, 0]
 ];
}
/** Ballast slabs between the islands and beyond their accesses: u, u, v, v. */
export const bed = [
 [-105, 105, -13.26, -3.135],
 [-105, 105, -27.9, -19.54],
 [-105, 105, -42.18, -34.18],
 [-105, 105, -49.965, -48.46],
 ...islands.flatMap(([v, , a, , b]) => [
  [-105, a - 0.4, v - 3.14, v + 3.14],
  [b + 0.4, 105, v - 3.14, v + 3.14]
 ])
];
const holes = [
 [rampEnd, stepsTop, N0, N1],
 [U0, U1, N1, -52.2],
 // The decks cover the closed part of each access, where the ground would cut the headroom.
 ...islands.map(i => [i[2], i[4], i[0] - W, i[0] + W])
];
export const stationOpening =
 `if(metres.x>465.&&metres.x<590.&&metres.y< -690.&&metres.y> -770.){vec2 q=metres-vec2(540.,-694.);q=vec2(${C}*q.x-${S}*q.y,${S}*q.x+${C}*q.y);` +
 holes
  .map(
   ([a, b, c, d]) => `if(q.x>${a.toFixed(2)}&&q.x<${b.toFixed(2)}&&q.y>${c.toFixed(2)}&&q.y<${d.toFixed(2)})discard;`
  )
  .join('') +
 '}';

export function stationFloor(x: number, y: number, z: number) {
 if (x < 465 || x > 590 || z > -690 || z < -770) return;
 const u = C * (x - 540) - S * (z + 694),
  v = S * (x - 540) + C * (z + 694);
 if (u >= rampEnd && u <= stepsEnd && v >= (u > stepsTop ? exit : N0) && v <= N1) return court(u);
 if (u >= U0 && u <= U1) return v <= south && v >= N1 && (v <= mouth || y < soffit) ? floor : undefined;
 const i = island(v);
 if (i && u >= i[2] && u <= i[4] && (inWell(u, i[0]) || y < lid)) return access(i, u);
}

export function stationPass(ground: Pick<CameraGround, 'height'>, face: Face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const tint = (c: number) => new Color(c);
 const concrete = tint(0xaaa69c),
  tread = tint(0x7d7b76),
  nose = tint(0xd8d2c0),
  asphalt = tint(0x5d5b58),
  rail = tint(0x8d9296);
 const lining: Face = (a, b, c, d, t) => {
  const i = positions.length / 3;
  positions.push(...a, ...b, ...c, ...d);
  for (let j = 0; j < 4; j++) colors.push(t.r, t.g, t.b);
  indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
 };
 // A level or sloping rectangle between two stations along the platforms.
 const slab = (draw: Face, a: number, b: number, c: number, d: number, h: number, k: number, t: Color) =>
  draw(P(a, c, h), P(a, d, h), P(b, d, k), P(b, c, k), t);
 // An upright rectangle along the platforms at one offset, or across at one station.
 const side = (draw: Face, a: number, b: number, v: number, h: number[], t: Color) =>
  draw(P(a, v, h[0]), P(b, v, h[1]), P(b, v, h[3] ?? h[2]), P(a, v, h[2]), t);
 const cross = (draw: Face, u: number, c: number, d: number, h: number, k: number, t: Color) =>
  draw(P(u, c, h), P(u, d, h), P(u, d, k), P(u, c, k), t);
 function flight(a: number, b: number, h: number, k: number, n: number, c: number, d: number) {
  for (let i = 0; i < n; i++) {
   const u = a + ((b - a) * i) / n,
    next = a + ((b - a) * (i + 1)) / n,
    top = h + ((k - h) * (i + 1)) / n,
    lip = u + (next - u) * 0.12;
   cross(face, u, c, d, top - (k - h) / n, top, concrete);
   slab(face, u, lip, c, d, top, top, nose);
   slab(face, lip, next, c, d, top, top, tread);
  }
 }

 // The bore under the seven tracks, with a lamp strip and the island doorways.
 for (const [a, b, h, c] of [
  [U0, U1, floor, 0x55524e],
  [U0, U1, soffit, 0x8f8b82],
  [7.1, 7.3, soffit - 0.02, 0xfff3cf]
 ])
  slab(lining, a, b, south, mouth, h, h, tint(c));
 lining(P(U0, south, floor), P(U1, south, floor), P(U1, south, soffit), P(U0, south, soffit), tint(0x6f6a60));
 const edges = [south, ...islands.flatMap(([v]) => [v + W, v - W]), mouth];
 for (const u of [U0, U1])
  for (let i = 0; i < edges.length - 1; i++) {
   const band = (h: number, k: number, c: number) => cross(lining, u, edges[i], edges[i + 1], h, k, tint(c));
   if (i % 2) band(soffit, lid, 0x77736b);
   else {
    band(floor, floor + 1.1, 0x8f8b82);
    band(floor + 1.1, soffit, 0xcfcabb);
   }
  }

 for (const i of islands) {
  const [v, foot, end, rampFoot, rampTop] = i;
  slab(lining, foot, U0, v - W, v + W, floor, floor, tint(0x55524e));
  slab(lining, U1, rampFoot, v - W, v + W, floor, floor, tint(0x55524e));
  const landing = foot - 0.4 * (foot - end),
   upper = foot - 0.6 * (foot - end),
   rest = stair(i, landing);
  flight(foot, landing, floor, rest, 13, v - W, v + W);
  slab(face, landing, upper, v - W, v + W, rest, rest, tread);
  flight(upper, end, rest, deck, 13, v - W, v + W);
  slab(face, rampFoot, rampTop, v - W, v + W, floor, deck, asphalt);
  for (const u of [stairLid(i), rampLid(i)]) cross(face, u, v - W, v + W, lid, deck + 1, rail);
  const stops = [end, upper, landing, stairLid(i), foot, U0, U1, rampFoot, rampLid(i), rampTop];
  for (const s of [-1, 1])
   for (let j = 0; j < stops.length - 1; j++) {
    const a = stops[j],
     b = stops[j + 1];
    if (a === U0 || a === b) continue;
    const open = inWell((a + b) / 2, v),
     w = v + s * (W - 0.01);
    side(open ? face : lining, a, b, w, [access(i, a) - 0.2, access(i, b) - 0.2, open ? deck : lid], concrete);
    if (open) side(face, a, b, w, [deck, deck, deck + 1], rail);
   }
 }

 // The open court north of the last track: ramp, landing and street steps.
 const rim = (u: number, v: number) => {
  const [x, , z] = P(u, v, 0);
  return ground.height(x, z);
 };
 // Level copings hide the uneven 4 m terrain: the track bed on the south,
 // and on the north the verge, which climbs towards the head of the steps.
 const coping = (v: number, u: number) =>
  Math.max(court(u), rim(u, v), v > N0 ? track : 50.6 + 2.4 * clamp((u - U0) / (stepsTop - U0)));
 function wall(v: number, a: number, b: number) {
  const n = Math.ceil(Math.abs(b - a) / 4);
  for (let i = 0; i < n; i++) {
   const p = a + ((b - a) * i) / n,
    q = a + ((b - a) * (i + 1)) / n;
   const [h, k] = [p, q].map(u => [Math.min(court(u), rim(u, v)) - 0.3, coping(v, u)]);
   side(face, p, q, v, [h[0], k[0], h[1], k[1]], concrete);
   side(face, p, q, v, [h[1], k[1], h[1] + 1, k[1] + 1], rail);
  }
 }
 // A ballast shelf covers the dip between the south wall and the last track.
 for (const [a, b, c] of [
  [rampEnd, U0, N1],
  [U0, U1, mouth],
  [U1, 18, N1]
 ])
  slab(face, a, b, c, -52.2, track, track, tint(0x68635e));
 slab(face, rampEnd, stairFoot, N0, N1, floor + ramp, floor, asphalt);
 slab(face, stairFoot, stepsFoot, N0, N1, floor, floor, asphalt);
 slab(face, U0, U1, N1, mouth, floor, floor, asphalt);
 flights.forEach(([a, b], i) => {
  flight(a, b, court(a), court(b), 14, N0, N1);
  slab(face, b, flights[i + 1]?.[0] ?? b, N0, N1, court(b), court(b), tread);
 });
 slab(face, stepsTop, stepsEnd, exit, N1, street, street, tread);
 // The modelled bank is smoother than the measured wall: skirts close the gap under the head landing.
 for (const u of [stepsTop, stepsEnd]) cross(face, u, exit, N0, rim(u, N0) - 0.3, street, concrete);
 wall(N0, rampEnd, stepsTop);
 wall(N1, rampEnd, U0);
 wall(N1, U1, stepsEnd);
 const crest = track + 1;
 for (const u of [U0, U1]) cross(face, u, N1, mouth, floor, crest, concrete);
 face(P(U0, mouth, soffit), P(U1, mouth, soffit), P(U1, mouth, crest), P(U0, mouth, crest), concrete);
 cross(face, stepsEnd, N0, N1, rim(stepsEnd, N1) - 0.3, street + 1, rail);
 return tunnelMesh('Gare · Passage', positions, colors, indices);
}

export const passage: Passage = {
 floor: [14, stationFloor],
 opening: [11, stationOpening],
 draw: [10, stationPass, 200]
};
