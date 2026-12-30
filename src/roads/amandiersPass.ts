import type {Passage} from './passages';
import {Color, DoubleSide, MeshBasicMaterial, MeshNormalMaterial, type Scene} from 'three';
import {passageKeep} from './passageOutline.ts';
import {tunnelMesh} from './tunnelMesh.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors, way 1592911229: the service drive under the
// north bay of Rue des Amandiers 2. swissBUILDINGS3D measures its side walls,
// both mouths and their level head at 470.34 LN02, so no wall is cut here.
// swissALTI3D reads 467.1 at either mouth; between them it only bridges the
// building, which is the hump this module removes. A 2023 street photograph
// shows the west mouth flat-headed, in plain render, with no gate in its upper
// part; a van hides the rest. The east mouth and the inside are not
// photographed and stay plain.
const ox = -1912.47,
 oz = 755.63,
 uz = -0.45243,
 ux = Math.sqrt(1 - uz * uz);
export const amandiersLength = 19.1,
 amandiersHalf = 2.06;
const head = 41.34,
 soffit = 41.3,
 side = amandiersHalf - 0.04;

/** Metres along the drive from its west mouth, to the south of its axis, and the height. */
export const amandiersAt = (s: number, w: number, y: number): Point => [ox + ux * s - uz * w, y, oz + uz * s + ux * w];
const local = (x: number, z: number) => [(x - ox) * ux + (z - oz) * uz, (z - oz) * ux - (x - ox) * uz];
// The two fronts are not quite square to the drive.
const west = (w: number) => -0.01 - 0.0485 * w,
 east = (w: number) => 19.13 - 0.0485 * w;

// The wall check works in cells of a metre and stops a hand-moved camera up to
// 1.8 m in front of a front. The camera floor starts further out than that.
const porch = 1.9;
const level = (s: number) =>
 s < 0 ? 38.5 + 0.077 * s : 38.5 - (0.28 * Math.min(s, amandiersLength)) / amandiersLength;
const outside = (s: number) => Math.max(-s, s - amandiersLength);

/** The drive's level under a camera below its soffit, never under one above. */
export function amandiersFloor(x: number, y: number, z: number) {
 if (y >= soffit || x < -1918 || x > -1891 || z < 742 || z > 760) return;
 const [s, w] = local(x, z);
 if (outside(s) <= porch && Math.abs(w) <= amandiersHalf) return level(s);
}

const corner = (front: typeof west, w: number): [number, number] => {
 const [x, , z] = amandiersAt(front(w), w, 0);
 return [x, z];
};
/**
 * Keeps a hand-moved camera off both walls by the reach of its near plane, a
 * metre ahead: 1.6 m to a corner of a view twice as wide as high and tilted a
 * little, and the lining stands 4 cm off the wall. Nearer, it would show the
 * surveyed walls, the hump and the façade behind the lining.
 */
export const amandiersKeep = passageKeep(
 [corner(west, -amandiersHalf), corner(east, -amandiersHalf), corner(east, amandiersHalf), corner(west, amandiersHalf)],
 [1, 3],
 () => soffit,
 1.65
);

/** The lining is drawn up to this distance, and the ground is cut a little less far. */
export const amandiersReach = 200;

/** Leaves the interpolated ground out of the drive, front to front, and up to the second skin in the solid block south of it. */
export const amandiersOpening = `{vec2 o=metres-vec2(${ox},${oz});float s=dot(o,vec2(${ux},${uz})),w=dot(o,vec2(${-uz},${ux}));
if(w>-2.04&&w<2.5&&s>.1&&s<19.&&distance(cameraPosition,vec3(metres.x,courtHeight,metres.y))<${amandiersReach - 12}.)discard;}
`;

export function amandiersPass(_ground: unknown, face: Face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 // Shade deepens from each mouth to the middle.
 const shade = (s: number) => 0.26 + 0.24 * Math.abs(1 - (2 * s) / amandiersLength) ** 2;
 const lining = (points: [number, number, number][], tint: number) => {
  const i = positions.length / 3;
  for (const [s, w, y] of points) {
   positions.push(...amandiersAt(s, w, y));
   const {r, g, b} = new Color(tint).multiplyScalar(shade(s));
   colors.push(r, g, b);
  }
  indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
 };
 const render = 0xb9b2a2,
  concrete = 0x8f8a80,
  asphalt = 0x85878a;

 // The paving takes up the drawn end of the road and the bare ground beside
 // it at each mouth, and is level across in between.
 const across = [-side, 0.83, 0.84, 1.37, 1.38, side];
 const rows: [(w: number) => number, number[]][] = [
  [w => (w < 0.835 ? -0.05 + 0.103 * (w - 0.83) : west(w)), [38.6, 38.5, 38.49, 38.41, 38.41, 38.31]],
  [() => 3, Array(6).fill(38.46)],
  [() => 9.5, Array(6).fill(38.36)],
  [() => 16, Array(6).fill(38.27)],
  [w => (w < 1.375 ? 19.67 - 0.044 * (w - 1.37) : east(w)), [38.24, 38.23, 38.23, 38.23, 38.22, 38.12]]
 ];
 // Close its raised edges down into the ground.
 for (const [end, heights] of [rows[0], rows[4]])
  for (let j = 1; j < across.length; j++) {
   const [v, w] = [across[j - 1], across[j]];
   lining(
    [
     [end(v), v, 37.9],
     [end(w), w, 37.9],
     [end(w), w, heights[j]],
     [end(v), v, heights[j - 1]]
    ],
    asphalt
   );
  }
 for (let i = 1; i < rows.length; i++) {
  const [a, low] = rows[i - 1],
   [b, high] = rows[i];
  for (let j = 1; j < across.length; j++) {
   const [v, w] = [across[j - 1], across[j]];
   lining(
    [
     [a(v), v, low[j - 1]],
     [a(w), w, low[j]],
     [b(w), w, high[j]],
     [b(v), v, high[j - 1]]
    ],
    asphalt
   );
  }
  // Walls and soffit stop at the fronts, not at the ends of the roads.
  const front = (row: number, w: number) => (row === 0 ? west(w) : row === 4 ? east(w) : rows[row][0](w));
  // The surveyed north wall stops short of the east front.
  for (const [w, end] of [
   [-side, 17.66],
   [side, 99]
  ]) {
   const from = front(i - 1, w),
    to = Math.min(front(i, w), end);
   lining(
    [
     [from, w, 38],
     [to, w, 38],
     [to, w, soffit],
     [from, w, soffit]
    ],
    render
   );
  }
  lining(
   [
    [front(i - 1, -side), -side, soffit],
    [front(i - 1, side), side, soffit],
    [front(i, side), side, soffit],
    [front(i, -side), -side, soffit]
   ],
   concrete
  );
 }
 // A metre-wide near plane slices the lining in a corner of the view. A second
 // skin in the thickness of the walls shows there instead of the empty block.
 for (const [w, end] of [
  [-2.5, 12.7],
  [2.5, 18.9]
 ])
  lining(
   [
    [0.3, w, 38],
    [end, w, 38],
    [end, w, 41.8],
    [0.3, w, 41.8]
   ],
   render
  );
 lining(
  [
   [0.3, -2.2, 41.8],
   [0.3, 2.5, 41.8],
   [18.9, 2.5, 41.8],
   [18.9, -2, 41.8]
  ],
  concrete
 );

 // The shallow ledge over the west mouth. Its depth is estimated.
 const ledge = new Color(0xbdb7a8),
  at = amandiersAt;
 const n = -amandiersHalf,
  m = amandiersHalf,
  proud = (w: number) => west(w) - 0.22;
 const top = head + 0.14;
 face(at(proud(n), n, head), at(proud(m), m, head), at(proud(m), m, top), at(proud(n), n, top), ledge);
 for (const y of [head, top]) face(at(proud(n), n, y), at(proud(m), m, y), at(west(m), m, y), at(west(n), n, y), ledge);
 for (const w of [n, m])
  face(at(proud(w), w, head), at(west(w), w, head), at(west(w), w, top), at(proud(w), w, top), ledge);

 const mesh = tunnelMesh('Amandiers drive', positions, colors, indices);
 // The lining has no normals of its own. Give the contact shading pass the
 // true face directions, or one wall reads darker than the other.
 const contact = new MeshNormalMaterial({flatShading: true, side: DoubleSide});
 contact.allowOverride = false;
 mesh.userData.contactNormals = contact;
 // Darken with the fronts at night. The sky light the scene keeps is 0.35 by
 // day and 0.12 at night (atmosphere.ts). The contact pass swaps the material,
 // so hold on to the painted one.
 const paint = mesh.material as MeshBasicMaterial;
 mesh.onBeforeRender = (_renderer, scene) => {
  const night = Math.min(1, Math.max(0, (0.35 - (scene as Scene).environmentIntensity) / 0.23));
  paint.color.setRGB(1 - 0.955 * night, 1 - 0.945 * night, 1 - 0.92 * night);
 };
 return mesh;
}

export const passage: Passage = {
 floor: [10, amandiersFloor],
 keep: [8, amandiersKeep],
 opening: [15, amandiersOpening],
 draw: [8, amandiersPass, amandiersReach]
};
