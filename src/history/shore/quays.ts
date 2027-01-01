import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {coast} from '../waterfront/trace.ts';
import {port} from './coast.ts';

// Masonry and coping, with inferred blocks and heights. Keep the blocks
// on the measured axes even where a coarse ground triangle cuts a corner.
export function quays(path: number[][], lights: number[][] = []) {
 const pieces: THREE.BufferGeometry[] = [];
 function add(part: THREE.BufferGeometry, tint: number, shade = 1) {
  const color = new THREE.Color(tint).multiplyScalar(shade),
   rgb: number[] = [];
  for (let i = 0; i < part.attributes.position.count; i++) rgb.push(color.r, color.g, color.b);
  part.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  pieces.push(part);
 }
 for (let i = 1; i < path.length; i++) {
  const [x, z] = path[i - 1],
   [u, v] = path[i],
   dx = u - x,
   dz = v - z;
  const len = Math.hypot(dx, dz),
   angle = Math.atan2(-dz, dx);
  if (!len) continue;
  add(new THREE.BoxGeometry(len + 0.32, 2.6, 1.45).rotateY(angle).translate(x + dx / 2, 0.72, z + dz / 2), 0x897869);
  const count = Math.ceil(len / 2.8);
  for (let j = 0; j < count; j++) {
   const t = (j + 0.5) / count;
   add(
    new THREE.BoxGeometry(len / count, 0.25, 1.65).rotateY(angle).translate(x + t * dx, 2.135, z + t * dz),
    0xdacdb6,
    0.94 + 0.09 * Math.sin(32 * i + 17 * j)
   );
  }
 }
 for (const [x, z, tint] of lights) {
  add(new THREE.CylinderGeometry(0.88, 1, 3.4, 10).translate(x, 1.6, z), 0xcebfac);
  add(new THREE.CylinderGeometry(0.6, 0.72, 3.4, 10).translate(x, 4.9, z), tint);
  add(new THREE.CylinderGeometry(0.64, 0.68, 0.66, 10).translate(x, 5.4, z), 0xebe8d1);
 }
 const mesh = new THREE.Mesh(mergeGeometries(pieces), new THREE.MeshStandardMaterial({vertexColors: true}));
 mesh.receiveShadow = true;
 return mesh;
}

// Plain timber jetties, 3 m wide. Width, height and colour are inferred.
export function jetties(paths: number[][][]) {
 const pieces: THREE.BufferGeometry[] = [];
 for (const path of paths)
  for (let i = 1; i < path.length; i++) {
   const [x, z] = path[i - 1],
    dx = path[i][0] - x,
    dz = path[i][1] - z;
   const part = new THREE.BoxGeometry(Math.hypot(dx, dz) + 3, 2.8, 3)
    .rotateY(Math.atan2(-dz, dx))
    .translate(x + dx / 2, -0.3, z + dz / 2);
   pieces.push(part);
  }
 const mesh = new THREE.Mesh(mergeGeometries(pieces), new THREE.MeshStandardMaterial({color: 0x86705a, roughness: 1}));
 mesh.receiveShadow = true;
 return mesh;
}

export function harbourEdges(lake: number[][], west: number, east: number) {
 const basin = lake.slice(west, east);
 const start = basin.findIndex(([x, z]) => x > 340 && x < 355 && z < 80);
 const end = basin.findIndex(([x, z]) => x > 455 && z > 30);
 // The navigation marks use the locations in places/breakwater.ts.
 return {
  original: quays(coast.slice(14, 33).map(port)),
  inner: quays(basin.slice(start, end)),
  outer: quays(
   basin.slice(
    end - 1,
    basin.findIndex(([x]) => x > 680)
   ),
   [
    [614.5, 36, 0x146746],
    [465, 66, 0x146746],
    [566.9, 77.9, 0xb63125]
   ]
  )
 };
}
