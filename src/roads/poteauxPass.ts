import type {Passage} from './passages';
import {Color, DoubleSide, MeshBasicMaterial, MeshNormalMaterial, type Scene} from 'three';
import {tunnelMesh} from './tunnelMesh.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors, way 1076257134: 7.85 m north from the street
// front of Rue de l'Hôpital 20, the former Hôtel du Faucon. The federal
// register of buildings puts the door of no. 22 at its inner end and those of
// nos. 20 and 24 beside it, so the corridor stops at a door, not at a street.
// Street photographs show an open round-headed bay under the central balcony.
// Its 2.4 m width, 2.3 m springing and the barrel vault are read off them
// against a passer-by; the inside is not photographed and stays plain.
const ox = 65.76,
 oz = -164.651,
 ux = 0.9977,
 uz = 0.0679;
export const poteauxLength = 7.85,
 poteauxHalf = 1.2,
 poteauxSpring = 2.3;
const reveal = 0.45,
 proud = -0.06;
// The paved block under these houses rises with the ground. Stay a few
// centimetres clear of it over the whole length.
const level = (s: number) => 6.475 + 0.042 * s;

/** Metres along the facade, up and into the building, on the floor at `h`. */
export const poteauxAt = (s: number, w: number, h = 0): Point => [
 ox + uz * s + ux * w,
 level(s) + h,
 oz - ux * s + uz * w
];
const local = (x: number, z: number) => [(x - ox) * uz - (z - oz) * ux, (x - ox) * ux + (z - oz) * uz];

// The wall check stops a hand-moved camera a metre in front of the street
// front. The camera floor starts further out than that, so a slow step never
// lands in between, and it eases down to the street over that porch.
const porch = 1.6,
 clear = 1.15;
const walk = (s: number) => level(0) + (s < 0 ? 0.19 : 0.042) * s;

/** The walking level for a camera under the vault. A roof is never under it. */
export function poteauxFloor(x: number, y: number, z: number) {
 if (x < 63 || x > 69 || z < -173.5 || z > -162.5) return;
 const [s, w] = local(x, z);
 if (s < -porch || s > poteauxLength || Math.abs(w) > poteauxHalf + 0.001) return;
 if (y < walk(s) + poteauxSpring + poteauxHalf) return walk(s);
}

// Under the vault the city's own wall check is off, so the corridor keeps a
// hand-moved camera itself: half a metre off the walls, eased in over the
// porch, and off the door and the vault. It leaves through the mouth only, and beside the mouth not before it
// is clear of the street front, where the wall check takes over again.
const inset = 0.5,
 stop = poteauxLength - 0.6;
let held = false,
 lastS = Number.NaN,
 lastW = Number.NaN;
/** Keeps a hand-moved camera inside the corridor. True when it was stopped. */
export function poteauxKeep(p: {x: number; y: number; z: number}, scripted: boolean, placed = false) {
 let [s, w] = local(p.x, p.z);
 const under = (s: number, w: number) =>
  s >= -porch &&
  s <= poteauxLength &&
  Math.abs(w) <= poteauxHalf + 0.001 &&
  p.y < walk(s) + poteauxSpring + poteauxHalf;
 const jump = placed && !(Math.hypot(s - lastS, w - lastW) <= 5);
 let stopped = false;
 if (!scripted && !jump) {
  if (held) {
   const side = poteauxHalf - inset * Math.min(1, Math.max(0, 1 + s / clear));
   if (s > -clear) {
    stopped = Math.abs(w) > side || s > stop;
    w = Math.max(-side, Math.min(side, w));
    s = Math.min(s, stop);
    // The eye stays below the springing, a near plane's reach under the vault.
    const top = walk(s) + poteauxSpring - 0.1;
    if (p.y > top) {
     p.y = top;
     stopped = true;
    }
   }
   // A long step out would cut through the walls: it ends on the porch.
   const cross = lastW + ((w - lastW) * (lastS + clear)) / (lastS - s);
   if (lastS > -clear && s < -clear && (s < -3 || Math.abs(cross) > side)) {
    s = -1.4;
    w = Math.max(-side, Math.min(side, cross));
    stopped = true;
   }
  } else if (s > 0 && under(s, w)) {
   // A long step may not come in through a wall, the door or the vault.
   const cross = lastW + ((w - lastW) * -lastS) / (s - lastS);
   if (lastS >= 0 || Math.abs(cross) > poteauxHalf) {
    s = lastS;
    w = lastW;
    stopped = true;
   }
  }
  if (stopped) {
   p.x = ox + uz * s + ux * w;
   p.z = oz - ux * s + uz * w;
  }
 }
 held = under(s, w);
 lastS = s;
 lastW = w;
 return stopped;
}

/** The lining is drawn up to this distance, and the wall is cut a little less far. */
export const poteauxReach = 200;

/** Cuts the bay out of the surveyed street front, which is one plain sheet. */
export const poteauxOpening = `{vec2 o=vCityPos.xz-vec2(${ox},${oz});float a=dot(o,vec2(${ux},${uz}));
if(abs(a)<${poteauxHalf}&&abs(dot(o,vec2(${uz},${-ux})))<.3&&vCityPos.y<${level(0) + poteauxSpring}+sqrt(${poteauxHalf ** 2}-a*a)&&distance(cameraPosition,vCityPos)<${poteauxReach - 12}.)discard;}
`;

export function poteauxPass(_ground: unknown, face: Face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const lining = (a: Point, b: Point, c: Point, d: Point, near: number, far = near) => {
  const i = positions.length / 3;
  positions.push(...a, ...b, ...c, ...d);
  for (const tint of [near, near, far, far]) {
   // In shade by day. The night tone follows below.
   const {r, g, b} = new Color(tint).multiplyScalar(0.52);
   colors.push(r, g, b);
  }
  indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
 };
 const stone = new Color(0xcdb98f),
  shade = new Color(0xa3916c);
 // Eight chords of the round head, from the west springing to the east one.
 const arc = Array.from({length: 9}, (_, i) => {
  const t = Math.PI * (1 - i / 8);
  return [Math.cos(t), Math.sin(t)];
 });
 const ring = (s: number, r: number, i: number) => poteauxAt(s, arc[i][0] * r, poteauxSpring + arc[i][1] * r);
 const outer = poteauxHalf + 0.38;
 // Dressed surround, a hand proud of the wall, and the depth of the wall.
 for (const side of [-1, 1]) {
  const a = side * poteauxHalf,
   b = side * outer;
  face(
   poteauxAt(proud, a),
   poteauxAt(proud, b),
   poteauxAt(proud, b, poteauxSpring),
   poteauxAt(proud, a, poteauxSpring),
   stone
  );
  face(
   poteauxAt(proud, b),
   poteauxAt(0.05, b),
   poteauxAt(0.05, b, poteauxSpring),
   poteauxAt(proud, b, poteauxSpring),
   shade
  );
  face(
   poteauxAt(proud, a),
   poteauxAt(reveal, a),
   poteauxAt(reveal, a, poteauxSpring),
   poteauxAt(proud, a, poteauxSpring),
   shade
  );
 }
 for (let i = 0; i < 8; i++) {
  face(
   ring(proud, poteauxHalf, i),
   ring(proud, outer, i),
   ring(proud, outer, i + 1),
   ring(proud, poteauxHalf, i + 1),
   stone
  );
  face(ring(proud, outer, i), ring(0.05, outer, i), ring(0.05, outer, i + 1), ring(proud, outer, i + 1), shade);
  face(
   ring(proud, poteauxHalf, i),
   ring(reveal, poteauxHalf, i),
   ring(reveal, poteauxHalf, i + 1),
   ring(proud, poteauxHalf, i + 1),
   shade
  );
 }

 // A shallow slab and four tapering stone brackets under the first-floor sills.
 for (const w of [0, -2.85, -1.46, 1.46, 2.85]) {
  const r = w ? 0.12 : 3.25;
  const section = (side: number) =>
   [
    [0, 3.88],
    [w ? -0.86 : -1.04, 3.88],
    [w ? -0.86 : -1.04, w ? 3.61 : 4.08],
    [0, w ? 3.08 : 4.08]
   ].map(([s, h]) => poteauxAt(s, w + side * r, h));
  const a = section(-1),
   b = section(1);
  for (const p of [a, b]) face(p[0], p[1], p[2], p[3], stone);
  for (let i = w ? 1 : 0; i < 3; i++) face(a[i], b[i], b[i + 1], a[i + 1], i === 1 ? stone : shade);
 }

 // Paving, plaster walls and vault, darker towards the door.
 const end = poteauxLength;
 lining(
  poteauxAt(proud, -poteauxHalf),
  poteauxAt(proud, poteauxHalf),
  poteauxAt(end, poteauxHalf),
  poteauxAt(end, -poteauxHalf),
  0x7b756a,
  0x4b4741
 );
 for (const side of [-1, 1]) {
  const w = side * poteauxHalf;
  lining(
   poteauxAt(reveal, w),
   poteauxAt(reveal, w, 0.22),
   poteauxAt(end, w, 0.22),
   poteauxAt(end, w),
   0x6b6253,
   0x3c372f
  );
  lining(
   poteauxAt(reveal, w, 0.22),
   poteauxAt(reveal, w, poteauxSpring),
   poteauxAt(end, w, poteauxSpring),
   poteauxAt(end, w, 0.22),
   0x9c9079,
   0x554e41
  );
 }
 for (let i = 0; i < 8; i++)
  lining(
   ring(reveal, poteauxHalf, i),
   ring(reveal, poteauxHalf, i + 1),
   ring(end, poteauxHalf, i + 1),
   ring(end, poteauxHalf, i),
   0x857b67,
   0x443e34
  );
 // The end wall, with the house door the register places there.
 lining(
  poteauxAt(end, -poteauxHalf),
  poteauxAt(end, poteauxHalf),
  poteauxAt(end, poteauxHalf, poteauxSpring),
  poteauxAt(end, -poteauxHalf, poteauxSpring),
  0x5d5647
 );
 for (let i = 0; i < 8; i++)
  lining(
   poteauxAt(end, arc[i][0] * poteauxHalf, poteauxSpring),
   poteauxAt(end, arc[i + 1][0] * poteauxHalf, poteauxSpring),
   ring(end, poteauxHalf, i + 1),
   ring(end, poteauxHalf, i),
   0x5d5647
  );
 const door = end - 0.04;
 for (const side of [-1, 1])
  lining(
   poteauxAt(door, side * 0.66),
   poteauxAt(door, side * 0.84),
   poteauxAt(door, side * 0.84, 2.32),
   poteauxAt(door, side * 0.66, 2.32),
   0x8f8468
  );
 lining(
  poteauxAt(door, -0.66, 2.14),
  poteauxAt(door, 0.66, 2.14),
  poteauxAt(door, 0.66, 2.32),
  poteauxAt(door, -0.66, 2.32),
  0x8f8468
 );
 lining(
  poteauxAt(door, -0.66),
  poteauxAt(door, 0.66),
  poteauxAt(door, 0.66, 2.14),
  poteauxAt(door, -0.66, 2.14),
  0x4f3d2c
 );
 for (const side of [-1, 1])
  lining(
   poteauxAt(door - 0.02, side * 0.08),
   poteauxAt(door - 0.02, side * 0.56),
   poteauxAt(door - 0.02, side * 0.56, 1.98),
   poteauxAt(door - 0.02, side * 0.08, 1.98),
   0x222a2f,
   0x323c42
  );

 // A camera with a metre-wide near plane slices the lining when it stands
 // off the axis. The corners of that plane are 1.5 m from the eye, so a second
 // skin in the same tones stands that far from the nearest the eye can come,
 // and shows through the slice in place of the inside of the block.
 const back = poteauxHalf + 1,
  deep = end + 0.9;
 for (const side of [-1, 1])
  lining(
   poteauxAt(0.08, side * back, -0.3),
   poteauxAt(0.08, side * back, poteauxSpring),
   poteauxAt(deep, side * back, poteauxSpring),
   poteauxAt(deep, side * back, -0.3),
   0x9c9079,
   0x554e41
  );
 for (let i = 0; i < 8; i++)
  lining(
   ring(0.08, back, i),
   ring(0.08, back, i + 1),
   ring(deep, back, i + 1),
   ring(deep, back, i),
   0x857b67,
   0x443e34
  );
 lining(
  poteauxAt(deep, -back, -0.3),
  poteauxAt(deep, back, -0.3),
  poteauxAt(deep, back, poteauxSpring + back),
  poteauxAt(deep, -back, poteauxSpring + back),
  0x5d5647
 );
 lining(
  poteauxAt(0.08, -back, -0.3),
  poteauxAt(0.08, back, -0.3),
  poteauxAt(deep, back, -0.3),
  poteauxAt(deep, -back, -0.3),
  0x4b4741
 );
 const mesh = tunnelMesh('Hôpital 20 passage', positions, colors, indices);
 // The lining has no normals of its own. Give the contact shading pass the
 // true face directions, or one wall reads darker than the other.
 const contact = new MeshNormalMaterial({flatShading: true, side: DoubleSide});
 contact.allowOverride = false;
 mesh.userData.contactNormals = contact;
 // Darken with the street front at night. The sky light the scene keeps is
 // 0.35 by day and 0.12 at night (atmosphere.ts).
 // The contact pass swaps the material, so hold on to the painted one.
 const paint = mesh.material as MeshBasicMaterial;
 mesh.onBeforeRender = (_renderer, scene) => {
  const night = Math.min(1, Math.max(0, (0.35 - (scene as Scene).environmentIntensity) / 0.23));
  paint.color.setScalar(1 - 0.84 * night);
 };
 return mesh;
}

export const passage: Passage = {
 floor: [12, poteauxFloor],
 keep: [2, poteauxKeep],
 draw: [7, poteauxPass, poteauxReach]
};
