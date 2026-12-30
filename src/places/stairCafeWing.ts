import * as T from 'three';
import {sampleHeight} from '../data/geography';
import {createCanopyGeometry, createLeafTexture, leafLight} from '../ground/foliageGeometry';
import {treeRandom} from '../ground/planting';
import {releaseImageAfterUpload} from '../rendering/releaseCopies';
import {type Kit, type P} from './shared/kit';

type Panel = (k: Kit, a: P, b: P, c: P, d: P, color: number) => void;

// The roof spans the café and the stair-side wing in one piece. The skewed
// back edge laps the surveyed clay roof, following its footprint at the join.
const left = -2.99;
const right = 3.44;
const front = 0.36;
const ridge = -0.96;
const back = [
 [right, -2.78],
 [0.17, -2.78],
 [-1.03, -3.31],
 [left, -5.78]
] as const;
const zinc = 0x575f5b;
const eave = 2.48;
const peak = 3.04;
const roofHeight = (z: number) => peak - Math.abs(z - ridge) * (z >= ridge ? (peak - eave) / (front - ridge) : 0.205);

function sharedRoof(k: Kit, panel: Panel) {
 const roofPoint = (x: number, z: number, lift = 0): P => [x, roofHeight(z) + lift, z];
 panel(k, roofPoint(left, front), roofPoint(right, front), roofPoint(right, ridge), roofPoint(left, ridge), zinc);
 const rearPlan = [[left, ridge], [right, ridge], ...back];
 const rear = new T.ShapeGeometry(new T.Shape(rearPlan.map(([x, z]) => new T.Vector2(x, -z))));
 const positions = rear.attributes.position;
 for (let i = 0; i < positions.count; i++) {
  const z = -positions.getY(i);
  positions.setXYZ(i, ...roofPoint(positions.getX(i), z));
 }
 rear.computeVertexNormals();
 k.add(rear, [0, 0, 0], zinc);

 const edge: Array<readonly [number, number]> = [[left, front], [right, front], [right, ridge], ...back, [left, ridge]];
 for (let i = 0; i < edge.length; i++) {
  const [x, z] = edge[i];
  const [nextX, nextZ] = edge[(i + 1) % edge.length];
  k.bar(roofPoint(x, z), roofPoint(nextX, nextZ), 0.033, 0x404946, 4);
 }
 k.bar(roofPoint(left, ridge), roofPoint(right, ridge), 0.035, 0x48524e);
 k.box([(left + right) / 2, eave - 0.075, front - 0.05], [right - left, 0.15, 0.16], 0x404946);
 for (let x = left + 0.24; x < right - 0.1; x += 0.32) {
  const end =
   x >= back[1][0]
    ? back[0][1]
    : x >= back[2][0]
      ? T.MathUtils.mapLinear(x, back[2][0], back[1][0], back[2][1], back[1][1])
      : T.MathUtils.mapLinear(x, back[3][0], back[2][0], back[3][1], back[2][1]);
  k.bar(roofPoint(x, front, 0.015), roofPoint(x, ridge, 0.015), 0.008, 0x424d49, 4);
  k.bar(roofPoint(x, ridge, 0.015), roofPoint(x, end, 0.015), 0.008, 0x424d49, 4);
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
}

export function cafeWing(k: Kit, panel: Panel, x0: number, y0: number, z0: number, yaw: number) {
 const c = Math.cos(yaw),
  s = Math.sin(yaw);
 const ground = (x: number, z: number) => sampleHeight(k.g, x0 + x * c + z * s, z0 - x * s + z * c, true) - y0;
 sharedRoof(k, panel);
 const north = -2.79;
 // Enclose the entire wing down to the terrain. Above the stone base the
 // stucco returns around both ends and meets the fascia without a gap.
 const plaster = 0xdba69b;
 const wall: Array<readonly [number, number]> = [
  [3.16, 0.075],
  [3.16, ridge],
  ...back.slice(0, -1),
  [north, -5.60],
  [north, ridge],
  [north, 0.075]
 ];
 for (let i = 1; i < wall.length; i++) {
  const [ax, az] = wall[i - 1];
  const [bx, bz] = wall[i];
  const steps = Math.ceil(Math.hypot(ax - bx, az - bz) / 0.4);
  for (let j = 0; j < steps; j++) {
   const x = T.MathUtils.lerp(ax, bx, j / steps);
   const z = T.MathUtils.lerp(az, bz, j / steps);
   const u = T.MathUtils.lerp(ax, bx, (j + 1) / steps);
   const v = T.MathUtils.lerp(az, bz, (j + 1) / steps);
   const base = 0.14;
   panel(k, [x, ground(x, z) - 0.23, z], [u, ground(u, v) - 0.23, v], [u, base, v], [x, base, z], 0xa59078);
   panel(k, [x, base, z], [u, base, v], [u, roofHeight(v) - 0.045, v], [x, roofHeight(z) - 0.045, z], plaster);
  }
 }
 // Carry the façade courses around the stair-side corner.
 k.bar([north - 0.015, 0.15, 0.075], [north - 0.015, 0.15, -5.68], 0.046, 0xa59078, 4);
 k.bar([north - 0.025, roofHeight(0.075) - 0.12, 0.075], [north - 0.025, peak - 0.12, ridge], 0.029, 0x5a554b, 4);
 k.bar([north - 0.025, peak - 0.12, ridge], [north - 0.025, roofHeight(-5.68) - 0.12, -5.68], 0.029, 0x5a554b, 4);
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
 const shrubs = new T.InstancedMesh(createCanopyGeometry(false, 38), material, 48);
 shrubs.castShadow = shrubs.receiveShadow = true;
 shrubs.name = 'Café foundation shrubs';
 const instance = new T.Object3D();
 for (let i = 0; i < 12; i++) {
  const z = -1.86 - i * 0.33,
   x = -3.25;
  const base = ground(x, z);
  const height = (roofHeight(z) - base) * (0.51 + random() * 0.08);
  for (let j = 0; j < 4; j++) {
   instance.position.set(x + (random() - 0.5) * 0.14, base + height * (0.25 + j * 0.172), z + ((j % 2) - 0.5) * 0.28);
   instance.scale.set(0.38 + random() * 0.14, height * (0.32 + random() * 0.11), 0.5 + random() * 0.19);
   instance.rotation.y = (random() - 0.5) * 0.22;
   instance.updateMatrix();
   shrubs.setMatrixAt(i * 4 + j, instance.matrix);
   shrubs.setColorAt(i * 4 + j, new T.Color().setHSL(0.225 + 0.047 * random(), 0.49, 0.155 + 0.07 * random()));
  }
 }
 k.attach(shrubs, [0, 0, 0]);
}
