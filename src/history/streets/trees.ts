import * as THREE from 'three';
import type {Geography} from '../../data/geography';
import {firstYear} from '../era.ts';
import {type Field, port, inPort, promenade} from './network.ts';

export interface Plants {
 survey?: number[][];
 trees: number[][];
 conifers?: string;
}

// One indexed stem and crown per template. Rings shade from deep green
// underneath to sunlit tips. The instance supplies the final leaf tint.
function template(pine: boolean, phone: boolean, hill: boolean) {
 const xyz: number[] = [],
  colors: number[] = [],
  faces: number[] = [];
 let previousRadius = 0;
 function ring(n: number, h: number, r: number, shade: number, phase: number, join = true) {
  const offset = xyz.length / 3;
  for (let i = 0; i < n; i++) {
   const angle = phase + (i * 2 * Math.PI) / n;
   xyz.push(Math.cos(angle) * r, h, Math.sin(angle) * r);
   if (!shade) colors.push(0.55, 0.27, 0.32);
   else colors.push(shade, shade, shade);
   if (join) {
    const a = offset + i,
     b = offset + ((i + 1) % n);
    if (previousRadius) faces.push(a - n, a, b - n);
    if (r) faces.push(b - n, a, b);
   }
  }
  previousRadius = r;
 }
 const stem = hill ? 3 : 4;
 ring(stem, -0.05, 0.065, 0, 0, false);
 ring(stem, 0.5, 0.037, 0, 0);
 const n = hill ? (phone ? 4 : 5) : phone ? 5 : 7;
 ring(n, 0.23, 0, 0.32, 0, false);
 if (pine) {
  ring(n, 0.28, 1, 0.59, 0.3);
  if (!hill) {
   ring(n, 0.6, 0.52, 0.83, 0.6);
   ring(n, 0.56, 0.75, 0.65, 0.9);
  }
 } else {
  ring(n, 0.35, 0.78, 0.67, 0.3);
  ring(n, hill ? 0.72 : 0.61, 1, 0.94, 0.6);
  if (!hill) ring(n, 0.86, 0.68, 1.12, 0.9);
 }
 ring(n, 1, 0, 1.25, 1.2);
 const geometry = new THREE.BufferGeometry();
 geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
 geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
 geometry.setIndex(faces);
 geometry.computeVertexNormals();
 return geometry;
}

// Interpreted rows from the 1946 waterfront model, in its u,v frame.
const avenues = [
 [5, 151, 16, 8, 0, 4],
 [131, 88, 10, 0, 7, 3.5],
 [140, 72, 9, 7, 0, 3.6],
 [242, 73, 9, 8, 0, 3],
 [313, 98, 8, 1, 10, 4],
 [357, 156, 24, 8, 0, 3.7],
 [356, 168, 24, 8, -0.18, 4],
 [355, 82, 8, 10, 0, 4],
 [355, 46, 4, 0, 9, 3],
 [426, 44, 4, 0, 9, 3],
 [466, 139, 9, 9, 0, 3],
 [100, 60, 3, 8, 0, 6],
 [36, 117, 3, 8, 0, 5],
 [47, 136, 2, 6, 0, 5]
];

export function grove(
 g: Geography,
 data: Plants,
 height: Field,
 formed: Field,
 phone: boolean,
 year: THREE.IUniform<number>
) {
 const group = new THREE.Group();
 const material = new THREE.MeshLambertMaterial({vertexColors: true});
 const depthMaterial = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking});
 depthMaterial.onBeforeCompile = material.onBeforeCompile = shader => {
  shader.uniforms.streetYear = year;
  shader.vertexShader =
   'uniform float streetYear; attribute vec3 life;\n' +
   shader.vertexShader.replace(
    '#include <begin_vertex>',
    `
   float growth=life.y<0. ? 1.-smoothstep(1946.,1975.,streetYear) :
    smoothstep(life.x,life.y,max(1946.,streetYear));
   if (life.y < -1.) {
    growth=smoothstep(life.x-1.,life.x,streetYear)*(1.-smoothstep(-life.y-5.,-life.y,streetYear));
   } else if (streetYear<1946.) {
    growth*=smoothstep(life.z,min(life.z+32.,1946.),streetYear);
   }
   vec3 transformed=position*growth;
  `
   );
 };
 const {minX, minZ, width, depth} = g.terrain;
 const batches = new Map<number, number[]>();
 function plant(x: number, z: number, h: number, r: number, pine: boolean, old = false, planted = 0) {
  if (x < minX || z < minZ || x > minX + width || z > minZ + depth) return;
  const date = formed(x, z);
  if (date > 2023 || (old && date > 1946) || (planted && date > 1860)) return;
  const hash = Math.sin(x * 13.61 + z * 37.27) * 43179;
  const t = hash - Math.floor(hash);
  if (phone && z < -1050 && h < 20 && t < 0.45) return;
  const key = 2 * (Math.floor((x - minX) / 1000) + 16 * Math.floor((z - minZ) / 1000)) + Number(pine);
  let batch = batches.get(key);
  if (!batch) batches.set(key, (batch = []));
  // Long-established trees survive as smaller versions. Start later
  // only on new ground or where the archival avenues take their place.
  const start = date > 1946 ? date + 1 : inPort(x, z) > 0 ? 1946 : 1850 + 35 * t;
  batch.push(
   x,
   height(x, z),
   z,
   h,
   r,
   t,
   planted ? Math.max(planted, date + 4) : start,
   planted ? -1865 : old ? -1 : Math.min(2023, start < 1946 ? 1972 + 51 * t : start + 33 + 21 * t),
   // Keep a hillside canopy in 1850, with sparser early planting below.
   Math.min(1945, Math.max(date, old ? 1890 : z < -1050 ? 1800 : 1800 + 120 * t))
  );
 }
 const mapped = new Set<number>();
 for (const [i, row] of (data.survey ?? []).entries()) {
  const [id, h, r] = row;
  if (row.length === 1) continue; // Modern handcrafted meshes are hidden here. Keep the mapped trunk.
  if (row.length === 3) mapped.add(id);
  const [x, z, H, R] = row.length === 4 ? row : [...data.trees[id], h, r];
  if (H) plant(x, z, H, R, data.conifers?.[i] === '1');
 }
 data.trees.forEach(([x, z], i) => {
  if (mapped.has(i)) return;
  // Assume more room to grow in a mapped garden than on a pavement.
  const park = g.parks?.some(ring => {
   let inside = false;
   for (let j = 1; j < ring.length; j++) {
    const [a, b] = ring[j - 1],
     [u, v] = ring[j];
    if (b > z !== v > z && x < a + ((z - b) * (u - a)) / (v - b)) inside = !inside;
   }
   return inside;
  });
  plant(x, z, park ? 13 : 10, park ? 5 : 3.6, false);
 });
 for (const [u, v, n, du, dv, r] of avenues) {
  for (let i = 0; i < n; i++) plant(...port([u + i * du, v + i * dv]), 3.6 + 2.24 * r, r, false, true);
 }
 if (g.roads.some(w => w.id === 26699583)) {
  for (const [from, u, v, a, b] of promenade) {
   for (let i = u + 5; i < a; i += 10) {
    const centre = v + ((b - v) * (i - u)) / (a - u);
    for (const side of [-5, 5]) plant(...port([i, centre + side]), 10, 3.8, false, false, from);
   }
  }
 }
 if (g.roads.some(w => w.id === 57691587)) {
  // Interpreted limes framing the lower river upstream of Pont-Neuf.
  for (const side of [-11, 11]) {
   for (let i = 0; i < 3; i++) plant(51 + 2 * i + side, 15 + i * 10, 13, 4.5, false, false, firstYear);
  }
 }
 const matrix = new THREE.Matrix4(),
  rotation = new THREE.Matrix4(),
  color = new THREE.Color();
 for (const [key, rows] of batches) {
  const pine = key % 2 === 1;
  const geometry = template(pine, phone, minZ + 1000 * (Math.floor(key / 32) + 1) < -400);
  const bright = new THREE.Color(pine ? 0x607951 : 0x94a852);
  const mesh = new THREE.InstancedMesh(geometry, material, rows.length / 9);
  const ages = new Float32Array(rows.length / 3);
  for (let i = 0; i < rows.length; i += 9) {
   const [x, y, z, h, r, t, start, end, early] = rows.slice(i, i + 9);
   matrix.makeScale(r, h, r * (0.84 + 0.25 * t));
   matrix.premultiply(rotation.makeRotationY(t * 6.28));
   mesh.setMatrixAt(i / 9, matrix.setPosition(x, y, z));
   color.setHex(pine ? 0x304f3f : 0x486335).lerp(bright, (t * 17) % 1);
   mesh.setColorAt(i / 9, color);
   ages[i / 3] = start;
   ages[i / 3 + 1] = end;
   ages[i / 3 + 2] = early;
  }
  geometry.setAttribute('life', new THREE.InstancedBufferAttribute(ages, 3));
  mesh.customDepthMaterial = depthMaterial;
  mesh.castShadow = !phone;
  mesh.receiveShadow = true;
  group.add(mesh);
 }
 return {
  group,
  dispose() {
   for (const mesh of group.children as THREE.InstancedMesh[]) {
    mesh.geometry.dispose();
    mesh.dispose();
   }
   material.dispose();
   depthMaterial.dispose();
  }
 };
}
