import {ox, oz, datum, terraceHeight, setTerraceSurfaces} from './terraceHeight';
export {terraceHeight} from './terraceHeight';
import * as T from 'three';
import {sampleGrid, type TerrainGrid} from '../data/geography';
import type {District} from './district';
import {groundCover} from './green';
import {gardenFlower} from './plantDetails';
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
  setTerraceSurfaces(loaded.surfaces);
  source = loaded;
  prepareSurfaces();
 } catch (error) {
  console.warn('Hochberg terraces unavailable', error);
 }
}
const world = (x: number, y: number, z: number) => [x + ox, z + datum, oz - y] as const;
// Only upward lawn triangles, excluding the vertical skirt and buried base.
export function terraceLawn(x: number, z: number, y: number) {
 const lawn = source?.groups.lawn;
 if (!lawn) return false;
 const {p, i} = lawn;
 const u = x - ox,
  v = oz - z;
 for (let k = 0; k < i.length; k += 3) {
  const a = 3 * i[k],
   b = 3 * i[k + 1],
   c = 3 * i[k + 2];
  if (p[a + 2] !== p[b + 2] || p[b + 2] !== p[c + 2] || Math.abs(p[a + 2] + datum - y) > 0.01) continue;
  const side = (a: number, b: number) => (p[b] - p[a]) * (v - p[a + 1]) - (p[b + 1] - p[a + 1]) * (u - p[a]);
  const ab = side(a, b),
   bc = side(b, c),
   ca = side(c, a);
  if (Math.min(ab, bc, ca) >= 0 || Math.max(ab, bc, ca) <= 0) return true;
 }
 return false;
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
 const trees = [
  [47.9, -10.0, 0.95],
  [51.5, -6.9, 0.87],
  [60, -17.2, 1.55],
  [69.1, -15.9, 1.5],
  [76, -8.8, 1.6],
  [83.2, -3.7, 1.4],
  [89, -2.1, 1.1]
 ];
 for (const [u, v, r] of trees) {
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
 // Source edges along retaining walls and the castle. Move inwards 0.64m
 // and place narrow shrub crowns at 1.05m intervals, with no path crossings.
 const clearAccess = (u: number, v: number) =>
  Math.hypot(u - 44.4, v + 13.55) < 2.05 ||
  (u > 50.1 && u < 56.3 && v < -14.55 && v > -20.9) ||
  Math.hypot(u - 67.25, v + 17.47) < 2.1;
 const borders = [
  [
   [41.32, -7.23],
   [47.26, -18.43],
   [49.8, -12.3]
  ],
  [
   [41.32, -7.23],
   [52.88, -5.15],
   [49, -10]
  ],
  [
   [54.35, -14.1],
   [58.2, -12],
   [56.6, -17]
  ],
  [
   [52.52, -20.96],
   [61.75, -20.7],
   [57, -18]
  ],
  [
   [64.82, -21],
   [79.99, -12.45],
   [71, -14]
  ],
  [
   [66.93, -9.18],
   [77.39, -3.09],
   [71, -12]
  ],
  [
   [77.39, -3.09],
   [84.46, 0.87],
   [83, -5]
  ],
  [
   [81.72, -11.23],
   [88.45, -6.64],
   [83, -5]
  ],
  [
   [88.45, -6.64],
   [91.98, -0.06],
   [89.6, -3]
  ],
  [
   [85.25, -0.62],
   [90.45, 1.96],
   [89, -2]
  ]
 ];
 for (const [a, b, inside] of borders) {
  const dx = b[0] - a[0],
   dy = b[1] - a[1],
   len = Math.hypot(dx, dy),
   sign = Math.sign(-dy * (inside[0] - a[0]) + dx * (inside[1] - a[1]));
  for (let s = 0.85; s < len - 0.8; s += 1.15) {
   const u = a[0] + (dx * s) / len - (dy * sign * 0.88) / len,
    v = a[1] + (dy * s) / len + (dx * sign * 0.88) / len;
   const [x, , z] = world(u, v, 0),
    h = terraceHeight(x, z);
   if (
    h === undefined ||
    district.trees.some(([tx, tz, r]) => Math.hypot(x - tx, z - tz) < Math.min(r, 1.1) + 0.48) ||
    clearAccess(u, v)
   )
    continue;
   if (
    [
     [-0.4, 0],
     [0.4, 0],
     [0, -0.4],
     [0, 0.4]
    ].some(([a, b]) => Math.abs((terraceHeight(x + a, z + b) ?? 0) - h) > 0.22)
   )
    continue;
   district.shrubs.push([x, z, 0.38]);
  }
 }
 // Lower beds get actual individual flowers instead of oversized shrub crowns.
}
export function terraceFlowers(group: T.Object3D) {
 if (!source) return;
 const soil = source.groups.soil;
 const palettes = [0xeece53, 0xffe8e1, 0xd94b75, 0x8966bd, 0xf6f1e1, 0xb45635];
 const sets: T.Matrix4[][] = Array.from({length: 18}, () => []);
 let seed = 26013;
 const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
 const dummy = new T.Object3D();
 // Scatter across upward-facing triangles of the copied soil boxes only.
 for (let t = 0; t < soil.i.length; t += 3) {
  const [a, b, c] = [0, 1, 2].map(j => new T.Vector3().fromArray(soil.p, soil.i[t + j] * 3));
  const n = b.clone().sub(a).cross(c.clone().sub(a));
  if (n.z < 0.025 || n.z < Math.abs(n.x) * 3 || n.z < Math.abs(n.y) * 3) continue;
  const count = Math.ceil(n.z * 14);
  for (let i = 0; i < count; i++) {
   let u = rand(),
    v = rand();
   if (u + v > 1) {
    u = 1 - u;
    v = 1 - v;
   }
   // Avoid the bed edging and the open stair landing.
   u = 0.07 + u * 0.79;
   v = 0.07 + v * 0.79;
   const p = a.clone().addScaledVector(b.clone().sub(a), u).addScaledVector(c.clone().sub(a), v);
   if (p.x > 50.1 && p.x < 56.3 && p.y < -14.55 && p.y > -20.9) continue;
   if (Math.hypot(p.x - 67.25, p.y + 17.47) < 1.8) continue;
   dummy.position.set(...world(p.x, p.y, p.z + 0.012));
   dummy.rotation.set(0, rand() * Math.PI * 2, 0);
   dummy.scale.setScalar(0.74 + rand() * 0.72);
   dummy.updateMatrix();
   const tier = i % 5 === 0 ? 0 : i % 3 === 0 ? 1 : 2;
   sets[tier * 6 + Math.floor(rand() * 6)].push(dummy.matrix.clone());
  }
 }
 const mat = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.86, side: T.DoubleSide});
 for (let i = 0; i < sets.length; i++) {
  if (!sets[i].length) continue;
  const mesh = new T.InstancedMesh(gardenFlower(i % 3, palettes[i % 6]), mat, sets[i].length);
  mesh.name = 'Terrace bed flowers ' + Math.floor(i / 6);
  sets[i].forEach((m, j) => mesh.setMatrixAt(j, m));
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
 const curb = (a: number[], b: number[]) => {
  const P = point(a, 4.69),
   Q = point(b, 4.69),
   d = Q.clone().sub(P);
  const g = new T.BoxGeometry(d.length() + 0.035, 0.35, 0.29);
  g.rotateY(-Math.atan2(d.z, d.x)).translate(...P.lerp(Q, 0.5).toArray());
  coping.push(g);
 };
 curb([41.3177, -7.2265], [44.2, -12.976]);
 curb([44.856, -14.212], [47.2617, -18.4264]);
 const cap = mergeGeometries(coping, false);
 if (cap) {
  const m = new T.Mesh(cap, new T.MeshStandardMaterial({color: 0xb8ab91, roughness: 0.92}));
  m.castShadow = m.receiveShadow = true;
  m.name = 'Continuous fence coping';
  group.add(m);
 }
 coping.forEach(g => g.dispose());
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
 const nonIndexed = parts.map(g => (g.index ? g.toNonIndexed() : g));
 const geom = mergeGeometries(nonIndexed, false);
 for (const g of new Set([...parts, ...nonIndexed])) g.dispose();
 if (geom) {
  const m = new T.Mesh(geom, new T.MeshStandardMaterial({color: 0x303330, roughness: 0.72, metalness: 0.38}));
  m.name = 'Upper terrace fence extensions and open gate';
  m.castShadow = m.receiveShadow = true;
  group.add(m);
 }
}
export function hochbergTerraces() {
 const group = new T.Group();
 group.name = 'Hochberg original Blender terrace meshes';
 if (!source) return group;
 const colors: Record<string, number> = {
  stone: 0xb5a88c,
  soil: 0x6d5841,
  gravel: 0xc5b69e,
  lawn: 0x648743,
  water: 0x607d78,
  iron: 0x353735,
  furniture: 0x655f53,
  sidewalk: 0xb1a99b,
  streetJoin: 0xb1a99b
 };
 for (const [kind, {p, i}] of Object.entries(source.groups)) {
  const position = new Float32Array(p.length);
  for (let j = 0; j < p.length; j += 3) position.set(world(p[j], p[j + 1], p[j + 2]), j);
  const geo = new T.BufferGeometry()
   .setAttribute('position', new T.BufferAttribute(position, 3))
   .setIndex(i)
   .toNonIndexed();
  geo.computeVertexNormals();
  const material = new T.MeshStandardMaterial({
   color: colors[kind],
   roughness: kind === 'water' ? 0.24 : kind === 'iron' ? 0.65 : 0.94,
   side: T.DoubleSide
  });
  if (kind === 'lawn') material.userData.seasonGrass = '1.';
  if (['stone', 'soil', 'gravel', 'lawn', 'sidewalk', 'streetJoin'].includes(kind)) {
   material.customProgramCacheKey = () => 'hochberg-source-' + kind;
   material.onBeforeCompile = s => {
    s.vertexShader =
     'varying vec3 vTerrace;\n' +
     s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTerrace=position;');
    s.fragmentShader =
     groundCover +
     'varying vec3 vTerrace;\n' +
     s.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
     vec3 t=vTerrace;vec3 axis=abs(cross(dFdx(t),dFdy(t)));vec2 uv=axis.y>max(axis.x,axis.z)?t.xz:vec2(axis.x>axis.z?t.z:t.x,t.y);float pixel=length(fwidth(uv));
     ${kind === 'lawn' ? 'diffuseColor.rgb=turf(diffuseColor.rgb,uv,pixel,1.);' : kind === 'gravel' || kind === 'soil' ? `diffuseColor.rgb=looseGround(diffuseColor.rgb,uv,pixel,${kind === 'gravel' ? '1.' : '0.'});` : `vec2 tile=uv/vec2(.62,.32);tile.x+=mod(floor(tile.y),2.)*.5;vec2 f=fract(tile),aa=fwidth(tile);float seam=1.-min(smoothstep(.009,.023+aa.x,min(f.x,1.-f.x)),smoothstep(.012,.026+aa.y,min(f.y,1.-f.y)));diffuseColor.rgb*=1.+grain(floor(tile))*.19-seam*.20+clumps(uv*5.)*.12;`}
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
 upperIronwork(group);
 return group;
}
