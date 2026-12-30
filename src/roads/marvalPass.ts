import type {Passage} from './passages';
import {Color, type MeshBasicMaterial, type Scene} from 'three';
import {passageKeep} from './passageOutline.ts';
import {tunnelMesh} from './tunnelMesh.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors, way 39308436 (foot=yes, tunnel=yes), the
// covered gallery of Les Galeries Marval between its court off Rue du
// Coq-d'Inde and the lane off Rue Fleury. The western mouth is where the way
// meets the surveyed wall at Passage Marval 3. The eastern one is the round
// arch beside Rue Fleury 8, in the 3.4 m wall that closes the lane, so the
// last leg leaves the mapped line there. Floor heights follow the paving at
// both mouths. The 2.8 m width, 2.9 m headroom, arch and fittings are
// estimated from photographs. See docs/sources.md.
const half = 1.4,
 room = 2.9,
 spring = 1.4;
const line = [
 [-59.55, -75.98, 6.06],
 [-42.67, -79.38, 5.85],
 [-39.61, -104.23, 6.5],
 [-35.4, -104.8, 6.5]
];
const legs = line.slice(1).map(([x, z, h], i) => {
 const [ax, az, ah] = line[i],
  length = Math.hypot(x - ax, z - az);
 return {ax, az, ah, h, length, ux: (x - ax) / length, uz: (z - az) / length};
});
// Each mouth is cut along its wall. Inner corners are mitred.
const walls = [
 [0.052, -0.9986],
 [0, 1]
];
const cuts = line.map((_, i) => {
 const a = legs[Math.max(0, i - 1)],
  b = legs[Math.min(legs.length - 1, i)];
 let [x, z] = i ? walls[1] : walls[0];
 if (i && i < legs.length) {
  x = -a.uz - b.uz;
  z = a.ux + b.ux;
 }
 const k = half / (x * -b.uz + z * b.ux);
 return [x * k, z * k];
});
const corner = (i: number, w: number, y = 0): Point => [
 line[i][0] + cuts[i][0] * w,
 line[i][2] + y,
 line[i][1] + cuts[i][1] * w
];
const on = (i: number, s: number, w: number, y = 0): Point => {
 const {ax, az, ah, h, length, ux, uz} = legs[i];
 return [ax + ux * s - uz * w * half, ah + ((h - ah) * s) / length + y, az + uz * s + ux * w * half];
};

// The middle of the way with its floor, eased to the street at both ends, and
// how far the camera may stand from it on the stretch that ends there. In the
// eastern lane it goes on past the corner where the roof map's one-metre cells
// leave a gap of only 0.2 m between the houses.
const middle = [
 [-61, -75.7, 6.1, 0],
 ...line.map((p, i) => [...p, i ? half : 1.2]),
 [-33.9, -105.2, 6.4, 1.3],
 [-31.5, -106.88, 6.4, 1.2],
 [-30.5, -107.2, 6.42, 0.8]
];
function level(x: number, z: number) {
 let best = Infinity,
  floor = 0,
  within = false;
 for (let i = 1; i < middle.length; i++) {
  const [ax, az, ah] = middle[i - 1],
   [bx, bz, h, wide] = middle[i],
   dx = bx - ax,
   dz = bz - az,
   t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))),
   far = Math.hypot(ax + dx * t - x, az + dz * t - z);
  within ||= far <= wide;
  if (far < best) [best, floor] = [far, ah + (h - ah) * t];
 }
 return {floor, within};
}

/** The gallery floor for anything below its ceiling. Roofs above keep their own. */
export function marvalFloor(x: number, y: number, z: number) {
 if (x < -61 || x > -30.5 || z < -109 || z > -73) return;
 const {floor, within} = level(x, z);
 if (within && y < floor + room) return floor;
}

const side = (w: number) => line.map((_, i): [number, number] => [corner(i, w)[0], corner(i, w)[2]]);
/**
 * Holds a hand-moved camera 0.4 m off the lining, mitres included, until it
 * leaves by a mouth. The outline runs on beside the paving, to its ends: open
 * at the façades, it would let the camera up against the door jambs.
 */
export const marvalKeep = passageKeep(
 [
  [-61, -77.5],
  ...side(-1),
  [-30.5, -108.35],
  [-30.5, -106.1],
  [-31.4, -105.6],
  [-31.95, -104.8],
  ...side(1).reverse(),
  [-61, -74.3]
 ],
 [5, 13],
 (x, z) => level(x, z).floor + room
);

const n = (v: number) => v.toFixed(4);
/** Surveyed walls inside the gallery and in both mouths, for the wall shader. */
export const marvalDoorways =
 // Only while the lining is drawn: beyond its 200 m reach the walls close.
 '{vec3 q=vCityPos;if(q.x>-62.&&q.x<-33.&&q.z<-73.&&q.z>-108.&&q.y<10.&&distance(cameraPosition,vec3(-47.5,7.5,-90.))<170.){' +
 legs
  .map(({ax, az, ah, h, length, ux, uz}, i) => {
   const arch = i === legs.length - 1;
   return `{vec2 v=q.xz-vec2(${n(ax)},${n(az)});float s=dot(v,vec2(${n(ux)},${n(uz)})),w=dot(v,vec2(${n(-uz)},${n(ux)}));
float f=q.y-mix(${n(ah)},${n(h)},clamp(s/${n(length)},0.,1.));
if(s>${n(i ? -half - 0.1 : -0.5)}&&s<${n(length + (arch ? 0.5 : half + 0.1))}&&abs(w)<${n(half + 0.03)}&&f>-.4&&f<.03+${
    arch ? `(s>${n(length - 0.6)}?${n(spring)}+sqrt(max(0.,${n(half * half)}-w*w)):${n(room)})` : n(room)
   })discard;}`;
  })
  .join('') +
 '}}\n';

export function marvalPass(face: Face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 // Contact shading only draws front faces: turn each one towards its viewer.
 let eye: Point = [0, 0, 0];
 const turned = (a: Point, b: Point, c: Point, d: Point): [Point, Point, Point, Point] => {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
   v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const out =
   (u[1] * v[2] - u[2] * v[1]) * (eye[0] - a[0]) +
   (u[2] * v[0] - u[0] * v[2]) * (eye[1] - a[1]) +
   (u[0] * v[1] - u[1] * v[0]) * (eye[2] - a[2]);
  return out < 0 ? [a, d, c, b] : [a, b, c, d];
 };
 const lining = (a: Point, b: Point, c: Point, d: Point, tint: number) => {
  const i = positions.length / 3,
   // In shade by day. The night tone follows at the end.
   {r, g, b: blue} = new Color(tint).multiplyScalar(0.55);
  for (const p of turned(a, b, c, d)) positions.push(...p);
  for (let j = 0; j < 4; j++) colors.push(r, g, blue);
  indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
 };
 const exposed = (a: Point, b: Point, c: Point, d: Point, tint: Color) => face(...turned(a, b, c, d), tint);
 const dark = 0x14120f;
 for (let i = 0; i < legs.length; i++) {
  eye = on(i, legs[i].length / 2, 0, 1.5);
  const strip = (w: number, y: number, q: number, k: number, tint: number) =>
   lining(corner(i, w, y), corner(i, q, k), corner(i + 1, q, k), corner(i + 1, w, y), tint);
  // A timber floor inside and a dark mat behind the eastern doors.
  strip(-1, 0, 1, 0, i === 2 ? 0x6b665d : 0xcdb088);
  strip(-1, room, 1, room, 0xe9e5db);
  strip(-0.04, room - 0.02, 0.04, room - 0.02, 0xfffdf2);
  for (const w of [-1, 1]) {
   strip(w, 0, w, 0.22, 0xa7a092);
   strip(w, 0.22, w, room, 0xf3eee3);
   strip(w * 1.02, 0, w * 1.02, room + 0.02, dark);
  }
  // From the houses it runs through, the gallery is a dark box.
  strip(-1.02, room + 0.02, 1.02, room + 0.02, dark);
 }
 // Close the few centimetres under each threshold.
 for (const i of [0, legs.length]) {
  eye = i ? [line[i][0] + 9, 8, line[i][1]] : [line[0][0] - 9, 8, line[0][1]];
  lining(corner(i, -1, -0.4), corner(i, 1, -0.4), corner(i, 1), corner(i, -1), 0x8d877b);
 }
 // Display windows on alternate sides, estimated from the gallery's use.
 for (const [i, s, w] of [
  [0, 3, -1],
  [0, 9.5, 1],
  [1, 4, -1],
  [1, 10.5, 1],
  [1, 17, -1]
 ]) {
  eye = on(i, s, 0, 1.5);
  lining(
   on(i, s, w * 0.985, 0.45),
   on(i, s + 2.6, w * 0.985, 0.45),
   on(i, s + 2.6, w * 0.985, 2.3),
   on(i, s, w * 0.985, 2.3),
   0x9fb3ad
  );
 }
 // Glazed shopfront beside the eastern entrance.
 const last = legs.length - 1,
  end = legs[last].length;
 eye = on(last, end / 2, 0, 1.5);
 lining(
  on(last, 1.9, 0.985, 0.22),
  on(last, end - 0.9, 0.985, 0.22),
  on(last, end - 0.9, 0.985, 2.3),
  on(last, 1.9, 0.985, 2.3),
  0x6f8580
 );
 // Sliding doors stand open: a steel transom and one glass leaf on each side.
 const door = end - 0.45,
  rust = 0x6b3f2a;
 lining(on(last, door, -1, 2.35), on(last, door, 1, 2.35), on(last, door, 1, 2.5), on(last, door, -1, 2.5), rust);
 for (const side of [-1, 1]) {
  lining(
   on(last, door, side, 0),
   on(last, door, side * 0.8, 0),
   on(last, door, side * 0.8, 2.35),
   on(last, door, side, 2.35),
   0x52655f
  );
  lining(
   on(last, door - 0.01, side * 0.8, 0),
   on(last, door - 0.01, side * 0.77, 0),
   on(last, door - 0.01, side * 0.77, 2.35),
   on(last, door - 0.01, side * 0.8, 2.35),
   rust
  );
 }

 // Yellow limestone around the eastern arch, just proud of the wall.
 const stone = new Color(0xd9c58c),
  [ex, ez, eh] = line[last + 1];
 const east = (q: number, y: number): Point => [ex + 0.05, eh + y, ez + q];
 eye = [ex + 9, eh + 1.5, ez];
 for (const side of [-1, 1])
  exposed(
   east(side * half, -0.3),
   east(side * 1.68, -0.3),
   east(side * 1.68, spring),
   east(side * half, spring),
   stone
  );
 for (let i = 0; i < 10; i++) {
  const a = (i * Math.PI) / 10,
   b = ((i + 1) * Math.PI) / 10;
  const ring = (t: number, r: number) => east(Math.cos(t) * r, spring + Math.sin(t) * r);
  exposed(ring(a, half), ring(a, 1.68), ring(b, 1.68), ring(b, half), stone);
 }
 // A plain frame at the western mouth and paving up to its threshold.
 const frame = new Color(0xcfc8b8),
  [wx, wz, wh] = line[0];
 const west = (q: number, y: number, out = 0.05): Point => [wx - out + walls[0][0] * q, wh + y, wz + walls[0][1] * q];
 eye = [wx - 9, wh + 9, wz];
 for (const side of [-1, 1])
  exposed(west(side * half, -0.3), west(side * 1.58, -0.3), west(side * 1.58, room), west(side * half, room), frame);
 exposed(west(-1.58, room), west(1.58, room), west(1.58, room + 0.18), west(-1.58, room + 0.18), frame);
 exposed(
  west(-half, 0.015, 0),
  west(half, 0.015, 0),
  west(half, 0.025, 1.3),
  west(-half, 0.025, 1.3),
  new Color(0x6f6d68)
 );
 const mesh = tunnelMesh('Passage Marval', positions, colors, indices);
 // After dark the lining fades with the facades around it. The scene keeps
 // a sky light of 0.35 by day and 0.12 at night (atmosphere.ts). The contact
 // pass swaps the material, so hold on to the painted one.
 const paint = mesh.material as MeshBasicMaterial;
 mesh.onBeforeRender = (_renderer, scene) => {
  const night = Math.min(1, Math.max(0, (0.35 - (scene as Scene).environmentIntensity) / 0.23));
  paint.color.setScalar(1 - 0.82 * night);
 };
 return mesh;
}

export const passage: Passage = {
 floor: [25, marvalFloor],
 keep: [0, marvalKeep],
 draw: [21, (_, face) => marvalPass(face), 200],
 details: {narrow: marvalFloor}
};
