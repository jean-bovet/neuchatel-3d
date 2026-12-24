import * as THREE from 'three';
import {lampsOn} from '../rendering/hillLight';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {sampleHeight, type Geography} from '../data/geography';

// Wikimedia Commons object point converted to LV95, relative to the city origin.
const x = -207.65,
 z = -153.51;
type Point = [number, number, number];
type Section = [number, number, number, number, number];

/** Original interpretation of the parvis monument. Local +Z faces the church. */
export function createFarel(geography: Geography) {
 const group = new THREE.Group();
 group.name = 'Guillaume Farel';
 group.position.set(x, sampleHeight(geography, x, z, true) + 0.1, z);
 group.rotation.y = Math.atan2(15.3, -8.5);
 const parts: THREE.BufferGeometry[] = [];
 const limestone = 0xd4c6af,
  marble = 0xe1dccd,
  shade = 0x847968;
 function add(g: THREE.BufferGeometry, p: Point, color = marble, rotation: Point = [0, 0, 0]) {
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)));
  g.translate(...p);
  const tint = new THREE.Color(color),
   rgb = [];
  for (let i = 0; i < g.attributes.position.count; i++) rgb.push(tint.r, tint.g, tint.b);
  g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  g.deleteAttribute('uv');
  parts.push(g.index ? g.toNonIndexed() : g);
 }
 function block(size: Point, p: Point, color = limestone, rotation?: Point) {
  add(new THREE.BoxGeometry(...size), p, color, rotation);
 }
 function oval(p: Point, size: Point, color = marble, rotation?: Point) {
  add(new THREE.SphereGeometry(1, 16, 12).scale(...size), p, color, rotation);
 }
 function cord(path: Point[], radius: number, color = marble) {
  const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p)));
  add(new THREE.TubeGeometry(curve, 14, radius, 7), [0, 0, 0], color);
 }
 // Drapery sections vary in width, depth and centre. The folds turn with
 // the torso and separate around the forward knee.
 function drape(rows: Section[], folds: number) {
  const v: number[] = [],
   indices: number[] = [],
   n = 64;
  rows.forEach(([cx, y, cz, w, d], j) => {
   for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n,
     b = a * folds + j * 0.42;
    const r = 1 + 0.083 * Math.cos(b) + 0.036 * Math.sin(2 * b + 0.6);
    v.push(cx + w * r * Math.cos(a), y, cz + d * r * Math.sin(a));
    const k = j * n + i,
     l = j * n + ((i + 1) % n);
    if (j) indices.push(k - n, k, l, l, l - n, k - n);
   }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  add(g, [0, 0, 0]);
 }
 for (const [radius, top, h] of [
  [3.08, 0.17, 0.56],
  [2.62, 0.34, 0.17]
 ]) {
  add(new THREE.CylinderGeometry(radius, radius, h, 8), [0, top - h / 2, 0], 0xa48c75, [0, Math.PI / 8, 0]);
 }
 for (const [width, top, h] of [
  [2.55, 0.57, 0.23],
  [2.35, 0.68, 0.11],
  [1.33, 1.05, 0.37],
  [1.44, 1.15, 0.1],
  [1.23, 1.47, 0.32],
  [1.31, 1.54, 0.07],
  [1.17, 2.73, 1.19],
  [1.25, 2.83, 0.1],
  [1.4, 2.91, 0.08],
  [1.22, 3.02, 0.11],
  [1.05, 3.14, 0.12]
 ]) {
  block([width, h, width], [0, top - h / 2, 0]);
 }
 for (let i = 0; i < 4; i++) {
  const a = (i * Math.PI) / 2,
   s = Math.sin(a),
   c = Math.cos(a);
  const cornerX = c + s,
   cornerZ = c - s;
  const profile = new THREE.Shape();
  profile.moveTo(0.8, 0.5);
  profile.lineTo(1.87, 0.5);
  profile.lineTo(1.87, 0.63);
  profile.lineTo(0.8, 1.17);
  profile.closePath();
  const support = new THREE.ExtrudeGeometry(profile, {depth: 0.15, bevelEnabled: false});
  support.translate(0, 0, -0.075);
  add(support, [0, 0, 0], limestone, [0, a - Math.PI / 4, 0]);
  cord(
   [
    [cornerX * 0.59, 1.16, cornerZ * 0.59],
    [cornerX * 0.97, 0.87, cornerZ * 0.97],
    [cornerX * 1.32, 0.63, cornerZ * 1.32]
   ],
   0.088,
   limestone
  );
  const pos: Point = [cornerX * 1.32, 0.53, cornerZ * 1.32];
  add(new THREE.CylinderGeometry(0.085, 0.16, 0.56, 8), pos);
  oval([pos[0], 0.81, pos[2]], [0.09, 0.12, 0.09]);
  add(new THREE.CylinderGeometry(0.065, 0.078, 1.21, 12), [0.55 * (c + s), 2.13, 0.55 * (c - s)], marble);
  for (let j = -2; j <= 2; j++) {
   const arc: Point[] = [];
   for (let t = 0; t <= 8; t++) {
    const u = 0.19 * j + 0.095 * Math.cos((t * Math.PI) / 8);
    arc.push([u * c + 0.6 * s, 2.52 + 0.105 * Math.sin((t * Math.PI) / 8), 0.6 * c - u * s]);
   }
   cord(arc, 0.029, limestone);
  }
 }
 // Robe and shoes, gathered at the waist under a split mantle.
 for (const side of [-1, 1]) oval([side * 0.19, 3.21, side * 0.105 + 0.17], [0.114, 0.085, 0.225], 0xb5ac9c);
 drape(
  [
   [0, 3.15, 0, 0.41, 0.29],
   [-0.01, 3.34, 0.01, 0.39, 0.28],
   [0.02, 3.72, 0.04, 0.34, 0.28],
   [0, 4.09, 0, 0.307, 0.216],
   [0, 4.3, 0, 0.27, 0.2],
   [0, 4.6, 0, 0.307, 0.209],
   [0, 4.76, 0, 0.36, 0.186],
   [0, 4.84, 0, 0.18, 0.133],
   [0, 4.89, 0, 0.1, 0.08]
  ],
  15
 );
 oval([0, 4.29, 0], [0.287, 0.048, 0.216], 0xb7afa1);
 for (const side of [-1, 1]) {
  const s = side;
  cord(
   [
    [s * 0.42, 3.23, 0.1],
    [s * 0.34, 3.83, 0.16],
    [s * 0.22, 4.38, 0.18],
    [s * 0.21, 4.74, 0.18],
    [s * 0.11, 4.83, 0.06]
   ],
   0.055
  );
  cord(
   [
    [s * 0.3, 3.28, 0.2],
    [s * 0.24, 3.95, 0.23],
    [s * 0.16, 4.37, 0.19],
    [s * 0.14, 4.78, 0.16]
   ],
   0.031
  );
  const elbow = s < 0 ? 5.03 : 5.15;
  drape(
   [
    [s * 0.38, 4.36, 0, 0.035, 0.04],
    [s * 0.419, 4.46, 0.01, 0.115, 0.124],
    [s * 0.39, 4.68, 0.01, 0.185, 0.166],
    [s * 0.374, 4.89, 0.076, 0.17, 0.157],
    [s * 0.369, elbow, 0.122, 0.129, 0.129],
    [s * 0.36, elbow + 0.09, 0.126, 0.045, 0.05]
   ],
   8
  );
  cord(
   [
    [s * 0.27, 4.73, 0.03],
    [s * 0.39, elbow, 0.132],
    [s * 0.224, elbow + 0.206, 0.234]
   ],
   0.104
  );
  cord(
   [
    [s * 0.52, 4.61, 0.07],
    [s * 0.438, 4.87, 0.244],
    [s * 0.215, elbow + 0.2, 0.277]
   ],
   0.034
  );
  oval([s * 0.215, elbow + 0.208, 0.24], [0.126, 0.068, 0.124], 0xcac2b2, [0, 0, s * 0.45]);
 }
 // Cap, brows, nose and the tapered beard.
 oval([0, 4.91, 0], [0.11, 0.18, 0.11]);
 oval([0, 5.015, 0.058], [0.136, 0.182, 0.152]);
 oval([0, 5.156, 0.035], [0.186, 0.041, 0.19]);
 oval([0, 5.19, 0.01], [0.163, 0.069, 0.14], 0xc6bead);
 oval([0, 5.016, 0.207], [0.024, 0.047, 0.042]);
 for (const s of [-1, 1]) {
  oval([s * 0.058, 5.046, 0.195], [0.034, 0.014, 0.011], shade);
  oval([s * 0.059, 5.066, 0.192], [0.058, 0.015, 0.022], marble, [0, 0, s * 0.16]);
  oval([s * 0.041, 4.966, 0.203], [0.056, 0.019, 0.02], 0xc5bdad, [0, 0, -s * 0.27]);
  oval([s * 0.132, 5.016, 0.063], [0.031, 0.055, 0.027]);
 }
 drape(
  [
   [0, 4.73, 0.172, 0.012, 0.014],
   [0, 4.82, 0.154, 0.067, 0.063],
   [0, 4.935, 0.132, 0.105, 0.084],
   [0, 4.97, 0.118, 0.106, 0.061]
  ],
  10
 );
 // Raised open Bible. Fingers of one hand curl over the spine.
 cord(
  [
   [-0.218, 5.24, 0.25],
   [-0.119, 5.334, 0.278],
   [0.012, 5.383, 0.28]
  ],
  0.057
 );
 cord(
  [
   [0.218, 5.36, 0.25],
   [0.18, 5.497, 0.307],
   [0.11, 5.648, 0.34]
  ],
  0.063
 );
 for (const s of [-1, 1]) {
  const rot: Point = [-0.126, -s * 0.34, -0.045];
  block([0.229, 0.389, 0.056], [s * 0.109, 5.585, 0.22], 0xe5dfcd, rot);
  block([0.244, 0.413, 0.024], [s * 0.112, 5.59, 0.263], 0xa59a87, rot);
 }
 cord(
  [
   [0, 5.38, 0.261],
   [0.017, 5.793, 0.21]
  ],
  0.027,
  limestone
 );
 for (let j = 0; j < 4; j++) {
  const y = 5.718 - j * 0.039;
  cord(
   [
    [0.157, y - 0.033, 0.319],
    [0.079, y, 0.351],
    [0.005 + j * 0.008, y - 0.008, 0.325]
   ],
   0.019
  );
  cord(
   [
    [-0.097, 5.337 + j * 0.019, 0.315],
    [-0.032, 5.392 + j * 0.013, 0.326],
    [0.021, 5.39 + j * 0.011, 0.32]
   ],
   0.014
  );
 }
 const stone = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.82,
  side: THREE.DoubleSide
 });
 stone.shadowSide = THREE.BackSide;
 stone.onBeforeCompile = shader => {
  shader.uniforms.uLanterns = lampsOn;
  shader.fragmentShader =
   'uniform float uLanterns;\n' +
   shader.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.22,.147,.078)*uLanterns;'
   );
  shader.fragmentShader = shader.fragmentShader.replace(
   '#include <color_fragment>',
   `#include <color_fragment>
    vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
    float fleck=fract(sin(dot(floor(p*85.),vec3(43.7,17.3,11.1)))*17892.);
    float stain=sin(p.y*18.+sin(p.z*24.))*sin(p.x*13.+sin(p.z*17.));
    diffuseColor.rgb*=.97+.12*(fleck-.5)*(1.-smoothstep(.01,.03,length(fwidth(p))))+.04*stain;
  `
  );
 };
 const mesh = new THREE.Mesh(mergeGeometries(parts), stone);
 mesh.castShadow = mesh.receiveShadow = true;
 group.add(mesh);
 const canvas = document.createElement('canvas');
 canvas.width = 768;
 canvas.height = 384;
 const ctx = canvas.getContext('2d')!;
 ctx.textAlign = 'center';
 ctx.fillStyle = '#514941';
 ctx.font = '52px Georgia, serif';
 ctx.fillText('À', 384, 70);
 ctx.font = 'bold 62px Georgia, serif';
 ctx.fillText('GUILLAUME FAREL', 384, 174);
 ctx.font = '46px Georgia, serif';
 ctx.fillText('RÉFORMATEUR', 384, 268);
 const map = new THREE.CanvasTexture(canvas);
 map.colorSpace = THREE.SRGBColorSpace;
 const text = new THREE.Mesh(
  new THREE.PlaneGeometry(0.97, 0.485),
  new THREE.MeshStandardMaterial({map, transparent: true, depthWrite: false})
 );
 text.position.set(0, 2.108, 0.591);
 text.receiveShadow = true;
 group.add(text);
 return group;
}
