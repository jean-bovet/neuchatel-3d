import type {Passage} from './passages';
import {Color, ShapeUtils, Vector2} from 'three';
import type {CameraGround} from '../ground/cameraGround';
import type {TerrainGrid} from '../data/geography';
import {tunnelMesh} from './tunnelMesh.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors 276776245, the ramps 276776250 and the
// steps 1489776458. SWISSIMAGE shows the ramp pit north of the street,
// the rail around its south-west corner and the steps beside Rue de
// Prébarreau. swissALTI3D gives 443.8 m LN02 in the pit and in the
// sunken court, 447.4 m on the street. No ground-level photograph was
// found: the straight bore between both corners, its 2.4 m section,
// the flights and the finishes are estimates (docs/sources.md).
export const prebarreauPathSkip = (id?: number) => id === 276776250 || id === 1489776458;
export const prebarreauPathCut = (x: number, z: number) =>
 (x >= -338 && x < -322 && z >= -210 && z < -194) || (x >= -322 && x < -294 && z >= -226 && z < -218);

const floor = 14.8,
 clear = 2.4,
 landing = 16.15,
 quay = 17.15,
 span = 18.74;
// The 4 m terrain smears both openings across the street. One plane on
// each side restores the carriageway, its kerbs and the pavements.
const street = (x: number, z: number) =>
 z < -212 ? 18.55 - 0.021 * (x + 322) - 0.015 * (z + 218) : 18.94 - 0.0255 * (x + 338) + 0.01 * (z + 210);
export function prebarreauPathGrade(t: Pick<TerrainGrid, 'minX' | 'minZ' | 'columns' | 'heights'>) {
 const set = (x: number, z: number, h = street(x, z)) => {
  t.heights[((z - t.minZ) / 4) * t.columns + (x - t.minX) / 4] = 429 + h;
 };
 for (let x = -338; x <= -294; x += 4)
  for (let z = -226; z <= -202; z += 4) if (z < -214 ? x >= -322 : z > -214 && x <= -318) set(x, z);
 // The curve reaches the corner of the patch on its wall.
 set(-338, -198);
 // The planted corner above the southern flight.
 set(-322, -198, 17.5);
}

// Along both ramps towards the east, and across them towards the street.
const pit = (s: number, w: number, y = 0): Point => [
 -320.7 + 0.9925 * s + 0.1227 * w,
 y,
 -220.7 - 0.1227 * s + 0.9925 * w
];
// Along the bore from the pit to the court, and across it towards the east.
const bore = (t: number, o: number, y = floor): Point => [
 -315.33 - 0.544 * t + 0.839 * o,
 y,
 -220.05 + 0.839 * t + 0.544 * o
];
// Down the southern flight from the pavement, and across it.
const flight = (k: number, q: number, y = 0): Point => [-322.9 - 0.65 * k + 0.76 * q, y, -197 - 0.76 * k - 0.65 * q];
const up = ([x, , z]: Point, y = street(x, z)): Point => [x, y, z];
const mix = (a: Point, b: Point, t: number): Point => [
 a[0] + t * (b[0] - a[0]),
 a[1] + t * (b[1] - a[1]),
 a[2] + t * (b[2] - a[2])
];
const head = up(pit(0, -1.3))[1],
 crown = up(pit(24.8, 1))[1];
const upper = (s: number) => head - (head - landing) * Math.min(1, s / span);
const lower = (s: number) => floor + (landing - floor) * Math.min(1, Math.max(0, (s - 7.5) / (span - 7.5)));

const mouth = [bore(0.75, 1.2), bore(0.75, -1.2)],
 exit = [bore(17.88, -1.2), bore(17.88, 1.2)];
// Street-level edge of the pit: ramp head, hairpin, steps, the corner
// above the mouth and the short return beside the upper ramp.
const hole = [
 pit(0, -2.6),
 pit(21.2, -2.6),
 pit(21.2, -0.3),
 pit(24.8, -0.3),
 pit(24.8, 2.4),
 pit(21.2, 2.4),
 pit(21.2, 2.6),
 pit(6.4, 2.6),
 ...mouth,
 pit(4.1, 0),
 pit(0, 0)
].map(p => up(p));
const top = [flight(0, -0.7, quay), flight(0, 0.7, quay)],
 foot = [flight(5, 0.7, floor), flight(5, -0.7, floor)],
 turn = flight(2.508, 0.7, 15.97);
// Top of the walls from the flight around the court to the kerb of the
// curve, then their foot along the bank, which rises from the south
// side of the court to the pavement (444.7 to 446.3 m on swissALTI3D).
const crest: Point[] = [
 ...top,
 up(turn),
 up(exit[1]),
 up(exit[0]),
 up([-328.2, 0, -205]),
 up([-331.9, 0, -202.85]),
 up([-336.4, 0, -200.6])
];
const base: Point[] = [
 [-338, 16.3, -198],
 [-336.4, 16.3, -200.6],
 [-331.9, floor, -202.85],
 [-331.2, floor, -200.9]
];
const court: Point[] = [...exit, up(turn, floor), ...foot, base[3], base[2], [-328.2, floor, -205]];

// The district sheet paints its kerbs across both openings.
export function prebarreauPathClear(c: CanvasRenderingContext2D) {
 c.globalCompositeOperation = 'destination-out';
 for (const edge of [hole, [...crest.slice(3), [-338, 0, -198], [-338, 0, -194], [-322, 0, -194], [-322, 0, -204.4]]]) {
  c.beginPath();
  for (const [x, , z] of edge) c.lineTo(x, z);
  c.fill();
 }
 c.globalCompositeOperation = 'source-over';
}

// The drawn ground south of the street: the camera stands on the same
// triangles, which the 4 m terrain nodes cannot follow.
const drawn: Point[][] = [];

export function prebarreauPathFloor(x: number, y: number, z: number) {
 if (x < -338 || x > -295 || z < -227 || z > -194) return;
 const t = (z + 220.05) * 0.839 - (x + 315.33) * 0.544,
  o = (x + 315.33) * 0.839 + (z + 220.05) * 0.544;
 if (t >= 0.75 && t <= 17.88 && Math.abs(o) <= 1.2 && y < floor + clear) return floor;
 const s = (x + 320.7) * 0.9925 - (z + 220.7) * 0.1227,
  w = (x + 320.7) * 0.1227 + (z + 220.7) * 0.9925;
 if (s >= 0 && s <= 24.8 && Math.abs(w) <= 2.6) {
  if (s > 21.2) return w >= -0.3 && w <= 2.4 ? landing + ((crown - landing) * (s - 21.2)) / 3.6 : undefined;
  if (s > span) return landing;
  if (w < 0) return upper(s);
  if (s >= 7.5) return lower(s);
  if (s >= 4.1 && t < 0.75) return floor;
  return;
 }
 const k = -(x + 322.9) * 0.65 - (z + 197) * 0.76,
  q = (x + 322.9) * 0.76 - (z + 197) * 0.65;
 if (k >= 0 && k <= 5 && Math.abs(q) <= 0.7) return quay - (k * (quay - floor)) / 5;
 for (const [a, b, c] of drawn) {
  const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]),
   u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d,
   v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
  if (u >= 0 && v >= 0 && u + v <= 1) return c[1] + u * (a[1] - c[1]) + v * (b[1] - c[1]);
 }
}

export function prebarreauPath(ground: Pick<CameraGround, 'height'>, face: Face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const lining: Face = (a, b, c, d, tint) => {
  const i = positions.length / 3;
  positions.push(...a, ...b, ...c, ...d);
  for (let j = 0; j < 4; j++) colors.push(tint.r, tint.g, tint.b);
  indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
 };
 const concrete = new Color(0x80807a),
  paving = new Color(0x9c978d),
  asphalt = new Color(0x5d6062),
  grass = new Color(0x4d6a3c),
  riser = new Color(0x6f6d67),
  metal = new Color(0x777b7c);
 const node = (x: number, z: number): Point => [x, ground.height(x, z), z];
 function cover(edge: Point[], holes: Point[][], tint: (x: number, z: number) => Color) {
  const all = [edge, ...holes].flat(),
   flat = (points: Point[]) => points.map(([x, , z]) => new Vector2(x, z));
  for (const [i, j, k] of ShapeUtils.triangulateShape(flat(edge), holes.map(flat))) {
   const [a, b, c] = [all[i], all[j], all[k]];
   if (a[2] > -212) drawn.push([a, b, c]);
   face(a, b, c, c, tint((a[0] + b[0] + c[0]) / 3, (a[2] + b[2] + c[2]) / 3));
  }
 }
 // Lower edges first; the upper edge follows the street unless given.
 const wall = (a: Point, b: Point, h = up(a)[1], k = up(b)[1]) => face(a, b, up(b, k), up(a, h), concrete);
 const walls = (points: Point[], tops = points.map(p => up(p)[1])) => {
  for (let i = 1; i < points.length; i++) wall(points[i - 1], points[i], tops[i - 1], tops[i]);
 };
 function rail(points: Point[]) {
  for (let i = 1; i < points.length; i++) {
   const a = points[i - 1],
    b = points[i],
    length = Math.hypot(b[0] - a[0], b[2] - a[2]),
    posts = Math.ceil(length / 2.4);
   face(up(a, a[1] + 0.94), up(b, b[1] + 0.94), up(b, b[1] + 1.02), up(a, a[1] + 1.02), metal);
   for (let j = 0; j <= posts; j++) {
    const p = mix(a, b, (j / posts) * (1 - 0.06 / length)),
     q = mix(a, b, (j / posts) * (1 - 0.06 / length) + 0.06 / length);
    face(p, q, up(q, q[1] + 0.94), up(p, p[1] + 0.94), metal);
   }
  }
 }
 function steps(a: Point, b: Point, c: Point, d: Point, low: number, high: number, count: number) {
  for (let i = 0; i < count; i++) {
   const y = low + ((high - low) * (i + 1)) / count,
    p = mix(a, c, i / count),
    q = mix(b, d, i / count);
   face(up(p, y - (high - low) / count), up(q, y - (high - low) / count), up(q, y), up(p, y), riser);
   face(up(p, y), up(q, y), up(mix(b, d, (i + 1) / count), y), up(mix(a, c, (i + 1) / count), y), paving);
  }
 }
 const fan = (points: Point[], tint: Color) => {
  for (let i = 2; i < points.length; i++) face(points[0], points[i - 1], points[i], points[i], tint);
 };

 // The terrain nodes around both patches, clockwise from the north-west.
 const edge = (x: number, z: number, columns: number, rows: number) =>
  Array.from({length: 2 * (columns + rows)}, (_, i) => {
   const j = i % (columns + rows),
    far = i >= columns + rows,
    a = Math.min(j, columns),
    b = Math.max(0, j - columns);
   return node(x + 4 * (far ? columns - a : a), z + 4 * (far ? rows - b : b));
  });
 // Pavement north of the ramps, the kerb of the street south of them.
 cover(edge(-322, -226, 7, 2), [hole], (x, z) => ((x + 320.7) * 0.1227 + (z + 220.7) * 0.9925 < 0 ? paving : asphalt));
 // Street above the court, the planted corner and the head of the flight.
 drawn.length = 0;
 const rim = edge(-338, -210, 4, 4);
 cover([...rim.slice(13), ...rim.slice(0, 9), ...crest], [], (x, z) =>
  x < -324 || z < -204 ? asphalt : z < -197.6 ? grass : paving
 );
 // The planted bank falls from the pavement to the court.
 cover([...base, foot[1], top[0], ...rim.slice(8, 13)], [], () => grass);

 // Northern pit: upper ramp, hairpin landing, lower ramp and its level end.
 face(pit(0, -2.6, head), pit(span, -2.6, landing), pit(span, 0, landing), pit(0, 0, head), paving);
 face(pit(span, -2.6, landing), pit(21.2, -2.6, landing), pit(21.2, 2.6, landing), pit(span, 2.6, landing), paving);
 face(pit(7.5, 0, floor), pit(span, 0, landing), pit(span, 2.6, landing), pit(7.5, 2.6, floor), paving);
 fan([pit(7.5, 0, floor), pit(7.5, 2.6, floor), pit(6.4, 2.6, floor), ...mouth, pit(4.1, 0, floor)], paving);
 steps(pit(21.2, -0.3), pit(21.2, 2.4), pit(24.8, -0.3), pit(24.8, 2.4), landing, crown, 12);
 walls([
  pit(0, -2.6, head),
  pit(span, -2.6, landing),
  pit(21.2, -2.6, landing),
  pit(21.2, -0.3, landing),
  pit(24.8, -0.3, landing)
 ]);
 walls([
  pit(24.8, 2.4, landing),
  pit(21.2, 2.4, landing),
  pit(21.2, 2.6, landing),
  pit(span, 2.6, landing),
  pit(7.5, 2.6, floor),
  pit(6.4, 2.6, floor),
  mouth[0]
 ]);
 wall(up(mouth[0], floor + clear), up(mouth[1], floor + clear));
 wall(mouth[1], pit(4.1, 0, floor));
 wall(pit(4.1, 0, upper(4.1)), pit(0, 0, head));
 // The wall between both ramps carries the middle rail.
 const kerb = (s: number) => pit(s, 0, upper(s) + 0.2);
 face(pit(4.1, 0, floor), pit(7.5, 0, floor), kerb(7.5), kerb(4.1), concrete);
 face(pit(7.5, 0, floor), pit(span, 0, landing), kerb(span), kerb(7.5), concrete);
 rail([kerb(4.1), kerb(span)]);
 rail(hole.slice(0, 4));
 rail(hole.slice(4));

 // Southern court, its walls under the street and the flight to the pavement.
 cover(court, [], () => paving);
 steps(foot[0], foot[1], top[1], top[0], floor, quay, 15);
 // Each wall faces the court.
 walls([exit[1], court[2]]);
 wall(up(exit[0], floor + clear), up(exit[1], floor + clear));
 walls([rim[12], ...base.slice(0, 3), court[7], exit[0]], [rim[12][1]]);
 face(turn, top[1], top[1], up(turn), concrete);
 face(court[2], foot[0], foot[0], turn, concrete);
 rail([...crest.slice(1), rim[13]]);

 // Buried lining, with a second skin beyond the reach of a wide near plane.
 const section = (o: number, y: number, v: number, k: number, tint: number, from = 0.75, to = 17.88) =>
  lining(bore(from, o, y), bore(from, v, k), bore(to, v, k), bore(to, o, y), new Color(tint));
 section(-1.2, floor, 1.2, floor, 0x5c5a55);
 section(-1.2, floor + clear, 1.2, floor + clear, 0x55534e);
 for (const o of [-1.2, 1.2]) {
  section(o, floor, o, floor + 0.2, 0x4f4d49);
  section(o, floor + 0.2, o, floor + clear, 0x7d7b74);
  section(o * 1.75, floor - 0.2, o * 1.75, 18, 0x5f5d58, 1.1, 17.6);
 }
 section(-2.1, 18, 2.1, 18, 0x3a3936, 1.1, 17.6);
 return tunnelMesh('Passage de Prébarreau', positions, colors, indices);
}

export const passage: Passage = {
 floor: [16, prebarreauPathFloor],
 grade: [3, prebarreauPathGrade],
 skip: [2, prebarreauPathSkip],
 cut: [8, 'core', prebarreauPathCut],
 draw: [12, prebarreauPath, 200]
};
