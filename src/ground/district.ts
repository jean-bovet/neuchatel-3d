import {patina, timber} from '../rendering/patina';
import * as THREE from 'three';
import {berryShrub, randomSequence, treeRandom} from './planting';
import {donjonBare} from '../roads/donjonPass';
import {createCanopyGeometry, createIndividualLeaves, createLeafTexture, leafLight} from './foliageGeometry';
import {sampleHeight, type Geography} from '../data/geography';
import {lanterns, lampsOn} from '../rendering/hillLight';
import {glazing} from '../buildings/glazing';
import {FruitPlanting, petalCorolla} from './plantDetails';
import {terraceHeight, terraceFlowers} from './hochbergTerraces';
import {phone} from '../app/phone';

// Leaves kept in a cluster of the sparse tier, out of 230.
const sparseLeaves = 46;

interface Chart {
 n: [number, number];
 windows: number[][];
 doors: number[][];
 triangles: number[];
}
export interface District {
 houses: {id: string; charts: Chart[]; stacks: number[][]; dormers: number[][]}[];
 trees: number[][];
 shrubs: number[][];
}
const V = THREE.Vector3;

/** Batch all repeated parts of a material into a single draw. */
class Parts {
 matrices: THREE.Matrix4[] = [];
 colors: THREE.Color[] = [];
 add(center: THREE.Vector3, size: THREE.Vector3, color: number | THREE.Color, rotation: number | THREE.Quaternion = 0) {
  if (donjonBare(center.x, center.y, center.z)) return;
  const q = typeof rotation === 'number' ? new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), rotation) : rotation;
  this.matrices.push(new THREE.Matrix4().compose(center, q, size));
  this.colors.push(new THREE.Color(color));
 }
 build(name: string, geometry: THREE.BufferGeometry, material: THREE.Material) {
  const mesh = new THREE.InstancedMesh(geometry, material, this.matrices.length);
  this.matrices.forEach((m, i) => {
   mesh.setMatrixAt(i, m);
   mesh.setColorAt(i, this.colors[i]);
  });
  mesh.name = name;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
 }
}

// The mapped garden rim is sampled on a roughly 70 cm grid. Fit a local
// axis through adjacent samples, including diagonals, for a clipped run.
function borderAngle(x: number, z: number, points: number[][]) {
 let along = 0,
  cross = 0;
 for (const [u, v] of points) {
  const dx = u - x,
   dz = v - z;
  if (dx * dx + dz * dz > 1.05 ** 2) continue;
  along += dx * dx - dz * dz;
  cross += 2 * dx * dz;
 }
 return -0.5 * Math.atan2(cross, along);
}

export function districtPlanting(data: Pick<District, 'trees' | 'shrubs'>, g: Geography) {
 const flowers = new Parts(),
  springBlooms = new Parts(),
  evergreens = new Parts(),
  evergreenLeaves = new Parts(),
  berries = new Parts(),
  fruit = new FruitPlanting(),
  emitters: number[][] = [];
 // Keep all sprays of one tree together, even when it straddles a cell edge.
 // `crowns` lists each tree's centre and its rows of leaf blades and fine forks.
 const cells = new Map<string, {twigs: Parts; wood: Parts; leaves: Parts; blades: Parts; crowns: number[][]}>();
 function cell(x: number, z: number) {
  const key = Math.floor((x + 285) / 380) + ',' + Math.floor((z + 290) / 380);
  if (!cells.has(key))
   cells.set(key, {twigs: new Parts(), wood: new Parts(), leaves: new Parts(), blades: new Parts(), crowns: []});
  return cells.get(key)!;
 }
 function branch(wood: Parts, a: THREE.Vector3, b: THREE.Vector3, r: number) {
  const v = b.clone().sub(a);
  const q = new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), v.clone().normalize());
  wood.add(a.clone().lerp(b, 0.5), new V(r, v.length() + Math.min(r * 0.7, v.length() * 0.1), r), 0x76604a, q);
 }
 for (const tree of data.trees) {
  // A raised planting surface can follow the optional variant number.
  const [x, z, radius, form, , surface] = tree;
  const random = treeRandom(...tree);
  const {leaves, wood, blades, twigs, crowns} = cell(x, z);
  const firstBlade = blades.matrices.length,
   firstTwig = twigs.matrices.length;
  const r = Math.hypot(x + 122.77, z + 168.6) < 0.3 ? 0.93 : radius;
  const broad = form === 1,
   columnar = form === 2;
  const base = new V(x, (surface ?? terraceHeight(x, z) ?? sampleHeight(g, x, z, true)) - 0.04, z);
  const h = columnar ? 8 + 2 * random() : 2.7 + r * ((broad ? 1.71 : 1.47) + random() * 0.72);
  emitters.push([x, base.y, z, h, r]);
  const upright = (fraction: number) => new V(0, h * fraction, 0);
  const stem = base.clone().add(columnar ? upright(0.41) : new V(0.18, h * 0.41, -0.12));
  const knee = base.clone().lerp(stem, 0.55);
  if (!columnar) knee.add(new V(0.09, 0.02, -0.05));
  branch(wood, base, knee, r * 0.076);
  branch(wood, knee, stem, r * 0.043);
  const leader = stem.clone().add(columnar ? upright(0.26) : new V(-0.15, h * 0.26, 0.12));
  branch(wood, stem, leader, r * 0.024);
  branch(wood, leader, leader.clone().add(columnar ? upright(0.29) : new V(0.12, h * 0.19, -0.07)), r * 0.011);
  // Six staggered limbs rise more steeply alongside a columnar leader.
  const scaffold = Array.from({length: 6}, (_, j) => {
   const a = (j * Math.PI) / 3 + x * 0.27;
   const root = knee.clone().lerp(stem, 0.51 + 0.075 * j);
   const elbow = root.clone().add(new V(Math.cos(a) * r * 0.25, h * (0.105 + 0.014 * j), Math.sin(a) * r * 0.25));
   const tip = columnar
    ? elbow.clone().add(new V(Math.cos(a) * r * 0.17, h * (0.21 + 0.018 * j), Math.sin(a) * r * 0.17))
    : elbow.clone().add(new V(Math.cos(a + 0.15) * r * 0.32, h * (0.12 + 0.006 * j), Math.sin(a + 0.15) * r * 0.32));
   branch(wood, root, elbow, r * (0.03 - 0.002 * j));
   branch(wood, elbow, tip, r * (0.017 - 0.001 * j));
   return {a, elbow, tip};
  });
  const fruitTree =
   !columnar && ((x > -133 && x < -99 && z > -182 && z < -148) || (r < 3.3 && Math.sin(x * 0.91 + z * 0.58) > 0.76));
  const citrus = fruitTree && x > -133 && z > -182 && Math.sin(x * 0.62 + z * 0.26) > 0.18;
  const hue = (broad ? 0.166 : 0.205) + random() * 0.067;
  const aspect = 1 + 0.21 * Math.sin(x * 0.83 + z);
  const lean = 0.19 * r * Math.sin(x * 0.24 - z * 0.37);
  for (let i = 0; i < 19; i++) {
   const a = i * 2.39996 + random() * 0.3,
    t = i / 19;
   const lobe = Math.sin(3 * a + x * 0.4) + 0.55 * Math.cos(5 * a - z * 0.55);
   const spread = r * ((broad ? 0.59 : 0.48) + random() * 0.34 + 0.12 * lobe) * Math.sqrt(1 - t * t);
   const end = columnar
    ? base.clone().add(new V(Math.cos(a) * spread * 0.68, h * (0.3 + 0.68 * t), Math.sin(a) * spread * 0.68))
    : base
       .clone()
       .add(
        new V(
         Math.cos(a) * spread * aspect + lean * t,
         h * 0.69 + ((t - 0.5) * (broad ? 1.06 : 1.42) + 0.122 * lobe) * r,
         (Math.sin(a) * spread) / aspect
        )
       );
   const bough = scaffold.reduce((best, item) => (Math.cos(item.a - a) > Math.cos(best.a - a) ? item : best));
   const fork = columnar
    ? base.clone().add(upright(0.21 + 0.59 * t))
    : t > 0.78
      ? stem.clone().lerp(leader, 0.8)
      : bough.elbow.clone().lerp(bough.tip, 0.43 + 0.22 * Math.sin(i * 2.4));
   const joint = fork
    .clone()
    .lerp(end, 0.52)
    .add(new V(Math.cos(a + 0.5) * r * 0.06, r * 0.045, Math.sin(a + 0.5) * r * 0.06));
   branch(twigs, fork, joint, r * 0.0105);
   branch(twigs, joint, end, r * 0.0065);
   // Side twigs leave a secondary limb at shallow angles; split again rather
   // than ending in a blunt, uniformly thick spike.
   for (const sign of [-1, 1]) {
    const start = joint.clone().lerp(end, 0.57 + 0.19 * sign);
    const mid = start
     .clone()
     .add(new V(Math.cos(a + sign * 0.72) * r * 0.1, r * 0.105, Math.sin(a + sign * 0.72) * r * 0.1));
    const tip = mid
     .clone()
     .add(new V(Math.cos(a + sign * 0.43) * r * 0.095, r * 0.105, Math.sin(a + sign * 0.43) * r * 0.095));
    branch(twigs, start, mid, r * 0.0036);
    branch(twigs, mid, tip, r * 0.0019);
    branch(
     twigs,
     mid,
     mid.clone().add(new V(Math.cos(a + sign * 1.27) * r * 0.072, r * 0.09, Math.sin(a + sign * 1.27) * r * 0.072)),
     r * 0.0015
    );
   }
   const size = r * (0.37 + random() * 0.19);
   if (fruitTree && i % 2 === 0)
    for (let j = 0; j < 3; j++) {
     const angle = a + j * 0.8;
     const attachment = end
      .clone()
      .add(
       new V(
        Math.cos(angle) * size * (0.35 + 0.08 * j),
        -size * (0.18 + 0.09 * j),
        Math.sin(angle) * size * (0.35 + 0.08 * j)
       )
      );
     branch(twigs, end, attachment, r * 0.0016);
     fruit.add(attachment.clone().add(new V(0, -0.04, 0)), citrus);
    }
   if (broad) {
    const tip = end.clone().add(new V(Math.cos(a + 0.4) * 0.86, 1.14, Math.sin(a + 0.4) * 0.86));
    branch(twigs, joint, tip, r * 0.0055);
    branch(
     twigs,
     tip,
     tip.clone().add(new V(Math.cos(a + 0.9) * r * 0.12, r * 0.11, Math.sin(a + 0.9) * r * 0.12)),
     r * 0.0019
    );
    leaves.add(
     tip,
     new V(size * 0.83, size * 0.88, size * 0.81),
     new THREE.Color().setHSL(hue, 0.41, 0.18 + t * 0.084),
     a + 0.84
    );
   }
   // Outer layer of individually folded source leaves, not rounded foliage balls.
   const width = columnar ? size * (0.96 - 0.31 * t * t) : size;
   const height = columnar ? size * 1.85 : size;
   blades.add(
    end,
    new V(width * 1.17, height * 1.03, width * 1.12),
    new THREE.Color().setHSL(hue + 0.012, 0.48, 0.22 + t * 0.072),
    a
   );
   leaves.add(
    end,
    new V(width * 1.13, height * (1.03 + 0.16 * lobe), width),
    new THREE.Color().setHSL(
     hue + random() * 0.018 - 0.029 * t,
     0.39 + random() * 0.18,
     0.096 + t * 0.137 + random() * 0.042
    ),
    a
   );
  }
  crowns.push([x, base.y + h * 0.69, z, firstBlade, blades.matrices.length, firstTwig, twigs.matrices.length]);
 }
 // Preserve the original independent shrub seed.
 const random = randomSequence(725515073);
 for (const [x, z, fittedRadius, hedge] of data.shrubs) {
  const {leaves} = cell(x, z);
  const cloister = x < -166 && z < -178;
  // Overlap neighbouring crowns on the planted border while keeping the
  // clipped cloister hedge lower than the flower beds outside the walls.
  const r = fittedRadius ?? (cloister ? 0.54 + random() * 0.065 : 0.61 + random() * 0.17);
  const y = terraceHeight(x, z) ?? sampleHeight(g, x, z, true);
  const growth = Math.sin(x * 0.91 + z * 0.63);
  const height = cloister
   ? 0.39
   : r * ((hedge === 2 || hedge === berryShrub ? 1.83 : hedge ? 1.12 : 0.89) + 0.13 * growth);
  const angle = borderAngle(x, z, data.shrubs);
  const size = cloister ? new V(0.84, height, 0.52) : new V(r * 1.13, height, r * 0.92);
  const shade = cloister ? 0.155 + 0.013 * growth : 0.17 + 0.024 * growth;
  const centre = new V(x, y + height * 0.48, z);
  (hedge === berryShrub ? evergreens : leaves).add(
   centre,
   size,
   new THREE.Color().setHSL((cloister || hedge ? 0.235 : 0.19) + random() * 0.042, 0.45, shade + random() * 0.035),
   angle + (random() - 0.5) * (cloister ? 0.14 : 1.1)
  );
  if (hedge === berryShrub) {
   const sample = treeRandom(x, z, r);
   for (let i = 0; i < 6; i++) {
    const turn = angle + i * 2.39996;
    const shoot = centre
     .clone()
     .add(new V(Math.cos(turn) * r * 0.49, height * (0.03 + 0.25 * sample()), Math.sin(turn) * r * 0.43));
    const green = new THREE.Color().setHSL(0.245 + 0.045 * sample(), 0.48, 0.115 + 0.075 * sample());
    evergreens.add(shoot, size.clone().multiplyScalar(0.48), green, turn);
    evergreenLeaves.add(shoot, size.clone().multiplyScalar(0.58), green, turn);
   }
   for (let i = 0; i < 16; i++) {
    // Small clusters follow the upper and outward-facing parts of the crown.
    const angle = i * 2.39996 + sample() * 0.45;
    const vertical = 0.05 + sample() * 0.84;
    const reach = Math.sqrt(1 - vertical * vertical);
    const centre = new V(
     x + Math.cos(angle) * size.x * reach * 0.77,
     y + height * (0.48 + 0.79 * vertical),
     z + Math.sin(angle) * size.z * reach * 0.77
    );
    for (let j = 0; j < 3; j++) {
     const radius = 0.017 + sample() * 0.013;
     berries.add(
      centre.clone().add(new V((sample() - 0.5) * 0.09, (sample() - 0.5) * 0.08, (sample() - 0.5) * 0.09)),
      new V(radius, radius * 1.09, radius),
      [0xb22632, 0xd24437, 0x9e292a][j]
     );
    }
   }
  }
  if (hedge) continue;
  // Spring azalea/rose-like flowering borders: grouped three-dimensional
  // petal clusters on the existing shrubs, not dots painted on the lawn.
  if (!cloister && Math.sin(x * 2.13 + z * 1.31) > 0.15) {
   const shade = [0xe791b1, 0xf4e4d2, 0xc56cba, 0xe0b531, 0xd8647a][Math.abs(Math.floor(x * 7 + z * 3)) % 5];
   for (let i = 0; i < 9; i++) {
    const a = i * 2.39996 + x;
    const radial = (0.18 + (0.24 * (i % 3)) / 2) * (fittedRadius ? 0.65 : 1);
    const scale = 0.092 + 0.051 * (0.5 + 0.5 * Math.sin(i * 2.39 + z));
    springBlooms.add(
     new V(x + Math.cos(a) * radial, y + height * (0.93 + 0.14 * (1 - radial)), z + Math.sin(a) * radial),
     new V(scale, scale * 0.83, scale),
     shade,
     a
    );
   }
  }
  if (x > -133 && z > -182) {
   const hue = [0xb45160, 0xeee3bb, 0x9577ad][Math.floor(random() * 3)];
   for (let i = 0; i < 8; i++) {
    // Paired florets follow the shrub surface instead of a level ring.
    const a = angle + i * 1.57 + random() * 0.42;
    const reach = (i < 4 ? 0.32 : 0.23) * (fittedRadius ? 0.65 : 1);
    const scale = 0.048 + random() * 0.035;
    flowers.add(
     new V(x + reach * Math.cos(a), y + height * (i < 4 ? 0.94 : 1.11), z + reach * Math.sin(a)),
     new V(scale, scale * 0.83, scale),
     hue
    );
   }
  }
 }
 return {cells, flowers, springBlooms, evergreens, evergreenLeaves, berries, fruit, emitters};
}

/** The crowns close enough for single leaves and fine forks, nearest first,
 * as [patch, row, share]. The share falls from 1 at `full` to 0 at `none`,
 * so the detail grows in while the camera approaches. Above `limit` crowns
 * both ranges shrink to the nearest ones, which keeps that growth gradual. */
export function nearCrowns(
 patches: number[][][],
 eye: {x: number; y: number; z: number},
 full: number,
 none: number,
 limit: number
) {
 const found: number[][] = [];
 patches.forEach((crowns, patch) =>
  crowns.forEach(([x, y, z], row) => {
   const distance = Math.hypot(x - eye.x, y - eye.y, z - eye.z);
   if (distance < none) found.push([patch, row, distance]);
  })
 );
 found.sort((a, b) => a[2] - b[2]);
 const reach = found.length > limit ? found[limit][2] : none,
  inner = (full * reach) / none;
 return found
  .slice(0, limit)
  .map(([patch, row, distance]) => [patch, row, 1 - THREE.MathUtils.smoothstep(distance, inner, reach)]);
}

/** The crowns beyond those, which show a sparse set of larger leaves, nearest
 * first, as [patch, row, share]. Their share rises from 0 to 1 exactly where
 * the complete leaves of `nearCrowns` shrink (`full` to `none`, or the nearer
 * ranges it uses above `nearLimit` crowns), stays 1 up to `fade` and falls to
 * 0 at `end`. Above `limit` crowns the far ranges shrink to the nearest ones. */
export function sparseCrowns(
 patches: number[][][],
 eye: {x: number; y: number; z: number},
 full: number,
 none: number,
 fade: number,
 end: number,
 nearLimit: number,
 limit: number
) {
 const found: number[][] = [];
 patches.forEach((crowns, patch) =>
  crowns.forEach(([x, y, z], row) => {
   const distance = Math.hypot(x - eye.x, y - eye.y, z - eye.z);
   if (distance < end) found.push([patch, row, distance]);
  })
 );
 found.sort((a, b) => a[2] - b[2]);
 const near = found.filter(crown => crown[2] < none).length;
 const reach = near > nearLimit ? found[nearLimit][2] : none,
  inner = (full * reach) / none;
 const beyond = found.filter(crown => crown[2] > inner);
 const last = beyond.length > limit ? beyond[limit][2] : end,
  from = (fade * last) / end;
 const {smoothstep} = THREE.MathUtils;
 return beyond
  .slice(0, limit)
  .map(([patch, row, distance]) => [
   patch,
   row,
   smoothstep(distance, inner, reach) * (1 - smoothstep(distance, from, last))
  ]);
}

export function plantDistrict(data: District, g: Geography, group: THREE.Object3D) {
 const {cells, flowers, springBlooms, evergreens, evergreenLeaves, berries, fruit, emitters} = districtPlanting(
  data,
  g
 );
 (group.userData.leafEmitters ??= []).push(...emitters);
 const foliage = new THREE.MeshStandardMaterial({
  map: createLeafTexture(),
  alphaTest: 0.37,
  roughness: 0.91,
  side: THREE.DoubleSide
 });
 foliage.onBeforeCompile = leafLight;
 const bark = new THREE.MeshStandardMaterial({roughness: 1});
 bark.onBeforeCompile = timber;
 const full = createCanopyGeometry(),
  medium = createCanopyGeometry(false, 20),
  far = createCanopyGeometry(false, 12);
 const limbs = new THREE.CylinderGeometry(0.54, 1, 1, 9, 1, true),
  thin = new THREE.CylinderGeometry(0.54, 1, 1, 4, 1, true);
 const bladeGeometry = createIndividualLeaves(230, 0.061);
 const bladeMaterial = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.8, side: THREE.DoubleSide});
 const patches = Array.from(cells.values(), ({leaves, wood, blades, twigs, crowns}) => {
  const canopy = leaves.build('Terrace foliage', full, foliage);
  // Keep trunks and scaffold limbs first so distant patches skip fine forks.
  const coarse = wood.matrices.length;
  wood.matrices = wood.matrices.concat(twigs.matrices);
  wood.colors = wood.colors.concat(twigs.colors);
  const branches = wood.build('Terrace branches', limbs, bark);
  canopy.userData.excludeFromAO = branches.userData.excludeFromAO = true;
  const individual = blades.build('Terrace leaf blades', bladeGeometry, bladeMaterial);
  individual.castShadow = false;
  individual.userData.excludeFromAO = true;
  group.add(canopy, branches, individual);
  canopy.computeBoundingSphere();
  branches.computeBoundingSphere();
  // The complete leaf blades are for maximum detail only.
  individual.visible = false;
  return {canopy, branches, individual, coarse, crowns, bounds: canopy.boundingSphere!};
 });
 // A whole patch of single leaves is about two million triangles, and the
 // centre always lies inside one. Draw the leaves and the fine forks under
 // them for the crowns around the camera only: complete up to 60 m, then
 // shrinking to nothing at 80 m. Each patch keeps its full set for maximum
 // detail and, for the forks, for the bare season.
 // Farther out, to 175 m, a crown keeps one leaf in five, each enlarged to
 // cover the same area: the light speckle of the leaves at a fifth of the
 // triangles. It grows in exactly where the complete leaves shrink.
 const nearLimit = 64,
  fullRange = 60,
  noRange = 80,
  sparseLimit = 56,
  sparseFade = phone ? 110 : 150,
  sparseEnd = phone ? 130 : 175,
  timberColor = new THREE.Color(0x76604a);
 const sparseGeometry = createIndividualLeaves(sparseLeaves, 0.061 * Math.sqrt(230 / sparseLeaves));
 const rows = (first: number, last: number) =>
  Math.max(1, ...patches.flatMap(patch => patch.crowns.map(crown => crown[last] - crown[first])));
 const nearBlades = new THREE.InstancedMesh(bladeGeometry, bladeMaterial, nearLimit * rows(3, 4));
 const sparseBlades = new THREE.InstancedMesh(sparseGeometry, bladeMaterial, sparseLimit * rows(3, 4));
 const nearTwigs = new THREE.InstancedMesh(limbs, bark, nearLimit * rows(5, 6));
 nearBlades.name = 'Near leaf blades';
 sparseBlades.name = 'Sparse leaf blades';
 nearTwigs.name = 'Near fine forks';
 for (const mesh of [nearBlades, sparseBlades, nearTwigs]) {
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  // The forks keep the colour of the limbs. Each leaf cluster copies its own.
  for (let i = 0; i < mesh.count; i++) mesh.setColorAt(i, timberColor);
  mesh.count = 0;
  mesh.visible = false;
  mesh.receiveShadow = true;
  mesh.userData.excludeFromAO = true;
 }
 nearTwigs.castShadow = true;
 nearBlades.instanceColor!.setUsage(THREE.DynamicDrawUsage);
 sparseBlades.instanceColor!.setUsage(THREE.DynamicDrawUsage);
 group.add(nearBlades, sparseBlades, nearTwigs);
 // Copy a crown's clusters of leaves, shrunk about their own centres.
 function copyLeaves(to: THREE.InstancedMesh, at: number, patch: number, row: number, share: number) {
  const {individual, crowns} = patches[patch];
  for (let i = crowns[row][3]; i < crowns[row][4]; i++, at++) {
   for (let k = 0; k < 16; k++)
    to.instanceMatrix.array[at * 16 + k] = individual.instanceMatrix.array[i * 16 + k] * (k < 12 ? share : 1);
   for (let k = 0; k < 3; k++) to.instanceColor!.array[at * 3 + k] = individual.instanceColor!.array[i * 3 + k];
  }
  return at;
 }
 const refreshed = new V();
 let shown = '';
 function showNear(camera: THREE.PerspectiveCamera, scale: number, leafy: boolean) {
  // The same crowns while moving and at rest, refreshed every 1.5 m of travel.
  const state = [leafy, scale, group.userData.leafDate].join();
  if (state === shown && (!leafy || refreshed.distanceToSquared(camera.position) < 2.25)) return;
  shown = state;
  refreshed.copy(camera.position);
  let leaves = 0,
   sparse = 0,
   forks = 0;
  const all = patches.map(patch => patch.crowns),
   [full, none, fade, end] = [fullRange, noRange, sparseFade, sparseEnd].map(range => range / scale);
  const near = leafy ? nearCrowns(all, camera.position, full, none, nearLimit) : [];
  if (leafy)
   for (const [patch, row, share] of sparseCrowns(all, camera.position, full, none, fade, end, nearLimit, sparseLimit))
    sparse = copyLeaves(sparseBlades, sparse, patch, row, share);
  for (const [patch, row, share] of near) {
   const {branches, coarse, crowns} = patches[patch];
   const [, , , , , firstTwig, lastTwig] = crowns[row];
   leaves = copyLeaves(nearBlades, leaves, patch, row, share);
   for (let i = coarse + firstTwig; i < coarse + lastTwig; i++, forks++) {
    const to = nearTwigs.instanceMatrix.array,
     from = branches.instanceMatrix.array;
    // Thin each fork, keeping its length.
    for (let k = 0; k < 16; k++) to[forks * 16 + k] = from[i * 16 + k] * (k < 4 || (k > 7 && k < 12) ? share : 1);
   }
  }
  for (const [mesh, count] of [
   [nearBlades, leaves],
   [sparseBlades, sparse],
   [nearTwigs, forks]
  ] as const) {
   mesh.count = count;
   mesh.visible = count > 0;
   if (!count) continue;
   for (const attribute of mesh === nearTwigs ? [mesh.instanceMatrix] : [mesh.instanceMatrix, mesh.instanceColor!]) {
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(0, count * attribute.itemSize);
    attribute.needsUpdate = true;
   }
   mesh.computeBoundingSphere();
  }
 }
 // Detailed rounded blossoms with separate pollen centres, not faceted balls.
 const beds = new THREE.Group();
 group.add(beds);
 const crownMaterial = new THREE.MeshStandardMaterial({roughness: 0.81, side: THREE.DoubleSide});
 for (const [parts, name, kind] of [
  [flowers, 'Garden flowers', 0],
  [springBlooms, 'Spring shrub blossoms', 2]
 ] as const) {
  const flowering = parts.build(name, petalCorolla(kind), crownMaterial);
  const centres = new Parts();
  const pos = new V(),
   scale = new V(),
   rot = new THREE.Quaternion();
  for (const matrix of parts.matrices) {
   matrix.decompose(pos, rot, scale);
   centres.add(pos.clone().add(new V(0, scale.y * 0.14, 0)), scale.clone().multiplyScalar(0.24), 0xe8b34b, rot);
  }
  const pollen = centres.build(name, new THREE.SphereGeometry(1, 6, 4).scale(1, 0.57, 1), crownMaterial);
  flowering.castShadow = pollen.castShadow = false;
  flowering.userData.excludeFromAO = pollen.userData.excludeFromAO = true;
  beds.add(flowering, pollen);
 }
 if (evergreens.matrices.length) {
  const crowns = evergreens.build('Café evergreen shrubs', full, foliage);
  const leaves = evergreenLeaves.build('Café folded leaves', createIndividualLeaves(145, 0.075), bladeMaterial);
  leaves.castShadow = false;
  leaves.userData.excludeFromAO = true;
  const fruit = berries.build(
   'Café shrub berries',
   new THREE.IcosahedronGeometry(1, 1),
   new THREE.MeshStandardMaterial({roughness: 0.56})
  );
  fruit.castShadow = false;
  fruit.userData.excludeFromAO = true;
  beds.add(crowns, leaves, fruit);
 }
 terraceFlowers(beds);
 const bedBounds = new THREE.Box3().setFromObject(beds);
 fruit.build(group);
 group.userData.districtTrees = data.trees.length;
 group.userData.broadTrees = data.trees.filter(tree => tree[3] === 1).length;
 return (camera: THREE.PerspectiveCamera, moving: boolean, maximum: boolean) => {
  const scale = Math.tan((camera.fov * Math.PI) / 360) / 0.445;
  beds.visible = maximum || bedBounds.distanceToPoint(camera.position) * scale < 180;
  const leafy = patches.some(patch => patch.canopy.visible);
  showNear(camera, scale, leafy && !maximum);
  nearTwigs.geometry = moving ? thin : limbs;
  for (const {canopy, branches, individual, coarse, bounds} of patches) {
   // Measure from the near side of the whole patch so foreground trees
   // retain their full detail even in a narrow, zoomed-in view.
   const distance = bounds.distanceToPoint(camera.position) * scale;
   canopy.geometry = maximum
    ? full
    : distance > 420 || (moving && distance > 135)
      ? far
      : moving || distance > 175
        ? medium
        : full;
   // Under leaves the fine forks only show near the camera. A bare patch
   // keeps all of them.
   branches.count = maximum || (!leafy && distance < 175) ? branches.instanceMatrix.count : coarse;
   branches.geometry = maximum || (!moving && distance < 140) ? limbs : thin;
   individual.visible = canopy.visible && maximum;
  }
 };
}

export function streetLanterns(g: Geography) {
 const metal = new Parts(),
  glass = new Parts(),
  group = new THREE.Group();
 for (const [x, z] of lanterns) {
  const y = sampleHeight(g, x, z, true);
  const part = (h: number, r: number, height: number) => metal.add(new V(x, y + h, z), new V(r, height, r), 0x303835);
  part(0.27, 0.13, 0.78);
  part(1.84, 0.054, 3.32);
  part(3.36, 0.22, 0.095);
  part(3.93, 0.29, 0.11);
  part(4.04, 0.15, 0.17);
  glass.add(new V(x, y + 3.65, z), new V(0.34, 0.49, 0.34), 0xf3dfb1, Math.PI / 4);
  for (const a of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
   metal.add(new V(x + Math.sin(a) * 0.235, y + 3.65, z + Math.cos(a) * 0.235), new V(0.019, 0.55, 0.019), 0x303835);
  }
 }
 const glow = new THREE.MeshStandardMaterial({roughness: 0.34});
 glow.onBeforeCompile = s => {
  s.uniforms.uLamps = lampsOn;
  s.fragmentShader =
   'uniform float uLamps;\n' +
   s.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.57,.22)*uLamps*6.;'
   );
 };
 group.name = 'Hill lanterns';
 group.add(
  metal.build('Lamp posts', new THREE.CylinderGeometry(0.82, 1, 1, 8), new THREE.MeshStandardMaterial()),
  glass.build('Lantern glass', new THREE.BoxGeometry(), glow)
 );
 return group;
}

export function dressHouses(data: District, night: {value: number}) {
 const trim = new Parts();
 const cafeStone = new Parts();
 const solid = new Parts(),
  slats = new Parts(),
  windows = new Parts(),
  lit = new Parts(),
  random = randomSequence(127);
 const palette = [0x405e59, 0x556b54, 0x75483e, 0x586875, 0x73533e, 0x395550];
 const stone = 0xd4be94,
  wood = 0xf2e9d5,
  iron = 0x383930;
 for (const house of data.houses) {
  for (const chart of house.charts) {
   const [nx, nz] = chart.n,
    angle = Math.atan2(nx, nz);
   const shutter = palette[Math.floor(random() * palette.length)];
   function part(
    p: number[],
    u: number,
    v: number,
    d: number,
    w: number,
    h: number,
    depth: number,
    color: number,
    batch = solid
   ) {
    const nearCafe = Math.hypot(p[0] + 121, p[2] + 151) < 36;
    // Give the local cut limestone its own mineral finish instead of timber grain.
    const finish = color === stone && nearCafe ? cafeStone : batch;
    finish.add(new V(p[0] + nz * u + nx * d, p[1] + v, p[2] - nx * u + nz * d), new V(w, h, depth), color, angle);
   }
   for (const p of chart.windows) {
    const tint = random() > 0.55 ? 0x435865 : 0x293c46;
    const pane = random() > 0.63 ? lit : windows;
    // The café's party walls cover these generated bays on the old shell.
    if ((p[0] === -121.351 && p[2] === -147.658) || (p[0] === -117.624 && p[2] === -152.443)) continue;
    part(p, 0, 0.88, 0.036, 1.26, 1.89, 0.06, 0x554733);
    part(p, 0, 0.88, 0.077, 1.05, 1.72, 0.04, tint, pane);
    part(p, 0, -0.045, 0.196, 1.54, 0.102, 0.415, stone);
    part(p, 0, -0.144, 0.122, 1.39, 0.096, 0.267, 0xb49c75);
    part(p, 0, 1.84, 0.147, 1.46, 0.184, 0.31, stone);
    part(p, 0, 1.965, 0.17, 1.54, 0.066, 0.37, 0xe2cba0);
    part(p, 0, 0.88, 0.124, 0.067, 1.75, 0.07, wood, trim);
    for (const h of [0.43, 0.88, 1.33]) part(p, 0, h, 0.117, 1.06, 0.036, 0.05, wood, trim);
    for (const s of [-1, 1]) {
     part(p, s * 0.615, 0.88, 0.133, 0.137, 1.79, 0.285, stone);
     part(p, s * 0.525, 0.88, 0.113, 0.049, 1.75, 0.108, wood, trim);
     if (!p[3]) continue;
     part(p, s * 0.962, 0.88, 0.079, 0.518, 1.74, 0.105, 0x302e26);
     for (const edge of [-1, 1]) part(p, s * 0.962 + edge * 0.23, 0.88, 0.125, 0.067, 1.78, 0.127, shutter);
     for (const dy of [0.07, 0.88, 1.69]) part(p, s * 0.962, dy, 0.144, 0.407, 0.146, 0.089, shutter);
     for (const dy of [0.085, 1.675]) part(p, s * 0.964, dy, 0.2, 0.45, 0.035, 0.029, iron, trim);
     // Only the outward face of each louvre is visible against its backing.
     const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.62, angle, 0, 'YXZ'));
     const finish = new THREE.Color(shutter).multiplyScalar(1.36);
     for (let j = 0; j < 14; j++) {
      const u = s * 0.962,
       d = 0.155;
      slats.add(
       new V(p[0] + nz * u + nx * d, p[1] + 0.19 + j * 0.106, p[2] - nx * u + nz * d),
       new V(0.401, 0.106, 1),
       finish,
       tilt
      );
     }
    }
   }
   for (const p of chart.doors) {
    part(p, 0, 1.21, 0.08, 1.37, 2.55, 0.18, 0x563c2a);
    for (const s of [-1, 1]) {
     part(p, s * 0.756, 1.21, 0.163, 0.19, 2.53, 0.34, stone);
     for (const dy of [0.6, 1.6]) part(p, s * 0.32, dy, 0.196, 0.51, 0.85, 0.065, 0x73503a);
    }
    part(p, 0, 2.29, 0.19, 1.22, 0.31, 0.07, 0x22313b, lit);
    part(p, 0, 2.58, 0.19, 1.82, 0.21, 0.39, stone);
    part(p, 0, 0.05, 0.28, 1.76, 0.19, 0.57, stone);
    part(p, 0.12, 1.03, 0.26, 0.055, 0.27, 0.09, 0xaa8a45);
   }
  }
  for (const [x, y, z] of house.stacks) {
   solid.add(new V(x, y + 0.22, z), new V(0.81, 2.32, 0.68), 0xc4b299, 0.47);
   solid.add(new V(x, y + 1.4, z), new V(1.01, 0.16, 0.88), 0x795041, 0.47);
   for (const side of [-1, 1]) solid.add(new V(x + side * 0.17, y + 1.59, z), new V(0.22, 0.28, 0.25), 0x6d4231);
  }
  for (const [x, y, z, nx, nz] of house.dormers) {
   const angle = Math.atan2(nx, nz);
   solid.add(new V(x, y - 0.16, z), new V(1.23, 1.68, 1.74), 0xd4bea0, angle);
   windows.add(new V(x + 0.885 * nx, y + 0.12, z + 0.885 * nz), new V(0.86, 0.86, 0.07), 0x30404c, angle);
   solid.add(new V(x + 0.93 * nx, y + 0.12, z + 0.93 * nz), new V(0.06, 0.89, 0.065), wood, angle);
   solid.add(new V(x + 0.93 * nx, y - 0.36, z + 0.93 * nz), new V(1.16, 0.1, 0.29), stone, angle);
   const pitch = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.15, angle, 0, 'YXZ'));
   const cafeAnnex =
    house.id === 'ID_1E977585-5B16-4725-BCD0-63404166CAC8' && Math.hypot(x + 114.402, z + 144.759) < 0.4;
   solid.add(new V(x, y + 0.77, z), new V(1.5, cafeAnnex ? 0.18 : 0.145, 2.22), cafeAnnex ? 0x596664 : 0x744533, pitch);
  }
 }
 const group = new THREE.Group(),
  box = new THREE.BoxGeometry();
 group.name = 'Old town joinery';
 const paint = new THREE.MeshStandardMaterial({roughness: 0.87});
 paint.onBeforeCompile = timber;
 const louvers = slats.build('Painted shutter slats', new THREE.PlaneGeometry(), paint);
 louvers.castShadow = false;
 group.add(louvers);
 const glass = new THREE.MeshStandardMaterial({roughness: 0.23, metalness: 0.12});
 const glow = glass.clone();
 for (const material of [glass, glow])
  material.onBeforeCompile = s => {
   s.uniforms.uEvening = night;
   s.uniforms.uOccupied = {value: material === glow ? 1 : 0};
   s.fragmentShader =
    glazing +
    'uniform float uEvening,uOccupied;\n' +
    s.fragmentShader.replace(
     '#include <emissivemap_fragment>',
     `
   #include <emissivemap_fragment>
   vec3 panePosition=cameraPosition-inverseTransformDirection(vViewPosition,viewMatrix)*length(vViewPosition);
   totalEmissiveRadiance+=windowSky(panePosition,inverseTransformDirection(normal,viewMatrix),uEvening);
   totalEmissiveRadiance+=vec3(1.,.54,.196)*uEvening*1.65*uOccupied;`
    );
  };
 // Tail instances are 3–7 cm wide. Keep the full bounds even when omitted.
 const coarse = solid.matrices.length;
 solid.matrices.push(...trim.matrices);
 solid.colors.push(...trim.colors);
 const frames = solid.build('Sills, shutters and entrances', box, paint);
 frames.computeBoundingSphere();
 const full = frames.count;
 const updateTrim = (camera: THREE.PerspectiveCamera, maximum: boolean, scale: number) => {
  const distance = frames.boundingSphere!.distanceToPoint(camera.position) * scale;
  group.visible = maximum || distance < (group.visible ? 590 : 531);
  louvers.visible = maximum || distance < (louvers.visible ? 190 : 171);
  frames.count = maximum || distance < (frames.count === full ? 100 : 90) ? full : coarse;
 };
 const limestone = new THREE.MeshStandardMaterial({roughness: 0.89});
 limestone.onBeforeCompile = shader => patina(shader, 'cameraPosition-vViewPosition*mat3(viewMatrix)');
 group.add(
  frames,
  cafeStone.build('Limestone trim near the café', box, limestone),
  windows.build('Casements', box, glass),
  lit.build('Evening windows', box, glow)
 );
 return {group, updateTrim};
}
