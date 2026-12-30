import * as T from 'three';
import {sampleHeight} from '../data/geography';
import {createCanopyGeometry, createLeafTexture, leafLight} from '../ground/foliageGeometry';
import {treeRandom} from '../ground/planting';
import {releaseImageAfterUpload} from '../rendering/releaseCopies';
import {type Kit, type P} from './shared/kit';

type Panel = (k: Kit, a: P, b: P, c: P, d: P, color: number) => void;

// The back line laps the skewed surveyed annex. The exposed wall follows
// the red outline from the low café wing to the larger building.
const cover = [
 [-2.92, 0.31],
 [0.17, 0.31],
 [0.17, -1.76],
 [-0.64, -2.49],
 [-1.03, -3.31],
 [-2.92, -5.78]
] as const;
const zinc = 0x575f5b;
const roofHeight = (x: number, z: number) =>
 2.18 + (0.31 - z) * 0.031 + (x + 2.92) * 0.055 * Math.min(1, (0.31 - z) * 0.5);

function canopyRoof(k: Kit) {
 const plan = new T.Shape(cover.map(([x, z]) => new T.Vector2(x, -z)));
 const roof = new T.ShapeGeometry(plan);
 const pos = roof.attributes.position;
 for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i),
   z = -pos.getY(i);
  pos.setXYZ(i, x, roofHeight(x, z), z);
 }
 roof.computeVertexNormals();
 k.add(roof, [0, 0, 0], zinc);
 for (let i = 0; i < 9; i++) {
  const x = -2.81 + i * 0.335;
  const z = Math.min(-1.84, -5.67 + (x + 2.81) * 1.28);
  k.bar([x, roofHeight(x, 0.3) + 0.012, 0.3], [x, roofHeight(x, z) + 0.012, z], 0.011, 0x4b5451, 4);
 }
 k.bar([-2.92, 2.18, 0.31], [-2.92, roofHeight(-2.92, -5.78), -5.78], 0.029, 0x404946);
}

// The surveyed clay facets intersect the two zinc pitches along these
// fitted valley lines. Fold a narrow strip over each material change.
function roofJoints(k: Kit, panel: Panel) {
 const valleys: P[][] = [
  [
   [-0.238, 2.575, -2.78],
   [-0.207, 2.608, -2.648],
   [1.072, 2.743, -2.109],
   [1.723, 2.811, -1.835],
   [3.281, 2.6, -2.679],
   [3.467, 2.575, -2.78]
  ],
  [
   [-0.577, 2.386, -2.162],
   [0.096, 2.409, -1.711],
   [0.17, 2.398, -1.615]
  ]
 ];
 for (const valley of valleys)
  for (let i = 1; i < valley.length; i++) {
   const [x, y, z] = valley[i - 1],
    [u, h, v] = valley[i];
   const length = Math.hypot(u - x, v - z),
    dx = ((v - z) * 0.068) / length,
    dz = ((x - u) * 0.068) / length;
   const a: P = [x, y + 0.041, z],
    b: P = [u, h + 0.041, v];
   panel(k, b, a, [x - dx, y + 0.01, z - dz], [u - dx, h + 0.01, v - dz], 0x65706b);
   panel(k, a, b, [u + dx, h + 0.01, v + dz], [x + dx, y + 0.01, z + dz], 0x535d57);
  }
}

export function cafeWing(k: Kit, panel: Panel, x0: number, y0: number, z0: number, yaw: number) {
 const c = Math.cos(yaw),
  s = Math.sin(yaw);
 const ground = (x: number, z: number) => sampleHeight(k.g, x0 + x * c + z * s, z0 - x * s + z * c, true) - y0;
 canopyRoof(k);
 roofJoints(k, panel);
 const north = -2.79;
 // The plinth is cut in short sections so the masonry follows the slope
 // under the wing and closes the exposed space above the stair bank.
 for (let i = 0; i < 12; i++) {
  const a = 0.115 - i * 0.48,
   b = a - 0.48;
  panel(
   k,
   [north, ground(north, b) - 0.23, b],
   [north, ground(north, a) - 0.23, a],
   [north, 0.07, a],
   [north, 0.07, b],
   0x96846c
  );
  panel(
   k,
   [north, 0.07, b],
   [north, 0.07, a],
   [north, roofHeight(north, a) - 0.025, a],
   [north, roofHeight(north, b) - 0.025, b],
   0xa99579
  );
 }
 k.bar([north, 0.075, 0.115], [north, 0.075, -5.645], 0.047, 0x8d806c, 4);
 k.bar([-2.83, ground(north, -1.59), -1.59], [-2.83, roofHeight(north, -1.59), -1.59], 0.027, 0x5c5f57);
 // The other return terminates inside the surveyed party wall rather than
 // ending over the adjoining yard. This also supports the pink corner.
 const south = 3.15;
 panel(
  k,
  [south, ground(south, 0.03) - 0.24, 0.03],
  [south, ground(south, -2.47) - 0.24, -2.47],
  [south, 0, -2.47],
  [south, 0, 0.03],
  0x928068
 );
 panel(k, [south, 0, 0.03], [south, 0, -2.47], [south, 2.5, -2.47], [south, 2.49, 0.03], 0xdb9e96);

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
  const height = (roofHeight(north, z) - base) * (0.51 + random() * 0.08);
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
