import type {Passage} from './passages';
import * as T from 'three';
import type {Geography} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';
import {roadOffsets} from './rail.ts';
import {tunnelMesh} from './tunnelMesh.ts';
import {smoothNormals} from '../rendering/vertexStorage.ts';

type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: T.Color) => void;

// © OpenStreetMap contributors, 40189315–17. SwissALTI3D on the
// approaches, inferred sag below Falaises. Heights relative to 429 m.
const axis = [
 [1925.68, -806.26, 3.61],
 [1930.88, -813.55, 2.89],
 [1935.16, -822.07, 2.29],
 [1938.11, -831.3, 1.74],
 [1940.34, -840.11, 1.29],
 [1944.13, -858.73, 0.45],
 [1949.95, -872.28, -0.09],
 [1956.71, -880.23, -0.43],
 [1967.49, -884.79, -0.74],
 [1977.93, -885.4, -0.92],
 [1988.7, -883.58, -1],
 [1997.78, -878.41, -0.96],
 [2003.57, -872.43, -0.88],
 [2007.34, -864.43, -0.78],
 [2009.31, -855.31, -0.67],
 [2009.85, -844.48, -0.59],
 [2007.94, -832.45, -0.57],
 [2005.83, -826.06, -0.62],
 [2002.59, -820.23, -0.66],
 [1996.71, -813.47, -0.77]
];
const west = 4,
 east = 16,
 last = axis.length - 1;
const offsets = roadOffsets(axis, 1);
// End normals match the untrimmed network ribbons.
offsets[0] = roadOffsets([[1921.14, -801.57], axis[0]], 1)[0];
offsets[last] = roadOffsets([axis[last], [1990.44, -807.98]], 1)[0];
const width = (i: number) => (i === 0 || i === last ? 2.1 : 4);
function point(i: number, u: number, h = 0): Point {
 const [x, z, y] = axis[i],
  [a, b] = offsets[i];
 return [x + a * u, y + h, z + b * u];
}
export function nidApproach(r: Geography['roads'][number]) {
 if (r.id === 40189315) return {...r, points: r.points.slice(0, -4)};
 if (r.id === 40189317) return {...r, points: r.points.slice(3)};
 return r;
}

// The 20 m grid blends the eastern crossing down into the motorway.
// Keep a separate lid under the upper slip road and its camera.
const front = (x: number) => -834 + 0.05 * (x - 2008);
export function nidDeck(x: number, z: number) {
 if (x >= 1997 && x <= 2030 && z >= -850 && z <= front(x)) return 8.06;
}

// Half planes of the actual mitred strips. Use the same edges for
// camera selection and terrain discard, including the flared joins.
const spans = axis.slice(1).map(([x, z, y], i) => {
 const corners = [point(i, -width(i)), point(i, width(i)), point(i + 1, width(i + 1)), point(i + 1, -width(i + 1))];
 const edges = corners.map(([a, , b], j) => {
  const [c, , d] = corners[(j + 1) % 4];
  return [a, b, d - b, a - c];
 });
 const [a, b, h] = axis[i];
 return {edges, a, b, h, dx: x - a, dz: z - b, dy: y - h};
});
export function nidFloor(x: number, y: number, z: number) {
 if (x < 1923 || x > 2015 || z < -890 || z > -803 || y > 8) return;
 for (const {edges, a, b, h, dx, dz, dy} of spans) {
  if (edges.some(([u, v, m, n]) => (x - u) * m + (z - v) * n < -0.001)) continue;
  const level = h + (dy * ((x - a) * dx + (z - b) * dz)) / (dx * dx + dz * dz);
  if (y >= level - 1 && y < level + 4.65) return level;
 }
}
// Stop cutting at the western lip. Under the eastern lid the sampled
// hillside must also clear the first covered segment.
export const nidOpening =
 'if(metres.x>1923.&&metres.x<2015.&&metres.y> -850.&&metres.y< -803.){' +
 spans
  .map(({edges}, i) =>
   i >= west && i < east - 1
    ? ''
    : 'if(' +
      edges.map(([x, z, a, b]) => `dot(metres-vec2(${x},${z}),vec2(${a},${b}))> -0.001`).join('&&') +
      ') discard;'
  )
  .join('') +
 '}';
// The lake plane extends inland, across the below-datum carriageway.
export const nidWater = 'if(p.x>1942.&&p.x<2015.&&p.y> -891.&&p.y< -790.) discard;';

export function nidRamp(ground: Pick<CameraGround, 'height'>, face: Face) {
 const stone = new T.Color(0x777671),
  trim = new T.Color(0xaaa8a1),
  grass = new T.Color(0x51613e);
 const deck = (x: number, z: number, h = 8.06): Point => [x, h, z];
 face(deck(1997, -850), deck(1997, -839), deck(2030, -839), deck(2030, -850), grass);
 face(deck(2008, -839), point(east, 4, 8.63), point(east, -4, 8.63), deck(2008, -839), grass);
 const edge = (x: number, y: number) => deck(x, front(x), y);
 face(edge(1997, 5), edge(2030, 5), edge(2030, 8.06), edge(1997, 8.06), stone);
 face(edge(1997, 8.06), edge(2030, 8.06), edge(2030, 8.48), edge(1997, 8.48), trim);
 for (const s of [-1, 1]) {
  const x = s > 0 ? 1997 : 2030;
  face(deck(x, -850), edge(x, 8.06), edge(x, -2), deck(x, -850, -2), stone);
  const jamb = (y: number) => point(east, 4 * s, y - axis[east][2]);
  face(edge(x, -2), edge(x, 8.06), jamb(8.06), jamb(-2), stone);
  face(edge(x, 8.06), jamb(8.06), deck(2008, -839), deck(x, -839), grass);
 }
 const vertices: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 for (let i = 0; i < last; i++) {
  const inside = i >= west && i < east;
  function at(j: number, u: number, h = 0) {
   const p = point(j, u, h);
   if (!j || j === last) {
    const [x, , z] = point(j, -2.1),
     [a, , b] = point(j, 2.1);
    p[1] =
     (ground.height(x, z) * (2.1 - u)) / 4.2 + (ground.height(a, b) * (2.1 + u)) / 4.2 + 0.115 + (h === 0.14 ? 0 : h);
   }
   return p;
  }
  function strip(u: number, v: number, h: number, k: number, tint: number, light = false) {
   const n = vertices.length / 3,
    c = new T.Color(tint);
   // Keep daylit approaches visible when the distant bore is culled.
   const corner = (j: number, w: number, lift: number) => at(j, (w * width(j)) / 4, lift);
   if (!inside) {
    face(corner(i, u, h), corner(i, v, k), corner(i + 1, v, k), corner(i + 1, u, h), c);
    return;
   }
   for (const j of [i, i + 1]) {
    vertices.push(...corner(j, u, h), ...corner(j, v, k));
    const f = light ? 1.6 : 0.2 + 0.5 * Math.exp(-Math.min(j - west, east - j));
    for (let l = 0; l < 2; l++) colors.push(c.r * f, c.g * f, c.b * f);
   }
   indices.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
  }
  for (const s of [-1, 1]) {
   const u = 4 * s,
    v = 3 * s;
   strip(Math.min(0, v), Math.max(0, v), 0, 0, 0x636568);
   if (s < 0) strip(u, v, 0.14, 0, 0x97948d);
   else strip(v, u, 0, 0.14, 0x97948d);
   strip(2.1 * s - 0.07, 2.1 * s + 0.07, 0.02, 0.02, 0xf2efdb);
   if (inside) strip(u, u, s > 0 ? 0.14 : 4.8, s > 0 ? 4.8 : 0.14, 0xc4c0b8);
   else {
    const wall = (j: number, top: boolean) => {
     const p = at(j, s * width(j));
     p[1] = top
      ? Math.max(p[1] + 0.6, ground.height(p[0], p[2]) + 0.28, j === east ? 8.06 : 0)
      : Math.min(p[1], ground.height(p[0], p[2])) - 0.2;
     return p;
    };
    face(wall(i, false), wall(i + 1, false), wall(i + 1, true), wall(i, true), stone);
   }
  }
  if (inside) {
   strip(4, 0, 4.8, 4.8, 0x484844);
   strip(0, -4, 4.8, 4.8, 0x484844);
   strip(2.8, 2.65, 4.76, 4.76, 0xffecc0, true);
  }
 }
 // Approximate concrete returns. The west rim curls into the cutting,
 // the east lintel sits flush beneath the crossing deck.
 for (const j of [west, east]) {
  const rim = (u: number, h: number) => {
   const p = point(j, u, h);
   if (j === west) p[2] += 0.1 * u * u;
   else p[2] += 0.16;
   return p;
  };
  for (let u = -4; u < 4; u++) {
   const v = u + 1;
   face(point(j, u, 4.8), point(j, v, 4.8), rim(v, 4.8), rim(u, 4.8), stone);
   face(rim(u, 4.8), rim(v, 4.8), rim(v, 5.3), rim(u, 5.3), trim);
   face(rim(u, 5.3), rim(v, 5.3), point(j, v, 8.2 - axis[j][2]), point(j, u, 8.2 - axis[j][2]), stone);
  }
 }
 const mesh = tunnelMesh('Nid-du-Crô', vertices, colors, indices);
 smoothNormals(mesh.geometry);
 return mesh;
}

export const passage: Passage = {
 floor: [35, nidFloor],
 deck: [2, nidDeck],
 opening: [9, nidOpening],
 approach: [10, nidApproach],
 draw: [28, nidRamp, 400]
};
