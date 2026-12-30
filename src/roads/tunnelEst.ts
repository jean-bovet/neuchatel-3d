import type {Passage} from './passages';
import type {RoadCut} from './rail';
import * as T from 'three';
import type {Geography} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';
import {a5Floor, a5Lining, a5Path, clearance, ouestJunctions} from './tunnelOuest.ts';

type Road = Geography['roads'][number];
type Path = ReturnType<typeof a5Path>;
type Point = [number, number, number];
type Face = (a: Point, b: Point, c: Point, d: Point, tint: T.Color) => void;

// Snap the two lips to one graded grid edge. SWISSIMAGE gives the plan,
// not the section. Decks interpolate swissALTI3D at x=1882 and 1903/06.
const lip = 1870,
 step = 20 / 7,
 north = -770,
 south = north + 11 * step;
const mouths = [
 {z: -760.2, deck: -0.9, join: [1880, -761.35], ways: [1343526352, 44333237, 36784800]},
 {z: -746.55, deck: -0.6, join: [1880, -747.33], ways: [1343526353, 24468547, 186511351, 186511347]}
];

export function estApproach(r: Road) {
 if (r.id === 36784801) return {...r, points: [...r.points.slice(0, -1), mouths[0].join]};
 if (r.id === 1314249101) return {...r, points: [mouths[1].join, ...r.points.slice(1)]};
 return r;
}

export function estCells(add: (x: number, z: number) => void) {
 for (let x = 1850; x < 1910; x += 20) for (let z = north; z < south; z += 20) add(x, z);
}

export function estCut(x: number, z: number, w = 1, h = 1) {
 return x < lip + step - 0.01 && x + w * step > lip + 0.01 && z < south - 0.01 && z + h * step > north + 0.01;
}

export function gradeEst(p: Float32Array) {
 for (let i = 0; i < p.length; i += 3) {
  const x = p[i],
   z = p[i + 2];
  if (x <= 1850 || x >= 1910 || z < north || z > south + 0.01) continue;
  if (x <= lip) p[i + 1] = Math.max(5.2, p[i + 1]);
  else if (z > north && z < south - 0.01) {
   const {deck} = mouths[z < -753 ? 0 : 1];
   const t = Math.min(1, (1910 - x) / 20);
   p[i + 1] += t * (deck - 0.115 - p[i + 1]);
  }
 }
}

// © OpenStreetMap contributors. Keep each internal way boundary once.
// Approximate the short reverse grade at Champ-Coco and the long 1.5%
// descent in Geotechnik Schweiz 110, fig. 7, between the fixed ends.
export function estPaths(roads: Road[]) {
 return mouths.map(({z, deck, ways}, j) => {
  const seam = ouestJunctions[j + 1].at(-1)!;
  const [x, y, b] = seam();
  const nodes = [[x, b, y]];
  for (const id of ways) {
   const points = roads.find(r => r.id === id)!.points;
   for (const [u, v] of (j ? points : points.slice().reverse()).slice(1)) nodes.push([u, v, 0]);
  }
  nodes[nodes.length - 1] = [lip, z, deck];
  let distance = 0;
  for (let i = 1; i < nodes.length; i++) {
   const [a, c] = nodes[i - 1],
    [u, v] = nodes[i];
   nodes[i][2] = distance += Math.hypot(u - a, v - c);
  }
  for (const p of nodes.slice(1)) p[2] = Math.min(y + 0.012 * p[2], deck + 0.0145 * (distance - p[2]));
  const path = a5Path(nodes);
  path[0] = seam;
  path[path.length - 1] = (u = 0, h = 0) => [lip, deck + h, z + u];
  return path;
 });
}

let paths: Path[] = [];
export function estFloor(x: number, y: number, z: number) {
 if (x < -646 || x > lip + step || z < -1016 || z > -155 || y > 40) return;
 for (const [j, path] of paths.entries()) {
  const m = mouths[j];
  if (x >= lip && Math.abs(z - m.z) < 5 && y >= m.deck - 1 && y < m.deck + clearance) return m.deck;
  const floor = a5Floor(path, x, y, z);
  if (floor !== undefined) return floor;
  // Outside of a bend the perpendicular projections can miss both chords.
  for (let i = 1; i < path.length - 1; i++) {
   const [a, h, b] = path[i]();
   if ((x - a) ** 2 + (z - b) ** 2 < 25 && y >= h - 1 && y < h + clearance) return h;
  }
 }
}

export function tunnelEst(g: Pick<Geography, 'roads'>, ground: Pick<CameraGround, 'height'>, face: Face) {
 const lining = a5Lining('Tunnel Est'),
  stone = new T.Color(0x777974),
  rim = new T.Color(0x838684),
  paint = new T.Color(0xd2d0ba),
  road = new T.Color(0x555659);
 paths = estPaths(g.roads);
 const at = (z: number, y: number, x = lip): Point => [x, y, z];
 const crest = (z: number) => at(z, ground.height(lip, z));
 const toe = (z: number) => at(z, ground.height(lip + step, z), lip + step);
 for (let i = 0; i < 11; i++) {
  const a = north + i * step,
   b = a + step;
  face(at(a, 4.7), at(b, 4.7), crest(b), crest(a), stone);
  face(at(a, toe(a)[1]), toe(a), toe(b), at(b, toe(b)[1]), road);
 }
 for (const z of [north, south]) face(crest(z), toe(z), at(z, -1.3, lip + step), at(z, -1.3), stone);
 const split = -753.5;
 for (const [j, path] of paths.entries()) {
  lining.line(path);
  const {z, deck, join} = mouths[j],
   section = path.at(-1)!;
  const next = g.roads.find(r => r.id === (j ? 1314249101 : 36784801))!.points.at(j ? 1 : -2)!;
  const end = a5Path([
   [...join, deck],
   [...next, deck]
  ])[0];
  face(section(-5), section(5), end(3.5), end(-3.5), road);
  // Carry the edge stripes out to the narrower network ribbons. Return
  // the concrete frame into the bank and leave both sight lines open.
  for (const s of [-1, 1]) {
   const u = 4 * s,
    v = 3.15 * s;
   face(section(u - 0.07, 0.02), section(u + 0.07, 0.02), end(v + 0.07, 0.02), end(v - 0.07, 0.02), paint);
   const side = z + 5 * s;
   const corner = (d: number, h: number) => at(side + d * s, deck + h, lip + 0.48);
   face(section(5 * s), corner(0, 0), corner(0, clearance), section(5 * s, clearance), stone);
   face(corner(0, 0), corner(0.54, 0), corner(0.54, clearance), corner(0, clearance), rim);
   face(
    corner(0.54, 0),
    at(side + 0.54 * s, deck),
    at(side + 0.54 * s, deck + clearance),
    corner(0.54, clearance),
    stone
   );
  }
  const wall = (a: number, b: number, h: number, top: number, color: T.Color) =>
   face(at(a, h), at(b, h), at(b, top), at(a, top), color);
  wall(j ? split : north, z - 5, -1.3, 4.7, stone);
  wall(z + 5, j ? south : split, -1.3, 4.7, stone);
  wall(z - 5, z + 5, deck + clearance, 4.7, stone);
  const lintel = (u: number, h: number, d = 0.48) => at(z + u, deck + clearance + h, lip + d);
  face(lintel(-5.54, 0), lintel(5.54, 0), lintel(5.54, 0.4), lintel(-5.54, 0.4), rim);
  for (const h of [0, 0.4]) face(lintel(-5.54, h), lintel(-5.54, h, 0), lintel(5.54, h, 0), lintel(5.54, h), stone);
  for (const u of [-5.54, 5.54]) face(lintel(u, 0), lintel(u, 0, 0), lintel(u, 0.4, 0), lintel(u, 0.4), stone);
 }
 return lining.mesh();
}

const inPatch = ({open, minZ, minX, width}: RoadCut) =>
 open && minZ >= -790 && minZ <= -730 && minX <= 1910 && minX + width >= 1850;

export const passage: Passage = {
 floor: [2, estFloor],
 approach: [2, estApproach],
 cells: [2, estCells],
 portal: [5, inPatch, estCut],
 bank: [
  4,
  (cut, points) => {
   if (inPatch(cut)) gradeEst(points);
  }
 ],
 draw: [0, (ground, face, g) => tunnelEst(g, ground, face), 420]
};
