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

function sideFacade(k: Kit, north: number, ground: (x: number, z: number) => number) {
 const stations = [-0.72, -2.52, -4.32];
 // The wall is a real side elevation now, with a continuous sill course,
 // dressed corners and evenly spaced recessed windows above the planting.
 for (let i = 0; i < 12; i++) {
  const a = 0.115 - i * 0.48,
   b = a - 0.48;
  k.bar([north - 0.025, ground(north, a) - 0.08, a], [north - 0.025, ground(north, b) - 0.08, b], 0.064, 0x9d896d, 4);
 }
 k.bar(
  [north - 0.035, roofHeight(north, 0.115) - 0.13, 0.115],
  [north - 0.035, roofHeight(north, -5.645) - 0.13, -5.645],
  0.067,
  0x8e795e,
  4
 );
 for (const z of [0.03, -5.56]) {
  const base = ground(north, z) - 0.23;
  for (let row = 0; row < 7; row++) {
   const y = base + 0.28 + row * 0.31;
   if (y > roofHeight(north, z) - 0.34) break;
   k.at([north - 0.05, y, z], -Math.PI / 2, () => {
    k.box([0, 0, 0], [0.19, 0.26, 0.105], 0xc0aa83);
   });
  }
 }
 for (const z of [-1.62, -3.42]) {
  const base = ground(north, z) - 0.23,
   top = roofHeight(north, z) - 0.19;
  k.at([north - 0.035, (base + top) / 2, z], -Math.PI / 2, () => {
   k.box([0, 0, 0], [0.085, top - base, 0.1], 0xc6b187);
   k.box([0, -(top - base) / 2, 0.035], [0.15, 0.15, 0.16], 0xb19b73);
  });
 }
 for (const z of stations) {
  const floor = ground(north, z) - 0.23,
   ceiling = roofHeight(north, z) - 0.23,
   height = Math.min(1.04, ceiling - floor - 0.64);
  if (height < 0.66) continue;
  const y = floor + (ceiling - floor) * 0.53,
   w = 0.57;
  k.at([north - 0.045, y, z], -Math.PI / 2, () => {
   // Deep stone reveal, shaded glass and fine timber mullions sit in one
   // plane so the windows belong to the masonry rather than float beside it.
   k.box([0, 0, 0], [w + 0.29, height + 0.34, 0.12], 0xd3bd91);
   k.box([0, 0, 0.071], [w + 0.035, height + 0.09, 0.04], 0x514c41);
   k.box([0, 0, 0.095], [w - 0.025, height - 0.04, 0.035], 0x30434a, 'pane');
   k.box([0, 0, 0.119], [0.044, height - 0.03, 0.025], 0xb19a75);
   k.box([0, 0, 0.121], [w - 0.02, 0.045, 0.025], 0xb19a75);
   k.box([0, -height * 0.18, 0.121], [w - 0.025, 0.034, 0.025], 0xb19a75);
   k.box([0, -height * 0.59, 0.16], [w + 0.33, 0.11, 0.28], 0xc3ad88);
   k.box([0, height * 0.5 + 0.1, 0.15], [w + 0.35, 0.12, 0.24], 0xc3ad88);
   for (const side of [-1, 1]) {
    const shutter = side * (w * 0.5 + 0.13);
    k.box([shutter, 0, 0.104], [0.19, height * 0.82, 0.042], 0x596354);
    for (let row = 0; row < 6; row++)
     k.box([shutter, (row - 2.5) * height * 0.125, 0.131], [0.165, 0.032, 0.025], 0x77806b);
   }
  });
 }
 // The surveyed house continues above the café's low zinc connector. Carry
 // its upper storey across the exposed side with the same aligned casements.
 for (const z of stations) {
  const y = 3.72,
   w = 0.72,
   h = 1.18;
  k.at([north - 0.12, y, z], -Math.PI / 2, () => {
   k.box([0, 0, 0], [w + 0.3, h + 0.35, 0.13], 0xd3bd91);
   k.box([0, 0, 0.073], [w + 0.04, h + 0.08, 0.04], 0x514c41);
   k.box([0, 0, 0.096], [w - 0.035, h - 0.04, 0.035], 0x30434a, 'pane');
   k.box([0, 0, 0.12], [0.045, h - 0.03, 0.025], 0xb19a75);
   k.box([0, 0, 0.12], [w - 0.02, 0.045, 0.025], 0xb19a75);
   k.box([0, -h * 0.2, 0.12], [w - 0.025, 0.034, 0.025], 0xb19a75);
   k.box([0, -h * 0.61, 0.16], [w + 0.34, 0.11, 0.28], 0xc3ad88);
   k.box([0, h * 0.5 + 0.1, 0.15], [w + 0.37, 0.12, 0.24], 0xc3ad88);
  });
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
   0xc6b187
  );
 }
 k.bar([north, 0.075, 0.115], [north, 0.075, -5.645], 0.047, 0x8d806c, 4);
 k.bar([-2.83, ground(north, -1.59), -1.59], [-2.83, roofHeight(north, -1.59), -1.59], 0.027, 0x5c5f57);
 sideFacade(k, north, ground);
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
