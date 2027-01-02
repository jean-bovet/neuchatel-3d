import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {Kit, glass} from '../places/shared/kit';
import type {Geography} from '../data/geography';

function display(label: string) {
 const canvas = document.createElement('canvas');
 canvas.width = 512;
 canvas.height = 80;
 const ctx = canvas.getContext('2d')!;
 const map = new T.CanvasTexture(canvas);
 let current = '';
 function setLabel(text: string) {
  if (text === current) return;
  current = text;
  ctx.fillStyle = '#111819';
  ctx.fillRect(0, 0, 512, 80);
  ctx.fillStyle = '#ffbe42';
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px sans-serif';
  const split = text.indexOf(' ');
  if (/^\d+ /.test(text)) {
   ctx.fillText(text.slice(0, split), 53, 62, 95);
   ctx.fillText(text.slice(split + 1), 308, 62, 391);
  } else ctx.fillText(text, 256, 62, 495);
  ctx.fillStyle = '#272526';
  for (let i = 0; i < 80; i += 5) ctx.fillRect(0, i, 512, 1);
  map.needsUpdate = true;
 }
 setLabel(label);
 map.colorSpace = T.SRGBColorSpace;
 map.anisotropy = 4;
 const front = new T.PlaneGeometry(2.12, 0.33);
 const side = front.clone().scale(0.65, 0.65, 0.65).translate(2.99, 2.6, 1.243);
 front.rotateY(Math.PI / 2).translate(5.522, 2.69, 0);
 return {mesh: new T.Mesh(mergeGeometries([front, side]), new T.MeshBasicMaterial({map})), setLabel};
}

// Local +x forward, with the kerb on the right. The axles span six metres.
export function cityBus(g: Geography, night: {value: number}, label: string, stops = false) {
 const k = new Kit(g),
  cream = 0xeee5c4,
  trim = 0x172023,
  lime = 0x88b933,
  silver = 0xaaaead;
 k.box([0, 0.68, 0], [10.94, 0.75, 1.66], trim);
 k.box([0, 1.98, 0], [10.99, 1.94, 2.43], trim);
 k.box([0, 2.98, 0], [11, 0.16, 2.46], cream);
 k.box([-0.7, 3.15, 0], [4.3, 0.24, 1.85], silver);
 for (let i = 0; i < 17; i++) k.box([-2.58 + i * 0.21, 3.276, 0], [0.08, 0.016, 1.51], trim);
 k.box([3, 3.12, 0], [1.35, 0.13, 1.22], cream);
 for (const s of [-1, 1]) {
  for (const [a, b] of [
   [-5.5, -3.62],
   [-2.38, 2.38],
   [3.62, 5.5]
  ]) {
   const x = (a + b) / 2;
   k.box([x, 0.64, s * 1.04], [b - a, 0.82, 0.38], cream);
   k.box([x, 0.74, s * 1.236], [b - a, 0.25, 0.017], lime);
   k.box([x, 0.31, s * 1.236], [b - a, 0.055, 0.018], trim);
  }
  for (const x of [-3, 3]) {
   for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 14,
     b = ((i + 1) * Math.PI) / 14;
    k.bar(
     [x + 0.577 * Math.cos(a), 0.47 + 0.577 * Math.sin(a), 1.215 * s],
     [x + 0.577 * Math.cos(b), 0.47 + 0.577 * Math.sin(b), 1.215 * s],
     0.052,
     trim
    );
   }
  }
  k.box([0, 1.11, s * 1.221], [10.99, 0.19, 0.04], cream);
  k.box([0, 2.83, s * 1.222], [10.99, 0.09, 0.045], lime);
  const bays = [-5.47, -3.78, -2.1, -0.69, 0.69, 2.25, 3.86, 5.46];
  for (let i = 1; i < bays.length; i++) {
   if (s > 0 && (i === 4 || i === 7)) continue;
   const x = (bays[i] + bays[i - 1]) / 2,
    w = bays[i] - bays[i - 1] - 0.095;
   k.box([x, 1.84, s * 1.217], [w, 1.14, 0.025], glass);
   k.box([x, 2.61, s * 1.217], [w, 0.32, 0.025], glass);
  }
  for (let i = 0; i < 7; i++) k.box([-5.19, 0.47 + i * 0.07, s * 1.252], [0.51, 0.025, 0.02], trim);
  for (const x of [-5.32, -2.15, 2.15, 5.32]) k.box([x, 0.42, 1.254 * s], [0.105, 0.056, 0.022], 0xe69028);
  k.bar([5.27, 2.74, s * 1.22], [5.75, 2.71, s * 1.54], 0.04, trim);
  k.box([5.76, 2.44, s * 1.54], [0.135, 0.59, 0.23], trim);
  k.box([5.69, 2.44, s * 1.54], [0.012, 0.51, 0.19], silver);
  k.box([s * 5.46, 0.68, 0], [0.104, 0.89, 2.43], cream);
  k.box([s * 5.51, 0.78, 0], [0.023, 0.21, 2.44], lime);
  k.box([s * 5.51, 0.34, 0], [0.033, 0.14, 2.42], trim);
  k.box([s * 5.534, 0.5, 0], [0.02, 0.13, 0.54], 0xfff7d9);
  k.box([s * 5.5, 1.84, 0], [0.027, 1.26, 2.24], glass);
  k.box([5.533, 0.68, 0.89 * s], [0.038, 0.32, 0.49], trim);
  k.box([5.56, 0.7, 0.89 * s], [0.03, 0.125, 0.37], 0xffefc3, 'lamp');
  k.box([-5.545, 0.75, 0.98 * s], [0.05, 0.53, 0.19], 0xa32218);
  k.bar([5.526, 1.23, 0.84 * s], [5.526, 1.49, 0.42 * s], 0.021, trim);
  k.bar([5.534, 1.47, 0.83 * s], [5.534, 1.51, 0.06 * s], 0.022, trim);
 }
 for (const x of [0, 4.66]) {
  k.box([x, 1.51, 1.244], [1.41, 2.54, 0.017], 0x344243);
  k.box([x, 1.83, 1.255], [1.04, 0.78, 0.012], 0x516465);
  k.box([x, 1.1, 1.256], [0.69, 0.52, 0.011], 0x274456);
  k.box([x, 1.35, 1.262], [0.65, 0.042, 0.01], 0xa0adb0);
  k.box([x, 2.62, 1.257], [0.87, 0.037, 0.019], 0xfff4d2, 'lamp');
  for (const s of [-1, 1]) {
   k.bar([x + s * 0.55, 0.42, 1.259], [x + s * 0.55, 2.63, 1.259], 0.023, 0xebba37);
   k.box([x + s * 0.53, 1.4, 1.262], [0.113, 0.196, 0.025], 0x49607b);
  }
  k.box([x, 0.4, 1.256], [1.36, 0.11, 0.03], silver);
  k.box([x, 0.35, 1.26], [1.36, 0.054, 0.032], 0xf2ac22);
 }
 // Bake fixed doors into the body. On the stopping service, batch the four
 // leaves by finish and update only their positions while the doors move.
 const panel = stops ? new Kit(g) : k;
 for (const x of [0, 4.66])
  for (const s of [-1, 1]) {
   const width = x ? 0.74 : 0.665;
   panel.at([x + s * (width / 2 + 0.013), 0, 1.307], 0, () => {
    panel.box([0, 1.52, 0], [width, 2.56, 0.058], trim);
    panel.box([0, 1.63, 0.035], [width - 0.11, 2.09, 0.023], glass);
    panel.box([0, 1.22, 0.058], [width, 0.052, 0.025], silver);
    panel.box([-s * (width / 2 - 0.055), 1.24, 0.059], [0.027, 0.55, 0.025], 0xdba536);
    panel.box([0, 0.31, 0.036], [width - 0.04, 0.045, 0.024], 0xf9b935);
   });
  }
 const body = k.build('Bus', night);
 const sign = display(label);
 body.add(sign.mesh);
 const doors = stops ? panel.build('Doors', night) : undefined;
 if (doors) body.add(doors);
 const buffers = doors?.children.map(child => {
  const geometry = (child as T.Mesh).geometry;
  geometry.boundingSphere = new T.Sphere(new T.Vector3(2.5, 1.5, 1.4), 3.7);
  const p = geometry.attributes.position as T.BufferAttribute;
  p.setUsage(T.DynamicDrawUsage);
  return {p, closed: p.clone()};
 });
 let opened = 0;
 const tire = new Kit(g);
 const disk = (r: number, z: number, d: number, c: number, x = 0, y = 0) =>
  tire.add(new T.CylinderGeometry(r, r, d, r < 0.05 ? 7 : 24).rotateX(Math.PI / 2), [x, y, z], c);
 disk(0.478, 0, 0.296, 0x1d2022);
 for (const s of [-1, 1]) {
  disk(0.305, 0.151 * s, 0.018, silver);
  disk(0.154, 0.17 * s, 0.035, 0x4b5152);
  for (let i = 0; i < 8; i++)
   disk(0.044, 0.164 * s, 0.015, trim, 0.219 * Math.cos((i * Math.PI) / 4), 0.219 * Math.sin((i * Math.PI) / 4));
 }
 const mesh = tire.build('Wheel', night).children[0] as T.Mesh;
 const wheels = new T.InstancedMesh(mesh.geometry, mesh.material, 4);
 wheels.name = 'Bus wheels';
 wheels.receiveShadow = true;
 wheels.boundingSphere = new T.Sphere(new T.Vector3(), 4.1);
 body.add(wheels);
 const hub = new T.Object3D();
 const shade = new T.Mesh(
  new T.PlaneGeometry(10.96, 2.52).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({color: 0x10131a, transparent: true, opacity: 0.38, depthWrite: false})
 );
 shade.position.y = 0.076;
 body.add(shade);
 body.traverse(o => (o.castShadow = false));
 return {
  body,
  setLabel: sign.setLabel,
  open(f: number) {
   if (!buffers || f === opened) return;
   opened = f;
   const slide = T.MathUtils.smoothstep(f, 0.2, 1),
    lift = T.MathUtils.smoothstep(f, 0, 0.24);
   for (const {p, closed} of buffers) {
    // Each leaf has the same vertex count within a finish, in construction order.
    for (let i = 0; i < p.count; i++) {
     const leaf = Math.floor((4 * i) / p.count);
     p.setX(i, closed.getX(i) + [-0.65, 0.65, -0.73, -1.49][leaf] * slide);
     p.setZ(i, closed.getZ(i) + (leaf === 3 ? 0.231 : 0.112) * lift);
    }
    p.needsUpdate = true;
   }
  },
  roll(distance: number, steer: number) {
   let index = 0;
   for (const x of [-3, 3])
    for (const z of [-1.065, 1.065]) {
     hub.position.set(x, 0.478, z);
     hub.rotation.set(0, x > 0 ? steer : 0, -distance / 0.478, 'YXZ');
     hub.updateMatrix();
     wheels.setMatrixAt(index++, hub.matrix);
    }
   wheels.instanceMatrix.needsUpdate = true;
  }
 };
}
