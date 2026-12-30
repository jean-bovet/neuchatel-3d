import type {Passage} from './passages';
import {Color, type HemisphereLight} from 'three';
import type {TerrainGrid} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';
import {passageKeep} from './passageOutline.ts';
import {tunnelMesh} from './tunnelMesh.ts';

type XY = [number, number];
type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors, way 1125678761: the pavement of Rue du
// Château under the Maison Sandoz-Travers, Rue de la Collégiale 1 to 3.
// Photographs (docs/sources.md) show three round arches without a gate: one
// in the west wall, one in the east wall and a wide one onto the street, with
// daylight from end to end. The arches stand on the swissBUILDINGS3D walls.
// Their places and sizes are read off the photographs, whose cameras were
// fitted to the surveyed corners: good to about 0.3 m. The line of the inner
// walls, the flat ceiling and the floor between the mouths are interpreted.
export interface Mouth {
 /** Jambs on the surveyed wall, the southern or eastern one first. */
 a: XY;
 b: XY;
 /** Floor at the two jambs. */
 sill: XY;
 /** Threshold seen below it, less where paving reaches the wall. */
 drop: XY;
 crown: number;
}
export const donjonMouths: Record<'west' | 'east' | 'street', Mouth> = {
 west: {a: [-219.333, -91.458], b: [-220.542, -93.704], sill: [31, 30.95], drop: [0.12, 0.22], crown: 33.62},
 east: {a: [-188.346, -103.354], b: [-189.325, -105.155], sill: [32.27, 32.65], drop: [0.22, 0.22], crown: 34.87},
 street: {a: [-190.47, -100.483], b: [-192.934, -98.44], sill: [31.82, 31.73], drop: [0, 0], crown: 34.6}
};
const {west, east, street} = donjonMouths;
/** Thickness of the walls at the mouths, and of the lining's hollow behind them. */
const reveal = 0.85,
 hollow = 0.66,
 ceiling = 3.1,
 // Highest camera over the floor: the ceiling stays outside its near plane.
 head = 2.95,
 // In front of a mouth only the sky is above: room to back out and rise.
 open = 4.1,
 apron = 2;
const frame = ({a, b}: Mouth) => {
 const width = Math.hypot(b[0] - a[0], b[1] - a[1]),
  ux = (b[0] - a[0]) / width,
  uz = (b[1] - a[1]) / width;
 // Along the wall from the first jamb, and out of the house.
 const flip = a === west.a || a === street.a ? 1 : -1;
 return {
  width,
  r: width / 2,
  at: (s: number, out: number): XY => [a[0] + ux * s + uz * out * flip, a[1] + uz * s - ux * out * flip],
  of: (x: number, z: number): XY => [(x - a[0]) * ux + (z - a[1]) * uz, ((x - a[0]) * uz - (z - a[1]) * ux) * flip],
  ux,
  uz
 };
};
const frames = [west, east, street].map(m => ({...m, ...frame(m)}));
const bay = frames[2];

// Cross-sections from west to east: the south wall, the north wall and the
// floor at each. The fifth and sixth stand at the two sides of the street arch.
const inner = bay.at(bay.width, -reveal),
 outer = bay.at(0, -reveal);
const across = ([x, z]: XY): XY => [x - 0.6384 * 2.02, z - 0.7698 * 2.02];
export const donjonSections: {s: XY; n: XY; floor: XY}[] = [
 {s: west.a, n: west.b, floor: west.sill},
 {s: [-209.55, -93.27], n: [-210.1, -95.65], floor: [31.15, 31.15]},
 {s: [-203.5, -95.6], n: [-204.5, -97.85], floor: [31.32, 31.32]},
 {s: [-195.5, -97.42], n: [-196.26, -99.41], floor: [31.62, 31.62]},
 {s: inner, n: across(inner), floor: [31.73, 31.78]},
 {s: outer, n: across(outer), floor: [31.82, 32]},
 {s: east.a, n: east.b, floor: east.sill}
];
const sections = donjonSections;
const mix = (p: number, q: number, t: number) => p + (q - p) * t;
const clamp = (t: number) => Math.min(1, Math.max(0, t));
// Metres to the left of the line from a to b.
const left = ([ax, az]: XY, [bx, bz]: XY, x: number, z: number) =>
 ((x - ax) * (bz - az) - (z - az) * (bx - ax)) / Math.hypot(bx - ax, bz - az);

/** Metres beyond the south and north walls, and the floor there: undefined past the ends. */
export function donjonSpot(x: number, z: number) {
 for (let i = 1; i < sections.length; i++) {
  const p = sections[i - 1],
   q = sections[i],
   from = left(p.s, p.n, x, z) * -1,
   to = left(q.s, q.n, x, z);
  if (from < -1e-9 || to < -1e-9) continue;
  const t = from / (from + to),
   south = left(p.s, q.s, x, z) * -1,
   north = left(p.n, q.n, x, z),
   u = clamp(south > 0 ? 0 : south / (south + north));
  return {
   south,
   north,
   floor: mix(mix(p.floor[0], q.floor[0], t), mix(p.floor[1], q.floor[1], t), u)
  };
 }
}

// Metres in front of a mouth, past either jamb, and the nearest place on its sill.
function front(m: (typeof frames)[number], x: number, z: number) {
 const [s, out] = m.of(x, z),
  t = clamp(s / m.width);
 return {out, past: Math.max(-s, s - m.width), sill: mix(m.sill[0], m.sill[1], t)};
}
let drawn: Pick<CameraGround, 'height'> | undefined;
/**
 * The floor for a camera below the ceiling, and on the last two metres in
 * front of each mouth, where the roofs would stop it. There it comes down to
 * the ground, and spreads out so that nobody leaving at an angle is caught.
 */
export function donjonFloor(x: number, y: number, z: number) {
 if (x < -224 || x > -184 || z < -109 || z > -87) return;
 const spot = donjonSpot(x, z);
 if (spot && spot.south <= 0 && spot.north <= 0) return y < spot.floor + head ? spot.floor : undefined;
 for (const m of frames) {
  const {out, past, sill} = front(m, x, z);
  // The end arches lead straight in between the walls: no floor beside them.
  if (out < (m === bay ? -reveal - 0.05 : -0.03) || out > apron || past > (out > 0 ? 0.5 + 1.2 * out : 0.03)) continue;
  const h = out > 0 && drawn ? mix(sill, drawn.height(x, z), out / apron) : sill;
  return y < h + (out > 0 ? open : head) ? h : undefined;
 }
}

const chain = (side: 's' | 'n') => sections.map(q => q[side]);
const south = chain('s');
const room = 0.9;
const hold = passageKeep(
 [...south.slice(0, 5), street.b, street.a, ...south.slice(5), ...chain('n').reverse()],
 [5, 8, 15],
 (x, z) => (donjonSpot(x, z)?.floor ?? 31.77) + ceiling,
 room
);
/**
 * Holds a hand-moved camera off the walls, bends included, until it leaves by
 * a mouth. One that comes in beside a jamb is led past it first: pushed off
 * the end of the jamb, it would land in the street again. The floor falls 1.6 m
 * to the west: one moved over lower floor comes down with it, or it would end
 * above the ceiling, in the house.
 */
export const donjonKeep = (p: {x: number; y: number; z: number}, free = false, placed = false) => {
 let led = false;
 for (const m of frames) {
  const [s, out] = m.of(p.x, p.z),
   edge = Math.min(room, m.r),
   on = Math.min(m.width - edge, Math.max(edge, s));
  if (free || on === s || s < -0.05 || s > m.width + 0.05 || out > 0 || out < -room) continue;
  if (donjonFloor(p.x, p.y, p.z) === undefined) continue;
  [p.x, p.z] = m.at(on, out);
  led = true;
 }
 if (!hold(p, free, placed) && !led) return false;
 const spot = donjonSpot(p.x, p.z);
 if (!free && spot && spot.south <= 0 && spot.north <= 0 && p.y < spot.floor + ceiling + room)
  p.y = Math.min(p.y, spot.floor + head - 0.01);
 return true;
};

// The surveyed sheets left out: the three mouths under their arches, and the
// party wall that crosses the way, as far as the hollow behind the lining.
// [first end, direction, length, lowest point there, its slope, springing or top, radius]
type Cut = [number, number, number, number, number, number, number, number, number];
const cuts: Cut[] = frames.map(({a, ux, uz, width, sill, crown, r}) => [
 ...a,
 ux,
 uz,
 width,
 sill[0] - 0.05,
 (sill[1] - sill[0]) / width,
 crown - r,
 r
]);
cuts.push([-196.105, -100.41, 0.4249, 0.9053, 3.46, 31.2, 0, 35.5, 0]);
/** True where a surveyed wall is left out. The same rule as the wall shader's. */
export const donjonOpen = (x: number, y: number, z: number) =>
 cuts.some(([ax, az, ux, uz, width, low, slope, spring, r]) => {
  const s = (x - ax) * ux + (z - az) * uz;
  return (
   Math.abs((x - ax) * uz - (z - az) * ux) < 0.2 &&
   s > 0 &&
   s < width &&
   y > low + slope * s &&
   y < spring + (r && Math.sqrt(Math.max(0, r * r - (s - r) ** 2)))
  );
 });
const f = (v: number) => v.toFixed(4);
/** From here on neither the lining nor the openings can be made out: the walls close just before it goes. */
export const donjonReach = 500;
export const donjonOpening = `if(distance(cameraPosition,vCityPos)<${donjonReach - 12}.&&vCityPos.x>-222.&&vCityPos.x<-187.&&vCityPos.z>-107.&&vCityPos.z<-90.&&vCityPos.y<36.){vec2 q;float s;
${cuts
 .map(
  ([ax, az, ux, uz, width, low, slope, spring, r]) =>
   `q=vCityPos.xz-vec2(${f(ax)},${f(az)});s=dot(q,vec2(${f(ux)},${f(uz)}));if(abs(dot(q,vec2(${f(uz)},${f(-ux)})))<.2&&s>0.&&s<${f(width)}&&vCityPos.y>${f(low)}+${f(slope)}*s&&vCityPos.y<${f(spring)}${r ? `+sqrt(max(0.,${f(r * r)}-(s-${f(r)})*(s-${f(r)})))` : ''})discard;`
 )
 .join('\n')}}
`;

// The ground model bridges the house and rises through the floor. West of
// x = -211 it is the city's own grid, left out under the floor, from 4 cm
// inside the west wall.
const axis = sections.slice(0, 3).map(({s, n}): XY => [(s[0] + n[0]) / 2, (s[1] + n[1]) / 2]);
const legs = axis.slice(1).map(([x, z], i) => {
 const [ax, az] = axis[i],
  length = Math.hypot(x - ax, z - az);
 return [ax, az, (x - ax) / length, (z - az) / length, length, i ? -0.4 : -2];
});
export const donjonCut = (x: number, z: number) => {
 const inside = -frames[0].of(x, z)[1];
 return (
  inside > 0.04 &&
  legs.some(([ax, az, ux, uz, length, back]) => {
   const s = (x - ax) * ux + (z - az) * uz;
   return s > back && s < length + 0.5 && Math.abs((x - ax) * uz - (z - az) * ux) < (inside < 0.4 ? 1.2 : 1.88);
  })
 );
};
export const donjonGround = `if(abs(metres.x+212.)<9.&&abs(metres.y+94.)<5.){vec2 q=metres-vec2(${f(west.a[0])},${f(west.a[1])});
float n=dot(q,vec2(${f(-frames[0].uz)},${f(frames[0].ux)}));if(n>.04){float r=n<.4?1.2:1.88,s;
${legs
 .map(
  ([ax, az, ux, uz, length, back]) =>
   `q=metres-vec2(${f(ax)},${f(az)});s=dot(q,vec2(${f(ux)},${f(uz)}));if(s>${f(back)}&&s<${f(length + 0.5)}&&abs(dot(q,vec2(${f(uz)},${f(-ux)})))<r)discard;`
 )
 .join('\n')}}}
`;

// Metres inside the outer walls that the way runs along.
const facades: [XY, XY][] = [
 [
  [-222.98, -98.75],
  [-218.93, -90.71]
 ],
 [
  [-215.83, -91.24],
  [-209.33, -92.5]
 ],
 [
  [-209.33, -92.5],
  [-203.13, -94.93]
 ],
 [
  [-202.3, -93.31],
  [-195.13, -96.62]
 ],
 [
  [-194.55, -97.1],
  [-187.93, -102.59]
 ],
 [
  [-187.93, -102.59],
  [-189.66, -105.77]
 ],
 [
  [-189.66, -105.77],
  [-195.84, -101.02]
 ]
];
const depth = (x: number, z: number) =>
 Math.min(
  ...facades.map(([a, b]) => {
   const s = ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / Math.hypot(b[0] - a[0], b[1] - a[1]) ** 2;
   return s < -0.1 || s > 1.1 ? 9 : left(a, b, x, z);
  })
 );
const rim = new Map<number, number>();
/** The city's own grid reads its edge off the hill: it keeps the surveyed heights there. */
export function donjonRim(xyz: Float32Array) {
 for (let i = 0; i < xyz.length; i += 3) if (xyz[i + 2] === -94) xyz[i + 1] = rim.get(xyz[i]) ?? xyz[i + 1];
}
/**
 * East of there the ground is the half-metre hill grid. Its points under the
 * house go below the floor. Those that share a triangle with the street keep
 * their height, except in the two arches, where they come down to the sill.
 */
export function donjonGrade(t: Pick<TerrainGrid, 'minX' | 'minZ' | 'columns' | 'heights'>) {
 rim.clear();
 for (let x = -221; x <= -187; x += 0.5)
  for (let z = -106.5; z <= -94; z += 0.5) {
   const spot = donjonSpot(x, z),
    // The six neighbours it shares a triangle with.
    buried = [0.5, 0, -0.5].every(u => depth(x + u, z) > 0 && depth(x, z + u) > 0 && depth(x + u, z - u) > 0);
   if (!spot || depth(x, z) <= 0 || Math.max(spot.south, spot.north) > hollow + 0.5) continue;
   const mouth = frames.some(m => front(m, x, z).past < 0.2 && m.of(x, z)[1] > -0.75);
   if (!buried && !mouth) continue;
   const i = (z - t.minZ) * 2 * t.columns + (x - t.minX) * 2;
   if (z === -94) rim.set(x, t.heights[i] - 429);
   t.heights[i] = Math.min(t.heights[i], 429 + spot.floor - (buried ? 1 : 0.03));
  }
}

/** No drawn door in the street arch and no window on the plain wall over the eastern one. */
export const donjonBare = (x: number, y: number, z: number) =>
 (y > 30.5 && y < 34.6 && Math.hypot(x + 191.529, z + 99.609) < 1.4) ||
 (y > 34.8 && y < 37.5 && Math.hypot(x + 188.795, z + 104.183) < 1.6);

// The way leaves each end wall at a slant: so do the reveal and its backing.
const slanted = (m: (typeof frames)[number], s: number, out: number) => {
 const i = frames.indexOf(m),
  [j, k] = i ? [6, 5] : [0, 1],
  [along, far] = m.of(...south[k]),
  [from] = m.of(...south[j]);
 return m.at(s + (i < 2 && out < 0 ? ((along - from) * out) / far : 0), out);
};
const chords = 10;
export function donjonPass(ground: Pick<CameraGround, 'height'>, face: Face) {
 drawn = ground;
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 let eye: Point = [0, 0, 0];
 // Towards its viewer: the contact shading pass draws fronts only.
 const turned = (q: Point[]) => {
  const [a, b, , d] = q,
   u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
   v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
   out =
    (u[1] * v[2] - u[2] * v[1]) * (eye[0] - a[0]) +
    (u[2] * v[0] - u[0] * v[2]) * (eye[1] - a[1]) +
    (u[0] * v[1] - u[1] * v[0]) * (eye[2] - a[2]);
  return out < 0 ? [...q].reverse() : q;
 };
 const quad = (q: Point[], tint: number, light: number[] = [0.8, 0.8, 0.8, 0.8]) => {
  const i = positions.length / 3,
   order = turned(q);
  for (const p of order) {
   const {r, g, b} = new Color(tint).multiplyScalar(light[q.indexOf(p)]);
   positions.push(...p);
   colors.push(r, g, b);
  }
  indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
 };
 const plaster = 0xffedce,
  tread = 0xb9ad99,
  up = ([x, z]: XY, y: number): Point => [x, y, z];
 // Both walls pushed out by the hollow, mitred at the bends. The ends stop
 // short of the outer walls.
 const pushed = (['s', 'n'] as const).map(side => {
  const points = chain(side),
   sign = side === 's' ? 1 : -1;
  return points.map((p, i): XY => {
   const [d, e] = [
     [Math.max(0, i - 1), Math.max(1, i)],
     [Math.min(i, points.length - 2), Math.min(i + 1, points.length - 1)]
    ].map(([j, k]) => {
     const [x, z] = [points[k][0] - points[j][0], points[k][1] - points[j][1]],
      l = Math.hypot(x, z);
     return [(-z / l) * sign, (x / l) * sign];
    }),
    k = hollow / (1 + d[0] * e[0] + d[1] * e[1]),
    q: XY = [p[0] + (d[0] + e[0]) * k, p[1] + (d[1] + e[1]) * k],
    m = i ? frames[1] : frames[0];
   if (i && i < points.length - 1) return q;
   return slanted(m, side === 's' ? -hollow : m.width + hollow, -0.19);
  });
 });
 // The lining stops short of the end walls. Only the arches reach their faces.
 const shell = sections.map((q, i) => {
  const m = frames[i ? 1 : 0];
  return i && i < sections.length - 1 ? q : {...q, s: slanted(m, 0, -0.1), n: slanted(m, m.width, -0.1)};
 });
 // Daylight falls off from the mouths.
 const light = [1, 0.84, 0.78, 0.94, 1, 1, 1];
 for (let i = 1; i < sections.length; i++) {
  const p = shell[i - 1],
   q = shell[i],
   shade = [light[i - 1], light[i], light[i], light[i - 1]];
  eye = [(p.s[0] + q.n[0]) / 2, (p.floor[0] + q.floor[1]) / 2 + 1.5, (p.s[1] + q.n[1]) / 2];
  const floors = [p.floor[0], q.floor[0], q.floor[1], p.floor[1]];
  // Estimated cross arch at the second bend. Keep the bases against the walls.
  const across = (t: number, h: number): Point => up([mix(q.s[0], q.n[0], t), mix(q.s[1], q.n[1], t)], q.floor[0] + h);
  if (i === 2) {
   const arc = (t: number) => across(t, 1.82 + 1.95 * Math.sqrt(t * (1 - t)));
   for (let j = 0; j < chords; j++) {
    const a = j / chords,
     b = (j + 1) / chords;
    face(arc(a), arc(b), across(b, ceiling), across(a, ceiling), new Color(plaster));
   }
   for (const a of [0, 1]) {
    const b = a ? 0.96 : 0.04;
    face(across(a, 0), across(b, 0), arc(b), arc(a), new Color(0xb39974));
   }
  }
  if (i === 1 || i === 3) {
   for (const [r, y, h, c] of [
    [0.012, 2.94, 3.1, 0x33291e],
    [0.09, 2.88, 2.94, 0x453d32],
    [0.06, 2.66, 2.88, 0xffdf93],
    [0.07, 2.61, 2.66, 0x453d32]
   ]) {
    face(across(0.5 - r, y), across(0.5 + r, y), across(0.5 + r, h), across(0.5 - r, h), new Color(c));
   }
  }
  for (const h of [0, ceiling])
   quad(
    [p.s, q.s, q.n, p.n].map((c, j) => up(c, floors[j] + h)),
    h ? plaster : tread,
    shade
   );
  // The same two levels carried on behind the walls, and a lid.
  const wide = [pushed[0][i - 1], pushed[0][i], pushed[1][i], pushed[1][i - 1]];
  for (const h of [-0.1, ceiling + reveal])
   quad(
    wide.map((c, j) => up(c, floors[j] + h)),
    0x9b9585,
    shade
   );
  for (const side of [0, 1]) {
   if (!side && i === 5) continue;
   const [c, d] = side ? [p.n, q.n] : [p.s, q.s],
    [g, h] = [p.floor[side], q.floor[side]],
    band = (y0: number, y1: number, v0: number, v1: number, tint: number) =>
     quad([up(c, g + y0), up(d, h + v0), up(d, h + v1), up(c, g + y1)], tint, shade);
   // The rock shows at the foot of the northern wall by the eastern arch.
   const rock = side && i > 3 ? [0.75, 0.85, 1, 1.25][i - 3] : 0.25,
    before = side && i > 3 ? [0.75, 0.85, 1][i - 4] : 0.25;
   band(0, before, 0, rock, side && i > 3 ? 0x8a8069 : 0x837b6b);
   band(before, ceiling, rock, ceiling, plaster);
   const [m, n] = [pushed[side][i - 1], pushed[side][i]];
   quad([up(m, g - 0.1), up(n, h - 0.1), up(n, h + ceiling + reveal), up(m, g + ceiling + reveal)], plaster, shade);
  }
 }
 // By the courtyard the slope outside reaches in behind the north wall and
 // keeps its height there. A view close to the wall opens the hollow: the same
 // triangles, 2 cm higher, show plaster.
 const cell = 0.125,
  skin = (x: number, z: number) => up([x, z], ground.height(x, z) + 0.02);
 for (let x = -200; x < -188; x += cell)
  for (let z = -106; z < -98; z += cell) {
   const corners: XY[] = [
     [x + cell, z],
     [x, z],
     [x, z + cell],
     [x + cell, z + cell]
    ],
    within = corners.find(p => depth(...p) > 0);
   if (!within) continue;
   // As far as the outer wall, where the cell crosses it.
   const q = corners.map((p): XY => {
     let t = 1;
     for (let k = 0.5; k > 0.01 && depth(...p) < 0; k /= 2)
      t += depth(mix(within[0], p[0], t), mix(within[1], p[1], t)) > 0 ? (t < 1 ? k : 0) : -k;
     return [mix(within[0], p[0], t), mix(within[1], p[1], t)];
    }),
    spots = q.map(p => donjonSpot(...p));
   if (!spots.every(s => s && s.north > -0.3 && s.north < 2)) continue;
   const [a, b, c, d] = q.map(p => skin(...p));
   if (!spots.some((s, i) => s && [a, b, c, d][i][1] > s.floor)) continue;
   eye = [x, 60, z];
   // Split like the ground, from its north-eastern to its south-western corner.
   quad([a, b, c, d], plaster);
  }
 const stone = new Color(0xc4ae84),
  wash = new Color(0xd6c3a0);
 for (const m of frames) {
  const {r, width, crown, sill, drop} = m,
   spring = crown - r,
   at = (s: number, y: number, out: number): Point => up(slanted(m, s, out), y),
   arc = (i: number, radius = r): XY => [
    r - radius * Math.cos((i * Math.PI) / chords),
    spring + radius * Math.sin((i * Math.PI) / chords)
   ],
   base = (s: number) => mix(sill[0], sill[1], s / width),
   wide = m === bay;
  // Into the house: a point under the arch, on the inner side.
  eye = at(r, spring - 0.4, -reveal - 0.6);
  // A plate with the arch cut out: the inner face of the wall, and behind it,
  // near the outer face, one that reaches past the jambs to the second skins.
  for (const [out, wing, tint] of [
   [-reveal, 0, plaster],
   [-0.19, hollow, plaster]
  ]) {
   // Up through the ceiling or the lid, which slope and meet the plate at their own height.
   const top = (s: number) => base(clamp(s / width) * width) + ceiling + 0.3 + (wing ? reveal : 0);
   for (let i = 0; i < chords; i++) {
    const [s, y] = arc(i),
     [t, v] = arc(i + 1);
    quad([at(s, y, out), at(t, v, out), at(t, top(t), out), at(s, top(s), out)], tint);
   }
   for (const [s, t] of wing
    ? [
       [-wing, 0],
       [width, width + wing]
      ]
    : [])
    quad([at(s, base(s) - 0.1, out), at(t, base(t) - 0.1, out), at(t, top(t), out), at(s, top(s), out)], tint);
  }
  eye = at(r, spring - 0.4, -reveal / 2);
  for (let i = 0; i < chords; i++) {
   const [s, y] = arc(i),
    [t, v] = arc(i + 1);
   quad([at(s, y, 0.04), at(t, v, 0.04), at(t, v, -reveal), at(s, y, -reveal)], plaster);
  }
  const sunk = wide ? 0 : -0.1;
  // The threshold and both jambs reach out to the face of the stone.
  for (const [j, s] of [0, width].entries())
   quad(
    [at(s, base(s) - drop[j], 0.04), at(s, base(s) - drop[j], sunk), at(s, spring, sunk), at(s, spring, 0.04)],
    plaster
   );
  // Paving covers the foot of the street wall.
  if (!wide) {
   quad([at(0, sill[0], 0.04), at(width, sill[1], 0.04), at(width, sill[1], sunk), at(0, sill[0], sunk)], tread);
   eye = at(r, spring, 9);
   quad(
    [
     at(0, sill[0] - drop[0], 0.04),
     at(width, sill[1] - drop[1], 0.04),
     at(width, sill[1], 0.04),
     at(0, sill[0], 0.04)
    ],
    tread
   );
  }
  eye = at(r, spring - 0.4, -reveal / 2);
  if (wide) {
   // The street arch has a floor and two jambs of its own, backed like the walls.
   quad(
    [at(0, sill[0], 0), at(width, sill[1], 0), at(width, sill[1], -reveal), at(0, sill[0], -reveal)],
    tread,
    [1, 1, 0.9, 0.9]
   );
   for (const [s, side] of [
    [0, -1],
    [width, 1]
   ]) {
    const y = base(s);
    quad([at(s, y, 0), at(s, y, -reveal), at(s, spring, -reveal), at(s, spring, 0)], plaster, [1, 0.9, 0.9, 1]);
    const u = s + side * hollow;
    quad(
     [
      at(u, y - 0.1, -0.19),
      at(u, y - 0.1, -reveal),
      at(u, y + ceiling + reveal, -reveal),
      at(u, y + ceiling + reveal, -0.19)
     ],
     plaster
    );
   }
  }
  // Yellow stone around each arch, just proud of the wall.
  eye = at(r, spring, 9);
  const ring = r + 0.24;
  for (let i = 0; i < chords; i++) {
   const [a, b, c, d] = turned([arc(i), arc(i + 1), arc(i + 1, ring), arc(i, ring)].map(([s, y]) => at(s, y, 0.04)));
   face(a, b, c, d, stone);
  }
  // Plain wall beside the western arch, over what is left of a drawn window.
  for (let i = 0; m === frames[0] && i < chords; i++) {
   const [[s, y], [t, v]] = [arc(i, ring - 0.02), arc(i + 1, ring - 0.02)],
    edge = (u: number) => r + (u - r) * 1.18;
   const [a, b, c, d] = turned([at(s, y, 0.03), at(t, v, 0.03), at(edge(t), 34, 0.03), at(edge(s), 34, 0.03)]);
   face(a, b, c, d, wash);
  }
  for (const [s, t] of [
   [-0.24, 0],
   [width, width + 0.24]
  ]) {
   const [a, b, c, d] = turned([
    at(s, base(s) - 0.3, 0.04),
    at(t, base(t) - 0.3, 0.04),
    at(t, spring, 0.04),
    at(s, spring, 0.04)
   ]);
   face(a, b, c, d, stone);
  }
 }
 const mesh = tunnelMesh('Rue du Château covered footway', positions, colors, indices);
 let sky: HemisphereLight | undefined;
 mesh.onBeforeRender = (_, scene) => {
  sky ??= scene.getObjectByProperty('isHemisphereLight', true) as HemisphereLight | undefined;
  // Baked light, so it dims with the sky, 1.1 by day and 0.285 at night. What
  // is left then is warm: a 2014 photograph shows the arches lit from inside.
  const day = Math.min(1, (sky?.intensity ?? 1.1) / 1.1),
   dark = (1 - day) / 0.74;
  mesh.material.color.setRGB(day + 0.17 * dark, day + 0.13 * dark, day + 0.085 * dark);
 };
 return mesh;
}

export const passage: Passage = {
 floor: [42, donjonFloor],
 keep: [4, donjonKeep],
 opening: [21, donjonGround],
 draw: [36, donjonPass, donjonReach],
 details: {rim: donjonRim}
};
