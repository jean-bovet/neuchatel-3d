import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {crowdBatch} from './crowdBatch';
import {perform} from './residentPoses';
import {bathing} from './lakeSwimmers';
import {network, obstacles, conversations, seyonPath} from './pedestrianNetwork';
import * as T from 'three';
import {sampleHeight, type Geography} from '../data/geography';
import {seyonPots, seyonWalls} from '../places/seyon-place';

type Point = [number, number];

const tops = [
 0xcab9a2, 0x344962, 0x087d70, 0x323945, 0xc35e31, 0x7c3948, 0xb4a288, 0x64776b, 0xa1c7d3, 0x855b45, 0x545987, 0xb19a4d
];
const pants = [0x465f78, 0x867961, 0x313841, 0x494647, 0x47615a, 0x784746];
const hair = [0x4e3127, 0x211916, 0x29201e, 0x67432b, 0x231b15, 0x322724, 0xa38b73, 0x948d88];

// MakeHuman game rig in metres. Each vertex carries its two strongest
// joint influences and a packed UV pair on the shared MakeHuman atlas.
export function models(data: ArrayBuffer, atlas: T.Texture | null = null) {
 const d = new DataView(data);
 let off = 0;
 function uint() {
  const n = d.getUint32(off, true);
  off += 4;
  return n;
 }
 return Array.from({length: 14}, () => {
  const n = uint(),
   geometry = new T.BufferGeometry();
  off += 4; // Original triangle index count
  const pivots = Array.from({length: 12}, () => {
   const v = new T.Vector3(...[0, 4, 8].map(i => d.getFloat32(off + i, true)));
   off += 12;
   return v;
  });
  const pos = new Float32Array(n * 3),
   normal = new Int8Array(n * 3),
   bones = new Uint16Array(n * 4);
  const weight = new Float32Array(n * 4),
   uv = new Uint16Array(n * 2),
   parts = new Uint8Array(n);
  // Column-major bytes compress the quantised attributes together.
  const bytes = new Uint8Array(data, off, n * 16);
  off += bytes.length;
  for (let i = 0; i < n; i++) {
   // Two-byte octahedral normals keep the full facial contours in the pack.
   let nx = (bytes[6 * n + i] << 24) >> 24,
    ny = (bytes[7 * n + i] << 24) >> 24;
   const nz = 127 - Math.abs(nx) - Math.abs(ny);
   if (nz < 0) [nx, ny] = [(nx < 0 ? -1 : 1) * (127 - Math.abs(ny)), (ny < 0 ? -1 : 1) * (127 - Math.abs(nx))];
   const scale = 127 / (Math.hypot(nx, ny, nz) || 1);
   normal.set([Math.round(nx * scale), Math.round(ny * scale), Math.round(nz * scale)], 3 * i);
   for (let j = 0; j < 3; j++) {
    const k = i + 2 * j * n;
    pos[i * 3 + j] = (((bytes[k] | (bytes[k + n] << 8)) << 16) >> 16) / 10000;
   }
   bones[i * 4] = bytes[i + 9 * n];
   bones[i * 4 + 1] = bytes[i + 10 * n];
   weight[i * 4] = bytes[i + 11 * n] / 255;
   weight[i * 4 + 1] = 1 - weight[i * 4];
   const packed = bytes[i + 12 * n] | (bytes[i + 13 * n] << 8) | (bytes[i + 14 * n] << 16);
   uv[i * 2] = Math.round(((packed & 4095) * 65535) / 4095);
   uv[i * 2 + 1] = Math.round(((packed >> 12) * 65535) / 4095);
   parts[i] = bytes[i + 15 * n];
  }
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2, true));
  geometry.setAttribute('position', new T.BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new T.BufferAttribute(normal, 3, true));
  geometry.setAttribute('skinIndex', new T.BufferAttribute(bones, 4));
  // Eye-local blend weights keep lids, brows and lips aligned with each head.
  const eye = new T.Vector3();
  let countEyes = 0;
  for (let i = 0; i < n; i++)
   if (parts[i] === 4) {
    eye.x += Math.abs(pos[3 * i]);
    eye.y += pos[3 * i + 1];
    eye.z += pos[3 * i + 2];
    countEyes++;
   }
  eye.divideScalar(countEyes || 1);
  const face = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) {
   const x = Math.abs(pos[3 * i]),
    h = pos[3 * i + 1] - eye.y,
    z = pos[3 * i + 2] - eye.z;
   if (h < -0.13 || h > 0.071 || z < -0.043 || ![0, 4, 5].includes(parts[i])) continue;
   const falloff = (a: number, b: number, w: number, v: number) => Math.exp(-(((x - a) / w) ** 2 + ((h - b) / v) ** 2));
   const lid = parts[i] === 4 ? -h / 0.016 : -Math.sign(h) * falloff(eye.x, 0, 0.018, 0.01);
   face[4 * i] = Math.round(127 * T.MathUtils.clamp(lid, -1, 1));
   face[4 * i + 1] = Math.round(127 * falloff(0.026, -0.056, 0.014, 0.014));
   face[4 * i + 2] = Math.round(127 * falloff(0.012, -0.073, 0.027, 0.017));
   face[4 * i + 3] = Math.round(127 * falloff(0.033, 0.022, 0.028, 0.011));
  }
  geometry.setAttribute('part', new T.BufferAttribute(parts, 1));
  geometry.setAttribute('expression', new T.BufferAttribute(face, 4, true));
  geometry.setAttribute('skinWeight', new T.BufferAttribute(weight, 4));
  // Meshoptimizer reductions keep the original garment seams, UVs and
  // weights. All levels share attributes and have separate index streams.
  const levels = Array.from({length: 3}, (_, level) => {
   const geo = level ? new T.BufferGeometry() : geometry;
   if (level) for (const [key, a] of Object.entries(geometry.attributes)) geo.setAttribute(key, a);
   const index = new Uint16Array(uint());
   let prev = 0;
   for (let i = 0; i < index.length; i++) {
    let code = d.getUint8(off++);
    if (code & 128) code = (code & 127) | (d.getUint8(off++) << 7);
    prev += (code >>> 1) ^ -(code & 1);
    index[i] = prev;
   }
   geo.setIndex(new T.BufferAttribute(index, 1));
   return {geometry: geo, ids: [...new Set(index)]};
  });
  const soles = levels.map(l => l.ids.filter(i => pos[i * 3 + 1] < 0.09));
  return {geometry, pivots, parts, atlas, levels, soles};
 });
}

// Keep the palette in a vertex uniform. There are only twelve joints per
// resident, so no per-person bone texture or per-frame vertex uploads.
function suit(pose: T.Matrix4[], map: T.Texture | null, wet: boolean, mood: T.Vector4) {
 const mat = new T.MeshStandardMaterial({map, vertexColors: true, roughness: 0.78, side: T.DoubleSide});
 mat.customProgramCacheKey = () => (wet ? 'swimmer' : 'pedestrian');
 mat.onBeforeCompile = s => {
  if (wet) {
   s.vertexShader =
    'attribute float neoprene;varying float panel;\n' +
    s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\npanel=neoprene;');
   s.fragmentShader =
    'varying float panel;\n' +
    s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor*=mix(texture2D(map,vMapUv),vec4(1.),panel);');
  }
  s.uniforms.jointPose = {value: pose};
  s.uniforms.mood = {value: mood};
  s.vertexShader = 'attribute vec4 expression;uniform vec4 mood;\n' + s.vertexShader;
  s.vertexShader =
   'uniform mat4 jointPose[12];attribute vec4 skinIndex,skinWeight;\n' +
   s.vertexShader
    .replace(
     '#include <beginnormal_vertex>',
     `#include <beginnormal_vertex>
    mat4 bend=jointPose[int(skinIndex.x)]*skinWeight.x+jointPose[int(skinIndex.y)]*skinWeight.y;
    objectNormal=mat3(bend)*objectNormal;`
    )
    .replace(
     '#include <begin_vertex>',
     'vec3 local=position;local.y+=dot(mood,expression);vec3 transformed=(bend*vec4(local,1.)).xyz;'
    );
 };
 return mat;
}
// Garments follow the torso. Bags use the same local frame as the game rig.
function luggage(i: number, model: ReturnType<typeof models>[number]) {
 const style = i % 6;
 if (style === 2 || style === 5) return null;
 const bag = new T.Group();
 bag.name = ['Satchel', 'Backpack', '', 'Tote', 'Messenger'][style];
 const fabric = new T.MeshStandardMaterial({
  color: [0x76472e, 0x244256, 0x657953, 0xc59c6b, 0x8c3942, 0x33413c, 0xcfc5af][(i * 5) % 7],
  roughness: 0.84
 });
 const trim = new T.MeshStandardMaterial({color: style === 3 ? 0xa77d52 : 0x352d2b});
 function pouch(x: number, y: number, z: number, w: number, h: number, d: number, mat = fabric) {
  const body = new T.SphereGeometry(1, 16, 12),
   p = body.attributes.position;
  const round = (a: number) => Math.sign(a) * Math.abs(a) ** 0.42;
  for (let j = 0; j < p.count; j++)
   p.setXYZ(j, x + w * round(p.getX(j)), y + h * round(p.getY(j)), z + d * round(p.getZ(j)));
  body.computeVertexNormals();
  bag.add(new T.Mesh(body, mat));
 }
 const surface = model.geometry.attributes.position;
 // Trace each front strap across that model's jacket and shoulder.
 function seam(x: number, y: number, front = true) {
  let z = front ? 0.143 : -0.093;
  for (let i = 0; i < surface.count; i++) {
   if (model.parts[i] !== 1 || Math.abs(surface.getX(i) - x) > 0.037 || Math.abs(surface.getY(i) - y) > 0.046) continue;
   z = front ? Math.max(z, surface.getZ(i)) : Math.min(z, surface.getZ(i));
  }
  return [x, y, z + (front ? 0.013 : -0.012)];
 }
 const shoulder = model.pivots[5].y + 0.082;
 function strap(points: number[][], r = 0.012) {
  const curve = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)));
  bag.add(new T.Mesh(new T.TubeGeometry(curve, 16, r, 5, false), trim));
 }
 if (style === 1) {
  pouch(0, 1.13, -0.164, 0.174, 0.232, 0.099);
  pouch(0, 1.046, -0.253, 0.137, 0.084, 0.035);
  for (const s of [-1, 1])
   strap(
    [
     [s * 0.09, 1.28, -0.17],
     [s * 0.122, shoulder, 0.018],
     seam(s * 0.126, shoulder - 0.055),
     seam(s * 0.125, 1.24),
     [s * 0.16, 1.05, 0],
     [s * 0.12, 0.98, -0.14]
    ],
    0.022
   );
 } else if (style === 3) {
  pouch(0.278, 0.898, -0.042, 0.066, 0.18, 0.154);
  strap([
   [0.272, 1.05, -0.14],
   [0.17, shoulder - 0.04, -0.06],
   [0.147, shoulder, 0.04],
   seam(0.14, shoulder - 0.07),
   [0.222, 1.225, 0.146],
   [0.27, 1.05, 0.091]
  ]);
  pouch(0.343, 0.925, -0.042, 0.005, 0.075, 0.089);
  strap(
   [
    [0.339, 0.785, -0.19],
    [0.344, 0.99, -0.186],
    [0.339, 1.06, -0.17]
   ],
   0.004
  );
 } else {
  pouch(0.16, 0.835, 0.183, style === 4 ? 0.174 : 0.139, style === 4 ? 0.138 : 0.103, 0.062);
  strap([
   [0.04, 0.91, 0.19],
   seam(-0.013, 1.054),
   seam(-0.062, 1.19),
   seam(-0.106, 1.31),
   seam(-0.126, shoulder - 0.066),
   [-0.129, shoulder, 0.026],
   seam(-0.115, shoulder - 0.08, false),
   seam(0.038, 1.147, false),
   [0.19, 1, -0.1],
   [0.26, 0.91, 0.16]
  ]);
  pouch(0.16, 0.878, 0.231, style === 4 ? 0.17 : 0.135, 0.062, 0.023);
  for (const x of [0.092, 0.228]) pouch(x, 0.811, 0.25, 0.011, 0.039, 0.004, trim);
 }
 // Pouches, trim and straps move together. Bake the two tints once.
 const pieces = bag.children.map(child => {
  const {geometry, material} = child as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
  const color = new T.Uint8BufferAttribute(new Uint8Array(3 * geometry.attributes.position.count), 3, true);
  const {r, g, b} = material.color;
  for (let j = 0; j < color.count; j++) color.setXYZ(j, r, g, b);
  return geometry.setAttribute('color', color);
 });
 bag
  .clear()
  .add(new T.Mesh(mergeGeometries(pieces), new T.MeshStandardMaterial({vertexColors: true, roughness: 0.84})));
 bag.matrixAutoUpdate = false;
 return bag;
}

function wardrobe(model: ReturnType<typeof models>[number], i: number, wet: boolean) {
 const {levels, parts} = model;
 const palette = [
  0,
  tops[(i + Math.floor(i / 12) * 5) % 12],
  0,
  hair[(i + Math.floor(i / 16)) % 8],
  0,
  0,
  pants[(i + Math.floor(i / 8)) % 6]
 ].map(c => new T.Color(c));
 const c = new T.Color();
 const colors = new Uint8Array(parts.length * 3);
 parts.forEach((part, k) => {
  c.setRGB(1, 1, 1);
  if (part === 1 || part === 6 || part === 3) c.copy(palette[part]).multiplyScalar(1.55);
  if (part === 2) c.setRGB(0.36, 0.33, 0.31);
  if (part === 0) c.setRGB(1, 0.92, 0.86);
  if (part === 4) c.setRGB(0.76, 0.73, 0.71);
  if (part === 7) c.setHex(0x14283a);
  if (part === 8) c.setHex([0xec663a, 0x17a7a3, 0xeab423, 0x3978c5][i % 4]);
  colors[3 * k] = Math.min(255, c.r * 255);
  colors[3 * k + 1] = Math.min(255, c.g * 255);
  colors[3 * k + 2] = Math.min(255, c.b * 255);
 });
 const swatch = new Float32Array(21);
 for (let j = 0; j < 7; j++) {
  const offset = parts.indexOf(j) * 3;
  if (offset >= 0) for (let k = 0; k < 3; k++) swatch[3 * j + k] = colors[offset + k] / 255;
 }
 const tint = new T.BufferAttribute(colors, 3, true);
 const variants = levels.map(({geometry}) => {
  const geo = new T.BufferGeometry();
  for (const [key, a] of Object.entries(geometry.attributes)) geo.setAttribute(key, a);
  geo.setIndex(geometry.index);
  geo.setAttribute('color', tint);
  if (wet)
   geo.setAttribute(
    'neoprene',
    new T.BufferAttribute(
     parts.map(k => (k >= 7 ? 1 : 0)),
     1
    )
   );
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, 0.86, 0), 1.15);
  return geo;
 });
 return {variants, palette: swatch, bag: wet ? null : luggage(i, model)};
}

export function person(
 model: ReturnType<typeof models>[number],
 i: number,
 wet = false,
 outfit = wardrobe(model, i, wet)
) {
 const {pivots, atlas} = model,
  {variants} = outfit;
 const mood = new T.Vector4(0, 0.002, 0, 0);
 const pose = pivots.map(() => new T.Matrix4());
 const mesh = new T.Mesh(variants[0], suit(pose, atlas, wet, mood));
 const bag = outfit.bag?.clone() ?? null;
 if (bag) mesh.add(bag);
 const joints = pivots.map(() => new T.Object3D());
 const parents = [-1, 0, 0, 2, 3, 0, 5, 0, 7, 8, 0, 10];
 const inverse = pivots.map(p => new T.Matrix4().makeTranslation(-p.x, -p.y, -p.z));
 joints.forEach((joint, j) => {
  const parent = parents[j];
  joint.position.copy(pivots[j]);
  if (parent >= 0) {
   joint.position.sub(pivots[parent]);
   joints[parent].add(joint);
  }
 });
 mesh.name = 'Resident ' + (i + 1);
 mesh.receiveShadow = true;
 const height = 0.925 + (0.13 * ((i * 17) % 47)) / 46;
 mesh.scale.set(height * (0.95 + (0.1 * ((i * 13) % 23)) / 22), height, height);
 function updatePose() {
  joints[0].updateMatrixWorld();
  for (let j = 0; j < pose.length; j++) pose[j].multiplyMatrices(joints[j].matrixWorld, inverse[j]);
  if (bag) bag.matrix.copy(pose[0]);
 }
 return {bag, palette: outfit.palette, mesh, joints, height, variants, pose, updatePose, model, mood, style: i};
}

// Door centres follow the same shop subdivisions as the modelled façades.
function door(wall: number[], bay = 0.5): Point {
 const [a, b, c, d] = wall;
 return [a + (c - a) * bay, b + (d - b) * bay];
}
const seyon = seyonWalls.flatMap(w => {
 const n = Math.max(1, Math.round(Math.hypot(w[2] - w[0], w[3] - w[1]) / 7.85));
 return Array.from({length: n}, (_, i) => door(w, (i + 0.5) / n));
});
const moulins: Point[] = [
 [-5, -154],
 [-11, -166],
 [-14, -172],
 [-19, -183],
 [-20, -186],
 [-1, -159],
 [-6, -171],
 [-8, -175],
 [-12, -183]
];
const tresor: Point[] = [
 [8, -131],
 [9, -126],
 [11, -121],
 [10, -105],
 [11, -94],
 [11, -83],
 [10, -67],
 [3, -112],
 [4, -99]
];
const main: Point[] = [
 [48, 0],
 [36, -88],
 [22, -149],
 [-4, -211],
 [-30, -280],
 [-54, -323]
];
const mill: Point[] = [
 [2, -144],
 [-12, -175],
 [-21, -202],
 [-40, -252],
 [-57, -287]
];
const treasure: Point[] = [
 [7, -62],
 [8.6, -91],
 [6.6, -111],
 [4.5, -128],
 [2, -143]
];
function lane(a: Point, b: Point, line: Point[], offset: number): Point[] {
 const dir = Math.sign(b[1] - a[1]) || 1;
 const sorted = line.slice().sort((p, q) => p[1] - q[1]);
 function at(z: number): Point {
  let j = 1;
  while (j < sorted.length - 1 && sorted[j][1] < z) j++;
  const [x, y] = sorted[j - 1],
   [u, v] = sorted[j];
  return [x + offset + ((u - x) * (z - y)) / (v - y), z];
 }
 const mid = sorted.filter(p => (p[1] - a[1]) * dir > 2 && (b[1] - p[1]) * dir > 2);
 if (dir < 0) mid.reverse();
 return [at(a[1] + dir), ...mid.map(p => at(p[1])), at(b[1] - dir)];
}
export function route(i: number) {
 const j = i % 8,
  offset = 0.56 + 0.35 * (i % 4);
 const a = seyon[i % seyon.length],
  b = seyon[(i + 15) % seyon.length];
 const m = moulins[(i * 5) % moulins.length],
  t = tresor[(i * 7) % tresor.length];
 const corner: Point = [22, -148],
  cross: Point = [2, -144];
 let p: Point[];
 if (i < 16) p = [a, ...lane(a, b, main, Math.sign(a[1] - b[1]) * offset), b];
 else if (i < 24)
  p = [a, ...lane(a, [-4, -211], main, offset), [-4, -211], [-21, -202], ...lane([-21, -202], m, mill, -offset), m];
 else if (i < 32)
  p = [m, ...lane(m, cross, mill, offset), cross, [12, -146], corner, ...lane(corner, b, main, -offset), b];
 else if (i < 40) p = [t, ...lane(t, cross, treasure, offset), cross, ...lane(cross, m, mill, offset), m];
 else p = [t, ...lane(t, cross, treasure, -offset), cross, [12, -146], corner, ...lane(corner, a, main, offset), a];
 if (j % 2) p.reverse();
 // Begin and finish behind the shopfront, beyond the visible door plane.
 for (const [k, n] of [
  [0, 1],
  [p.length - 1, p.length - 2]
 ]) {
  const [x, z] = p[k],
   dx = x - p[n][0],
   dz = z - p[n][1],
   l = Math.hypot(dx, dz) || 1;
  p[k] = [x + dx / l, z + dz / l];
 }
 const curve = new T.CatmullRomCurve3(
  p.map(([x, z]) => new T.Vector3(x, 0, z)),
  false,
  'catmullrom',
  0.17
 );
 curve.arcLengthDivisions = 450;
 return curve;
}

// Insert one stop on short walks and several on longer ones. Route time
// stays continuous across each stop and the hidden interval at the door.
export function itinerary(duration: number, i: number, returnTrip = false) {
 const stops = Math.max(1, Math.floor(duration / 30)),
  hold = 3.2 + (i % 5) * 0.34;
 const segment = duration / stops,
  period = segment + hold,
  total = period * stops;
 const start = segment * (0.32 + (0.36 * ((i * 17) % 29)) / 28);
 return (time: number) => {
  const cycle = Math.floor(time / (total + 5 + (i % 9)));
  const t = time - cycle * (total + 5 + (i % 9));
  if (t >= total) {
   if (!returnTrip) return;
   return {
    u: 1,
    blend: 1,
    gesture: -1,
    rest: 0,
    cycle,
    pivot: T.MathUtils.smoothstep(t - total, 0.35, 2.1),
    action: -1
   };
  }
  const n = Math.floor(t / period),
   local = t - n * period - start;
  const rest = T.MathUtils.clamp(local, 0, hold);
  const blend = T.MathUtils.smoothstep(Math.min(rest, hold - rest), 0, 0.84);
  const gesture = (i % 6 === 0 || i % 6 === 4) && (n + cycle) % 2 === 0 ? 0 : [1, 2, 4, 5][(i + n + cycle) % 4];
  // Ease into each stop without changing the route length or schedule.
  const ease = 0.61;
  const before = Math.max(0, ease + Math.min(local, 0));
  const after = Math.max(0, ease - Math.max(0, local - hold));
  const correction = local < 0 ? (-before * before) / (2 * ease) : local > hold ? (after * after) / (2 * ease) : 0;
  const d = t - n * hold - rest + correction;
  // Familiar habits alternate with occasional incidental gestures.
  const habits = [29, 45, 23, 43, 44, 31, 18, 32, 19, 42, 30, 24];
  const action =
   (i + n + cycle) % 5 === 0 ? -1 : (n + cycle) % 3 === 1 ? habits[i % 12] : (i * 13 + n * 7 + cycle * 11) % 48;
  return {u: d / duration, blend, gesture, rest, cycle, pivot: 0, action};
 };
}

export function stride(
 actor: ReturnType<typeof person>,
 distance: number,
 speed: number,
 i: number,
 blend = 0,
 gesture = 1,
 rest = 0,
 look = 0,
 talk = 0,
 pace = 1
) {
 const {joints: b, height} = actor;
 const phase = (distance / ((1.24 + (0.1 * (i % 7)) / 6) * height)) * Math.PI * 2,
  walk = pace * (gesture === 3 ? 1 : 1 - blend),
  step = Math.sin(phase) * walk;
 const sway = Math.cos(phase) * walk,
  weightShift = Math.sin(i * 17) * blend;
 const search = gesture === 0 ? blend : 0,
  wave = gesture === 3 ? blend : 0;
 const wrist = gesture === 4 ? blend : 0,
  stretch = gesture === 5 ? blend : 0;
 const glance = gesture === 2 ? blend : 0,
  sky = gesture === 1 ? blend : 0;
 b[0].rotation.set(
  0.042 + 0.13 * search + 0.009 * Math.sin(phase * 2) * walk,
  0.085 * step + 0.23 * glance,
  0.031 * sway + 0.041 * weightShift + 0.018 * talk
 );
 b[1].rotation.set(
  -0.025 + 0.54 * search - 0.49 * sky + 0.4 * wrist + 0.065 * talk,
  0.17 * Math.sin(distance * 0.49 + i) * walk -
   0.06 * step +
   look +
   0.64 * glance +
   0.23 * search +
   0.17 * wave +
   0.18 * sky * Math.sin(rest),
  -0.08 * sky - 0.016 * sway - 0.03 * weightShift
 );
 for (const side of [0, 1]) {
  const hip = 2 + side * 5,
   sign = side ? -1 : 1;
  const swing = sign * (step + 0.055 * Math.sin(phase * 2) * walk),
   knee = (0.085 + 0.74 * Math.max(0, sign * Math.cos(phase)) ** 2) * walk;
  const angle = 0.305 * speed * swing;
  b[hip].rotation.set(-angle - knee * 0.52 - 0.13 * search - 0.017, 0, -0.022 * sway - 0.032 * weightShift);
  b[hip + 1].rotation.x = knee;
  b[hip + 2].rotation.x = angle - knee * 0.3 + 0.12 * Math.min(0, swing) * walk;
  const accent = side ? talk : 0;
  const reach = side ? 0 : search,
   raise = side ? wave : 0;
  b[hip + 3].rotation.set(
   angle * 0.74 + 0.06 * sign * sway - 0.23 * reach - 0.68 * raise - 0.46 * wrist - 0.21 * accent - 0.32 * stretch,
   0,
   0.24 * reach -
    0.94 * raise +
    sign * (0.74 * stretch + 0.23 * accent + 0.025 * Math.abs(swing)) +
    (actor.bag?.name === 'Tote' && !side ? 0.22 : 0)
  );
  b[hip + 4].rotation.set(
   -0.14 -
    0.13 * Math.max(0, -swing) -
    0.055 * (i % 4) -
    (0.46 + 0.14 * Math.sin(rest * 5)) * reach -
    1.73 * raise -
    1.02 * wrist -
    0.72 * accent -
    0.45 * stretch,
   0,
   -0.62 * reach - 0.67 * sign * wrist + 0.32 * raise * Math.sin(rest * 5)
  );
 }
}

// Keep only triangle offsets for the wider network. Query the containing
// eight-metre tile when a walker first enters a new metre of pavement.
function roadTiles(roads: T.Object3D) {
 const tiles = new Map<number, number[]>();
 const geo = (roads as T.Mesh).geometry;
 if (!geo?.attributes.edgeMetres || !geo.index) return;
 const p = geo.attributes.position,
  index = geo.index;
 for (let i = 0; i < index.count; i += 3) {
  const a = index.getX(i),
   b = index.getX(i + 1),
   c = index.getX(i + 2);
  const x = p.getX(a),
   u = p.getX(b),
   v = p.getX(c),
   z = p.getZ(a),
   s = p.getZ(b),
   t = p.getZ(c);
  for (let m = Math.floor(Math.min(x, u, v) / 8); m <= Math.max(x, u, v) / 8; m++)
   for (let n = Math.floor(Math.min(z, s, t) / 8); n <= Math.max(z, s, t) / 8; n++) {
    const k = m + 4096 * n;
    if (!tiles.has(k)) tiles.set(k, []);
    tiles.get(k)!.push(i);
   }
 }
 return (x: number, z: number) => {
  const list = tiles.get(Math.floor(x / 8) + 4096 * Math.floor(z / 8));
  const faces = [];
  if (list)
   for (const j of list) {
    const a = index.getX(j),
     b = index.getX(j + 1),
     c = index.getX(j + 2);
    const X = p.getX(a),
     Z = p.getZ(a),
     y = p.getY(a);
    const dx = p.getX(b) - X,
     dz = p.getZ(b) - Z,
     ex = p.getX(c) - X,
     ez = p.getZ(c) - Z;
    if (
     X + Math.max(0, dx, ex) < x ||
     X + Math.min(0, dx, ex) > x + 1 ||
     Z + Math.max(0, dz, ez) < z ||
     Z + Math.min(0, dz, ez) > z + 1
    )
     continue;
    const det = dx * ez - ex * dz;
    if (Math.abs(det) > 1e-8)
     faces.push({
      x: X,
      z: Z,
      y,
      ux: ez / det,
      uz: -ex / det,
      vx: -dz / det,
      vz: dx / det,
      dy: p.getY(b) - y,
      ey: p.getY(c) - y
     });
   }
  return faces;
 };
}

// Index actual paving triangles once, including raised drains and doorsteps.
// Heights are evaluated on their planes rather than interpolated across steps.
export function pavingHeight(g: Geography, roads: T.Object3D) {
 type Plane = {x: number; z: number; y: number; ux: number; uz: number; vx: number; vz: number; dy: number; ey: number};
 const cells = new Map<number, Plane[]>(),
  cell = (x: number, z: number) => Math.floor(x) + 16384 * Math.floor(z);
 const tiles = roadTiles(roads),
  recent = new Map<number, Plane[]>();
 roads.traverse(o => {
  if (!(o instanceof T.Mesh) || !/^(seyon|moulins|tresor|croix|puryest) paving solid$/.test(o.name)) return;
  const p = o.geometry.attributes.position,
   index = o.geometry.index;
  for (let j = 0; j < (index?.count ?? p.count); j += 3) {
   const a = index ? index.getX(j) : j,
    b = index ? index.getX(j + 1) : j + 1,
    c = index ? index.getX(j + 2) : j + 2;
   const x = p.getX(a),
    z = p.getZ(a),
    y = p.getY(a);
   const dx = p.getX(b) - x,
    dz = p.getZ(b) - z,
    ex = p.getX(c) - x,
    ez = p.getZ(c) - z;
   const det = dx * ez - ex * dz;
   if (Math.abs(det) < 1e-8) continue;
   const plane = {
    x,
    z,
    y,
    ux: ez / det,
    uz: -ex / det,
    vx: -dz / det,
    vz: dx / det,
    dy: p.getY(b) - y,
    ey: p.getY(c) - y
   };
   for (let u = Math.floor(x + Math.min(0, dx, ex)); u <= x + Math.max(0, dx, ex); u++)
    for (let v = Math.floor(z + Math.min(0, dz, ez)); v <= z + Math.max(0, dz, ez); v++) {
     const key = cell(u, v);
     if (!cells.has(key)) cells.set(key, []);
     cells.get(key)!.push(plane);
    }
  }
 });
 return (x: number, z: number) => {
  const base = sampleHeight(g, x, z, true);
  let top = base + 0.081;
  const key = cell(x, z);
  let list = recent.get(key);
  if (!list) {
   if (recent.size > 4096) recent.clear();
   list = cells.get(key) ?? [];
   if (tiles) list = list.concat(tiles(Math.floor(x), Math.floor(z)));
   recent.set(key, list);
  }
  if (list)
   for (const t of list) {
    const a = (x - t.x) * t.ux + (z - t.z) * t.uz,
     b = (x - t.x) * t.vx + (z - t.z) * t.vz;
    if (a >= -1e-5 && b >= -1e-5 && a + b <= 1.00001) {
     const y = t.y + a * t.dy + b * t.ey;
     if (y < base + 0.55) top = Math.max(top, y);
    }
   }
  return top;
 };
}

const foot = new T.Vector3(),
 other = new T.Vector3();
export function plant(actor: ReturnType<typeof person>, floor: (x: number, z: number) => number, falling = false) {
 const {mesh, pose, model} = actor;
 const {position, skinWeight, skinIndex} = model.geometry.attributes;
 mesh.updateMatrix();
 let y = -Infinity;
 const limit = falling ? floor(mesh.position.x, mesh.position.z) + 0.4 : Infinity;
 const samples = falling ? model.levels[0].ids : model.soles[actor.variants.indexOf(mesh.geometry)];
 for (const i of samples) {
  foot.fromBufferAttribute(position, i);
  other.copy(foot).applyMatrix4(pose[skinIndex.getY(i)]);
  foot
   .applyMatrix4(pose[skinIndex.getX(i)])
   .lerp(other, 1 - skinWeight.getX(i))
   .applyMatrix4(mesh.matrix);
  if (y + foot.y < limit) y = Math.max(y, floor(foot.x, foot.z) - foot.y);
 }
 return y + 0.009;
}

// One northbound trip per two minutes of simulation time. The walker
// approaches the south face of the pot and recovers into the clear lane.
export function encounter(time: number) {
 const t = ((time + 20) % 120) - 20;
 if (time < 100 || t > 94) return;
 const [x, z] = seyonPots[4];
 const ease = T.MathUtils.smoothstep;
 const approach = Math.min(0, t),
  depart = Math.max(0, t - 5);
 const back = 1.29 * ease(t, 0.01, 0.71) - 0.76 * ease(t, 2.08, 3.91);
 const sidestep = ease(t, 3.86, 5.5);
 const north = depart * 1.2;
 const lane = Math.max(0, north - 7);
 return {
  t,
  x: x - approach * 0.16 + sidestep * 2.27 - 0.16 * Math.min(47, lane) - 0.228 * Math.max(0, lane - 47),
  z: z + 0.97 - approach * 1.2 + back - north,
  travel: 24 + approach * 1.2 + north,
  facing: Math.PI + (t < 0 ? 0.13 : 0) - 1.31 * Math.sin(Math.PI * sidestep) + 0.18 * ease(t, 5.5, 11)
 };
}

// A seated landing, a brief balance check and a two-stage rise. The pelvis
// pitches independently of the thighs so the knees fold under the body.
export function stumble(actor: ReturnType<typeof person>, t: number) {
 const b = actor.joints,
  s = T.MathUtils.smoothstep;
 const seat = s(t, 0.12, 0.86) - s(t, 2.35, 3.8);
 const brace = s(t, -0.09, 0.28) - s(t, 0.52, 1.26);
 const push = s(t, 1.74, 2.65) - s(t, 2.7, 3.93);
 const shock = s(t, -0.12, 0.02) - s(t, 0.02, 0.24);
 const lean = 0.16 * shock - 0.57 * seat + 0.81 * push - 0.18 * brace;
 b[0].rotation.x += lean;
 // The leading toe meets the planter first, then recoils.
 const toe = s(t, -0.12, 0) - s(t, 0, 0.23);
 b[2].rotation.x -= 0.365 * toe;
 b[4].rotation.x += 0.31 * toe;
 b[1].rotation.x += 0.28 * seat + 0.24 * push - 0.16 * shock;
 for (const j of [2, 7]) {
  const sign = j === 2 ? 1 : -1;
  b[j].rotation.x += -lean - 1.81 * seat - 0.09 * push;
  b[j + 1].rotation.x += (0.53 + 0.11 * sign) * seat + 1.23 * push;
  b[j + 2].rotation.x += 0.67 * seat - 0.53 * push;
  b[j + 3].rotation.set(-lean - 0.95 * brace + 0.65 * seat - 0.97 * push, 0, sign * (0.79 * brace + 0.23 * seat));
  b[j + 4].rotation.x = -0.24 - 0.35 * push;
 }
}

type Track = ReturnType<typeof seyonPath>;
type Walker = ReturnType<typeof walker>;
function walker(id: number, length: number, track?: Track, curve?: ReturnType<typeof route>) {
 const speed = 1.04 + (0.46 * ((id * 19) % 47)) / 46,
  duration = length / speed;
 const offset = track === undefined ? 0 : 0.24 + 0.14 * (id % 3);
 return {
  id,
  length,
  track,
  curve,
  speed,
  duration,
  offset,
  at: itinerary(duration, id, !!track),
  point: new T.Vector3(),
  heading: new T.Vector3(),
  previous: new T.Vector3(),
  side: 0,
  travel: 0,
  blend: 0,
  gesture: 0,
  rest: 0,
  action: -1,
  pivot: 0,
  facing: 0,
  pace: 0,
  gait: 0,
  distance: 0,
  slot: -1,
  group: -1,
  member: 0,
  wave: -10,
  target: -1,
  last: -1
 };
}

export function crowd(g: Geography, walls: Float32Array) {
 const blocked = obstacles(g, walls),
  people: Walker[] = [],
  circles: number[][] = [];
 const seyon = seyonPath(g);
 const guest = walker(0, 130);
 people.push(guest);
 let event: ReturnType<typeof encounter>;
 for (const [j, [x, z, n]] of conversations.entries()) {
  const seats = Array.from({length: n}, (_, k) => {
   const angle = (k * Math.PI * 2) / n + j * 0.73;
   return [x + 0.81 * Math.sin(angle), z + 0.81 * Math.cos(angle)];
  });
  if (seats.some(([a, b]) => blocked(a, b))) continue;
  circles.push([x, z]);
  seats.forEach(([a, b], k) => {
   const p = walker(people.length, 1);
   p.group = j;
   p.member = k;
   p.point.set(a, 0, b);
   p.heading.set(x - a, 0, z - b).normalize();
   p.blend = 1;
   p.gesture = -1;
   people.push(p);
  });
 }
 // Short door-to-door walks are replaced with full-length Seyon journeys.
 for (let i = 0; i < 48; i++) {
  const c = route(i),
   length = c.getLength();
  if (length >= 95) people.push(walker(people.length, length, undefined, c));
 }
 function add(track: Track, count: number) {
  for (let j = 0; j < count; j++) people.push(walker(people.length, track.length, track));
 }
 add(seyon, 66);
 for (const t of network(g)) {
  const centre = t.minX < 550 && t.maxX > -550 && t.minZ < 250 && t.maxZ > -550;
  add(t, Math.ceil(t.length / (centre ? 28 : 68)));
 }
 const up = new T.Vector3(0, 1, 0);
 const ahead = new T.Vector3(),
  behind = new T.Vector3();
 const visible: Walker[] = [],
  near: Walker[] = [];
 function place(p: Walker, time: number, eye: T.Vector3) {
  const {point, heading, track, id, length, duration} = p;
  if (
   track &&
   (eye.x < track.minX - 150 || eye.x > track.maxX + 150 || eye.z < track.minZ - 150 || eye.z > track.maxZ + 150)
  )
   return;
  if (p === guest) {
   if (!event) return;
   point.set(event.x, 0, event.z);
   heading.set(Math.sin(event.facing), 0, Math.cos(event.facing));
   p.travel = event.travel;
   p.gesture = -1;
   p.blend = T.MathUtils.smoothstep(event.t, -0.28, 0.04) - T.MathUtils.smoothstep(event.t, 3.87, 5.4);
  } else if (p.group < 0) {
   const t = time + duration * ((0.09 + id * 0.618034) % 1);
   const state = p.at(t);
   if (!state) return;
   const reverse = track && state.cycle % 2;
   const u = reverse ? 1 - state.u : state.u;
   p.action = state.action;
   p.pivot = state.pivot;
   p.travel = state.u * length;
   p.blend = state.blend;
   p.gesture = state.gesture;
   p.rest = state.rest;
   if (track) {
    const s = u * length;
    track.sample(s, point);
    if ((point.x - eye.x) ** 2 + (point.z - eye.z) ** 2 > 150 ** 2) return;
    track.sample(s + 0.92, ahead);
    track.sample(s - 0.92, behind);
    heading
     .subVectors(ahead, behind)
     .normalize()
     .multiplyScalar(reverse ? -1 : 1);
    const lane =
     (track === seyon ? 0.54 + 0.46 * (id % 5) : p.offset) * T.MathUtils.smoothstep(Math.min(s, length - s), 0, 7);
    if (state.pivot) heading.applyAxisAngle(up, Math.PI * state.pivot);
    point.x += heading.z * lane;
    point.z -= heading.x * lane;
   } else {
    p.curve!.getPointAt(u, point);
    p.curve!.getTangentAt(u, heading);
   }
  }
  point.y = sampleHeight(g, point.x, point.z, true);
  p.distance = point.distanceToSquared(eye);
  if (p.distance < 145 ** 2) near.push(p);
 }
 function clear(x: number, z: number) {
  if (blocked(x, z)) return false;
  if (event && event.t > -2 && event.t < 5.6 && (x - 40) ** 2 + (z + 31.45) ** 2 < 2.15 ** 2) return false;
  for (const [a, b] of circles) if ((x - a) ** 2 + (z - b) ** 2 < 1.86 ** 2) return false;
  for (const other of visible) if ((x - other.point.x) ** 2 + (z - other.point.z) ** 2 < 0.94 ** 2) return false;
  return true;
 }
 function align(p: Walker, time: number) {
  const {point, heading} = p,
   {x, z} = point;
  const max = p.track && p.track !== seyon ? 1.08 : 3.24;
  const dt = time - p.last,
   continuous = p.last >= 0 && dt >= 0 && dt < 0.45 && p !== guest;
  if (continuous && dt === 0) {
   point.copy(p.previous);
   heading.set(Math.sin(p.facing), 0, Math.cos(p.facing));
   return clear(point.x, point.z);
  }
  const wanted = continuous ? Math.sign(p.side) * Math.max(0, Math.abs(p.side) - dt * 0.43) : 0;
  const sign = wanted < 0 ? -1 : 1;
  const yaw = Math.atan2(heading.x, heading.z);
  // First seek a gap ahead. Then turn into it, moving along the new
  // bearing. Brake rather than sliding sideways through a tight turn.
  for (let j = 0; j <= Math.ceil(max / 0.22) * 2; j++) {
   const d = wanted + sign * Math.ceil(j / 2) * (j % 2 ? 1 : -1) * 0.22;
   if (Math.abs(d) > max) continue;
   let a = x + heading.z * d,
    b = z - heading.x * d;
   if (!continuous) {
    if (!clear(a, b) || (Math.abs(d) > 1.35 && blocked(x, z))) continue;
    p.facing = yaw;
    p.gait = p.travel;
    p.pace = p.blend ? 0 : p.speed;
   } else {
    const dx = a - p.previous.x,
     dz = b - p.previous.z;
    const gap = Math.hypot(dx, dz);
    const aiming = p.blend > 0.85 || p.pivot > 0 || gap < 0.002 ? yaw : Math.atan2(dx, dz);
    const delta = aiming - p.facing;
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
    const bearing = p.facing + T.MathUtils.clamp(turn, -dt * 3.65, dt * 3.65);
    const ux = Math.sin(bearing),
     uz = Math.cos(bearing);
    const speed = Math.min(gap / dt, p.speed + 0.27, p.pace + dt * 2.7) * Math.max(0, Math.cos(turn));
    const stride = speed * dt;
    a = p.previous.x + ux * stride;
    b = p.previous.z + uz * stride;
    if (!clear(a, b) || blocked((p.previous.x + a) / 2, (p.previous.z + b) / 2)) continue;
    if (!j && speed > 0.4 && !clear(a + ux * 0.58, b + uz * 0.58)) continue;
    p.facing = bearing;
    p.gait += stride;
    p.pace = speed;
   }
   point.x = a;
   point.z = b;
   p.side = d;
   p.last = time;
   p.previous.copy(point);
   heading.set(Math.sin(p.facing), 0, Math.cos(p.facing));
   return true;
  }
  if (continuous && clear(p.previous.x, p.previous.z)) {
   point.copy(p.previous);
   p.pace = 0;
   p.last = time;
   heading.set(Math.sin(p.facing), 0, Math.cos(p.facing));
   return true;
  }
  return false;
 }
 function update(time: number, eye: T.Vector3) {
  event = encounter(time);
  near.length = visible.length = 0;
  for (const p of people) place(p, time, eye);
  near.sort((a, b) => a.distance - b.distance);
  // Reserve the whole conversation circle before routing passers-by.
  for (const p of near) if (p.group >= 0 || (p === guest && event && event.t >= -2 && event.t < 5.6)) visible.push(p);
  for (const p of near) {
   if (visible.length >= 128) break;
   if (p.group >= 0 || (p === guest && visible.includes(p))) continue;
   if (align(p, time)) visible.push(p);
  }
  for (const p of visible) {
   if (p === guest || p.group >= 0 || p.blend || p.distance > 48 ** 2 || time - p.wave < 22 || time < p.wave) continue;
   for (const q of visible) {
    if (q === guest || q.group >= 0 || q.blend || time - q.wave < 22) continue;
    const dx = q.point.x - p.point.x,
     dz = q.point.z - p.point.z,
     d = dx * dx + dz * dz;
    if (d < 4.5 ** 2 || d > 6 ** 2 || p.heading.dot(q.heading) > -0.55) continue;
    if (
     dx * p.heading.x + dz * p.heading.z < 0.85 * Math.sqrt(d) ||
     dx * q.heading.x + dz * q.heading.z > -0.85 * Math.sqrt(d)
    )
     continue;
    if (blocked(p.point.x + dx / 2, p.point.z + dz / 2)) continue;
    if ((p.id * 17 + q.id * 7) % 13 !== 0) continue;
    p.target = q.id;
    q.target = p.id;
    p.wave = q.wave = time;
    break;
   }
  }
  return visible;
 }
 return {people, update, circles, blocked};
}

// A slot only reserves a draw and a ground contact. The route ID owns
// the appearance, so recycling a slot cannot give someone a new outfit.
export function casting(library: ReturnType<typeof models>, group: T.Group) {
 const slots: ReturnType<typeof person>[] = [];
 const outfits = new Map<number, ReturnType<typeof wardrobe>>();
 function assign(slot: number, id: number) {
  const style = id % 96,
   body = (style * 5 + Math.floor(style / 12) * 7) % 12;
  const previous = slots[slot];
  if (previous?.style === style) return previous;
  if (previous) {
   group.remove(previous.mesh);
   previous.mesh.material.dispose();
  }
  const model = library[body];
  let outfit = outfits.get(style);
  if (!outfit) {
   outfit = wardrobe(model, style, false);
   outfits.set(style, outfit);
  }
  const actor = person(model, style, false, outfit);
  slots[slot] = actor;
  group.add(actor.mesh);
  return actor;
 }
 return {slots, assign};
}

export async function residents(
 data: ArrayBuffer,
 g: Geography,
 roads: T.Object3D,
 group: T.Group,
 contacts: T.InstancedMesh[],
 walls: Float32Array,
 camera: T.PerspectiveCamera,
 makeBatch: typeof crowdBatch
) {
 const [raw, atlas] = await Promise.all([
  new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
  new T.TextureLoader().loadAsync('/assets/residents.webp')
 ]);
 atlas.colorSpace = T.SRGBColorSpace;
 const crowdDraws = makeBatch(group, atlas);
 const library = models(raw, atlas),
  floor = pavingHeight(g, roads),
  city = crowd(g, walls);
 const {slots, assign} = casting(library, group);
 let bathers: ReturnType<typeof bathing> | undefined;
 const cards = new Map<number, T.Mesh>();
 const props = new Map<number, T.Mesh>();
 const objects = [
  [new T.BoxGeometry(0.075, 0.145, 0.012), new T.MeshStandardMaterial({color: 0x233441})],
  [new T.BoxGeometry(0.33, 0.212, 0.014), new T.MeshStandardMaterial({color: 0xe4d4a8})],
  [new T.BoxGeometry(0.31, 0.196, 0.218), new T.MeshStandardMaterial({color: 0xaf825d})]
 ] as const;
 const quay = () => 5.015;
 const cardShape = new T.BoxGeometry(0.155, 0.109, 0.009);
 const cardStock = new T.MeshStandardMaterial({color: 0xffe4aa});
 const hand = new T.Vector3(),
  second = new T.Vector3();
 const shadow = new T.Object3D();
 shadow.scale.set(0.27, 1, 0.38);
 let active: Walker[] = [],
  previous = -1;
 const lastView = new T.Matrix4(),
  frustum = new T.Frustum(),
  projection = new T.Matrix4(),
  bounds = new T.Sphere();
 const lastEye = new T.Vector3(Infinity, 0, 0);
 return (time: number, eye: T.Vector3) => {
  camera.updateMatrixWorld();
  projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  if (time === previous && lastEye.equals(eye) && lastView.equals(projection)) return;
  lastView.copy(projection);
  frustum.setFromProjectionMatrix(projection);
  const reset = time < previous;
  previous = time;
  lastEye.copy(eye);
  if (!bathers && Math.hypot(eye.x - 854, eye.z + 95, eye.y) < 185)
   bathers = bathing(group, i => person(library[12 + (i % 2)], i, true));
  bathers?.(time, eye);
  const visible = city.update(time, eye);
  const present = new Set(visible);
  for (const p of active)
   if (!present.has(p)) {
    slots[p.slot].mesh.visible = false;
    props.get(p.slot)?.removeFromParent();
    p.slot = -1;
   }
  active = visible.slice();
  const used = new Set(visible.map(p => p.slot));
  crowdDraws.begin();
  for (const batch of contacts) batch.count = 0;
  for (const p of visible) {
   const fresh = p.slot < 0;
   if (fresh) {
    let j = 0;
    while (used.has(j)) j++;
    p.slot = j;
    used.add(j);
    assign(j, p.id);
   }
   const actor = slots[p.slot],
    {mesh} = actor;
   // Keep path and avoidance state current outside the view. Skip skinning
   // and the much more expensive shoe queries until close to the frame.
   bounds.center.copy(p.point);
   bounds.center.y += 0.92;
   bounds.radius = p.group >= 0 ? 4 : 2.35;
   if (!frustum.intersectsSphere(bounds)) {
    mesh.visible = false;
    continue;
   }
   const returning = !mesh.visible;
   const prior = fresh ? -1 : actor.variants.indexOf(mesh.geometry);
   const level = p.distance < (prior === 0 ? 26 : 23) ** 2 ? 0 : p.distance < (prior === 1 ? 52 : 47) ** 2 ? 1 : 2;
   if (actor.bag) actor.bag.visible = p.distance < 38 ** 2 && p.id !== 0;
   const changed = mesh.geometry !== actor.variants[level];
   mesh.geometry = actor.variants[level];
   mesh.visible = true;
   const elapsed = time - (mesh.userData.last ?? time);
   mesh.name = 'Resident ' + (p.id + 1);
   if (fresh || returning || reset || changed || elapsed >= [0, 0.064, 0.155][level]) {
    const {x, z} = p.point;
    mesh.userData.last = time;
    mesh.position.set(x, 0, z);
    // Steering already limits the turn rate. A group first seen after
    // assignment has no previous frame time to interpolate from.
    mesh.rotation.y = Math.atan2(p.heading.x, p.heading.z);
    let {blend, gesture, rest} = p,
     look = 0,
     talk = 0;
    if (gesture === 0 && !['Satchel', 'Messenger'].includes(actor.bag?.name ?? '')) gesture = 4;
    let action = -1,
     amount = 0;
    if (p.group >= 0) {
     const phase = time * 1.8 + p.group;
     talk = Math.max(0, Math.sin(phase * 0.61 + p.member * 2.1)) * (0.57 + 0.4 * Math.sin(phase * 2.2));
     look = 0.26 * Math.sin(phase * 0.52 + p.member);
     const exchange = (time + p.group * 5) % 23;
     if (conversations[p.group][2] === 2 && exchange < 5) {
      action = 48 + p.member;
      amount = T.MathUtils.smoothstep(Math.min(exchange, 5 - exchange), 0, 1.92);
      rest = exchange;
      look *= 1 - amount;
      talk *= 1 - amount;
     } else {
      const clock = time + p.id * 3.77;
      rest = clock % 11;
      action = [11, 12, 14, 20, 21, 24, 27, 38, 42, 13][(Math.floor(clock / 11) + p.id) % 10];
      amount = 0.88 * T.MathUtils.smoothstep(Math.min(rest, 5 - rest), 0, 1);
      if (conversations[p.group][2] === 2)
       amount *= T.MathUtils.smoothstep(Math.min(exchange - 5, 23 - exchange), 0, 0.8);
     }
    } else if (time >= p.wave && time - p.wave < 1.32) {
     const target = city.people[p.target];
     if (present.has(target) && target.point.distanceToSquared(p.point) < 6.5 ** 2) {
      rest = time - p.wave;
      const delta = greetingAngle(p, target);
      if (delta !== null) {
       look = delta;
       gesture = 3;
       blend = Math.sin((Math.PI * rest) / 1.32);
      }
     }
    }
    const walking = p.id > 0 && p.group < 0;
    if (walking && blend > 0 && gesture !== 3 && p.action >= 0) {
     action = p.action;
     amount = blend;
     gesture = -1;
     if (action === 43 && actor.bag?.name !== 'Tote') action = 47;
     if (action === 45 && actor.bag?.name !== 'Backpack') action = 39;
    }
    stride(
     actor,
     walking ? p.gait : p.travel,
     p.speed,
     p.id,
     blend,
     gesture,
     rest,
     look,
     talk,
     walking ? Math.min(1, p.pace / p.speed) : 1
    );
    if (amount > 0) perform(actor.joints, action, amount, rest);
    if (level === 0) {
     actor.joints[0].rotation.x += 0.007 * Math.sin(time * 1.65 + p.id);
     actor.joints[1].rotation.z += 0.018 * Math.sin(time * 0.93 + p.id);
    }
    const blink = (time + p.id * 0.731) % (3.15 + (p.id % 11) * 0.16);
    const warmth = 0.002 + 0.0017 * Math.sin(p.id * 7.1);
    actor.mood.set(
     level === 0 ? 0.013 * Math.exp(-(((blink - 0.105) / 0.061) ** 2)) : 0,
     warmth + 0.002 * talk,
     -0.0045 * talk * (0.5 + 0.5 * Math.sin(time * 19)),
     0.0015 * Math.sin(time * 1.1 + p.id) + 0.002 * talk
    );
    const fall = p.id === 0 ? encounter(time) : undefined;
    if (fall && fall.t > -0.12 && fall.t < 3.94) stumble(actor, fall.t);
    actor.updatePose();
    mesh.position.y = plant(
     actor,
     p.group >= 10 ? quay : floor,
     (!!fall && fall.t > 0 && fall.t < 4) || (action >= 0 && action < 6 && amount > 0.42)
    );
    const item = action === 29 ? 1 : action === 42 ? 2 : action >= 30 && action <= 32 ? 0 : -1;
    const old = props.get(p.slot);
    if (item >= 0 && amount > 0.08 && level < 2) {
     const [geo, mat] = objects[Math.max(0, item)];
     const prop = old ?? new T.Mesh(geo, mat);
     prop.geometry = geo;
     prop.material = mat;
     if (!prop.parent) {
      mesh.add(prop);
      props.set(p.slot, prop);
     }
     const elbow = action === 30 ? 11 : 6;
     prop.position.copy(actor.model.pivots[elbow]);
     prop.position.y -= 0.31;
     prop.position.z += 0.068;
     prop.position.applyMatrix4(actor.pose[elbow]);
     if (item > 0) prop.position.x = 0;
     if (item === 2) prop.position.y += 0.07;
     prop.rotation.x = item === 1 ? -0.72 : 0;
     prop.scale.setScalar(T.MathUtils.smoothstep(amount, 0.08, 0.65));
    } else old?.removeFromParent();
   }
   crowdDraws.add(actor, level);
   const batch = contacts[p.slot >> 6];
   shadow.position.copy(mesh.position);
   shadow.position.y += 0.004;
   shadow.updateMatrix();
   batch.setMatrixAt(batch.count++, shadow.matrix);
  }
  for (const card of cards.values()) card.visible = false;
  for (const p of visible) {
   if (p.group < 0 || p.member || p.distance > 38 ** 2 || conversations[p.group][2] !== 2) continue;
   const q = city.people[p.id + 1],
    t = (time + p.group * 5) % 23;
   if (t >= 5 || !present.has(q) || !slots[p.slot].mesh.visible || !slots[q.slot].mesh.visible) continue;
   let card = cards.get(p.group);
   if (!card) {
    card = new T.Mesh(cardShape, cardStock);
    cards.set(p.group, card);
    group.add(card);
   }
   const a = slots[p.slot],
    b = slots[q.slot];
   a.mesh.updateMatrix();
   b.mesh.updateMatrix();
   hand.copy(a.model.pivots[6]);
   hand.y -= 0.319;
   hand.z += 0.066;
   second.copy(b.model.pivots[11]);
   second.y -= 0.319;
   second.z += 0.066;
   hand.applyMatrix4(a.pose[6]).applyMatrix4(a.mesh.matrix);
   second.applyMatrix4(b.pose[11]).applyMatrix4(b.mesh.matrix);
   card.visible = true;
   card.position.copy(hand).lerp(second, T.MathUtils.smoothstep(t, 2.27, 2.73));
   card.scale.setScalar(T.MathUtils.smoothstep(Math.min(t, 5 - t), 0, 0.39));
   card.rotation.set(-0.45, a.mesh.rotation.y, 0, 'YXZ');
  }
  for (const batch of contacts) {
   batch.visible = batch.count > 0;
   batch.instanceMatrix.needsUpdate = batch.visible;
  }
 };
}

function greetingAngle(p: Walker, q: Walker) {
 const dx = q.point.x - p.point.x,
  dz = q.point.z - p.point.z;
 const forward = dx * p.heading.x + dz * p.heading.z;
 if (forward <= 0 || dx * q.heading.x + dz * q.heading.z >= 0) return null;
 return T.MathUtils.clamp(Math.atan2(dx * p.heading.z - dz * p.heading.x, forward), -0.72, 0.72);
}
