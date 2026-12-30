import type {Passage} from './passages';
import {Color, type HemisphereLight} from 'three';
import type {CameraGround} from '../ground/cameraGround';
import {passageKeep} from './passageOutline.ts';
import {tunnelMesh} from './tunnelMesh.ts';

type XY = [number, number];
type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors, way 553052864: a shared path for walkers and
// cyclists under the Serrières cover, beside the tram but behind a wall of
// its own (way 1314191687, 2.1 to 2.9 m north of the path). swissALTI3D reads
// 432.8 LN02 at both mouths, under a cover at 438.7 to 439.1. A photograph of
// the station shows flat-topped openings in the concrete at the east end. The
// 3.2 m width, the 3.1 m headroom, the lamps and the west portal are
// interpreted (docs/places/martenetPass.md).
const west: XY = [-1886.14, 1039.22],
 east: XY = [-1841.47, 1047.34],
 fork: XY = [-1834.47, 1051.74];
export const martenetHalf = 1.6;
export const martenetCeiling = 6.9;
const half = martenetHalf,
 ceiling = martenetCeiling,
 outer = 2.75,
 roof = 7.65,
 // Where the bank covers the concrete of each portal.
 buried = [7, 34],
 // The west portal stands where the drawn bank starts to rise.
 start = 0.8,
 // The drawn bank reaches 8 m past the surveyed wall in the east. An open
 // cut follows the mapped path through it, up to the ground at the fork.
 reach = 7.4,
 cut = half + 0.1,
 lip = half + 0.35;
const frame = ([x, z]: XY, [a, b]: XY) => {
 const length = Math.hypot(a - x, b - z),
  u = (a - x) / length,
  v = (b - z) / length;
 return {
  length,
  u,
  v,
  // Metres along the line, and to the south of it.
  local: (p: number, q: number): XY => [(p - x) * u + (q - z) * v, (q - z) * u - (p - x) * v],
  at: (s: number, w: number): XY => [x + s * u - w * v, z + s * v + w * u]
 };
};
export const martenetRun = frame(west, east);
export const martenetCut = frame(east, fork);
const end = martenetRun.length;
const mix = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));

// The covered floor is level, as surveyed. The cut climbs 0.6 m to the bank.
const levels = [3.84, 3.77, 4.36];
const inside = (s: number) => mix(levels[0], levels[1], s / end);
// The bank along the north and south edges of the cut, from the drawn ground.
const stations = [0, 1, 2.5, 4, 5.3, 6.3, reach],
 rims = [
  [6.35, 6.15, 5.8, 5.35, 5, 4.7, 4.35],
  [7.2, 6.8, 7.1, 6.3, 5.2, 4.85, 4.6]
 ];
function rim(t: number, w: number) {
 let i = 1;
 while (i < stations.length - 1 && stations[i] < t) i++;
 const [a, b] = rims[w < 0 ? 0 : 1].slice(i - 1);
 return mix(a, b, (t - stations[i - 1]) / (stations[i] - stations[i - 1]));
}
// The footway from the station joins from the north just before the fork.
// There the wall gives way to a slope between its level and the floor.
function open(t: number, w: number) {
 const y = mix(levels[1], levels[2], t / reach),
  side = Math.min(1, (-0.5 - w) / (lip - 0.5));
 return side > 0 ? y + mix(0, 1, t - 5.3) * side * (rim(t, w) - y) : y;
}

/** The walking floor under the open sky, or nothing beside it. */
export function martenetOpen(x: number, z: number) {
 if (x < -1844 || x > -1833 || z < 1044 || z > 1055 || martenetRun.local(x, z)[0] < end) return;
 const [t, w] = martenetCut.local(x, z);
 if (t <= reach && w <= half && w >= (t < 5.3 ? -half : -lip)) return open(t, w);
}
/** Never answers above the ceiling: the park keeps its own ground. */
export function martenetFloor(x: number, y: number, z: number) {
 if (x < -1887 || x > -1833 || z < 1036 || z > 1055) return;
 const [s, w] = martenetRun.local(x, z);
 if (s >= start && s < end && Math.abs(w) <= half) return y < ceiling ? inside(s) : undefined;
 return martenetOpen(x, z);
}
/** The concrete over both mouths, where it stands clear of the bank. */
export function martenetDeck(x: number, z: number) {
 if (x < -1888 || x > -1840 || z < 1035 || z > 1051) return;
 const [s, w] = martenetRun.local(x, z);
 if (Math.abs(w) <= outer && ((s >= start && s < buried[0]) || (s > buried[1] && s <= end))) return roof;
}

// The camera keeps half a metre off the lining. The near plane would open the
// walls of the cut, with only sky behind them: the way is narrow there, and
// spreads out to the full mouth.
const strait = 0.85;
const walls = passageKeep(
 [
  martenetRun.at(start, -half),
  martenetRun.at(end - 2, -half),
  martenetCut.at(0, -strait),
  martenetCut.at(5, -strait),
  martenetCut.at(reach, -half),
  martenetCut.at(reach, half),
  martenetCut.at(5, strait),
  martenetCut.at(0, strait),
  martenetRun.at(end - 2, half),
  martenetRun.at(start, half)
 ],
 [3, 4, 9],
 (x, z) => {
  const [t, w] = martenetCut.local(x, z);
  return martenetRun.local(x, z)[0] < end || Math.abs(w) > lip ? ceiling : rim(t, w) + 1.5;
 },
 0.5
);
type Step = {x: number; y: number; z: number; in: boolean; low: boolean};
let last: Step | undefined, bank: Pick<CameraGround, 'height'> | undefined;
const under = (s: number) => s >= start && s < end;
/** The cover is soil, not a building: here its ceiling and sides hold too. */
export function martenetKeep(p: {x: number; y: number; z: number}, free = false, placed = false, handY?: number) {
 let {y} = p;
 const from = last,
  far = from ? Math.hypot(p.x - from.x, p.z - from.z) : 0,
  // Moved by hand, and not up and away. The controls round each pose.
  walks = from && handY !== undefined && !(placed && far > 5) && y - handY <= far / 5 + 0.005,
  [was, side] = from ? martenetRun.local(from.x, from.z) : [0, 0],
  [at, w] = martenetRun.local(p.x, p.z);
 // One that walked over a bank stands above the opening it makes for. Bring
 // it down on the way there, and hold it off the concrete on either side.
 if (walks && from.low && !under(was)) {
  const line = was < start ? start : end,
   [x, z] = martenetRun.at(line, 0),
   before = Math.hypot(from.x - x, from.z - z),
   nearer = before - Math.hypot(p.x - x, p.z - z),
   across = side + ((w - side) * (line - was)) / (at - was || 1),
   // In front of the opening it stays there until it is low enough.
   meets = Math.abs(side) < half ? Math.min(half - 0.05, Math.max(0.05 - half, across)) : across,
   enters = was < start ? at >= start : at < end;
  if (before < 6 && y > 6.3 && (enters || nearer > 0)) {
   const share = enters ? 1 : Math.min(1, nearer / Math.max(0.01, before - 1));
   p.y = y -= Math.min((y - 6.3) * share, 1.5 * far);
  }
  if (enters && Math.abs(meets) < outer) {
   if (Math.abs(meets) >= half || y > 6.6) [p.x, p.z] = martenetRun.at(line + (line === end ? 0.5 : -0.5), meets);
   else {
    // The way is narrow in the east: take hold of it inside its sides.
    const most = line === end ? strait - 0.1 : half - 0.05,
     [a, b] = martenetRun.at(line + (line === end ? -0.05 : 0.05), Math.min(most, Math.max(-most, meets)));
    walls({x: a, y, z: b}, true);
   }
  }
 }
 // Down to eye height over the first metre and a half, without a drop.
 if (!free && (from?.in || y < ceiling))
  p.y = Math.min(y, ceiling - mix(0.3, 0.8, Math.min(at - start, end - at) / 1.5));
 walls(p, free, placed);
 let inside = under(martenetRun.local(p.x, p.z)[0]) && martenetFloor(p.x, p.y, p.z) !== undefined;
 if (!inside) p.y = y;
 // In by the mouths alone, not through the concrete beside them.
 else if (!free && from && !from.in && under(was)) {
  if (!placed || far < 5) {
   ({x: p.x, y: p.y, z: p.z} = from);
   walls(p, true);
   inside = false;
  }
 }
 // Low: it has stood on the ground here and has not risen since, or it is
 // in front of a mouth and under the roof line.
 const near = [start, end].some(line => {
   const [x, z] = martenetRun.at(line, 0);
   return Math.hypot(p.x - x, p.z - z) < 6;
  }),
  stands = p.y < (martenetOpen(p.x, p.z) ?? bank?.height(p.x, p.z) ?? 0) + 2.5 || (near && p.y < roof);
 last = {x: p.x, y: p.y, z: p.z, in: inside, low: p.y < 9.2 && (inside || stands || !!(walks && from.low))};
}

// Only the first leg east of the mouth is drawn here.
export const martenetPath = (id: number | undefined, leg: number) => id === 553052869 && leg === 1;

const f = (v: number) => v.toFixed(4);
const axes = ([x, z]: XY, {u, v}: {u: number; v: number}) =>
 `vec2(dot(metres-vec2(${f(x)},${f(z)}),vec2(${f(u)},${f(v)})),dot(metres-vec2(${f(x)},${f(z)}),vec2(${f(-v)},${f(u)})))`;
// Leave out the bank in the way, and keep all of it above the portals.
export const martenetOpening = `if(abs(metres.x+1860.)<28.&&abs(metres.y-1045.)<10.){vec2 q=${axes(west, martenetRun)},r=${axes(east, martenetCut)};
if(q.x>${f(start)}&&q.x<=${f(end)}&&abs(q.x-${f((buried[0] + buried[1]) / 2)})>${f((buried[1] - buried[0]) / 2 - 0.1)}&&abs(q.y)<${f(outer - 0.03)}&&courtHeight<${f(roof - 0.04)})discard;
if(q.x>${f(end)}&&r.x<${f(reach)}&&abs(r.y)<${f(cut)})discard;}
`;

export function martenetPass(ground: Pick<CameraGround, 'height'>, face: Face) {
 bank = ground;
 // Smooth cast concrete: darker than this it would turn into masonry.
 const concrete = new Color(0x80817e),
  coping = new Color(0x828380),
  asphalt = new Color(0x494b4b),
  gravel = new Color(0xb39f82);
 const run = (s: number, w: number, y: number): Point => {
  const [x, z] = martenetRun.at(s, w);
  return [x, y, z];
 };
 const height = ([x, z]: XY, lift = 0) => ground.height(x, z) + lift;
 // Contact shading only sees the front of a face: the other side of a pair is
 // drawn in reverse.
 const pair =
  (front: boolean): Face =>
  (a, b, c, d, tint) =>
   front ? face(a, b, c, d, tint) : face(b, a, d, c, tint);
 for (const [s, d, back] of [
  [start, 1, buried[0]],
  [end, -1, buried[1]]
 ]) {
  const low = 3.2,
   across = pair(d > 0);
  for (const w of [-1, 1]) {
   const side = pair(w === d);
   side(run(s, w * half, low), run(s, w * outer, low), run(s, w * outer, roof), run(s, w * half, roof), concrete);
   side(
    run(s, w * outer, low),
    run(back, w * outer, low),
    run(back, w * outer, roof),
    run(s, w * outer, roof),
    concrete
   );
  }
  across(run(s, -half, ceiling), run(s, half, ceiling), run(s, half, roof), run(s, -half, roof), concrete);
  across(run(s, -outer, roof), run(s, outer, roof), run(back, outer, roof), run(back, -outer, roof), concrete);
  // The pale edge of the cover, over the opening.
  const lintel = (o: number, y: number) => [run(s - d * o, -outer, y), run(s - d * o, outer, y)] as const;
  const edges = [lintel(0, 7.4), lintel(0.06, 7.4), lintel(0.06, 7.8), lintel(-0.3, 7.8), lintel(-0.3, roof)];
  for (let i = 1; i < edges.length; i++) across(edges[i - 1][0], edges[i - 1][1], edges[i][1], edges[i][0], coping);
 }
 // The strips of path that join the mapped ribbons to the asphalt.
 for (const [line, a, b] of [
  [martenetRun, 0, start],
  [martenetCut, reach, martenetCut.length]
 ] as const) {
  const [p, q, r, t] = [line.at(a, -0.83), line.at(a, 0.83), line.at(b, 0.83), line.at(b, -0.83)].map(
   (c): Point => [c[0], height(c, 0.1), c[1]]
  );
  face(p, q, r, t, gravel);
 }
 // A riser of a few centimetres where the asphalt meets the ground.
 const sill = (at: (w: number) => XY, floor: (w: number) => number, from: number) => {
  for (const [a, b] of [
   [from, -0.5],
   [-0.5, half]
  ])
   face(
    [at(a)[0], floor(a), at(a)[1]],
    [at(b)[0], floor(b), at(b)[1]],
    [at(b)[0], height(at(b), 0.02), at(b)[1]],
    [at(a)[0], height(at(a), 0.02), at(a)[1]],
    asphalt
   );
 };
 sill(
  w => martenetRun.at(start, w),
  () => levels[0],
  -half
 );
 sill(
  w => martenetCut.at(reach, w),
  w => open(reach, w),
  -lip
 );
 // Each side of the cut runs straight on to the face of the portal.
 const skew = martenetCut.u * martenetRun.u + martenetCut.v * martenetRun.v;
 const edge = (t: number, w: number): XY => (t ? martenetCut.at(t, w) : martenetRun.at(end, w / skew));
 const up = (t: number, w: number, y: number): Point => {
  const [x, z] = edge(t, w);
  return [x, y, z];
 };
 for (let i = 1; i < stations.length; i++) {
  const a = stations[i - 1],
   b = stations[i];
  for (const [l, r] of [
   [-lip, -0.5],
   [-0.5, half]
  ]) {
   const deep = l === -lip && b <= 5.3 ? -half : l;
   face(up(a, deep, open(a, deep)), up(a, r, open(a, r)), up(b, r, open(b, r)), up(b, deep, open(b, deep)), asphalt);
  }
  for (const w of [-1, 1]) {
   const side = pair(w < 0);
   const top = (t: number) => Math.max(height(edge(t, w * lip)), height(edge(t, w * half))) + 0.12;
   // Backed and covered inside the bank, for a camera held against the wall.
   const foot = (t: number) => up(t, w * lip, height(edge(t, w * lip)) - 0.15),
    lid = (t: number, o: number) => up(t, w * o, height(edge(t, w * o)) - 0.3),
    back = (t: number) => lid(t, 3.1);
   side(up(a, w * 3.1, 2.9), up(b, w * 3.1, 2.9), back(b), back(a), concrete);
   side(foot(b), foot(a), lid(a, 2.5), lid(b, 2.5), concrete);
   side(lid(b, 2.5), lid(a, 2.5), back(a), back(b), concrete);
   if (w < 0 && b > 5.3) continue;
   side(up(a, w * half, 3.4), up(b, w * half, 3.4), up(b, w * half, top(b)), up(a, w * half, top(a)), concrete);
   side(up(a, w * half, top(a)), up(b, w * half, top(b)), up(b, w * lip, top(b)), up(a, w * lip, top(a)), coping);
   side(up(a, w * lip, top(a)), up(b, w * lip, top(b)), foot(b), foot(a), concrete);
   if (b === (w < 0 ? 5.3 : reach))
    side(up(b, w * half, 3.4), up(b, w * lip, 3.4), up(b, w * lip, top(b)), up(b, w * half, top(b)), concrete);
  }
 }

 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 // Interpreted: daylight fades over some 10 m from each mouth.
 const stops = [start, 4, 10, 20, end - 14, end - 7, end - 2.5, end],
  light = (s: number) => 0.55 + 0.45 * Math.exp(-Math.min(s - start, end - s) / 5);
 // Every strip looks into the walking space, floor to ceiling.
 const strip = (w: number, y: number, o: number, h: number, tint: number, from = start, to = end, lamp = false) => {
  const c = new Color(tint);
  const on = [from, ...stops.filter(s => s > from && s < to), to];
  for (const [i, s] of on.entries()) {
   const n = positions.length / 3,
    k = lamp ? 1 : light(s);
   positions.push(...run(s, w, y || inside(s)), ...run(s, o, h || inside(s)));
   for (let j = 0; j < 2; j++) colors.push(c.r * k, c.g * k, c.b * k);
   if (i) indices.push(n, n - 1, n - 2, n + 1, n - 1, n);
  }
 };
 strip(half, 0, -half, 0, 0x707272);
 strip(-half, ceiling, half, ceiling, 0xa3a49f);
 strip(-half, 0, -half, ceiling, 0xbfc0ba);
 strip(half, ceiling, half, 0, 0xbfc0ba);
 // The near plane of a camera held against the lining cuts through it, up to
 // 1.55 m away in the corners of a wide screen. A second skin stands there.
 const skin = outer - 0.03;
 strip(-skin, 3, -skin, roof - 0.05, 0xbfc0ba);
 strip(skin, roof - 0.05, skin, 3, 0xbfc0ba);
 strip(-skin, roof - 0.05, skin, roof - 0.05, 0xa3a49f);
 // The skin turns in to the lining behind each portal.
 for (const s of [start + 0.02, end - 0.02])
  for (const [w, o, low, tint] of [
   [-skin, -half, 3, 0xbfc0ba],
   [half, skin, 3, 0xbfc0ba],
   [-half, half, ceiling, 0xa3a49f]
  ]) {
   const n = positions.length / 3,
    c = new Color(tint);
   positions.push(...run(s, w, low), ...run(s, o, low), ...run(s, o, roof - 0.05), ...run(s, w, roof - 0.05));
   for (let j = 0; j < 4; j++) colors.push(c.r, c.g, c.b);
   // Each looks into the passage, away from the portal.
   if (s < end / 2) indices.push(n, n + 2, n + 1, n, n + 3, n + 2);
   else indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
 for (let s = 5; s < end - 3; s += 7) strip(-0.08, ceiling - 0.03, 0.08, ceiling - 0.03, 0xfff3d8, s, s + 1.2, true);
 const mesh = tunnelMesh('Passage de Serrières', positions, colors, indices);
 let sky: HemisphereLight | undefined;
 mesh.onBeforeRender = (_, scene) => {
  sky ??= scene.getObjectByProperty('isHemisphereLight', true) as HemisphereLight | undefined;
  // The sky light falls from 1.1 by day to 0.285 at night. Fall faster
  // than it, down to the level of the concrete outside.
  mesh.material.color.setScalar(Math.min(1, (sky?.intensity ?? 1.1) / 1.1) ** 2);
 };
 return mesh;
}

export const passage: Passage = {
 floor: [27, martenetFloor],
 keep: [12, martenetKeep],
 minimum: [1, martenetDeck],
 opening: [13, martenetOpening],
 gap: [7, (road, i) => martenetPath(road.id, i)],
 draw: [23, martenetPass, 1200]
};
