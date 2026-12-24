import * as T from 'three';
import {sampleHeight, type Geography} from '../data/geography';
import type {CameraGround} from '../ground/cameraGround';
import {Kit, type XY, stone, cream, iron, oak, glass} from './shared/kit';
import {front, sash} from './shared/craft';
import {sheetMaterial} from '../roads/streets';

// First mapped corner of each verified quadrilateral.
function parcel([[x, z]]: number[][]) {
 return x === -1139.22 && z === 400.71
  ? 1
  : x === -2493.2 && z === 1081.58
    ? 2
    : x === 2160.51 && z === -1724.08
      ? 3
      : 0;
}

// Share inferred row spacing and alignment with the painted beds.
function trellis([a, b, c, d]: number[][]) {
 const mix = (p: number[], q: number[], f: number): XY => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
 const rows = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
 return Array.from({length: rows}, (_, i) => {
  const t = (i + 0.5) / rows;
  return [mix(a, b, t), mix(d, c, t)];
 });
}

export function vineyards(g: Geography, parcels: number[][][], night: {value: number}, ground: CameraGround) {
 const result = new T.Group();
 const foliage = new T.IcosahedronGeometry(1, 1),
  material = new T.MeshStandardMaterial({roughness: 0.91});
 for (const polygon of parcels) {
  if (!parcel(polygon)) continue;
  const k = new Kit(g);
  const [a, , , d] = polygon,
   rows = trellis(polygon);
  const length = Math.hypot(d[0] - a[0], d[1] - a[1]);
  const count = Math.floor((length - 2) / 1.08);
  const leaves = new T.InstancedMesh(foliage, material, rows.length * count);
  leaves.name = 'Vine foliage';
  leaves.castShadow = true;
  const obj = new T.Object3D(),
   color = new T.Color();
  for (const [r, [p, q]] of rows.entries()) {
   const point = (s: number) => {
    const t = (1 + s * (length - 2)) / length,
     x = p[0] + (q[0] - p[0]) * t,
     z = p[1] + (q[1] - p[1]) * t;
    return [x, z, ground.height(x, z)];
   };
   const yaw = Math.atan2(p[1] - q[1], q[0] - p[0]);
   for (let i = 0; i < count; i++) {
    const [x, z, y] = point((i + 0.5) / count);
    obj.position.set(x, y + 1.13 + 0.12 * k.random(), z);
    obj.rotation.set(0.16 * k.random(), yaw, 0.54 * (k.random() - 0.5));
    obj.scale.set(0.74, 0.5 + k.random() * 0.29, 0.29 + k.random() * 0.14);
    k.post([x, y + 0.37, z], 0.047, 0.032, 0.96, 0x704827, 5);
    obj.updateMatrix();
    leaves.setMatrixAt(r * count + i, obj.matrix);
    leaves.setColorAt(
     r * count + i,
     color.setHSL(0.194 + k.random() * 0.065, 0.5 + k.random() * 0.21, 0.158 + k.random() * 0.109)
    );
   }
   const spans = Math.ceil(length / 4);
   for (let i = 0; i <= spans; i++) {
    const [x, z, y] = point(i / spans);
    k.post([x, y + 0.8, z], 0.057, 0.045, 1.93, 0x78563c, 6);
    if (i === 0) continue;
    const [u, v, w] = point((i - 1) / spans);
    for (const h of [0.61, 1.33]) k.bar([x, y + h, z], [u, w + h, v], 0.016, iron, 4);
   }
  }
  result.add(leaves, k.build('Vine stakes and wires', night));
 }
 return result;
}

function beds(ctx: CanvasRenderingContext2D, polygon: number[][]) {
 ctx.beginPath();
 for (const [x, z] of polygon) ctx.lineTo(x, z);
 ctx.fillStyle = '#7b874e';
 ctx.fill();
 ctx.lineWidth = 0.52;
 ctx.strokeStyle = '#b5a077';
 ctx.stroke();
 for (const [p, q] of trellis(polygon)) {
  ctx.beginPath();
  ctx.moveTo(...p);
  ctx.lineTo(...q);
  ctx.lineWidth = 0.85;
  ctx.strokeStyle = '#816d4f';
  ctx.stroke();
 }
}

// Paint on the drawn ground, which is as fine as 20/7 m beside a street.
// Only the cells around the painted shapes are drawn.
function groundSheet(
 ground: CameraGround,
 canvas: HTMLCanvasElement,
 name: string,
 [left, north, width, depth]: number[],
 [w, h]: number[],
 shapes: number[][][]
) {
 const step = 20 / 7,
  columns = Math.round(width / step),
  rows = Math.round(depth / step);
 const position: number[] = [],
  uv: number[] = [],
  index: number[] = [];
 const close = (x: number, z: number) =>
  shapes.some(shape => {
   let within = false;
   for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [ax, az] = shape[j],
     [bx, bz] = shape[i];
    const dx = bx - ax,
     dz = bz - az;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    if (Math.hypot(ax + t * dx - x, az + t * dz - z) < 3.5) return true;
    if (az > z !== bz > z && x < ax + ((z - az) / dz) * dx) within = !within;
   }
   return within;
  });
 for (let j = 0; j <= rows; j++)
  for (let i = 0; i <= columns; i++) {
   const x = left + i * step,
    z = north + j * step;
   position.push(x, ground.height(x, z) + 0.09, z);
   uv.push((x - left) / w, 1 - (z - north) / h);
   if (i === columns || j === rows || !close(x + step / 2, z + step / 2)) continue;
   const a = j * (columns + 1) + i,
    b = a + columns + 1;
   index.push(a, b, a + 1, b, b + 1, a + 1);
  }
 const geo = new T.BufferGeometry();
 geo.setAttribute('position', new T.Float32BufferAttribute(position, 3));
 geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
 geo.setIndex(index);
 geo.computeVertexNormals();
 const mesh = new T.Mesh(geo, sheetMaterial(canvas));
 mesh.name = name;
 mesh.receiveShadow = true;
 return mesh;
}

export function vineyardPaths(g: Geography, parcels: number[][][], ground: CameraGround) {
 const canvas = document.createElement('canvas');
 canvas.width = 1040;
 canvas.height = 960;
 const ctx = canvas.getContext('2d')!;
 ctx.setTransform(8, 0, 0, 8, 1170 * 8, -350 * 8);
 const west = document.createElement('canvas');
 west.width = 1280;
 west.height = 560;
 const verge = west.getContext('2d')!;
 verge.setTransform(4, 0, 0, 4, 2630 * 4, -990 * 4);
 for (const polygon of parcels) {
  if (parcel(polygon) === 1) beds(ctx, polygon);
  if (parcel(polygon) === 2) beds(verge, polygon);
 }
 ctx.beginPath();
 const garden = [
  [-1110, 400],
  [-1092, 390],
  [-1081, 409],
  [-1100, 417]
 ];
 for (const [x, z] of garden) ctx.lineTo(x, z);
 ctx.fillStyle = '#74894e';
 ctx.fill();
 ctx.beginPath();
 ctx.moveTo(-1096, 400);
 ctx.lineTo(-1089, 414);
 ctx.lineWidth = 2.25;
 ctx.strokeStyle = '#c4b69b';
 ctx.stroke();
 ctx.lineJoin = 'round';
 const painted = [garden, ...parcels.filter(p => parcel(p) === 1)];
 for (const road of g.roads) {
  if (![1125452026, 1125452027, 1541266531].includes(road.id ?? 0)) continue;
  g.surfaceAreaIds?.add(road.id!);
  ctx.beginPath();
  for (const [x, z] of road.points) ctx.lineTo(x, z);
  for (const [i, end] of road.points.slice(1).entries()) painted.push([road.points[i], end]);
  ctx.setLineDash([]);
  ctx.strokeStyle = '#b9ad95';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (road.kind === 'steps') {
   ctx.strokeStyle = '#716757';
   ctx.lineWidth = 1.48;
   ctx.setLineDash([0.16, 0.37]);
   ctx.stroke();
  }
 }
 return [
  groundSheet(ground, canvas, 'Évole vineyard stairs', [-1170, 350, 140, 120], [130, 120], painted),
  groundSheet(
   ground,
   west,
   'Serrières vineyard',
   [-2630, 990, 320, 140],
   [320, 140],
   parcels.filter(p => parcel(p) === 2)
  )
 ];
}

// Lake side of surveyed 49376C with a raised central bay.
export function coteau(k: Kit) {
 for (const [a, b, c, d, raised] of [
  [-1099.1, 399.6, -1103.2, 402, 0],
  [-1089.9, 394.7, -1093.7, 396.9, 0],
  [-1094.6, 398.4, -1097.7, 400.2, 1]
 ]) {
  front(k, [a, b], [c, d], L => {
   const x = L / 2,
    top = raised ? 43.72 : 41.15;
   k.box([x, (top + 27) / 2, 0.04], [L, top - 27, 0.16], raised ? 0xe4c8a6 : 0xe9d6b4);
   for (const h of [30.14, 33.54, 40.88]) k.box([x, h, 0.16], [L + 0.05, 0.21, 0.36], cream);
   for (let j = 0; j < (raised ? 4 : 3); j++) {
    const y = 31.82 + j * 3.55;
    if (!j && raised) {
     k.arch(x, 29.9, 0.28, 1.69, 3.31, false, oak);
     for (const side of [-1, 1]) {
      k.box([x + 0.39 * side, 31.69, 0.34], [0.61, 1.12, 0.09], glass, 'pane');
      k.box([x + 0.39 * side, 30.65, 0.34], [0.61, 0.74, 0.09], 0x543526);
     }
     for (let i = 0; i < 5; i++) k.box([x, 29.82 - i * 0.155, 0.71 + i * 0.395], [2.27, 0.2, 0.46], stone);
    } else {
     sash(k, x, y, 0.15, 1.49, 2.04, 0x814438);
     k.box([x, y + 1.19, 0.31], [1.97, 0.155, 0.29], stone);
     k.box([x, y + 1.17, 0.41], [0.27, 0.38, 0.19], cream);
    }
   }
   if (raised) {
    k.box([x, 33.86, 0.77], [3.12, 0.17, 1.47], cream);
    for (let i = -8; i <= 8; i++) k.box([x + i * 0.18, 34.42, 1.44], [0.032, 0.98, 0.036], iron);
    k.box([x, 34.91, 1.44], [3, 0.062, 0.066], iron);
    for (const side of [-1, 1]) {
     k.box([x + 1.44 * side, 34.91, 0.81], [0.052, 0.061, 1.32], iron);
     k.bar([x + side, 33.21, 0.22], [x + side, 33.81, 1.28], 0.091, stone);
    }
   }
  });
 }
 for (const [x, z, r] of [
  [-1101, 409, 2.38],
  [-1089, 400, 2.19],
  [-1086, 396, 1.88],
  [-1124, 381, 3.29],
  [-1136, 390, 2.6],
  [-1115, 389, 2.49]
 ])
  k.trees.push([x, z, r]);
 for (const [x, z] of [
  [-1104, 412],
  [-1114, 396],
  [-1122, 381]
 ])
  k.lamp(x, sampleHeight(k.g, x, z, true), z, 3.5);
}
