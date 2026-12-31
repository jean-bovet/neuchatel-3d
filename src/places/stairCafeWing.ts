import * as T from 'three';
import {sampleHeight} from '../data/geography';
import {createCanopyGeometry, createLeafTexture, leafLight} from '../ground/foliageGeometry';
import {treeRandom} from '../ground/planting';
import {releaseImageAfterUpload} from '../rendering/releaseCopies';
import {type Kit, type P} from './shared/kit';

type Panel = (k: Kit, a: P, b: P, c: P, d: P, color: number) => void;

// This edge follows the exposed boundary of the replaced survey roof faces.
// Points are in café coordinates, with heights relative to the entrance.
const left = -2.99;
const right = 3.44;
const front = 0.36;
const ridge = -0.96;
// Continuous zinc roof over the café and the attached low annex. The far
// eaves pick up the outer points of the replaced survey roof.
const rearEdge: P[] = [
 [5.2416, 2.4347, -4.2767],
 [8.5967, 1.5886, -4.8125],
 [10.5791, -0.2733, -7.2646],
 [4.0978, -0.2733, -12.3721],
 [1.6995, 1.5886, -10.2468],
 [0.9099, 2.2597, -9.549],
 [-0.1611, 2.7937, -9.3421],
 [-3.2024, 2.2597, -5.9091]
];
const zinc = 0x575f5b;
const eave = 2.48;
const peak = 3.26;
const roofHeight = (z: number) => peak - Math.abs(z - ridge) * (z >= ridge ? (peak - eave) / (front - ridge) : 0.205);

function sharedRoof(k: Kit, panel: Panel) {
 const roofPoint = (x: number, z: number, lift = 0): P => [x, roofHeight(z) + lift, z];
 const frontLeft = roofPoint(left, front);
 const frontRight = roofPoint(right, front);
 const ridgeLeft = roofPoint(left, ridge);
 const ridgeRight = roofPoint(right, ridge);
 panel(k, frontLeft, frontRight, ridgeRight, ridgeLeft, zinc);

 // One rear surface replaces the overlapping survey facets. Its outer edge
 // shares their original boundary vertices where it meets the older roofs.
 const rear = [ridgeLeft, ridgeRight, ...rearEdge];
 const outline = rear.map(([x, , z]) => new T.Vector2(x, -z));
 const triangles = T.ShapeUtils.triangulateShape(outline, []);
 const roof = new T.BufferGeometry()
  .setAttribute('position', new T.Float32BufferAttribute(rear.flat(), 3))
  .setIndex(triangles.flat());
 roof.computeVertexNormals();
 k.add(roof, [0, 0, 0], zinc);
 // Wrap the exposed edge in a deep folded fascia with a visible underside.
 const fascia = (a: P, b: P) => {
  const drop = ([x, y, z]: P): P => [x, y - 0.145, z];
  panel(k, b, a, drop(a), drop(b), 0x465651);
  const dx = b[0] - a[0],
   dz = b[2] - a[2];
  const width = Math.hypot(dx, dz) / 0.13;
  const inset = ([x, y, z]: P): P => [x + dz / width, y - 0.145, z - dx / width];
  panel(k, drop(b), drop(a), inset(a), inset(b), 0x414b46);
  k.bar(a, b, 0.023, 0x485654, 4);
 };
 fascia(frontLeft, frontRight);
 fascia(frontRight, ridgeRight);
 fascia(ridgeRight, rearEdge[0]);
 fascia(rearEdge[rearEdge.length - 1], ridgeLeft);
 fascia(ridgeLeft, frontLeft);
 k.bar(ridgeLeft, ridgeRight, 0.035, 0x48524e);
 k.box([(left + right) / 2, eave - 0.075, front - 0.05], [right - left, 0.15, 0.16], 0x404946);
 // Run each seam along the actual roof faces, including across changes in pitch.
 for (let x = left + 0.24; x < 10.58; x += 0.32) {
  if (x < right) k.bar(roofPoint(x, front, 0.015), roofPoint(x, ridge, 0.015), 0.008, 0x424d49, 4);
  for (const face of triangles) {
   const ends: P[] = [];
   for (let i = 0; i < 3; i++) {
    const a = rear[face[i]],
     b = rear[face[(i + 1) % 3]];
    if (x < Math.min(a[0], b[0]) || x >= Math.max(a[0], b[0])) continue;
    const t = (x - a[0]) / (b[0] - a[0]);
    ends.push([x, T.MathUtils.lerp(a[1], b[1], t) + 0.015, T.MathUtils.lerp(a[2], b[2], t)]);
   }
   if (ends.length === 2 && Math.abs(ends[0][2] - ends[1][2]) > 0.002) k.bar(ends[0], ends[1], 0.008, 0x424d49, 4);
  }
 }
 // The outer flashing ties the enlarged zinc roof to the adjacent eaves.
 for (let i = 1; i < rearEdge.length; i++) {
  const lift = ([x, y, z]: P): P => [x, y + 0.018, z];
  k.bar(lift(rearEdge[i - 1]), lift(rearEdge[i]), 0.028, 0x48524e, 4);
 }

 const skylightZ = -0.29;
 const skylight = new T.Group();
 for (const [width, height, depth, y, color] of [
  [0.59, 0.085, 0.52, 0, 0x404946],
  [0.48, 0.026, 0.41, 0.053, 0x577785]
 ]) {
  const part = new T.Mesh(
   new T.BoxGeometry(width, height, depth),
   new T.MeshStandardMaterial({color, roughness: 0.45})
  );
  part.position.y = y;
  skylight.add(part);
 }
 skylight.rotation.x = Math.atan((peak - eave) / (front - ridge));
 k.attach(skylight, roofPoint(-1.54, skylightZ, 0.058));

 // The wall heads follow the same triangulated surface as the zinc.
 const weights = new T.Vector2();
 const point = new T.Vector2();
 return (x: number, z: number) => {
  if (z >= ridge) return roofHeight(z);
  point.set(x, -z);
  for (const [a, b, c] of triangles) {
   const u = outline[a],
    v = outline[b],
    w = outline[c];
   const det = (v.y - w.y) * (u.x - w.x) + (w.x - v.x) * (u.y - w.y);
   weights.set(
    ((v.y - w.y) * (point.x - w.x) + (w.x - v.x) * (point.y - w.y)) / det,
    ((w.y - u.y) * (point.x - w.x) + (u.x - w.x) * (point.y - w.y)) / det
   );
   const last = 1 - weights.x - weights.y;
   if (Math.min(weights.x, weights.y, last) >= -0.0001)
    return rear[a][1] * weights.x + rear[b][1] * weights.y + rear[c][1] * last;
  }
  return roofHeight(z);
 };
}

export function cafeWing(k: Kit, panel: Panel, x0: number, y0: number, z0: number, yaw: number) {
 const c = Math.cos(yaw),
  s = Math.sin(yaw);
 const ground = (x: number, z: number) => sampleHeight(k.g, x0 + x * c + z * s, z0 - x * s + z * c, true) - y0;
 const roofAt = sharedRoof(k, panel);
 const north = -2.79;
 const plaster = 0xd8998c;
 // Follow both verges back to the surveyed returns. The wall is set in from
 // the fascia and the pink stucco continues down to the sloping planting bed.
 const sideWalls = [
  [
   [3.16, 0.075],
   [3.25, ridge],
   [5.03, -4.23]
  ],
  [
   [-3.04, -5.9],
   [north, ridge],
   [north, 0.075]
  ]
 ];
 for (const wall of sideWalls) {
  for (let i = 1; i < wall.length; i++) {
   const [ax, az] = wall[i - 1];
   const [bx, bz] = wall[i];
   const steps = Math.ceil(Math.hypot(ax - bx, az - bz) / 0.34);
   for (let j = 0; j < steps; j++) {
    const x = T.MathUtils.lerp(ax, bx, j / steps);
    const z = T.MathUtils.lerp(az, bz, j / steps);
    const u = T.MathUtils.lerp(ax, bx, (j + 1) / steps);
    const v = T.MathUtils.lerp(az, bz, (j + 1) / steps);
    panel(
     k,
     [x, ground(x, z) - 0.23, z],
     [u, ground(u, v) - 0.23, v],
     [u, roofAt(u, v) - 0.025, v],
     [x, roofAt(x, z) - 0.025, z],
     plaster
    );
   }
  }
 }
 for (const [x, z] of [
  [north, 0.075],
  [3.155, 0.065]
 ]) {
  for (let row = 0; row < 9; row++) {
   k.box([x, 0.247 + row * 0.248, z], [row % 2 ? 0.23 : 0.17, 0.232, 0.2], 0xc4af92);
  }
 }

 const random = treeRandom(x0, z0);
 const material = new T.MeshStandardMaterial({
  map: releaseImageAfterUpload(createLeafTexture()),
  alphaTest: 0.37,
  side: T.DoubleSide,
  roughness: 0.91
 });
 material.onBeforeCompile = leafLight;
 const shrubs = new T.InstancedMesh(createCanopyGeometry(false, 38), material, 84);
 shrubs.castShadow = shrubs.receiveShadow = true;
 shrubs.name = 'Café foundation shrubs';
 const instance = new T.Object3D();
 for (let i = 0; i < 14; i++) {
  const z = -1.6 - i * 0.32,
   x = -3.27 - i * 0.015;
  const base = ground(x, z);
  const height = (roofAt(north, z) - base) * (0.68 + random() * 0.1);
  for (let j = 0; j < 6; j++) {
   const layer = Math.floor(j / 2);
   instance.position.set(
    x + (j % 2 ? -0.17 : 0.16) + (random() - 0.5) * 0.1,
    base + height * (0.24 + layer * 0.23),
    z + ((j % 2) - 0.5) * 0.25
   );
   instance.scale.set(0.48 + random() * 0.14, height * (0.4 + random() * 0.09), 0.53 + random() * 0.16);
   instance.rotation.y = (random() - 0.5) * 0.22;
   instance.updateMatrix();
   shrubs.setMatrixAt(i * 6 + j, instance.matrix);
   shrubs.setColorAt(i * 6 + j, new T.Color().setHSL(0.225 + 0.047 * random(), 0.49, 0.155 + 0.07 * random()));
  }
 }
 k.attach(shrubs, [0, 0, 0]);
}
