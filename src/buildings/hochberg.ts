import * as THREE from 'three';
import type {Facade} from './buildingTypes';
import type {LandmarkDetails} from './landmarkGeometry';
import {cityPhoto} from '../ground/centreImagery';

/** Gallery looking north from below the Château. The measured tangent runs
 * viewer-right to left. Distances below start at the western corner. */
export function hochberg(face: Facade, d: LandmarkDetails) {
 const width = face.maxU - face.minU;
 const u = (x: number) => face.maxU - x;
 const trim = (x: number, y: number, w: number, h: number, depth: number) => d.box(face, u(x), y, w, h, depth, 'stone');
 trim(width / 2, 44.64, width, 6.1, 0.064);
 // Fine joints between individual courses of Hauterive stone. The painted
 // band sits just forward of the blocks, behind the projecting jambs.
 for (let row = 0; row < 13; row++) {
  const y = 41.59 + (row + 0.5) * 0.46;
  for (let start = row % 2 ? -0.53 : 0; start < width; start += 1.06) {
   const a = Math.max(start, 0),
    b = Math.min(width, start + 1.06);
   if (b - a > 0.04) trim((a + b) / 2, y, b - a - 0.014, 0.445, 0.093 + 0.005 * Math.sin(row * 8 + start * 4));
  }
 }
 for (const y of [41.52, 44.91, 47.49]) {
  trim(width / 2, y, width, 0.113, 0.31);
  trim(width / 2, y - 0.094, width, 0.073, 0.205);
 }
 // Deep shadow line under the roof and a narrow projecting metal lip.
 d.box(face, u(width / 2), 47.64, width, 0.22, 0.24, 'recess');
 d.box(face, u(width / 2), 47.77, width, 0.106, 0.46, 'metal');
 d.box(face, u(width - 0.13), 44.67, 0.123, 5.93, 0.125, 'metal', 0.21);
 for (const y of [42.08, 44.73, 47.18]) trim(width - 0.13, y, 0.19, 0.082, 0.37);
 // Two lights with a single high transom, above the painted register.
 for (let i = 0; i < 6; i++) {
  const x = ((i + 0.5) * width) / 6;
  d.box(face, u(x), 46.18, 1.64, 2.36, 0.013, 'recess', 0.11);
  d.box(face, u(x), 46.18, 1.49, 2.26, 0.025, 'glass', 0.125);
  for (const dx of [-0.86, 0, 0.86]) {
   trim(x + dx, 46.18, 0.145, 2.41, 0.29);
   trim(x + dx, 46.18, 0.087, 2.41, 0.34);
   for (const y of [45.08, 47.28]) trim(x + dx, y, 0.21, 0.16, 0.36);
  }
  trim(x, 46.55, 1.8, 0.152, 0.32);
  trim(x, 46.52, 1.8, 0.064, 0.355);
  trim(x, 45.002, 1.84, 0.076, 0.365);
  trim(x, 47.38, 1.94, 0.14, 0.34);
 }
 const step = width / 32;
 for (let i = 0; i < 32; i++) {
  const x = (i + 0.5) * step;
  d.blindArch(face, u(x), 41.59, 0.31, 0.425);
  for (let j = 0; j < 4; j++) trim(x, 41.46 - j * 0.145, 0.36 - j * 0.053, 0.153, 0.57 - j * 0.115);
 }
 for (const x of [0.25, width - 0.25])
  for (let j = 0; j < 6; j++) trim(x, 41.34 - j * 0.19, 0.48 - j * 0.046, 0.2, 0.8 - j * 0.125);
 for (const y of [33.5, 37.34])
  for (let i = 0; i < 4; i++) {
   const x = ((i + 0.5) * width) / 4;
   d.box(face, u(x), y + 1.225, 1.55, 2.45, 0.058, 'recess');
   d.box(face, u(x), y + 1.225, 1.44, 2.34, 0.034, 'glass', 0.062);
   for (const dx of [-0.81, 0, 0.81]) trim(x + dx, y + 1.225, 0.146, 2.55, 0.245);
   trim(x, y + 1.56, 1.73, 0.124, 0.247);
   trim(x, y + 2.47, 1.82, 0.156, 0.26);
   trim(x, y, 1.96, 0.168, 0.355);
   trim(x, y - 0.139, 1.78, 0.11, 0.205);
   d.counters.windows++;
  }

 // Source: Gabd, Château de Neuchâtel blasons.JPG, CC BY-SA 3.0.
 // UVs follow the four painted corners in a 1024 × 778 reference frame.
 // Compensate for the receding wall using the end heights of the band.
 const w = 13.65,
  h = 1.71;
 const geometry = new THREE.PlaneGeometry(w, h, 64, 1);
 const uv = geometry.attributes.uv;
 for (let i = 0; i < uv.count; i++) {
  const t = uv.getX(i),
   v = uv.getY(i);
  const s = t / (0.66 + 0.34 * t);
  const px = THREE.MathUtils.lerp(201, 569, s);
  const py = THREE.MathUtils.lerp(v ? 251 : 351, v ? 508 : 574, s);
  uv.setXY(i, px / 1024, 1 - py / 778);
 }
 const map = cityPhoto('/assets/hochberg-gabd.jpg');
 const material = new THREE.MeshStandardMaterial({map, roughness: 0.96});
 // Recover pigment contrast in the shaded photograph before scene lighting.
 material.onBeforeCompile = shader => {
  shader.fragmentShader = shader.fragmentShader.replace(
   '#include <map_fragment>',
   `#include <map_fragment>
    diffuseColor.rgb=max(vec3(.012),diffuseColor.rgb*2.15-.109);
  `
  );
 };
 const band = new THREE.Mesh(geometry, material);
 band.name = 'Galerie Philippe de Hochberg';
 band.receiveShadow = true;
 band.rotation.y = Math.atan2(face.normal[0], face.normal[2]);
 band.position
  .fromArray(face.p0)
  .addScaledVector(new THREE.Vector3().fromArray(face.tangent), u(0.25 + w / 2))
  .addScaledVector(new THREE.Vector3().fromArray(face.normal), 0.135);
 band.position.y = 43.91;
 return band;
}
