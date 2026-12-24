import * as T from 'three';
import {Kit, iron} from '../places/shared/kit';
import type {Geography} from '../data/geography';

// Longitudinal stations. The stern is flat, with a narrower waterline and
// an upswept bow. Build matching lofts for the topsides and boot stripe.
const stations = [
 [-3.47, 0.71, 0.73],
 [-2.86, 0.99, 0.72],
 [-1.4, 1.13, 0.703],
 [0, 1.17, 0.715],
 [1.4, 0.94, 0.75],
 [2.58, 0.54, 0.84],
 [3.22, 0.23, 0.91],
 [3.67, 0.006, 0.97]
];
function shell(lower: number, upper: number, bottom: number, top: number) {
 const v: number[] = [];
 for (const [x, w, h] of stations) {
  v.push(x, h * lower, -w * bottom, x, h * upper, -w * top, x, h * upper, w * top, x, h * lower, w * bottom);
 }
 const indices: number[] = [];
 for (let i = 0; i < stations.length - 1; i++) {
  for (let j = 0; j < 4; j++) {
   const a = 4 * i + j,
    b = 4 * i + ((j + 1) % 4);
   indices.push(a, b, b + 4, a, b + 4, a + 4);
  }
 }
 const end = 4 * (stations.length - 1);
 indices.push(0, 3, 2, 0, 2, 1, end, end + 1, end + 2, end, end + 2, end + 3);
 const geometry = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3));
 geometry.setIndex(indices);
 const flat = geometry.toNonIndexed();
 flat.computeVertexNormals();
 return flat;
}

function sail(fore: boolean) {
 const rows = 12,
  cols = 10,
  v: number[] = [],
  indices: number[] = [];
 for (let j = 0; j <= rows; j++) {
  const t = j / rows;
  for (let i = 0; i <= cols; i++) {
   const u = i / cols;
   const gap = fore ? 0.52 + 2.82 * (1 - t) : 0.28;
   const span = (fore ? -2.59 : -3.16) * (1 - t) + 0.04 * Math.sin(Math.PI * t);
   const y = fore ? 1.03 + 6.78 * t + 0.41 * u * (1 - t) : 1.91 + 6.97 * t + 0.09 * u * (1 - t);
   v.push(gap + u * span, y, (1 - t) * (0.33 * Math.sin(Math.PI * u) + 0.39 * u));
   if (i && j) {
    const p = j * (cols + 1) + i;
    indices.push(p - cols - 2, p - cols - 1, p - 1, p - 1, p - cols - 1, p);
   }
  }
 }
 const geo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3));
 geo.setIndex(indices);
 geo.computeVertexNormals();
 return geo;
}

function yacht(g: Geography, night: {value: number}, detail: boolean) {
 const k = new Kit(g),
  white = 0xf8f3de,
  blue = 0x24465e,
  rail = 0x9c9e95,
  wood = 0x99542d;
 k.add(shell(-0.41, 0.235, 0.63, 0.88), [0, 0, 0], blue);
 k.add(shell(0.235, 0.826, 0.88, 0.985), [0, 0, 0], white);
 k.add(shell(0.826, 0.93, 0.985, 1), [0, 0, 0], blue);
 k.add(shell(0.93, 1, 1, 1), [0, 0, 0], white);
 k.post([0.37, 4.84, 0], 0.067, 0.036, 8.37, rail, 8);
 for (const fore of [true, false]) {
  const cloth = sail(fore);
  k.add(cloth, [0, 0, 0], fore ? 0xf2e8cd : 0xfff9ed);
  if (!detail) continue;
  const p = cloth.attributes.position;
  for (let j = 2; j < 12; j += 2)
   for (let i = 0; i < 10; i++) {
    const a = 11 * j + i;
    k.bar([p.getX(a), p.getY(a), p.getZ(a)], [p.getX(a + 1), p.getY(a + 1), p.getZ(a + 1)], 0.009, 0xd1c4a9, 4);
   }
 }
 k.box([-0.16, 0.846, 0], [2.91, 0.339, 1.6], white);
 k.box([-0.19, 1.064, 0], [2.65, 0.19, 1.42], blue);
 k.box([-0.23, 1.189, 0], [2.77, 0.08, 1.49], white);
 if (detail) {
  k.box([-2.52, 0.755, 0], [1.71, 0.076, 1.25], wood);
  // Seated helmsman, facing forward with a hand on the tiller.
  const oval = (x: number, y: number, z: number, w: number, h: number, d: number, tint: number) => {
   k.add(new T.SphereGeometry(1, 10, 7).scale(w, h, d), [x, y, z], tint);
  };
  k.bar([-3.35, 1.01, 0], [-2.16, 1.28, -0.24], 0.032, wood);
  oval(-2.42, 1.24, -0.56, 0.18, 0.39, 0.205, 0xc46124);
  oval(-2.39, 1.72, -0.56, 0.127, 0.164, 0.118, 0xbd845e);
  oval(-2.37, 1.815, -0.56, 0.179, 0.071, 0.141, blue);
  for (const s of [-1, 1]) {
   k.bar([-2.45, 1.435, -0.56 + s * 0.149], [-2.19, 1.24, -0.55 + s * 0.26], 0.063, blue);
   oval(-2.155, 1.258, -0.55 + s * 0.26, 0.071, 0.059, 0.061, 0xbd845e);
   k.bar([-2.42, 1.007, -0.53 + s * 0.083], [-2.02, 1.052, -0.41 + s * 0.083], 0.093, iron);
   k.bar([-2.02, 1.052, -0.41 + s * 0.083], [-1.99, 0.78, -0.41 + s * 0.083], 0.064, iron);
  }
  k.bar([0.37, 1.89, 0], [-2.89, 1.978, 0.39], 0.042, rail);
  k.bar([0.36, 8.96, 0], [-3.37, 1, 0], 0.011, iron);
  k.bar([0.36, 8.98, 0], [3.47, 1, 0], 0.011, iron);
  k.bar([0.36, 5.96, -0.69], [0.36, 5.96, 0.69], 0.023, rail);
  for (const s of [-1, 1]) {
   k.bar([0.36, 8.95, 0], [0.36, 5.96, 0.69 * s], 0.009, iron);
   k.bar([0.36, 5.96, 0.69 * s], [-0.19, 0.74, 1.07 * s], 0.01, iron);
   k.box([-2.37, 0.86, 0.66 * s], [1.35, 0.178, 0.229], white);
   for (const x of [-1.32, -0.67, 0.06, 0.74, 1.06]) k.box([x, 1.066, 0.707 * s], [0.087, 0.23, 0.063], white);
   for (let i = 0; i < stations.length; i++) {
    const [x, w, h] = stations[i];
    k.bar([x, h, w * s], [x, h + 0.43, w * s], 0.018, rail);
    if (!i) continue;
    const [px, pw, ph] = stations[i - 1];
    k.bar([px, ph + 0.43, pw * s], [x, h + 0.43, w * s], 0.012, rail);
    k.bar([px, ph, pw * s], [x, h, w * s], 0.034, wood);
   }
  }
  k.bar([-3.27, 0.71, 0], [-3.68, 2.14, 0], 0.023, wood);
  k.box([-3.84, 1.877, 0], [0.476, 0.476, 0.018], 0xbe2826);
  k.box([-3.84, 1.877, 0], [0.29, 0.091, 0.024], white);
  k.box([-3.84, 1.877, 0], [0.091, 0.29, 0.028], white);
  k.box([0.37, 9.05, 0], [0.091, 0.13, 0.093], 0xfff1c9, 'lamp');
 }
 const boat = k.build('Yacht', night);
 boat.traverse(o => (o.castShadow = false));
 return boat;
}

// A narrow, fading patch at the water plane stays level as the hull heels.
function foam() {
 const canvas = document.createElement('canvas');
 canvas.width = 512;
 canvas.height = 256;
 const c = canvas.getContext('2d')!;
 let seed = 274;
 const rand = () => {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296;
 };
 for (let i = 0; i < 3900; i++) {
  const u = rand(),
   s = i % 2 ? 1 : -1;
  const width = (1 - u) * 95 + 16;
  const y = 128 + s * (width + (rand() - 0.5) * width * 0.65 + Math.sin(u * 42) * 3);
  c.fillStyle = 'rgba(233,248,245,' + 0.72 * u + ')';
  c.fillRect(512 * u, y, 1 + rand() * 12, rand() * 2.9);
 }
 const mesh = new T.Mesh(
  new T.PlaneGeometry(11, 6.4).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({map: new T.CanvasTexture(canvas), transparent: true, depthWrite: false})
 );
 mesh.position.set(-2.73, 0.068, 0);
 return mesh;
}

export function sailing(group: T.Group, g: Geography, locations: {x: number; z: number; phase: number}[]) {
 const night = {value: 0};
 const model = yacht(g, night, true),
  wake = foam();
 const far = yacht(g, night, false).children[0] as T.Mesh;
 const fleet = new T.InstancedMesh(far.geometry, far.material, locations.length);
 fleet.name = 'Distant sails';
 fleet.frustumCulled = false;
 group.add(fleet);
 const boats = locations.map(location => {
  const root = new T.Group(),
   boat = model.clone();
  root.name = 'Lake sailboat';
  root.add(boat, wake.clone());
  group.add(root);
  return {...location, root, boat};
 });
 const transform = new T.Matrix4();
 let previousTime = NaN;
 return (time: number, dark: number, eye: T.Vector3) => {
  night.value = dark;
  const changed = time !== previousTime;
  previousTime = time;
  let rebuild = changed;
  let index = 0;
  for (const {x, z, phase, root, boat} of boats) {
   if (changed) {
    const a = phase + 0.032 + (time - 4) * 0.04;
    root.position.set(x + 35 * Math.sin(a), 0, z + 35 * Math.cos(a));
    root.rotation.y = a;
    boat.position.y = 0.05 + 0.039 * Math.sin(time * 1.25 + phase);
    boat.rotation.x = 0.094 + 0.029 * Math.sin(time * 0.94 + phase);
    boat.rotation.z = 0.019 * Math.sin(time * 1.31 + phase);
   }
   const near = root.position.distanceToSquared(eye) < 215 ** 2;
   // A change in membership shifts all following instance slots.
   if (near !== root.visible) rebuild = true;
   root.visible = near;
   if (!near) {
    if (!rebuild) {
     index++;
     continue;
    }
    root.updateMatrix();
    boat.updateMatrix();
    fleet.setMatrixAt(index++, transform.multiplyMatrices(root.matrix, boat.matrix));
   }
  }
  fleet.count = index;
  if (index && rebuild) fleet.instanceMatrix.needsUpdate = true;
 };
}
