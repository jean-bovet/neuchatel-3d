import {ox, oz, datum, terraceHeight, setTerraceSurfaces} from './terraceHeight';
export {terraceHeight} from './terraceHeight';
import * as T from 'three';
import {sampleGrid, type TerrainGrid} from '../data/geography';
import type {District} from './district';
import {berryShrub, randomSequence} from './planting';
import {groundCover} from './green';
import {hochbergRubble, terraceWallLimestone} from '../rendering/hochbergFinishes';
import {beddingFlower} from './plantDetails';
import {seasonAppearance} from './season';
import {patina} from '../rendering/patina';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

type MeshSource = {p: number[]; i: number[]};
type TerraceSource = {groups: Record<string, MeshSource>; surfaces: number[][][]; sidewalkEdge?: number[][]};
// Actual selected mesh vertices/indices from the supplied Blender milestone,
// including the original MERGE cafe lawn, M9 and M18 platforms, M7 wall,
// steps, curbs and fountain. No textures or source-project metadata copied.
let source: TerraceSource | undefined;
export async function loadHochbergTerraces() {
 // Decoration only: without it the hill keeps its measured ground.
 try {
  const response = await fetch(new URL('./hochberg-terraces.mesh.json', import.meta.url));
  if (!response.ok) throw Error('HTTP ' + response.status);
  const loaded = (await response.json()) as TerraceSource;
  fitTourelleStairs(loaded);
  addCafeBeds(loaded.groups);
  arrangeCafeFurniture(loaded.groups.furniture);
  setTerraceSurfaces(loaded.surfaces);
  source = loaded;
  prepareSurfaces();
 } catch (error) {
  console.warn('Hochberg terraces unavailable', error);
 }
}
const world = (x: number, y: number, z: number) => [x + ox, z + datum, oz - y] as const;
// The plaza axes follow the façade. Coordinates are local to the terrace model.
const cafeAngle = Math.PI / 18;
const cafeX = Math.cos(cafeAngle),
 cafeY = Math.sin(cafeAngle);
const cafePoint = (u: number, v: number) => [50.05 + u * cafeX - v * cafeY, -11.75 + u * cafeY + v * cafeX];
const tables = [
 {original: [44.87, -9.23], centre: cafePoint(-3.25, 2.83)},
 {original: [49.17, -14.98], centre: cafePoint(-3.25, -2.03)},
 {original: [52.38, -12.71], centre: cafePoint(3.32, -2.03)},
 {original: [53.06, -9.3], centre: cafePoint(3.32, 2.83)}
];
const cafeBeds: {outline: number[]; flowers?: boolean; border?: boolean; shrubs: number[][]}[] = [
 {outline: [...cafePoint(0.03, 0.4), 1.82, 0.88, cafeAngle], flowers: true, shrubs: []},
 {outline: [...cafePoint(-0.74, 5.3), 6.45, 0.43, cafeAngle], flowers: true, border: true, shrubs: []},
 ...[
  [-5.93, 3.58, 1.19],
  [-3.65, -4.54, 1.24],
  [5.6, 2.02, 1.13],
  [5.68, -2.11, 1.31]
 ].map(([u, v, radius]) => ({
  outline: [...cafePoint(u, v), radius * 0.67, radius * 0.53, cafeAngle],
  shrubs: [[...cafePoint(u, v), radius]]
 }))
];

function arrangeCafeFurniture({p}: MeshSource) {
 for (let i = 0; i < p.length; i += 3) {
  const dist = ({original: [x, y]}: (typeof tables)[number]) => (p[i] - x) ** 2 + (p[i + 1] - y) ** 2;
  const {original, centre} = tables.reduce((nearest, table) => (dist(table) < dist(nearest) ? table : nearest));
  p[i] += centre[0] - original[0];
  p[i + 1] += centre[1] - original[1];
 }
}

function addCafeBeds(groups: Record<string, MeshSource>) {
 const mulch: MeshSource = {p: [], i: []};
 groups.mulch = mulch;
 const {stone} = groups;
 for (const {
  outline: [x, z, rx, rz, angle],
  flowers,
  border: longBorder
 } of cafeBeds) {
  const soil = flowers ? groups.soil : mulch;
  const count = Math.max(16, Math.ceil(rx * 12));
  const point = (i: number, border = 0, height = 4.532) => {
   const phase = (i * Math.PI * 2) / count;
   const shape = (v: number) => (longBorder ? Math.sign(v) * Math.pow(Math.abs(v), 0.28) : v);
   const dx = (rx + border) * shape(Math.cos(phase)),
    dz = (rz + border) * shape(Math.sin(phase));
   return [x + dx * Math.cos(angle) - dz * Math.sin(angle), z + dx * Math.sin(angle) + dz * Math.cos(angle), height];
  };
  const first = soil.p.length / 3;
  soil.p.push(x, z, 4.532);
  for (let i = 0; i < count; i++) {
   soil.p.push(...point(i));
   soil.i.push(first, first + i + 1, first + ((i + 1) % count) + 1);
   if (!flowers) continue;
   const k = stone.p.length / 3;
   stone.p.push(
    ...point(i, 0, 4.553),
    ...point(i, 0.056, 4.553),
    ...point(i + 1, 0.056, 4.553),
    ...point(i + 1, 0, 4.553),
    ...point(i, 0.056, 4.509),
    ...point(i + 1, 0.056, 4.509)
   );
   stone.i.push(k, k + 1, k + 2, k, k + 2, k + 3, k + 1, k + 4, k + 5, k + 1, k + 5, k + 2);
  }
 }
}
// M18 steps descend toward the castle wall along the existing stairwell.
// Reuse their 31 cm going and width, with an even rise from the lower landing.
function fitTourelleStairs({groups, surfaces}: TerraceSource) {
 const mesh: MeshSource = {p: [], i: []};
 groups.stair = mesh;
 const skin = (a: number[], b: number[], c: number[], d: number[], top = false) => {
  const i = mesh.p.length / 3;
  mesh.p.push(...a, ...b, ...c, ...d);
  mesh.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  if (top) surfaces.push([a, b, c], [a, c, d]);
 };
 const point = (u: number, v: number, h: number) => [
  86.807 + u * 0.8832 + v * 0.469,
  0.066 + u * 0.469 - v * 0.8832,
  h
 ];
 const foot = -3.6;
 const top = -1.64;
 const count = 9;
 const going = 0.31;
 const halfWidth = 0.735;
 for (let i = 0; i < count; i++) {
  const front = i * going;
  // The upper tread meets the irregular outline of the imported gravel lip.
  const back = (i + 1) * going + (i === count - 1 ? 0.055 : 0);
  const base = T.MathUtils.lerp(foot, top, i / count);
  const height = T.MathUtils.lerp(foot, top, (i + 1) / count);
  const a = point(-halfWidth, front, height),
   b = point(halfWidth, front, height),
   c = point(halfWidth, back, height),
   d = point(-halfWidth, back, height);
  skin(a, d, c, b, true);
  skin(a, b, point(halfWidth, front, base), point(-halfWidth, front, base));
  skin(a, point(-halfWidth, front, base), point(-halfWidth, back, base), d);
  skin(b, c, point(halfWidth, back, base), point(halfWidth, front, base));
 }
}
// Limit replacement to the original source outlines, not the nearby street.
export function onHochberg(x: number, z: number) {
 return terraceHeight(x, z) !== undefined;
}
// The source footprints also constrain the fine underlying terrain. Within
// 36 cm of a terrace edge use the LOWEST neighboring level, so the relief
// cannot cut diagonally through retaining walls or the sides of stair treads.
// Beyond that shoulder blend smoothly back to the measured ground.
type Surface = {p: number[][]; xmin: number; xmax: number; ymin: number; ymax: number};
let surfaceIndex: Surface[] = [];
function prepareSurfaces() {
 surfaceIndex = (source?.surfaces ?? []).map(p => ({
  p,
  xmin: Math.min(...p.map(q => q[0])),
  xmax: Math.max(...p.map(q => q[0])),
  ymin: Math.min(...p.map(q => q[1])),
  ymax: Math.max(...p.map(q => q[1]))
 }));
}
export function terraceSubgrade(x: number, z: number, measured: number) {
 const u = x - ox,
  v = oz - z;
 let nearest = Infinity,
  close = Infinity,
  level = 0;
 for (const {p, xmin, xmax, ymin, ymax} of surfaceIndex) {
  if (u < xmin - 0.85 || u > xmax + 0.85 || v < ymin - 0.85 || v > ymax + 0.85) continue;
  const [a, b, c] = p;
  const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
  if (Math.abs(det) < 1e-8) continue;
  const s = ((b[1] - c[1]) * (u - c[0]) + (c[0] - b[0]) * (v - c[1])) / det;
  const t = ((c[1] - a[1]) * (u - c[0]) + (a[0] - c[0]) * (v - c[1])) / det;
  let distance = 0,
   h = datum + s * a[2] + t * b[2] + (1 - s - t) * c[2];
  if (s < 0 || t < 0 || s + t > 1) {
   distance = Infinity;
   for (let i = 0; i < 3; i++) {
    const A = p[i],
     B = p[(i + 1) % 3],
     dx = B[0] - A[0],
     dy = B[1] - A[1];
    const f = T.MathUtils.clamp(((u - A[0]) * dx + (v - A[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    const d = Math.hypot(u - A[0] - dx * f, v - A[1] - dy * f);
    if (d < distance) {
     distance = d;
     h = datum + T.MathUtils.lerp(A[2], B[2], f);
    }
   }
  }
  if (distance < 0.36) close = Math.min(close, h);
  if (distance < nearest) {
   nearest = distance;
   level = h;
  }
 }
 if (close < Infinity) return Math.min(measured, close - 0.15);
 if (nearest > 0.85) return measured;
 const adjusted = Math.min(measured, level - 0.15);
 return T.MathUtils.lerp(adjusted, measured, T.MathUtils.smoothstep(nearest, 0.36, 0.85));
}
// A continuous dressed stone edge joins the imported low sidewalk to the
// higher surveyed street. At the gate the top descends to form the entrance.
function joinSidewalk(t: TerrainGrid) {
 if (!source?.sidewalkEdge) return;
 const mesh: MeshSource = {p: [], i: []};
 const edge = source.sidewalkEdge;
 const cross = edge.map(([x, y, z]) => {
  const u = x - 0.85 * 0.883,
   v = y - 0.85 * 0.469;
  const [wx, , wz] = world(u, v, 0);
  const road = Math.max(z, sampleGrid(t, wx, wz) - datum);
  const gate = T.MathUtils.smoothstep(Math.hypot(x - 43.75, y + 13.99), 0.72, 1.6);
  return [
   [x, y, z - 0.035],
   [x, y, T.MathUtils.lerp(z + 0.012, road, gate)],
   [u, v, road - 0.01]
  ];
 });
 const quad = (a: number[], b: number[], c: number[], d: number[], top = false) => {
  const n = mesh.p.length / 3;
  mesh.p.push(...a, ...b, ...c, ...d);
  mesh.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
  if (top) source!.surfaces.push([a, b, c], [a, c, d]);
 };
 for (let i = 0; i < cross.length - 1; i++) {
  const [a, b, c] = cross[i],
   [d, e, f] = cross[i + 1];
  quad(a, d, e, b);
  quad(b, e, f, c, true);
 }
 source.groups.streetJoin = mesh;
 prepareSurfaces();
}
export function gradeHochberg(t: TerrainGrid, district: District) {
 joinSidewalk(t);
 for (let j = 0; j < t.rows; j++)
  for (let i = 0; i < t.columns; i++) {
   const x = t.minX + (i * t.width) / (t.columns - 1),
    z = t.minZ + (j * t.depth) / (t.rows - 1),
    h = terraceHeight(x, z);
   if (h !== undefined) t.heights[j * t.columns + i] = 429 + h - 0.12;
  }
 // Clear all inherited planting within the imported garden (including plants
 // left under walls or on stair openings), then replant inside the perimeter.
 const oldGarden = (x: number, z: number) =>
  x > -134 &&
  x < -80 &&
  z > -184 &&
  z < -158 &&
  (onHochberg(x, z) ||
   onHochberg(x + 1.0, z) ||
   onHochberg(x - 1.0, z) ||
   onHochberg(x, z + 1.0) ||
   onHochberg(x, z - 1.0));
 district.shrubs = district.shrubs.filter(([x, z]) => !oldGarden(x, z));
 district.trees = district.trees.filter(([x, z]) => !oldGarden(x, z));
 // Line the trunks up along the open gravel side of the planter row.
 const trees = [
  [60, 1.55],
  [69.1, 1.5],
  [76.78, 1.6],
  [84, 1.4]
 ];
 for (const [u, r] of trees) {
  const v = -19.85 + (u - 60) * 0.56;
  const [x, , z] = world(u, v, 0);
  const h = terraceHeight(x, z);
  if (
   h !== undefined &&
   [
    [-0.65, 0],
    [0.65, 0],
    [0, -0.65],
    [0, 0.65]
   ].every(([a, b]) => Math.abs((terraceHeight(x + a, z + b) ?? 0) - h) < 0.6)
  )
   district.trees.push([x, z, r]);
 }
 for (const {shrubs} of cafeBeds)
  for (const [u, v, radius] of shrubs) {
   const [x, , z] = world(u, v, 0);
   district.shrubs.push([x, z, radius, berryShrub]);
  }
 // Keep the evergreen runs in the wide imported beds. The low crowns
 // overlap between the trees, leaving the gravel circulation open.
 for (const [start, end, radius] of [
  [[67.95, -12.5], [71.22, -10.76], 0.46],
  [[74.75, -8.83], [76.45, -7.93], 0.43],
  [[81.4, -4.47], [83.18, -3.52], 0.46],
  [[78.5, -3.18], [82.68, -0.95], 0.29]
 ] as const) {
  const count = Math.ceil(Math.hypot(end[0] - start[0], end[1] - start[1]) / (radius * 1.62));
  for (let i = 0; i <= count; i++) {
   const [x, , z] = world(
    T.MathUtils.lerp(start[0], end[0], i / count),
    T.MathUtils.lerp(start[1], end[1], i / count),
    0
   );
   district.shrubs.push([x, z, radius, 1]);
  }
 }
}
export function terraceFlowers(group: T.Object3D) {
 if (!source) return;
 const soil = source.groups.soil;
 const vertices = Array.from({length: soil.p.length / 3}, (_, i) => new T.Vector3().fromArray(soil.p, i * 3));
 const tops: T.Triangle[] = [];
 const edges = new Map<string, [T.Vector3, T.Vector3]>();
 for (let i = 0; i < soil.i.length; i += 3) {
  const ids = soil.i.slice(i, i + 3);
  const [a, b, c] = ids.map(id => vertices[id]);
  const normal = b.clone().sub(a).cross(c.clone().sub(a));
  if (normal.z < 0.025 || normal.z < 3 * Math.hypot(normal.x, normal.y)) continue;
  tops.push(new T.Triangle(a, b, c));
  for (let j = 0; j < 3; j++) {
   const next = (j + 1) % 3;
   const key = [ids[j], ids[next]].sort().join(':');
   if (!edges.delete(key)) edges.set(key, [vertices[ids[j]], vertices[ids[next]]]);
  }
 }

 const plants = [0xf7e0a0, 0xfff1df, 0xab77d4, 0xd95a83, 0xded3ac, 0xa491bf, 0x9a5c83].map(beddingFlower);
 const sets: T.Matrix4[][] = plants.map(() => []);
 const dummy = new T.Object3D();
 const weights = new T.Vector3();
 const plane = (p: T.Vector3) => new T.Vector3(p.x, p.y, 0);
 const flatTops = tops.map(triangle => new T.Triangle(plane(triangle.a), plane(triangle.b), plane(triangle.c)));
 const point = new T.Vector3();
 const verge = [...edges.values()].map(([a, b]) => new T.Line3(plane(a), plane(b)));
 const near = new T.Vector3();
 const rand = randomSequence(26013);
 // Sample the whole bed in staggered, jittered rows so coverage is independent
 // of triangulation. Only the outside edges need clearance for flower heads.
 const spacing = 0.17;
 const box = new T.Box3().setFromPoints(tops.flatMap(triangle => [triangle.a, triangle.b, triangle.c]));
 for (let row = 0; box.min.y + row * spacing < box.max.y; row++) {
  const v = box.min.y + row * spacing;
  for (let u = box.min.x + ((row % 2) * spacing) / 2; u < box.max.x; u += spacing) {
   point.set(u + (rand() - 0.5) * 0.071, v + (rand() - 0.5) * 0.071, 0);
   let height = -Infinity;
   for (const [i, triangle] of flatTops.entries()) {
    if (!triangle.getBarycoord(point, weights) || Math.min(weights.x, weights.y, weights.z) < 0) continue;
    const {a, b, c} = tops[i];
    height = Math.max(height, a.z * weights.x + b.z * weights.y + c.z * weights.z);
   }
   if (
    !Number.isFinite(height) ||
    verge.some(edge => edge.closestPointToPoint(point, true, near).distanceToSquared(point) < 0.094 ** 2)
   )
    continue;
   const [x, y, z] = world(point.x, point.y, height - 0.002);
   if ((terraceHeight(x, z) ?? -Infinity) > y + 0.035) continue;
   // Overlapping drifts of color follow the bed rather than individual triangles.
   const drift = Math.sin(point.x * 2.4 + Math.cos(point.y * 1.6)) + 0.65 * Math.cos(point.y * 2.8);
   const cafe = height > 4.5;
   // Low mauve and cream drifts and a little visible soil around the clipped shrubs.
   if (cafe && (drift < -1.22 || rand() < 0.15)) continue;
   const type = cafe
    ? drift > 0.9
     ? 6
     : drift > -0.18
       ? 5
       : 4
    : drift > 0
      ? drift > 0.8
       ? 3
       : 2
      : drift < -0.8
        ? 0
        : 1;
   const size = cafe ? 0.79 : 1;
   dummy.position.set(x, y, z);
   dummy.rotation.set(0, rand() * Math.PI * 2, 0);
   dummy.scale.set(1.02 + rand() * 0.31, 0.84 + rand() * 0.68, 1.02 + rand() * 0.31).multiplyScalar(size);
   dummy.updateMatrix();
   sets[type].push(dummy.matrix.clone());
  }
 }
 const material = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.86, side: T.DoubleSide});
 material.onBeforeCompile = shader => {
  shader.uniforms.uFlowerSeason = seasonAppearance;
  shader.vertexShader =
   'uniform vec3 uFlowerSeason;varying vec2 vFlower;\n' +
   shader.vertexShader.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
   float seed=fract(sin(dot(instanceMatrix[3].xz,vec2(12.51,7.49)))*8173.);
   vFlower=vec2(seed,position.y);
   transformed.y*=1.-uFlowerSeason.y*(.35+.45*seed);
   transformed.x+=position.y*uFlowerSeason.y*(seed-.5)*1.2;`
   );
  shader.fragmentShader =
   'uniform vec3 uFlowerSeason;varying vec2 vFlower;\n' +
   shader.fragmentShader.replace(
    '#include <color_fragment>',
    `#include <color_fragment>
   vec3 dry=mix(vec3(.13,.057,.023),vec3(.48,.234,.046),smoothstep(.2,.62,vFlower.x));
   dry=mix(dry,vec3(.56,.395,.097),smoothstep(.63,.93,vFlower.x));
   dry*=mix(.56,1.,smoothstep(.045,.14,vFlower.y));
   diffuseColor.rgb=mix(diffuseColor.rgb,dry,uFlowerSeason.y);`
   );
 };

 for (const [i, matrices] of sets.entries()) {
  if (!matrices.length) {
   plants[i].dispose();
   continue;
  }
  const mesh = new T.InstancedMesh(plants[i], material, matrices.length);
  mesh.name = 'Terrace bed flowers';
  mesh.userData.peakBlooms = matrices.length;
  // Every shortened prefix still samples the entire bed, without moving
  // individual flower positions as the date changes.
  for (let j = matrices.length - 1; j > 0; j--) {
   const pick = Math.floor(rand() * (j + 1));
   [matrices[j], matrices[pick]] = [matrices[pick], matrices[j]];
  }
  matrices.forEach((matrix, j) => mesh.setMatrixAt(j, matrix));
  mesh.computeBoundingSphere();
  mesh.receiveShadow = true;
  group.add(mesh);
 }
}
function upperIronwork(group: T.Group) {
 const parts: T.BufferGeometry[] = [];
 const point = (p: number[], y: number) => new T.Vector3(...world(p[0], p[1], y));
 const bar = (a: T.Vector3, b: T.Vector3, r: number) => {
  const d = b.clone().sub(a);
  const g = new T.CylinderGeometry(r, r, d.length(), 6);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()));
  g.translate(...a.clone().lerp(b, 0.5).toArray());
  parts.push(g);
 };
 const panel = (a: number[], b: number[], base = 4.51, top = 5.55, pickets = true) => {
  for (const h of [base + 0.18, top - 0.13]) bar(point(a, h), point(b, h), 0.023);
  const count = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.17);
  for (let i = 0; i <= count; i++) {
   const p = [T.MathUtils.lerp(a[0], b[0], i / count), T.MathUtils.lerp(a[1], b[1], i / count)];
   bar(point(p, base), point(p, top), i % 9 === 0 ? 0.034 : 0.012);
   if (pickets)
    parts.push(new T.OctahedronGeometry(0.045).scale(1, 2.2, 1).translate(...point(p, top + 0.045).toArray()));
  }
 };
 // Rebuild complete panels in the same measured lines as the original tips.
 // All spearheads, pickets and crossbars are generated together, on a common
 // baseline, so there are no detached or mismatched pieces.
 panel([41.3177, -7.2265], [44.2, -12.976], 4.86, 5.79);
 panel([44.856, -14.212], [47.2617, -18.4264], 4.86, 5.79);
 panel([47.2617, -18.4264], [51.65, -16.1], 4.52, 5.48);
 panel([53.18, -15.3], [65.0835, -8.9711], 4.52, 5.48);
 panel([65.0835, -8.9711], [57.6911, -11.1385], 4.52, 5.48);
 // Masonry seat beneath all railing posts along the street-side lawn.
 const coping: T.BufferGeometry[] = [];
 const curb = (a: number[], b: number[], center = 4.69, height = 0.35, width = 0.29) => {
  const P = point(a, center),
   Q = point(b, center),
   d = Q.clone().sub(P);
  const g = new T.BoxGeometry(d.length() + 0.035, height, width);
  g.rotateY(-Math.atan2(d.z, d.x)).translate(...P.lerp(Q, 0.5).toArray());
  coping.push(g);
 };
 curb([41.3177, -7.2265], [44.2, -12.976]);
 curb([44.856, -14.212], [47.2617, -18.4264]);
 // Tie the stair cheek, fence plinth, and existing crenellated wall
 // together with a full-depth masonry return and a continuous coping.
 const stairLeft = [51.65, -16.1],
  stairRight = [53.18, -15.3];
 const corner = [49.78, -17.09],
  rampart = [50.68, -18.48];
 // Both wall legs share a mitred corner. The coping overhang follows
 // the same outline, with its far end seated into the existing stone.
 const wallAxis = [rampart, corner, stairLeft].map(([x, z]) => new T.Vector2(x, z));
 const wallReturn = (width: number, bottom: number, top: number) => {
  const [a, b, c] = wallAxis;
  const perpendicular = (p: T.Vector2, q: T.Vector2) => new T.Vector2(p.y - q.y, q.x - p.x).normalize();
  const start = perpendicular(a, b),
   end = perpendicular(b, c);
  const middle = start.clone().add(end).normalize();
  middle.divideScalar(Math.max(0.5, middle.dot(start)));
  const offset = [start, middle, end].map(v => v.multiplyScalar(width / 2));
  const edge = [1, -1].flatMap(side => {
   const vertices = wallAxis.map((v, i) => v.clone().addScaledVector(offset[i], side));
   return side > 0 ? vertices : vertices.reverse();
  });
  const mesh = new T.ExtrudeGeometry(new T.Shape(edge), {depth: top - bottom, bevelEnabled: false});
  mesh.rotateX(-Math.PI / 2).translate(ox, datum + bottom, oz);
  coping.push(mesh);
 };
 wallReturn(0.56, 1.48, 4.48);
 wallReturn(0.65, 4.48, 4.59);
 // A single fitted infill closes the pocket between the old rampart
 // corner, the new plinth and the side of the stair.
 const pocket = new T.Shape([
  new T.Vector2(49.78, -17.09),
  new T.Vector2(50.56, -18.09),
  new T.Vector2(51.17, -17.65),
  new T.Vector2(51.65, -16.1)
 ]);
 const infill = new T.ExtrudeGeometry(pocket, {depth: 3.08, bevelEnabled: false});
 infill.rotateX(-Math.PI / 2).translate(ox, datum + 1.48, oz);
 coping.push(infill);
 // Loft chamfered limestone courses. The broader base, carved neck and
 // weathered cap all share the same eight-sided section.
 const pier = (end: number[]) => {
  const courses = [
   [4.35, 0.253],
   [4.48, 0.253],
   [4.54, 0.232],
   [4.58, 0.209],
   [4.63, 0.188],
   [5.43, 0.178],
   [5.49, 0.191],
   [5.53, 0.191],
   [5.57, 0.232],
   [5.62, 0.242],
   [5.68, 0.226],
   [5.705, 0.189]
  ];
  const ring = (r: number) => [
   [-r, -0.74 * r],
   [-0.74 * r, -r],
   [0.74 * r, -r],
   [r, -0.74 * r],
   [r, 0.74 * r],
   [0.74 * r, r],
   [-0.74 * r, r],
   [-r, 0.74 * r]
  ];
  const vertices: number[] = [];
  const faces: number[] = [];
  for (const [h, r] of courses) for (const [x, z] of ring(r)) vertices.push(x, h, z);
  for (let row = 1; row < courses.length; row++)
   for (let j = 0; j < 8; j++) {
    const a = (row - 1) * 8 + j,
     b = (row - 1) * 8 + ((j + 1) % 8);
    faces.push(a, a + 8, b, b, a + 8, b + 8);
   }
  const top = (courses.length - 1) * 8;
  for (let j = 1; j < 7; j++) faces.push(top, top + j + 1, top + j);
  const geom = new T.BufferGeometry()
   .setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
   .setIndex(faces);
  const dressed = geom.toNonIndexed();
  geom.dispose();
  const origin = point(end, 0);
  dressed.rotateY(-0.48).translate(origin.x, origin.y, origin.z);
  dressed.computeVertexNormals();
  // The coping batch has UVs even though its stone finish uses world coordinates.
  dressed.setAttribute('uv', new T.BufferAttribute(new Float32Array(dressed.attributes.position.count * 2), 2));
  coping.push(dressed);
 };
 pier(stairLeft);
 pier(stairRight);
 // A grass-jointed apron meets the top stair at lawn level.
 const apron = new T.PlaneGeometry(1.52, 0.74, 14, 7);
 const pos = apron.attributes.position;
 for (let i = 0; i < pos.count; i++) {
  const u = pos.getX(i),
   v = pos.getY(i) + 0.34;
  pos.setXYZ(i, ...world(52.415 + 0.886 * u - 0.464 * v, -15.7 + 0.464 * u + 0.886 * v, 4.537 - 0.021 * v));
 }
 apron.computeVertexNormals();
 const stone = new T.MeshStandardMaterial({color: 0xc5b69a, roughness: 0.92, side: T.DoubleSide});
 stone.onBeforeCompile = shader => {
  shader.vertexShader =
   'varying vec2 vApron;\n' +
   shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvApron=uv;');
  shader.fragmentShader =
   groundCover +
   'varying vec2 vApron;\n' +
   shader.fragmentShader.replace(
    '#include <color_fragment>',
    `#include <color_fragment>
   vec2 p=vApron*vec2(1.52,.74);
   float ragged=clumps(p*16.);
   float growth=smoothstep(.24,.66,p.y+(ragged-.5)*.24);
   // Expose the actual lawn between individual gravel clusters.
   if(p.y>.31 && growth>grain(floor(p*42.))+.52)discard;
   vec3 stoneColor=diffuseColor.rgb*(.91+.17*clumps(p*12.));
   diffuseColor.rgb=mix(stoneColor,turf(vec3(.13,.22,.061),p,length(fwidth(p)),.2),growth);`
   );
 };
 const entrance = new T.Mesh(apron, stone);
 entrance.name = 'Grass-jointed upper stair landing';
 entrance.receiveShadow = true;
 group.add(entrance);
 const unindexedCoping = coping.map(g => (g.index ? g.toNonIndexed() : g));
 const cap = mergeGeometries(unindexedCoping, false);
 if (cap) {
  const limestone = new T.MeshStandardMaterial({color: 0xc4b394, roughness: 0.92});
  limestone.onBeforeCompile = shader => patina(shader, 'cameraPosition-vViewPosition*mat3(viewMatrix)');
  const m = new T.Mesh(cap, limestone);
  m.castShadow = m.receiveShadow = true;
  m.name = 'Continuous fence coping';
  group.add(m);
 }
 for (const g of new Set([...coping, ...unindexedCoping])) g.dispose();
 // The two original stone piers flank a hinged gate; open inwards.
 const hinge = [44.2, -12.976],
  closed = [44.856, -14.212];
 const dx = closed[0] - hinge[0],
  dy = closed[1] - hinge[1],
  angle = Math.PI / 2.8;
 const gate = [
  hinge[0] + dx * Math.cos(angle) - dy * Math.sin(angle),
  hinge[1] + dx * Math.sin(angle) + dy * Math.cos(angle)
 ];
 panel(hinge, gate, 4.54, 5.63);
 // Thin guards sit inside the crenellated edge, with their posts
 // planted on the terrace even where the parapet changes height.
 for (const [a, b] of [
  [
   [65.18, -20.44],
   [79.41, -12.45]
  ],
  [
   [82.15, -10.66],
   [87.54, -6.94]
  ]
 ]) {
  const count = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.55);
  let previous: T.Vector3 | undefined;
  for (let i = 0; i <= count; i++) {
   const [x, , z] = world(T.MathUtils.lerp(a[0], b[0], i / count), T.MathUtils.lerp(a[1], b[1], i / count), 0);
   const y = terraceHeight(x, z);
   if (y === undefined) {
    previous = undefined;
    continue;
   }
   const base = new T.Vector3(x, y, z);
   const top = base.clone().setY(y + 0.98);
   bar(base, top, 0.016);
   if (previous && Math.abs(top.y - previous.y) < 0.23) {
    bar(previous, top, 0.022);
    for (const drop of [0.28, 0.55, 0.78])
     bar(previous.clone().setY(previous.y - drop), top.clone().setY(top.y - drop), 0.006);
   }
   previous = top;
  }
 }
 // Scrolled brace at the end of the upper garden's spearhead rail.
 const scroll = Array.from({length: 17}, (_, i) => {
  const t = i / 16,
   a = t * 5.7,
   r = 0.24 * (1 - 0.72 * t);
  return point([47.37 + 0.88 * r * Math.cos(a), -18.37 + 0.47 * r * Math.cos(a)], 4.82 + r * Math.sin(a));
 });
 for (let i = 1; i < scroll.length; i++) bar(scroll[i - 1], scroll[i], 0.015);
 const nonIndexed = parts.map(g => (g.index ? g.toNonIndexed() : g));
 const geom = mergeGeometries(nonIndexed, false);
 for (const g of new Set([...parts, ...nonIndexed])) g.dispose();
 if (geom) {
  const m = new T.Mesh(geom, new T.MeshStandardMaterial({color: 0x303330, roughness: 0.72, metalness: 0.38}));
  m.name = 'Hochberg terrace guards and open gate';
  m.castShadow = m.receiveShadow = true;
  group.add(m);
 }
}
// The basin and its back pier are in the imported model. The dressed
// coping and small metal fittings are illustrative details fitted to them.
function fountainFittings(group: T.Group) {
 const center = new T.Vector3(...world(67.2527, -17.4692, 0));
 const along = new T.Vector3(0.8832, 0, -0.469);
 const across = new T.Vector3(0.469, 0, 0.8832);
 const place = (u: number, v: number, y: number) =>
  center
   .clone()
   .addScaledVector(along, u)
   .addScaledVector(across, v)
   .add(new T.Vector3(0, y, 0));
 const angle = Math.atan2(across.x, across.z);
 const coping = [];
 for (const sign of [-1, 1]) {
  coping.push(
   new T.BoxGeometry(1.52, 0.058, 0.102).rotateY(angle).translate(...place(0, sign * 0.327, 1.125).toArray()),
   new T.BoxGeometry(0.102, 0.058, 0.552).rotateY(angle).translate(...place(sign * 0.709, 0, 1.125).toArray())
  );
 }
 coping.push(new T.BoxGeometry(0.41, 0.075, 0.34).rotateY(angle).translate(...place(0.025, 0.38, 1.82).toArray()));
 const rim = new T.Mesh(mergeGeometries(coping), new T.MeshStandardMaterial({color: 0xb8ab94, roughness: 0.87}));
 rim.name = 'Fountain dressed coping';
 rim.castShadow = rim.receiveShadow = true;
 group.add(rim);
 coping.forEach(part => part.dispose());

 const outlet = place(0.025, 0.237, 1.52);
 const pipe = new T.CatmullRomCurve3([
  place(0.025, 0.37, 1.52),
  place(0.025, 0.29, 1.52),
  place(0.025, 0.207, 1.504),
  place(0.025, 0.176, 1.448)
 ]);
 const collar = new T.CylinderGeometry(0.065, 0.052, 0.024, 12)
  .rotateX(Math.PI / 2)
  .rotateY(angle)
  .translate(...outlet.toArray());
 const spout = new T.TubeGeometry(pipe, 10, 0.021, 8);
 const handle = new T.BoxGeometry(0.15, 0.023, 0.027).rotateY(angle).translate(...place(0.025, 0.242, 1.565).toArray());
 const bars = [-0.31, 0.31].map(u =>
  new T.BoxGeometry(0.023, 0.024, 0.51).rotateY(angle).translate(...place(u, 0, 1.109).toArray())
 );
 const tap = new T.Mesh(
  mergeGeometries([collar, spout, handle, ...bars]),
  new T.MeshStandardMaterial({
   color: 0x62634b,
   metalness: 0.67,
   roughness: 0.43
  })
 );
 tap.name = 'Fountain metal spout';
 tap.castShadow = true;
 group.add(tap);
 for (const fitting of [collar, spout, handle, ...bars]) fitting.dispose();
}

const cafeGround = `
uniform vec3 uCafeSeason;
vec3 cafeFinish(vec2 p,float pixel){
 vec3 base=mix(vec3(.087,.153,.044),vec3(.118,.20,.060),uCafeSeason.x);
 vec3 grass=turf(base,p,pixel,.08);
 return mix(grass,vec3(.24,.183,.066)*(1.+.31*clumps(p*2.4)),.68*uCafeSeason.y);
}
`;
const terraceGravel = `
 // Two scales of irregular pale limestone chips in a compacted fines bed.
 // Resolve individual stones only when their footprint is visible.
 vec2 q=mat2(.8,.6,-.6,.8)*uv;
 vec2 cell=floor(q*43.);
 float seed=grain(cell);
 vec2 local=fract(q*43.)-.5-vec2(seed,grain(cell+vec2(29.,11.)))*.27;
 local=mat2(.94,.34,-.34,.94)*local;
 float edge=length(local*vec2(1.,1.22))+.055*grain(floor(q*153.));
 float fine=1.-smoothstep(.011,.051,pixel);
 float chip=1.-smoothstep(.19,.34,edge+seed*.12);
 float rim=1.-smoothstep(.25,.43,edge+seed*.12);
 float scatter=clumps(q*19.)*(1.-smoothstep(.045,.165,pixel));
 float dust=clumps(q*2.7);
 diffuseColor.rgb*=vec3(.95,.97,1.01)*(1.+.17*dust+.41*scatter
  +fine*(chip*(.43+.56*seed)-.23*rim+.33*grain(floor(q*87.))));
`;
export function hochbergTerraces() {
 const group = new T.Group();
 group.name = 'Hochberg original Blender terrace meshes';
 if (!source) return group;
 const colors: Record<string, number> = {
  stone: 0xb6a688,
  soil: 0x6d5841,
  mulch: 0x584831,
  gravel: 0xa7a090,
  lawn: 0x648743,
  water: 0x647873,
  iron: 0x353735,
  furniture: 0x827a6a,
  stair: 0xb1a28d,
  sidewalk: 0xb1a99b,
  streetJoin: 0xb1a99b
 };
 for (const [kind, {p, i}] of Object.entries(source.groups)) {
  if (kind === 'sidewalk' || kind === 'streetJoin') continue;
  const position = new Float32Array(p.length);
  for (let j = 0; j < p.length; j += 3) position.set(world(p[j], p[j + 1], p[j + 2]), j);
  const geo = new T.BufferGeometry()
   .setAttribute('position', new T.BufferAttribute(position, 3))
   .setIndex(i)
   .toNonIndexed();
  geo.computeVertexNormals();
  if (kind === 'stone') {
   const p = geo.attributes.position.array;
   const retaining = new Float32Array(geo.attributes.position.count);
   for (let j = 0; j < p.length; j += 9) {
    const heights = [p[j + 1], p[j + 4], p[j + 7]];
    if (Math.max(...heights) - Math.min(...heights) > 0.85) retaining.fill(1, j / 3, j / 3 + 3);
   }
   geo.setAttribute('aRetaining', new T.BufferAttribute(retaining, 1));
  }
  const material = new T.MeshStandardMaterial({
   color: colors[kind],
   roughness: kind === 'water' ? 0.24 : kind === 'iron' ? 0.65 : 0.94,
   side: T.DoubleSide
  });
  if (kind === 'lawn') material.userData.seasonGrassMask = '1.-step(39.48,seasonalPosition.y)';
  if (kind === 'furniture') {
   const flat = geo.attributes.position.array;
   const colors = new Float32Array(flat.length);
   const frame = new T.Color(0x77746a),
    shell = new T.Color(0xc7bfb0),
    table = new T.Color(0x9a9285);
   for (let j = 0; j < flat.length; j += 3) {
    const y = flat[j + 1] - datum;
    (y > 5.21 && y < 5.275 ? table : y > 4.94 ? shell : frame).toArray(colors, j);
   }
   geo.setAttribute('color', new T.BufferAttribute(colors, 3));
   material.vertexColors = true;
   material.color.set(0xffffff);
  }
  if (kind === 'water') {
   material.onBeforeCompile = shader => {
    shader.vertexShader =
     'varying vec2 vBasin;\n' +
     shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBasin=position.xz;');
    shader.fragmentShader =
     'varying vec2 vBasin;\n' +
     shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
      vec2 ripple=vBasin-vec2(-105.97,-163.67);
      float radius=max(length(ripple),.01);
      float wave=cos(radius*74.)*.045*exp(-4.5*radius)*(1.-smoothstep(.018,.055,length(fwidth(vBasin))));
      normal=normalize(normal+mat3(viewMatrix)*vec3(wave*ripple.x/radius,0.,wave*ripple.y/radius));
     `
     );
   };
  }
  if (['stone', 'soil', 'mulch', 'gravel', 'lawn', 'stair', 'sidewalk', 'streetJoin'].includes(kind)) {
   material.customProgramCacheKey = () => 'hochberg-source-' + kind;
   material.onBeforeCompile = s => {
    if (kind === 'lawn') s.uniforms.uCafeSeason = seasonAppearance;
    s.vertexShader =
     (kind === 'stone' ? 'attribute float aRetaining;varying float vRetaining;\n' : '') +
     'varying vec3 vTerrace;\n' +
     s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvTerrace=position;' + (kind === 'stone' ? 'vRetaining=aRetaining;' : '')
     );
    s.fragmentShader =
     groundCover +
     (kind === 'stone'
      ? hochbergRubble + terraceWallLimestone + 'varying float vRetaining;\n'
      : kind === 'lawn'
        ? cafeGround
        : '') +
     'varying vec3 vTerrace;\n' +
     s.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
     vec3 t=vTerrace;vec3 axis=abs(cross(dFdx(t),dFdy(t)));vec2 uv=axis.y>max(axis.x,axis.z)?t.xz:vec2(axis.x>axis.z?t.z:t.x,t.y);float pixel=length(fwidth(uv));
     ${kind === 'lawn' ? 'diffuseColor.rgb=t.y>39.48&&axis.y>max(axis.x,axis.z)?cafeFinish(uv,pixel):turf(diffuseColor.rgb,uv,pixel,.1);' : kind === 'gravel' ? terraceGravel : kind === 'soil' || kind === 'mulch' ? 'diffuseColor.rgb=looseGround(diffuseColor.rgb,uv,pixel,0.);' : kind === 'stone' ? 'diffuseColor.rgb=vRetaining>.5?terraceWallStone(diffuseColor.rgb,uv,pixel):hochbergRubble(diffuseColor.rgb,uv,t.xz);' : kind === 'stair' ? 'diffuseColor.rgb*=.87+.31*clumps(uv*6.)+.13*grain(floor(uv*61.))*(1.-smoothstep(.01,.04,pixel));' : `vec2 tile=uv/vec2(.62,.32);tile.x+=mod(floor(tile.y),2.)*.5;vec2 f=fract(tile),aa=fwidth(tile);float seam=1.-min(smoothstep(.009,.023+aa.x,min(f.x,1.-f.x)),smoothstep(.012,.026+aa.y,min(f.y,1.-f.y)));diffuseColor.rgb*=1.+grain(floor(tile))*.19-seam*.20+clumps(uv*5.)*.12;`}
    `
     );
   };
  }
  const mesh = new T.Mesh(geo, material);
  mesh.name = 'Hochberg ' + kind;
  mesh.castShadow = kind !== 'water';
  mesh.receiveShadow = true;
  group.add(mesh);
 }
 fountainFittings(group);
 upperIronwork(group);
 return group;
}
