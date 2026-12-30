import type {Passage} from './passages';
import {Color, MeshNormalMaterial, NoBlending, type Object3D} from 'three';
import type {TerrainGrid} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';
import {tunnelMesh} from './tunnelMesh.ts';

type Point = [number, number, number];
type Plan = number[];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: Color) => void;

// © OpenStreetMap contributors, 27350418 with its stairs 85876746 and the
// station ways 823217738 to 823217742. Plans are [u, v] in metres from the
// node below the south stair: u along the avenue to the east-north-east,
// v across it to the lake. Levels and sections are approximate, see
// docs/places/universityPass.md.
export const universityPath = (id?: number) => id === 865754566 || id === 85876747 || id === 823217741;
const ox = 719.94,
 oz = -365.41,
 ax = 0.838,
 az = -0.546;
const at = (u: number, y: number, v: number): Point => [ox + u * ax - v * az, y, oz + u * az + v * ax];
const plan = (x: number, z: number): Plan => [(x - ox) * ax + (z - oz) * az, (z - oz) * ax - (x - ox) * az];
const floor = 1.55,
 clear = 2.6,
 mouth = 17.11,
 crest = 62.7,
 grade = 0.0614;
// The mapped axis drifts by up to 1.5 m between its four nodes.
const mid = (v: number) => (v > 0 ? -0.0877 * v : v > -27.11 ? 0.0055 * v : -0.15 + 0.0196 * (v + 27.11));
// Open cuts [u, u, v, v, surface, fall]: the Rue Coulon ramp and both stairs.
const cuts = [
 [-3.8, 0.8, mouth - 0.3, crest, 4.67, -0.007],
 [2.51, 10.31, -3.13, 0.7, 5.05, 0],
 [0.23, 6.98, -34.24, -30.44, 5.2, 0]
];
// Stairs [foot, head, v, v, surface, risers, level run at the head].
const wells = [
 [2.76, 10.31, -2.88, 0.45, 5.05, 21, 0.01],
 [6.73, 0.23, -33.99, -30.69, 5.2, 22, 0.2]
];
const tread = 0.29;
const hall = [686.9, 692.3, -428.7, -411.5];
const lobby = [[mid(-51.55) - 2, -51.55], [mid(-51.55) + 2, -51.55], plan(hall[1], hall[3]), plan(hall[0], hall[3])];

// The 4 m survey grid smears each narrow cut across the paving beside it.
export function gradeUniversity(t: TerrainGrid) {
 for (let z = -410; z <= -298; z += 4)
  for (let x = 698; x <= 766; x += 4) {
   const [u, v] = plan(x, z),
    j = ((z - t.minZ) / 4) * t.columns + (x - t.minX) / 4;
   for (const [a, b, c, d, level, fall] of cuts) {
    const h = 429 + level + fall * Math.max(0, v - mouth);
    if (u > a - 5.7 && u < b + 5.7 && v > c - 5.7 && v < d + 5.7 && t.heights[j] < h - 0.2) t.heights[j] = h;
   }
  }
}

export const universityOpening =
 `{vec2 q=metres-vec2(${ox},${oz});q=vec2(dot(q,vec2(${ax},${az})),dot(q,vec2(${-az},${ax})));if(` +
 cuts.map(([a, b, c, d]) => `(q.x>${a}&&q.x<${b}&&q.y>${c.toFixed(2)}&&q.y<${d.toFixed(2)})`).join('||') +
 ')discard;}';

export function universityOpen(x: number, z: number, pad = 0) {
 const [u, v] = plan(x, z);
 return cuts.some(([a, b, c, d]) => u > a - pad && u < b + pad && v > c - pad && v < d + pad);
}

// The Premier-Mars paving sheet is painted across all three cuts.
export function universityHoles(c: CanvasRenderingContext2D) {
 c.save();
 c.transform(ax, az, -az, ax, ox, oz);
 for (const [a, b, d, e] of cuts) c.clearRect(a, d, b - a, e - d);
 c.restore();
}

// The contact shading pass ignores the painted holes: without this the sheet
// stays a lid over the cuts there, and its edge shades a band across them.
export function universitySheet<T extends Object3D>(sheet: T) {
 const contact = new MeshNormalMaterial({blending: NoBlending});
 contact.allowOverride = false;
 contact.onBeforeCompile = s => {
  s.vertexShader =
   'varying vec2 metres;\n' +
   s.vertexShader.replace(
    '#include <begin_vertex>',
    '#include <begin_vertex>\nmetres=(modelMatrix*vec4(position,1.)).xz;'
   );
  s.fragmentShader =
   'varying vec2 metres;\n' +
   s.fragmentShader.replace(
    '#include <clipping_planes_fragment>',
    universityOpening + '\n#include <clipping_planes_fragment>'
   );
 };
 sheet.userData.contactNormals = contact;
 return sheet;
}

export function universityFloor(x: number, y: number, z: number) {
 if (x < 684 || x > 757 || z < -431 || z > -308) return;
 const [u, v] = plan(x, z);
 if (y < floor + clear + 0.3) {
  if (v <= mouth && v >= -51.55 && Math.abs(u - mid(v)) <= 2.001) return floor;
  if (u > 0 && u <= 2.76 && v <= 0.45 && v >= -2.88) return floor;
  if (u > 0 && u <= 10.7 && v <= -25.74 && v >= (u < 6.73 ? -28.84 : -33.99)) return floor;
  if (x >= hall[0] && x <= hall[1] && z >= hall[2] && z <= hall[3]) return floor;
  if (lobby.every(([a, b], i) => (lobby[(i + 1) % 4][0] - a) * (v - b) <= (lobby[(i + 1) % 4][1] - b) * (u - a)))
   return floor;
 }
 if (v > mouth && v <= crest && Math.abs(u + 1.5) <= 2) return floor + grade * (v - mouth);
 for (const [foot, head, a, b, top, risers, run] of wells)
  if (v >= a && v <= b && (u - foot) * (head - u) >= 0)
   return top - (top - floor) * Math.min(1, Math.max(0, (Math.abs(head - u) - run) / (tread * (risers - 1))));
}

export function universityPass(ground: Pick<CameraGround, 'height'>, face: Face) {
 const positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const line: Face = (a, b, c, d, tint) => {
  // Turn every face to the walking space. The contact shading pass draws
  // front faces only, and would shade a wall with the room behind it.
  const n = [1, 2, 0].map(
    (j, i) => (b[j] - a[j]) * (d[(i + 2) % 3] - a[(i + 2) % 3]) - (b[(i + 2) % 3] - a[(i + 2) % 3]) * (d[j] - a[j])
   ),
   size = 2 * Math.hypot(...n);
  const walkable = (s: number) =>
   universityFloor(
    (a[0] + c[0]) / 2 + (s * n[0]) / size,
    Math.abs(n[1]) > size / 4 ? (a[1] + c[1]) / 2 + (s * n[1]) / size : floor + 1,
    (a[2] + c[2]) / 2 + (s * n[2]) / size
   ) !== undefined;
  if (!walkable(1) && walkable(-1)) [b, d] = [d, b];
  const j = positions.length / 3;
  positions.push(...a, ...b, ...c, ...d);
  for (let n = 0; n < 4; n++) colors.push(tint.r, tint.g, tint.b);
  indices.push(j, j + 1, j + 2, j, j + 2, j + 3);
 };
 const flat = (f: Face, p: Plan[], y: number, tint: number, k = y) =>
  f(
   at(p[0][0], y, p[0][1]),
   at(p[1][0], y, p[1][1]),
   at(p[2][0], k, p[2][1]),
   at(p[3][0], k, p[3][1]),
   new Color(tint)
  );
 // An upright face from y to k at a, and from m to n at b.
 const up = (f: Face, a: Plan, b: Plan, y: number, k: number, tint: number, m = y, n = k) =>
  f(at(a[0], y, a[1]), at(b[0], m, b[1]), at(b[0], n, b[1]), at(a[0], k, a[1]), new Color(tint));
 // White tiles with the grey and yellow bands of the photographs.
 const tiled = (a: Plan, b: Plan, h = clear) => {
  for (const [y, k, tint] of [
   [0, 0.9, 0xb9b7ad],
   [0.9, 1.15, 0x676764],
   [1.15, 1.4, 0xd0a11c],
   [1.4, h, 0xc6c4ba]
  ])
   up(line, a, b, floor + y, floor + k, tint);
 };
 const room = (p: Plan[], h = clear, soffit = 0x57554f) => {
  flat(line, p, floor, 0x8b887d);
  flat(line, p, floor + h, soffit);
 };
 const edge = (v: number, side: number): Plan => [mid(v) + 2 * side, v];
 const stops = [mouth, 0.45, -2.88, -25.74, -28.84, -51.55];
 stops.forEach((v, i) => {
  if (!i) return;
  const w = stops[i - 1];
  room([edge(w, -1), edge(w, 1), edge(v, 1), edge(v, -1)]);
  tiled(edge(w, -1), edge(v, -1));
  if (i % 2) tiled(edge(w, 1), edge(v, 1));
  // Interpreted ceiling lights, about 6 m apart.
  const count = Math.ceil((w - v) / 6);
  for (let n = 0; n < count; n++) {
   const s = w + ((n + 0.5) * (v - w)) / count,
    c = mid(s);
   flat(
    line,
    [
     [c - 0.5, s - 0.12],
     [c + 0.5, s - 0.12],
     [c + 0.5, s + 0.12],
     [c - 0.5, s + 0.12]
    ],
    floor + clear - 0.03,
    0xfff0c8
   );
  }
 });
 // The south stair opens straight into the east wall.
 room([edge(0.45, 1), [2.76, 0.45], [2.76, -2.88], edge(-2.88, 1)]);
 tiled(edge(0.45, 1), [2.76, 0.45]);
 tiled(edge(-2.88, 1), [2.76, -2.88]);
 // The north stair turns back under the pavement, as mapped.
 room([edge(-25.74, 1), [6.73, -25.74], [6.73, -28.84], edge(-28.84, 1)]);
 room([
  [6.73, -25.74],
  [10.7, -25.74],
  [10.7, -33.99],
  [6.73, -33.99]
 ]);
 const turn = [edge(-28.84, 1), [6.73, -28.84], [6.73, -30.69]];
 const outer = [edge(-25.74, 1), [10.7, -25.74], [10.7, -33.99], [6.73, -33.99]];
 for (const run of [turn, outer]) for (let i = 1; i < run.length; i++) tiled(run[i - 1], run[i]);
 // Interpreted station hall below the glazed roof, with one row of doors.
 const [west, east, north, south] = hall;
 const corners = [plan(west, south), plan(east, south), plan(east, north), plan(west, north)];
 room(lobby);
 tiled(lobby[0], lobby[3]);
 tiled(lobby[1], lobby[2]);
 room(corners, 3.2, 0xd3dee0);
 up(line, corners[1], corners[0], floor + clear, floor + 3.2, 0xc6c4ba);
 for (let i = 1; i < 4; i++) tiled(corners[i], corners[(i + 1) % 4], 3.2);
 for (let i = 0; i < 4; i++) {
  const z = south - 2 - 4 * i;
  up(line, plan(east - 0.02, z), plan(east - 0.02, z - 2.6), floor, floor + 2.3, 0xb3272c);
  up(line, plan(east - 0.04, z - 0.2), plan(east - 0.04, z - 2.4), floor + 0.1, floor + 2.15, 0x3d4447);
 }

 const concrete = 0xc9c6bd,
  cap = 0xd6d3ca,
  steel = 0x8d9296;
 // Fun'ambule, OSM 1204640516, squared to the avenue. Estimated heights and doors.
 const base = ground.height(700, -399),
  plum = 0x825961,
  dark = 0x343338;
 const slab = (a: number, b: number, c: number, d: number, y: number, h: number, tint: number) => {
  const p = [
   [a, c],
   [a, d],
   [b, d],
   [b, c]
  ];
  for (let i = 0; i < 4; i++) up(face, p[i], p[(i + 1) % 4], base + y, base + h, tint);
  flat(face, p, base + h, tint);
  if (tint === dark) flat(face, p.reverse(), base + y, tint);
 };
 // Stop the main block short of the entrance to leave a recessed lift door.
 slab(2.25, 7.28, -40.21, -38, -0.65, 3.65, plum);
 slab(2.62, 4.87, -38, -37.46, -0.65, 3.4, plum);
 slab(1.85, 2.25, -40.21, -40.01, -0.2, 2.28, plum);
 slab(1.85, 2.25, -38.2, -38, -0.2, 2.28, plum);
 slab(1.85, 2.25, -40.21, -38, 2.4, 3.65, plum);
 slab(1.28, 2.25, -40.21, -38, 2.28, 2.4, dark);
 up(face, [2.24, -40.01], [2.24, -38.2], base - 0.2, base + 2.28, dark);
 // Keep the metal below the shared shader's threshold for stone joints.
 for (const v of [-39.84, -39.08]) up(face, [2.21, v], [2.21, v + 0.72], base - 0.2, base + 2.14, 0x82898d);
 up(face, [6.75, -40.24], [5.75, -40.24], base - 0.2, base + 2.15, dark);
 // Interpreted railing: posts about 1.6 m apart under two rails.
 function rail(a: Plan, b: Plan, y: number, k = y) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]),
   count = Math.ceil(length / 1.6);
  const point = (s: number): Plan => [a[0] + (s * (b[0] - a[0])) / length, a[1] + (s * (b[1] - a[1])) / length];
  for (const h of [0.15, 1]) up(face, a, b, y + h - 0.05, y + h, steel, k + h - 0.05, k + h);
  for (let i = 0; i <= count; i++) {
   const s = (i * (length - 0.06)) / count,
    h = y + ((k - y) * s) / length;
   up(face, point(s), point(s + 0.06), h, h + 1, steel);
  }
 }
 // A wall around an open cut: inner face, coping, back and railing.
 function parapet(a: Plan, b: Plan, out: Plan, base: number[], top: number[], tint = concrete) {
  const c: Plan = [a[0] + out[0], a[1] + out[1]],
   d: Plan = [b[0] + out[0], b[1] + out[1]];
  up(face, a, b, base[0], top[0], tint, base[1], top[1]);
  face(at(a[0], top[0], a[1]), at(b[0], top[1], b[1]), at(d[0], top[1], d[1]), at(c[0], top[0], c[1]), new Color(cap));
  up(face, c, d, top[0] - 0.6, top[0], concrete, top[1] - 0.6, top[1]);
  rail([a[0] + out[0] / 2, a[1] + out[1] / 2], [b[0] + out[0] / 2, b[1] + out[1] / 2], top[0], top[1]);
 }
 // Rue Coulon ramp, 6% from the survey, between walls at street level.
 const rim = (v: number) => cuts[0][4] + cuts[0][5] * (v - mouth) + 0.45,
  high = floor + grade * (crest - mouth);
 const lane = (v: number, lift = 0.08): Point[] =>
  [-3.5, 0.5].map(u => {
   const p = at(u, 0, v);
   p[1] = ground.height(p[0], p[2]) + lift;
   return p;
  });
 const [e, f] = lane(crest + 1.4);
 face(at(-3.5, floor, mouth), at(0.5, floor, mouth), at(0.5, high, crest), at(-3.5, high, crest), new Color(0x7b7a76));
 face(at(-3.5, high, crest), at(0.5, high, crest), f, e, new Color(0x7b7a76));
 for (const side of [-1, 1])
  parapet([-1.5 + 2 * side, mouth], [-1.5 + 2 * side, crest], [0.3 * side, 0], [floor, high], [rim(mouth), rim(crest)]);
 parapet([-3.8, mouth], [0.8, mouth], [0, -0.3], [floor + clear, floor + clear], [rim(mouth), rim(mouth)]);
 up(face, [-3.5, mouth + 0.02], [0.5, mouth + 0.02], floor + clear, floor + clear + 0.32, 0x2c2c2e);

 for (const [foot, head, a, b, top, risers, run] of wells) {
  const way = Math.sign(head - foot),
   rise = (top - floor) / risers,
   start = head - way * (run + tread * (risers - 1)),
   crown = top + 0.45;
  flat(
   face,
   [
    [foot, a],
    [foot, b],
    [start, b],
    [start, a]
   ],
   floor,
   0xa9a69d
  );
  for (let i = 0; i < risers; i++) {
   const u = start + way * tread * i,
    next = i + 1 < risers ? u + way * tread : head,
    y = floor + rise * i;
   up(face, [u, a], [u, b], y, y + rise, 0x8f8c84);
   flat(
    face,
    [
     [u, a],
     [u, b],
     [next, b],
     [next, a]
    ],
    y + rise,
    0xb4b1a8
   );
  }
  for (const [v, out] of [
   [a, -0.25],
   [b, 0.25]
  ]) {
   // The wall follows the flight so that nothing hangs below the steps.
   up(face, [foot, v], [start, v], floor, crown, 0xdedcd3);
   parapet([start, v], [head, v], [0, out], [floor, top], [crown, crown], 0xdedcd3);
   flat(
    face,
    [
     [foot - way * 0.25, v],
     [start, v],
     [start, v + out],
     [foot - way * 0.25, v + out]
    ],
    crown,
    cap
   );
   rail([foot - way * 0.12, v + out / 2], [start, v + out / 2], crown);
  }
  parapet(
   [foot, a - 0.25],
   [foot, b + 0.25],
   [-way * 0.25, 0],
   [floor + clear, floor + clear],
   [crown, crown],
   0xdedcd3
  );
  up(face, [foot + way * 0.02, a], [foot + way * 0.02, b], floor + clear, floor + clear + 0.22, 0xd9a91e);
 }
 const mesh = tunnelMesh('Université', positions, colors, indices);
 mesh.geometry.computeVertexNormals();
 return mesh;
}

export const passage: Passage = {
 floor: [17, universityFloor],
 opening: [23, universityOpening],
 grade: [4, gradeUniversity],
 skip: [3, universityPath],
 draw: [13, universityPass, 200]
};
