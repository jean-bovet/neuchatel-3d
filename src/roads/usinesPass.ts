import type {Passage} from './passages';
import {Color, type HemisphereLight} from 'three';
import {passageKeep} from './passageOutline.ts';
import {tunnelMesh} from './tunnelMesh.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors, way 1022328952: the way under the Moulin de
// la Voûte, Rue des Usines 5. swissBUILDINGS3D leaves the ground floor open
// here: two walls 3.2 m apart, and 440.59 LN02 as the underside of the house
// at both ends (docs/sources.md). A photograph shows the eastern mouth.
// Metres run along the northern wall from its western corner, then south.
const west = [-1859.28, 901.47],
 east = [-1844.9, 909.81];
export const usinesLength = Math.hypot(east[0] - west[0], east[1] - west[1]);
const ux = (east[0] - west[0]) / usinesLength,
 uz = (east[1] - west[1]) / usinesLength;
export const usinesLocal = (x: number, z: number) => [
 (x - west[0]) * ux + (z - west[1]) * uz,
 (z - west[1]) * ux - (x - west[0]) * uz
];
export const usinesAt = (s: number, w: number, y: number): Point => [
 west[0] + s * ux - w * uz,
 y,
 west[1] + s * uz + w * ux
];
const north = 0.02,
 south = 3.15,
 top = 11.57,
 // The eastern arch stands between the corner and the pier of the stair
 // tower, under the surveyed upper wall. Its springing is interpreted.
 pier = 2.187,
 back = 16.17,
 spring = 10.75,
 rise = 0.75;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// The upper wall leans 0.1 m to the west between the corner and the pier.
const mouth = (w: number) => usinesLength - (0.1 * w) / pier;
/** Underside of the eastern arch. */
export const usinesArch = (w: number) =>
 spring + rise * Math.sqrt(Math.max(0, 1 - ((2 * (w - north)) / (pier - north) - 1) ** 2));
/** Floor between the two surveyed grounds, an even fall of 6 %. */
export const usinesLevel = (s: number) => 9.34 - 0.96 * clamp(s / usinesLength);

// Where a camera may walk, and on over an apron outside each mouth: roof cells
// are a metre wide, and their jagged edge in front of the houses would catch a
// camera that comes or goes at an angle. The southern side runs level with the
// eastern pier: the wall behind it leaves no room to back up the lining. Outside,
// the aprons keep off the house next door, the corner of the mill and the tower.
const side = (s: number) =>
 s < 0
  ? 2.75 + 0.4 * Math.abs(s + 1)
  : s < 2.6
    ? south - ((south - pier) * s) / 2.6
    : pier + 0.6 * Math.max(0, s - usinesLength - 0.5);
const inside = (s: number, w: number) =>
 w > north - Math.min(s < 0 ? 0.9 : 1.5, 2 * Math.max(0, -s - 0.2, s - usinesLength - 0.2)) &&
 w < side(s) &&
 s > -4 &&
 s < usinesLength + 2.1;
// How high a camera may stand: clear of the ceiling and of the eastern arch by
// more than the near plane cuts. The street at the western mouth is higher, so
// there the limit comes down to that just under the wall, and the wall check
// bends the camera down along it. In the east it rises at once, or a zoom out
// would meet it in front of the house.
const lid = (s: number) =>
 11.17 -
 0.01 * clamp(s, 0, usinesLength) +
 Math.max(0.95 * clamp(0.3 - s, 0, 1.3), 2 * clamp(s - usinesLength, 0, 0.6));
// The roofs above would stop a camera at the walls, so the floor reaches out
// to it. The eastern ground keeps falling there. Never answers over the ceiling.
export function usinesPassFloor(x: number, y: number, z: number) {
 if (Math.abs(x + 1852) > 13 || Math.abs(z - 907) > 13) return;
 const [s, w] = usinesLocal(x, z);
 if (inside(s, w) && y < lid(s)) return usinesLevel(s) - 0.1 * Math.max(0, s - usinesLength);
}
// Side 0 is the western mouth, side 3 the way out in the east. There one roof
// cell stands open among closed ones, half a metre south of the middle. A camera
// that rises against the ceiling goes to the nearest open sky: it would end in
// that cell and climb the house. The outline leads past it on the northern side,
// where the sky is open all the way, and widens again to meet the street.
const hold = passageKeep(
 [
  [0, south],
  [0, north],
  [17, north],
  [18.4, 0.3],
  [18.4, 3.1],
  [17.5, 1.3],
  [8, pier],
  [2.6, pier]
 ].map(([s, w]) => {
  const [x, , z] = usinesAt(s, w, 0);
  return [x, z];
 }),
 [0, 3],
 () => top
);
export function usinesPassKeep(p: {x: number; y: number; z: number}, free: boolean, placed: boolean) {
 const [s, w] = usinesLocal(p.x, p.z),
  lane = pier - 0.0934 * (s - 8) - 0.41;
 // A long step from the street can land beside the outline: bring it in.
 if (!free && s > 8 && s < 17.5 && w > lane && w < pier && p.y < top) [p.x, , p.z] = usinesAt(s, lane, 0);
 return hold(p, free, placed);
}

const f = (v: number) => v.toFixed(4);
const local = (p: string) =>
 `{vec2 q=${p}-vec2(${west.map(f)});float s=dot(q,vec2(${f(ux)},${f(uz)})),w=dot(q,vec2(${f(-uz)},${f(ux)}));`;
/** The ground rises to a man's height under the house: left out over the floor,
 * and under the house as far as a camera beside the northern wall can see through it. */
export const usinesPassGround =
 local('metres') +
 `if(w>(s>.3&&s<16.?-1.21:0.)&&s>.03&&(w<(s>.3&&s<16.?3.3:${f(south + 0.02)})&&s<${f(back)}||w<${f(pier)}&&s<${f(usinesLength - 0.14)}))discard;}\n`;
/** Walls that ground-walls.mjs drew down across the western mouth, back to the surveyed 440.59 m, and
 * the side walls: right behind the lining, they showed as strips where the near plane cuts it. */
export const usinesPassOpening =
 local('vCityPos.xz') +
 `if(vCityPos.y<${f(top + 0.01)}&&w>.012&&w<3.18&&s>-.3&&s<3.2||vCityPos.y<${f(top + 0.03)}&&w>-.02&&w<3.21&&s>.05&&s<16.4)discard;}\n`;

export function usinesPass(face: Face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 // Wound to face the walking space: the contact shading pass draws fronts only.
 const lining = (tint: number, light: number[], ...quad: Point[]) => {
  const i = positions.length / 3,
   {r, g, b} = new Color(tint);
  positions.push(...quad.flat());
  for (const l of light) colors.push(r * l, g * l, b * l);
  indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
 };
 const plaster = 0xcfc8ba,
  dark = [0.22, 0.22, 0.22, 0.22];
 // Daylight fades from both mouths. Interpreted, like the plain finishes.
 const stops = [
  [0, 0.27],
  [2, 0.24],
  [5, 0.22],
  [11, 0.26],
  [14.4, 0.46],
  [back, 0.66]
 ];
 for (let i = 1; i < stops.length; i++) {
  const [a, la] = stops[i - 1],
   [b, lb] = stops[i],
   ha = usinesLevel(a),
   hb = usinesLevel(b);
  const light = [la, lb, lb, la],
   turned = [la, la, lb, lb];
  lining(
   0x8f8b84,
   turned,
   usinesAt(a, north, ha),
   usinesAt(a, south, ha),
   usinesAt(b, south, hb),
   usinesAt(b, north, hb)
  );
  lining(
   plaster,
   light.map(l => l * 0.8),
   usinesAt(a, north, top),
   usinesAt(b, north, top),
   usinesAt(b, south, top),
   usinesAt(a, south, top)
  );
  lining(
   plaster,
   turned,
   usinesAt(a, north, top),
   usinesAt(a, north, ha),
   usinesAt(b, north, hb),
   usinesAt(b, north, top)
  );
  lining(
   plaster,
   light,
   usinesAt(a, south, ha),
   usinesAt(a, south, top),
   usinesAt(b, south, top),
   usinesAt(b, south, hb)
  );
 }
 const end = usinesLevel(back),
  last = usinesLevel(usinesLength),
  lit = [0.66, 0.66, 0.66, 0.66];
 lining(
  0x8f8b84,
  lit,
  usinesAt(back, north, end),
  usinesAt(back, pier, end),
  usinesAt(mouth(pier), pier, last),
  usinesAt(mouth(north), north, last)
 );
 lining(
  plaster,
  lit,
  usinesAt(back, south, end),
  usinesAt(back, south, top),
  usinesAt(back, pier, top),
  usinesAt(back, pier, end)
 );
 // A second skin: the near plane of a camera beside a wall cuts through it,
 // up to 1.4 m away at the edge of the picture. The southern one keeps
 // inside the outer wall, which nearly touches the passage at one place.
 const deck = 12.25;
 for (const line of [
  [
   [16.5, north],
   [16.5, -1.2],
   [0.12, -1.2],
   [0.12, north]
  ],
  [
   [0.3, south],
   [0.3, 3.8],
   [2.6, 3.8],
   [2.9, 3.29],
   [7.2, 3.29],
   [10.5, 3.8],
   [16.1, 3.8]
  ]
 ])
  for (let i = 1; i < line.length; i++) {
   const [[s, w], [u, v]] = line.slice(i - 1);
   lining(plaster, dark, usinesAt(s, w, 8), usinesAt(s, w, deck), usinesAt(u, v, deck), usinesAt(u, v, 8));
  }
 lining(
  plaster,
  dark,
  usinesAt(0.12, -1.2, deck),
  usinesAt(16.5, -1.2, deck),
  usinesAt(16.5, 3.29, deck),
  usinesAt(0.12, 3.29, deck)
 );
 // The top reaches out to the southern skin, which bulges at both ends.
 for (const [s, w, u, v] of [
  [0.3, 3.8, 2.6, 3.8],
  [2.6, 3.8, 2.9, 3.29],
  [7.2, 3.29, 10.5, 3.8],
  [10.5, 3.8, 16.1, 3.8]
 ])
  lining(plaster, dark, usinesAt(s, 3.2, deck), usinesAt(u, 3.2, deck), usinesAt(u, v, deck), usinesAt(s, w, deck));
 for (const [s, w, v] of [
  [0.12, north, south],
  [back, south, north]
 ])
  lining(plaster, dark, usinesAt(s, w, top), usinesAt(s, w, deck), usinesAt(s, v, deck), usinesAt(s, v, top));
 // The upper wall leans in over the ceiling at the south-western corner.
 lining(
  plaster,
  dark,
  usinesAt(0.12, 2.912, top),
  usinesAt(0.12, 2.912, deck),
  usinesAt(3.33, 3.18, deck),
  usinesAt(3.33, 3.18, top)
 );

 // The arch of yellow stone, the pale wall round it and the ashlar pier.
 const stone = new Color(0xbda584),
  wall = new Color(0xb9ae98),
  middle = (pier + north) / 2,
  half = (pier - north) / 2;
 const arc = (j: number, grow: number, out: number): Point => {
  const t = (j * Math.PI) / 12,
   w = middle - (half + grow) * Math.cos(t);
  return usinesAt(mouth(w) + out, w, spring + (rise + grow) * Math.sin(t));
 };
 const at = (w: number, out: number, y: number) => usinesAt(mouth(w) + out, w, y);
 for (let j = 0; j < 12; j++) {
  const above = (k: number, out: number) => {
   const [x, , z] = arc(k, 0, out);
   return [x, 11.6, z] as Point;
  };
  face(arc(j + 1, 0, 0.05), arc(j, 0, 0.05), arc(j, 0.28, 0.05), arc(j + 1, 0.28, 0.05), stone);
  face(arc(j + 1, 0.28, 0.05), arc(j, 0.28, 0.05), arc(j, 0.28, -0.02), arc(j + 1, 0.28, -0.02), stone);
  face(arc(j, 0, 0.05), arc(j + 1, 0, 0.05), arc(j + 1, 0, -0.4), arc(j, 0, -0.4), stone);
  face(arc(j + 1, 0, 0.005), arc(j, 0, 0.005), above(j, 0.005), above(j + 1, 0.005), wall);
  lining(plaster, lit, arc(j, 0, -0.4), arc(j + 1, 0, -0.4), above(j + 1, -0.4), above(j, -0.4));
 }
 const foot = 7.9;
 // Plain wall over the western mouth, where the drawn facade would keep the
 // upper half of a ground floor window. Interpreted.
 face(usinesAt(-0.03, 0, top), usinesAt(-0.08, 2.91, top), usinesAt(-0.08, 2.91, 12.5), usinesAt(-0.03, 0, 12.5), wall);
 face(
  at(north, 0.05, foot),
  at(north - 0.28, 0.05, foot),
  at(north - 0.28, 0.05, spring),
  at(north, 0.05, spring),
  stone
 );
 face(
  at(north - 0.28, 0.05, foot),
  at(north - 0.28, -0.02, foot),
  at(north - 0.28, -0.02, spring),
  at(north - 0.28, 0.05, spring),
  stone
 );
 face(at(north, -0.45, foot), at(north, 0.05, foot), at(north, 0.05, spring), at(north, -0.45, spring), stone);
 face(at(pier, 0.05, foot), at(pier, -0.45, foot), at(pier, -0.45, spring), at(pier, 0.05, spring), stone);
 const corner = usinesLocal(-1845.74, 912.35);
 face(
  usinesAt(corner[0] + 0.02, corner[1], foot),
  at(pier, 0.02, foot),
  at(pier, 0.02, 11.6),
  usinesAt(corner[0] + 0.02, corner[1], 11.6),
  stone
 );

 const mesh = tunnelMesh('Rue des Usines', positions, colors, indices);
 // As dark at night as the walls around it: the sky light falls from 1.1.
 let sky: HemisphereLight | undefined;
 mesh.onBeforeRender = (_, scene) => {
  sky ??= scene.getObjectByProperty('isHemisphereLight', true) as HemisphereLight | undefined;
  mesh.material.color.setScalar(Math.min(1, (sky?.intensity ?? 1.1) / 1.1) ** 1.5);
 };
 return mesh;
}

export const passage: Passage = {
 floor: [29, usinesPassFloor],
 keep: [9, usinesPassKeep],
 opening: [16, usinesPassGround],
 draw: [25, (_, face) => usinesPass(face), 1200]
};
