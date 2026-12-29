import {litGround} from '../rendering/cityLight';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from 'three';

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
  // Winter wear covers bare arms down to the wrist with the top, and bare
  // legs with dark tights. Joints 5, 6, 10 and 11 are the arms.
  const winterParts = parts.map((part, i) => {
   const joint = bones[i * 4 + (weight[i * 4] < 0.5 ? 1 : 0)];
   if (part || joint < 2) return part;
   if (![5, 6, 10, 11].includes(joint)) return 2;
   return pos[i * 3 + 1] > pivots[6].y - 0.23 ? 1 : 0;
  });
  return {geometry, pivots, parts, winterParts, atlas, levels, soles};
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
 if (!wet) litGround(mat, 'person');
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

export function wardrobe(model: ReturnType<typeof models>[number], i: number, wet: boolean) {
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
 const paint = (worn: Uint8Array) => {
  const colors = new Uint8Array(worn.length * 3);
  worn.forEach((part, k) => {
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
  return colors;
 };
 const colors = paint(parts);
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
 let warm: T.BufferAttribute | undefined;
 /** Cover bare arms and legs in winter. The colours are made when first worn. */
 function dress(winter: boolean) {
  if (winter) warm ??= new T.BufferAttribute(paint(model.winterParts), 3, true);
  for (const geo of variants) geo.setAttribute('color', winter ? warm! : tint);
 }
 return {variants, palette: swatch, bag: wet ? null : luggage(i, model), dress};
}

const sized = new T.Matrix4();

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
 const scale = mesh.scale.clone();
 function updatePose(bagSize = 1) {
  joints[0].updateMatrixWorld();
  for (let j = 0; j < pose.length; j++) pose[j].multiplyMatrices(joints[j].matrixWorld, inverse[j]);
  if (bag) {
   bag.matrix.copy(pose[0]);
   if (bagSize < 1)
    bag.matrix.multiply(sized.makeScale(bagSize, bagSize, bagSize).setPosition(0, 1.1 * (1 - bagSize), 0));
  }
 }
 return {bag, palette: outfit.palette, mesh, scale, joints, height, variants, pose, updatePose, model, mood, style: i};
}

const foot = new T.Vector3(),
 other = new T.Vector3();
export function plant(actor: ReturnType<typeof person>, floor: (x: number, z: number) => number, falling = false) {
 const {mesh, pose, model} = actor;
 const {position, skinWeight, skinIndex} = model.geometry.attributes;
 // Solve absolute height, even when replanting an already positioned mesh.
 mesh.updateMatrix();
 const origin = mesh.matrix.elements[13];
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
  foot.y -= origin;
  if (y + foot.y < limit) y = Math.max(y, floor(foot.x, foot.z) - foot.y);
 }
 return y + 0.009;
}

// A slot only reserves a draw and a ground contact. The route ID owns
// the appearance, so recycling a slot cannot give someone a new outfit.
export function casting(library: ReturnType<typeof models>, group: T.Group) {
 const slots: ReturnType<typeof person>[] = [];
 const outfits = new Map<number, ReturnType<typeof wardrobe>>();
 let cold = false;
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
   if (cold) outfit.dress(true);
  }
  const actor = person(model, style, false, outfit);
  slots[slot] = actor;
  group.add(actor.mesh);
  return actor;
 }
 /** Change everyone's clothes with the season, near and in the distant crowd. */
 function dress(winter: boolean) {
  if (winter === cold) return false;
  cold = winter;
  for (const outfit of outfits.values()) outfit.dress(winter);
  for (const {levels, parts, winterParts} of library) {
   const worn = new T.BufferAttribute(winter ? winterParts : parts, 1);
   for (const {geometry} of levels) geometry.setAttribute('part', worn);
  }
  return true;
 }
 return {slots, assign, dress};
}
