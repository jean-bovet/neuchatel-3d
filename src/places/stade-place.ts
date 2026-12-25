import * as T from 'three';
import {Kit, type Place} from './shared/kit';
import {maladiere} from './maladiere';

const chalk = 0xf4f4e7,
 steel = 0x90979d,
 red = 0xb92831;
const deck = 14.5;

// Mipmaps keep the thin white field markings continuous in elevated views.
export const place: Place = {draw: stade, signs: (_, night) => playingSurface(night), live: true};
function playingSurface(night: {value: number}) {
 const canvas = document.createElement('canvas');
 canvas.width = 120 * 16;
 canvas.height = 80 * 16;
 const c = canvas.getContext('2d')!;
 c.translate(canvas.width / 2, canvas.height / 2);
 c.scale(16, 16);
 c.fillStyle = '#315d31';
 c.fillRect(-60, -40, 120, 80);
 for (let i = 0; i < 18; i++) {
  c.fillStyle = i % 2 ? '#386d36' : '#407539';
  c.fillRect(-52.5 + (i * 105) / 18, -34, 105 / 18 + 0.04, 68);
 }
 c.strokeStyle = c.fillStyle = '#fff';
 c.lineWidth = 0.18;
 c.strokeRect(-52.5, -34, 105, 68);
 c.fillRect(-0.09, -34, 0.18, 68);
 function arc(x: number, z: number, r: number, a: number, b: number) {
  c.beginPath();
  c.arc(x, z, r, a, b);
  c.stroke();
 }
 arc(0, 0, 9.15, 0, Math.PI * 2);
 for (const x of [-41.5, 0, 41.5]) arc(x, 0, 0.1, 0, Math.PI * 2);
 const t = Math.acos(5.5 / 9.15);
 for (let j = 0; j < 2; j++) {
  c.rotate(Math.PI);
  arc(-41.5, 0, 9.15, -t, t);
  c.strokeRect(-52.5, -20.16, 16.5, 40.32);
  c.strokeRect(-52.5, -9.16, 5.5, 18.32);
  arc(-52.5, -34, 1, 0, Math.PI / 2);
  arc(-52.5, 34, 1, -Math.PI / 2, 0);
 }
 const map = new T.CanvasTexture(canvas);
 map.colorSpace = T.SRGBColorSpace;
 map.anisotropy = 8;
 const mat = new T.MeshStandardMaterial({map, roughness: 1});
 mat.onBeforeCompile = shader => {
  shader.uniforms.uDusk = night;
  shader.fragmentShader = shader.fragmentShader.replace(
   '#include <map_fragment>',
   `
   #include <map_fragment>
   vec2 cut=vMapUv*vec2(3600.,2400.);
   float fibre=fract(sin(dot(floor(cut),vec2(12.9898,78.233)))*43758.5453);
   diffuseColor.rgb*=1.+.15*(fibre-.5)*(1.-smoothstep(.4,2.,length(fwidth(cut))));
  `
  );
  shader.fragmentShader =
   'uniform float uDusk;\n' +
   shader.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\n totalEmissiveRadiance+=uDusk*diffuseColor.rgb*.63;'
   );
 };
 const field = new T.Mesh(new T.PlaneGeometry(120, 80).rotateX(-Math.PI / 2), mat);
 field.position.set(1188.1, deck, -520.4);
 field.rotation.y = Math.atan2(0.4, 0.9165);
 field.translateX(0.3);
 field.translateZ(-0.69);
 field.receiveShadow = true;
 return field;
}

function goalNets(k: Kit) {
 const tile = document.createElement('canvas');
 tile.width = tile.height = 64;
 const ctx = tile.getContext('2d')!;
 ctx.strokeStyle = '#ffffff';
 ctx.lineWidth = 5;
 ctx.strokeRect(0, 0, 64, 64);
 const texture = new T.CanvasTexture(tile);
 texture.wrapS = texture.wrapT = T.RepeatWrapping;
 texture.anisotropy = 4;
 const vertices: number[] = [],
  uv: number[] = [],
  indices: number[] = [];
 function panel(points: number[][], cols: number, rows: number) {
  const n = vertices.length / 3;
  for (const p of points) vertices.push(...p);
  uv.push(0, 0, cols, 0, cols, rows, 0, rows);
  indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
 }
 for (const s of [-1, 1]) {
  const a = 52.5 * s,
   b = 53.81 * s,
   c = 54.4 * s,
   w = 3.66;
  panel(
   [
    [a, 2.45, -w],
    [a, 2.45, w],
    [b, 2.39, w],
    [b, 2.39, -w]
   ],
   52,
   9
  );
  panel(
   [
    [b, 2.39, -w],
    [b, 2.39, w],
    [c, 0.022, w],
    [c, 0.022, -w]
   ],
   52,
   17
  );
  for (const z of [-w, w]) {
   panel(
    [
     [a, 2.45, z],
     [b, 2.39, z],
     [c, 0.022, z],
     [a, 0.022, z]
    ],
    11,
    17
   );
   k.bar([a, 2.45, z], [b, 2.39, z], 0.026, chalk);
   k.bar([b, 2.39, z], [c, 0.022, z], 0.024, chalk);
   k.bar([a, 0.033, z], [c, 0.033, z], 0.028, chalk);
  }
  k.bar([c, 0.033, -w], [c, 0.033, w], 0.028, chalk);
 }
 const shape = new T.BufferGeometry();
 shape.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
 shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
 shape.setIndex(indices);
 const mesh = new T.Mesh(
  shape,
  new T.MeshBasicMaterial({map: texture, transparent: true, depthWrite: false, side: T.DoubleSide})
 );
 mesh.name = 'Goal nets';
 k.attach(mesh, [0, deck, 0]);
}

function pitch(k: Kit) {
 k.box([0, deck - 0.35, 0], [121, 0.5, 81], 0x315d31);
 goalNets(k);
 for (const s of [-1, 1]) {
  for (const side of [-1, 1]) {
   k.post([52.5 * s, deck + 1.24, 3.66 * side], 0.079, 0.079, 2.47, chalk);
   k.post([52.5 * s, deck + 0.799, 34 * side], 0.022, 0.022, 1.598, chalk, 7);
   k.box([52.5 * s + 0.214, deck + 1.437, 34 * side], [0.431, 0.296, 0.016], red);
   k.box([52.5 * s + 0.214, deck + 1.437, 34 * side], [0.431, 0.091, 0.019], 0x22212a);
  }
  k.box([s * 52.5, deck + 2.48, 0], [0.15, 0.15, 7.47], chalk);
  // Keep the space immediately behind the goal clear for the net.
  for (const side of [-1, 1]) {
   k.at([0, 0, 0], (side * Math.PI) / 2, () => {
    for (let j = 0; j < 6; j++) board(k, s * (7.98 + 4.85 * j), 54.51, j);
   });
  }
  k.at([0, 0, 0], s === 1 ? 0 : Math.PI, () => {
   for (let j = 0; j < 20; j++) board(k, (j - 9.5) * 5.22, 35.57, j);
  });
 }
}

function board(k: Kit, x: number, z: number, i: number) {
 const w = z > 40 ? 4.84 : 5.21;
 k.box([x, deck + 0.474, z], [w, 0.948, 0.133], 0x222329);
 k.box([x, deck + 0.505, z - 0.072], [w - 0.047, 0.817, 0.019], i % 4 < 2 ? 0x9e1a27 : 0x2a3037);
 for (let j = 0; j < 3; j++) {
  const u = x + (j - 1) * 0.437;
  k.bar([u - 0.19, deck + 0.285, z - 0.102], [u, deck + 0.74, z - 0.102], 0.052, chalk, 5);
  k.bar([u + 0.19, deck + 0.285, z - 0.102], [u, deck + 0.74, z - 0.102], 0.052, chalk, 5);
 }
 k.box([x, deck + 0.964, z], [w, 0.049, 0.153], steel);
}

function seats() {
 // A continuous folded shell, with a narrower curved top to the backrest.
 const shape = new T.BufferGeometry();
 shape.setAttribute(
  'position',
  new T.Float32BufferAttribute(
   [
    -0.211, 0.284, -0.191, 0.211, 0.284, -0.191, -0.219, 0.255, 0.142, 0.219, 0.255, 0.142, -0.218, 0.544, 0.199, 0.218,
    0.544, 0.199, -0.156, 0.615, 0.192, 0.156, 0.615, 0.192
   ],
   3
  )
 );
 shape.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5, 4, 6, 5, 5, 6, 7]);
 shape.computeVertexNormals();
 const mesh = new T.InstancedMesh(shape, new T.MeshStandardMaterial({side: T.DoubleSide, roughness: 0.77}), 12000);
 mesh.name = 'Maladière seating';
 mesh.receiveShadow = true;
 mesh.count = 0;
 return mesh;
}

function stand(k: Kit, chairs: T.InstancedMesh, yaw: number, length: number, start: number) {
 const bays = Math.round(length / 12),
  width = length / bays,
  n = Math.floor((width - 1.15) / 0.49);
 const seat = new T.Matrix4(),
  basis = new T.Matrix4().makeRotationY(yaw),
  tint = new T.Color();
 for (let j = 0; j < 16; j++) {
  const y = deck + 0.76 + j * 0.421,
   z = start + j * 0.756;
  k.box([0, y - 0.31, z], [length, 0.62, 0.76], 0x646263);
  for (let i = 0; i < bays; i++) {
   const x = width * (i + 0.5) - length / 2;
   k.box([x, y + 0.148, z + 0.04], [width - 1.18, 0.241, 0.195], 0x302e30);
   k.box([x - width / 2, y + 0.105, z + 0.18], [1.087, 0.21, 0.385], 0xafa697);
   for (let c = 0; c < n; c++) {
    const slot = chairs.count++;
    seat.makeTranslation(x + (c - (n - 1) / 2) * 0.49, y, z).premultiply(basis);
    chairs.setMatrixAt(slot, seat);
    const color = j === 4 || j === 11 ? chalk : j === 5 || j === 12 ? 0x252227 : (i + c + j) % 4 ? red : 0xcd3139;
    chairs.setColorAt(slot, tint.setHex(color));
   }
  }
 }
 k.box([0, deck + 0.087, start - 0.61], [length, 0.91, 0.422], 0x383539);
 k.box([0, deck + 7.013, start + 12.93], [length, 0.183, 2.66], 0x635f60);
 // Aisle rails follow the rake of the stand. Alternating access openings
 // break up the dark back wall under the roof.
 for (let i = 0; i < bays; i++) {
  const x = i * width - length / 2;
  for (let j = 0; j < 4; j++) {
   const z = start + j * 3.024,
    y = deck + 1.68 + j * 1.684;
   k.bar([x, y, z], [x, y + 1.47, z + 2.64], 0.049, steel, 6);
   k.post([x, y - 0.43, z], 0.045, 0.045, 0.87, steel, 6);
  }
  if (i % 2 === 1) {
   k.box([x, deck + 8.16, start + 14.09], [3.39, 2.44, 0.26], 0x292d30);
   k.box([x, deck + 9.39, start + 13.93], [3.87, 0.28, 0.63], steel);
   k.box([x, deck + 9.14, start + 13.86], [0.86, 0.29, 0.09], 0x39886b);
  }
 }
 if (length < 80) {
  k.box([0, deck + 9.62, start + 12.33], [10.26, 3.71, 0.37], steel);
  k.box([0, deck + 9.62, start + 12.07], [9.94, 3.39, 0.23], 0x131a21);
  for (const s of [-1, 1]) {
   for (const dx of [-0.55, 0.55])
    k.box([s * 2.09 + dx, deck + 9.62, start + 11.91], [0.178, 1.96, 0.09], chalk, 'lamp');
   for (const dy of [-0.98, 0.98])
    k.box([s * 2.09, deck + 9.62 + dy, start + 11.91], [1.25, 0.165, 0.09], chalk, 'lamp');
   k.box([0, deck + 9.62 + s * 0.46, start + 11.91], [0.23, 0.23, 0.09], chalk, 'lamp');
  }
 }
}

function corners(k: Kit) {
 for (const sx of [-1, 1])
  for (const sz of [-1, 1]) {
   k.box([sx * 61.27, deck - 0.54, sz * 42.14], [16.4, 1, 12.9], 0x424348);
   k.box([sx * 62.1, deck + 3.4, sz * 48.88], [17.24, 7.35, 2.69], 0x47464b);
   k.box([sx * 68.4, deck + 3.4, sz * 41.75], [2.65, 7.35, 11.74], 0x47464b);
   k.at([sx * 59.9, 0, sz * 40.46], Math.atan2(sx, sz), () => {
    k.box([0, deck + 3.84, 0], [11.96, 7.76, 0.7], 0x343339);
    for (let j = 0; j < 10; j++) {
     k.box([(j - 4.5) * 1.2, deck + 4.39, -0.39], [1.165, 6.27, 0.12], j % 2 ? 0x902631 : 0x84212b);
    }
    k.box([0, deck + 1.58, -0.58], [4.74, 3.19, 0.26], 0x25262a);
    k.box([0, deck + 3.25, -0.66], [5.14, 0.24, 0.51], chalk);
    for (const s of [-1, 1]) k.box([s * 2.47, deck + 1.55, -0.64], [0.21, 3.22, 0.5], steel);
   });
  }
}

function mast(k: Kit, x: number, z: number, y: number) {
 k.at([x, y, z], Math.atan2(-x, -z), () => {
  for (const s of [-1, 1]) {
   for (const d of [-1, 1]) k.bar([s * 1.72, 0, d * 1.72], [s * 0.95, 13, d * 0.95], 0.105, steel);
   for (let i = 0; i < 6; i++) {
    const a = i * 2,
     b = a + 2,
     r = 1.72 - 0.059 * a;
    k.bar([-r, a, s * r], [r - 0.12, b, s * (r - 0.12)], 0.066, steel);
    k.bar([s * r, a, r], [s * (r - 0.12), b, 0.12 - r], 0.066, steel);
    k.bar([-r, a, s * r], [r, a, s * r], 0.067, steel);
   }
  }
  k.box([0, 13, 0.44], [5.64, 2.95, 0.48], 0x535861);
  for (let i = -3; i <= 3; i++)
   for (let j = -1; j <= 1; j++) k.box([i * 0.77, 13 + j * 0.87, 0.79], [0.58, 0.65, 0.21], chalk, 'lamp');
 });
}

function stade(k: Kit) {
 k.at([1188.1, 0, -520.4], Math.atan2(0.4, 0.9165), () => {
  maladiere(k);
  k.at([0.3, 0, -0.69], 0, () => {
   pitch(k);
   corners(k);
   const chairs = seats();
   for (const s of [-1, 1]) {
    const side = s > 0 ? 0 : Math.PI,
     end = (s * Math.PI) / 2;
    k.at([0, 0, 0], side, () => stand(k, chairs, side, 107, 36.4));
    k.at([0, 0, 0], end, () => stand(k, chairs, end, 72, 55.44));
   }
   k.attach(chairs, [0, 0, 0]);
  });
  for (const s of [-1, 1]) {
   mast(k, -68.5, s * 48.7 - 0.7, 23.4);
   mast(k, 69.4, s * 48.7 - 0.7, 28.8);
  }
 });
}
