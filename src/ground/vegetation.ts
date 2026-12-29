import {timber} from '../rendering/patina';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {phone} from '../app/phone';
import {inside as onGrid, sampleHeight, type Geography} from '../data/geography';
import {boreLength, borePoint, roadCuts} from '../roads/rail';
import type {CameraGround} from './cameraGround';
import {createCanopyGeometry, createIndividualLeaves, createLeafTexture, leafLight} from './foliageGeometry';
import {lawn as jardin} from '../places/jardinData';
import {FruitPlanting, gardenFlower} from './plantDetails';
import {terraceHeight} from './terraceHeight';

export const foliageTime = {value: 0};
// Sunlit outer shoots and a cooler shaded skirt. Use the same ramp for
// the reduced sprays and distant cards so they read as one crown.
function shootTint(tint: THREE.BufferAttribute, i: number, y: number) {
 const h = THREE.MathUtils.clamp(0.5 + 0.62 * y, 0, 1);
 tint.setXYZ(i, 0.39 + h * 1.1, 0.53 + h * 0.74, 0.54 + h * 0.36);
}
// Four intersecting sprays retain a silhouette from above and at street
// level. Use the inner part of the same leaf map for denser coverage.
function distantCrown() {
 const cards = [0, 1, 2, 3].map(i => {
  const card = new THREE.PlaneGeometry(1.52, 1.62);
  if (i === 3) card.rotateX(-Math.PI / 2);
  else card.rotateY((i * Math.PI) / 3);
  const {uv, position: p} = card.attributes;
  const tint = new THREE.BufferAttribute(new Float32Array(12), 3);
  for (let j = 0; j < 4; j++) {
   uv.setXY(j, 0.14 + 0.72 * uv.getX(j), 0.14 + 0.72 * uv.getY(j));
   shootTint(tint, j, p.getY(j));
  }
  return card.setAttribute('color', tint);
 });
 return mergeGeometries(cards);
}

// One unit-height scaffold per tree, including forks in the nearest tier.
function scaffold() {
 const V = THREE.Vector3;
 // Sweep one smoothly tapering tube through each curved bough. Junctions
 // overlap naturally; radius decreases along the limb rather than in steps.
 const tube = (points: THREE.Vector3[], r0: number, r1: number, sides = 5, steps = 4) => {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, steps, 1, sides, false);
  const p = geo.attributes.position,
   n = geo.attributes.normal;
  const centre = new V();
  for (let j = 0; j <= steps; j++) {
   const t = j / steps,
    radius = THREE.MathUtils.lerp(r0, r1, t);
   curve.getPointAt(t, centre);
   for (let k = 0; k <= sides; k++) {
    const i = j * (sides + 1) + k;
    p.setXYZ(i, centre.x + n.getX(i) * radius, centre.y + n.getY(i) * radius, centre.z + n.getZ(i) * radius);
   }
  }
  geo.computeVertexNormals();
  return geo;
 };
 const trunkPath = [
  new V(0, -0.015, 0),
  new V(0.013, 0.24, -0.008),
  new V(-0.011, 0.48, 0.018),
  new V(0.014, 0.68, -0.005),
  new V(0.006, 0.93, 0.018)
 ];
 const distantStem = new THREE.CylinderGeometry(0.015, 0.025, 0.58, 5, 1, true).translate(0, 0.27, 0);
 const stem = tube(trunkPath.slice(0, 3), 0.023, 0.008, 6, 3);
 const trunk = tube(trunkPath, 0.025, 0.0018, 7, 7);
 const limbs = [trunk],
  twigs: THREE.BufferGeometry[] = [];
 for (let j = 0; j < 6; j++) {
  const a = j * 2.39996,
   r = 0.22 + 0.06 * Math.sin(j * 2.1),
   y = 0.32 + j * 0.062;
  const root = new V(0.005, y, 0);
  const elbow = new V(Math.cos(a) * r * 0.48, y + 0.11, Math.sin(a) * r * 0.48);
  const end = new V(Math.cos(a + 0.14) * r, y + 0.22, Math.sin(a + 0.14) * r);
  limbs.push(tube([root, elbow, end], 0.012 - j * 0.0012, 0.0013, 5, 4));
  for (const sign of [-1, 1]) {
   const q = elbow.clone().lerp(end, 0.14 + sign * 0.12);
   const mid = q.clone().add(new V(Math.cos(a + sign * 0.63) * 0.075, 0.064, Math.sin(a + sign * 0.63) * 0.075));
   const tip = mid.clone().add(new V(Math.cos(a + sign * 0.48) * 0.065, 0.075, Math.sin(a + sign * 0.48) * 0.065));
   twigs.push(tube([q, mid, tip], 0.0033, 0.00045, 4, 3));
   twigs.push(
    tube(
     [mid, mid.clone().add(new V(Math.cos(a + sign * 1.14) * 0.057, 0.068, Math.sin(a + sign * 1.14) * 0.057))],
     0.0017,
     0.00042,
     3,
     1
    )
   );
  }
 }
 return {
  distantStem,
  stem,
  branched: mergeGeometries([stem, ...limbs.slice(1, 3)]),
  winterMiddle: mergeGeometries(limbs),
  winterFine: mergeGeometries(twigs)
 };
}
interface Vegetation {
 survey?: number[][];
 conifers?: string;
 forests: number[][][];
 trees: number[][];
 vineyards: number[][][];
}
interface Bounds {
 bounds: number[];
}
// Exclude generated trees along the mapped right of way. Actual tree points
// take precedence over these estimated widths. Grid buckets limit startup cost.
function spatialIndex() {
 const cells = new Map<number, number[][]>();
 const cell = (v: number) => Math.floor(v / 32);
 const key = (x: number, z: number) => x * 65536 + z;
 return {
  insert(x: number, z: number, u: number, v: number, r: number, item: number[]) {
   for (let a = cell(Math.min(x, u) - r); a <= cell(Math.max(x, u) + r); a++)
    for (let b = cell(Math.min(z, v) - r); b <= cell(Math.max(z, v) + r); b++) {
     const id = key(a, b);
     if (!cells.has(id)) cells.set(id, []);
     cells.get(id)!.push(item);
    }
  },
  at: (x: number, z: number) => cells.get(key(cell(x), cell(z)))
 };
}
function streetClearance(g: Geography) {
 const streets = spatialIndex();
 for (const road of g.roads) {
  if ((road.tunnel && road.tunnel !== 'no') || (road.bridge && road.bridge !== 'no')) continue;
  const r = /path|steps|footway|cycleway/.test(road.kind)
   ? 1.65
   : /primary|secondary|trunk/.test(road.kind)
     ? 6.3
     : 3.7;
  for (let i = 1; i < road.points.length; i++) {
   const [x, z] = road.points[i - 1],
    [u, v] = road.points[i];
   streets.insert(x, z, u, v, r, [x, z, u - x, v - z, r * r]);
  }
 }
 return (x: number, z: number) =>
  streets.at(x, z)?.some(([a, b, u, v, r]) => {
   const t = THREE.MathUtils.clamp(((x - a) * u + (z - b) * v) / (u * u + v * v || 1), 0, 1);
   return (x - a - u * t) ** 2 + (z - b - v * t) ** 2 < r;
  });
}
function inside(x: number, z: number, p: number[][]) {
 let c = false;
 for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
  const a = p[i],
   b = p[j];
  if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
 }
 return c;
}
export function createVegetation(
 g: Geography,
 data: Vegetation,
 buildings: {buildings: Bounds[]},
 ground: CameraGround,
 districtTrees: number[][] = []
) {
 const occupied = spatialIndex();
 for (const {bounds: b} of buildings.buildings) occupied.insert(b[0], b[2], b[3], b[5], 3, b);
 const hitsBuilding = (x: number, z: number) =>
  occupied.at(x, z)?.some(b => x > b[0] - 3 && x < b[3] + 3 && z > b[2] - 3 && z < b[5] + 3);
 let seed = 71;
 const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
 };
 const locations: number[][] = [];
 const used = new Set<string>();
 // The esplanade's mapped planters and promenade have their own scaled crowns.
 const managedPlanting = (x: number, z: number) =>
  (Math.abs(0.86 * (x - 1037) - 0.51 * (z + 245) + 4) < 15 && Math.abs(0.51 * (x - 1037) + 0.86 * (z + 245)) < 13) ||
  (Math.abs(0.883 * (x - 733) - 0.47 * (z + 33)) < 30 && Math.abs(0.47 * (x - 733) + 0.883 * (z + 33)) < 12) ||
  (x > 107 && x < 281 && Math.abs((x - 116) * 0.54346 + (z - 194) * 0.83945 + 17.68) < 5.1) ||
  (x > -69 && x < 99 && z > (x < 1 ? 130 : 175 - x * 0.055) && z < 193) ||
  (x > 385 && x < 690 && z < -182 && z > -440 && inside(x, z, jardin));
 const onStreet = streetClearance(g),
  t = g.terrain;
 const centre = (x: number, z: number) => g.coreTerrain && onGrid(g.coreTerrain, x, z);
 // Leave a tree spacing around measured crowns, including between peaks
 // in woods. Only fill gaps large enough for an estimated adult tree.
 const measured = spatialIndex();
 function reserve(x: number, z: number, r: number) {
  const gap = r + 8;
  measured.insert(x, z, x, z, gap, [x, z, gap * gap]);
 }
 const covered = (x: number, z: number) => measured.at(x, z)?.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < r);
 function add(x: number, z: number, forest = false, mapped = false, height = 0, radius = 0, conifer = false) {
  // Rue du Stand: the crown overhangs the pavement. Stand the trunk on
  // the bank between the pavement and the service lane.
  if (x === -2705.75 && z === -129.75) {
   x = -2706.25;
   z = -130.25;
  }
  // Two crown centres overhang the south hood of Prébarreau. Stand
  // their trunks on the terrace behind it, clear of both footways.
  if (x === -316.75 && z === -29.75) z = -34;
  if (x === -327.25 && z === -26.25) x = -330;
  // Another overhangs the ramps of the footway. Stand it on the pavement.
  if (x === -308.75 && z === -219.25) z = -218.2;
  // Another stands in the western mouth of the Serrières foot passage. The
  // orthophoto shows only asphalt there: plant on the cover behind it.
  if (x === -1885.25 && z === 1040.75) [x, z] = [-1879, 1036.5];
  // A surveyed crown centroid falls inside the Vauseyon retaining wall.
  if (Math.hypot(x + 1019.25, z - 147.75) < 0.1) return;
  // A crown overhangs the southern arch. Plant on the bank behind it.
  if (x === -1000.75 && z === 118.75) z = 112.75;
  if (x < t.minX || z < t.minZ || x > t.minX + t.width || z > t.minZ + t.depth || managedPlanting(x, z)) return;
  // Reviewed peaks already passed the roof and road masks. Rectangular
  // bounds would remove real courtyard trees inside the surrounding blocks.
  if (!height && hitsBuilding(x, z)) return;
  if (!mapped && (onStreet(x, z) || covered(x, z))) return;
  const key = `${Math.round(x / 5)},${Math.round(z / 5)}`;
  if (!height && used.has(key)) return;
  // Stand on the drawn triangles, including the ground levelled along streets.
  const y = centre(x, z) && !roadCuts.some(c => onGrid(c, x, z)) ? sampleHeight(g, x, z, true) : ground.height(x, z);
  if (y < 0.6) return;
  used.add(key);
  const kind = conifer || (forest && Math.sin(x * 0.017 + z * 0.031) > 0.2) ? 1 : 0;
  locations.push([x, y, z, forest ? 1 : 0, height, radius, kind]);
 }
 // Rows contain either a new position and dimensions, a mapped index
 // and dimensions, or just an index reserved for a handcrafted tree.
 const mapped = data.trees.slice();
 // Inferred NFI types follow survey rows, including reserved indices.
 for (const [index, row] of (data.survey || []).entries()) {
  const [i, h, r] = row;
  const [x, z, height, radius] = row.length === 4 ? row : [...data.trees[i], h, r];
  if (row.length !== 4) delete mapped[i];
  reserve(x, z, radius || 4);
  if (height) add(x, z, false, true, height, radius, data.conifers?.[index] === '1');
 }
 mapped.forEach(([x, z]) => add(x, z, false, true));
 // The laser survey covers the lawns outside the centre: a gap there is open
 // grass. Keep estimated trees for the woods.
 const limit = locations.length + 26000;
 for (const poly of [...(g.parks || []), ...data.forests]) {
  const forest = data.forests.includes(poly);
  const xs = poly.map(p => p[0]),
   zs = poly.map(p => p[1]);
  const minX = Math.max(t.minX, Math.min(...xs)),
   maxX = Math.min(t.minX + t.width, Math.max(...xs));
  const minZ = Math.max(t.minZ, Math.min(...zs)),
   maxZ = Math.min(t.minZ + t.depth, Math.max(...zs));
  const step = forest ? 19 : 14;
  for (let x = minX; x < maxX; x += step)
   for (let z = minZ; z < maxZ; z += step) {
    const px = x + random() * step,
     pz = z + random() * step;
    if (locations.length < limit && (forest || centre(px, pz)) && inside(px, pz, poly)) add(px, pz, forest);
   }
 }
 const group = new THREE.Group(),
  dummy = new THREE.Object3D(),
  fruit = new FruitPlanting();
 const material = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 1,
  map: createLeafTexture(),
  alphaTest: 0.4,
  side: THREE.DoubleSide,
  vertexColors: true
 });
 material.onBeforeCompile = s => {
  s.uniforms.uFoliageTime = foliageTime;
  s.vertexShader = s.vertexShader
   .replace('#include <common>', '#include <common>\nuniform float uFoliageTime;')
   .replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
 #ifdef USE_INSTANCING
 float gust=uFoliageTime*.91+dot(instanceMatrix[3].xz,vec2(.056,.034));
 float tip=pow(max(0.,position.y+.62),2.);
 transformed.xz+=tip*vec2(.032*sin(gust)+.009*sin(2.7*gust+position.z*5.),.018*sin(gust*.73+position.x));
 #endif`
   );
  leafLight(s);
 };
 const needles = material.clone();
 needles.map = createLeafTexture(true);
 needles.onBeforeCompile = material.onBeforeCompile;
 const templates = [false, true].map(conifer => {
  const full = createCanopyGeometry(conifer);
  const p = full.attributes.position;
  const tint = new THREE.BufferAttribute(new Float32Array(p.count * 3), 3);
  for (let i = 0; i < p.count; i++) shootTint(tint, i, p.getY(i));
  full.setAttribute('color', tint);
  // Thin the sprays across all heights, keeping the same outline and tint.
  const far = full.clone();
  far.setIndex(Array.from(full.index!.array).filter((_, i) => Math.floor(i / 6) % (phone ? 5 : 2) === 0));
  const box = full.boundingBox!;
  return {full, far, box, extent: box.getSize(new THREE.Vector3())};
 });
 // Local batches let the frustum discard entire hillsides behind the camera.
 const cells = new Map<string, number[]>();
 // Wider batches reduce draw calls on small screens. Switch those batches
 // to the next detail tier earlier to offset the larger visible area.
 const patchSize = phone ? 680 : 480;
 const patchKeys = locations.map(([x, , z, , , , kind]) => {
  const key = Math.floor(x / patchSize) + '/' + Math.floor(z / patchSize);
  const cell = cells.get(key) ?? [0, 0];
  cell[kind]++;
  cells.set(key, cell);
  return key;
 });
 const distant = distantCrown(),
  {distantStem, stem, branched, winterMiddle, winterFine} = scaffold();
 const bark = new THREE.MeshStandardMaterial({color: 0x6d604e});
 bark.onBeforeCompile = timber;
 const patches = new Map(
  Array.from(cells, ([key, [deciduous, conifers]]) => {
   // Both types use the same distant cards. Append the conifer transforms
   // after the seasonal trees so a distant patch takes one draw call.
   const total = deciduous + conifers;
   const crowns = [total, conifers].map((count, kind) => {
    const crown = new THREE.InstancedMesh(templates[kind].full, kind ? needles : material, count);
    crown.name = kind ? 'Conifers' : 'Deciduous trees';
    if (!kind) crown.userData.seasonalCount = deciduous;
    crown.count = 0;
    crown.castShadow = true;
    crown.userData.excludeFromAO = true;
    if (count) group.add(crown);
    return crown;
   });
   // Seasonal trunks first, conifers after them: a bare patch draws its
   // winter boughs on the first range only. Conifers then keep their own
   // stems in a mesh that is hidden for the rest of the year.
   const trunks = new THREE.InstancedMesh<THREE.BufferGeometry>(stem, bark, total);
   const pineTrunks = new THREE.InstancedMesh<THREE.BufferGeometry>(stem, bark, conifers);
   pineTrunks.name = 'Conifer trunks';
   pineTrunks.visible = false;
   for (const mesh of [trunks, pineTrunks]) {
    mesh.castShadow = mesh.receiveShadow = true;
    if (mesh.instanceMatrix.count) group.add(mesh);
   }
   return [key, {crowns, trunks, pineTrunks, deciduous, total, crown: crowns[0], pine: crowns[1]}] as const;
  })
 );
 const emitters: number[][] = [];
 group.userData.leafEmitters = emitters;
 locations.forEach(([x, y, z, forest, height, radius, kind], i) => {
  // A position seed keeps adjacent trees stable when editing a path.
  seed = (Math.imul(Math.round(x * 10), 73856093) ^ Math.imul(Math.round(z * 10), 19349663)) >>> 0;
  const h = height || (forest ? 11 : 7) + random() * (forest ? 10 : 7);
  const {box, extent} = templates[kind],
   {crowns, trunks, pineTrunks, deciduous} = patches.get(patchKeys[i])!,
   crown = crowns[kind],
   index = crown.count++;
  // Illustrative forms, not a botanical inventory. Keep neighbouring
  // groups related, with a mix of spreading planes and upright lime trees.
  const plane = !kind && Math.sin(x * 0.065 + z * 0.031) + random() > 0.36;
  const spread = radius ? radius / h : kind ? 0.23 : plane ? 0.405 + random() * 0.095 : 0.295 + random() * 0.085;
  const rise = kind ? 0.53 : plane ? 0.3 + random() * 0.069 : 0.37 + random() * 0.096;
  dummy.rotation.y = random() * Math.PI * 2;
  dummy.position.set(x, y + h * (kind ? 0.61 : plane ? 0.68 : 0.72), z);
  dummy.scale.set(h * spread, h * rise, h * spread * (0.78 + random() * 0.33));
  if (height) {
   // Fit the actual template to the survey envelope, keeping the lower
   // crown at the fork and reusing the same transform for all LODs.
   dummy.scale.set((2 * radius) / extent.x, (0.62 * h) / extent.y, (2 * radius) / extent.z);
   dummy.position.y = y + h - box.max.y * dummy.scale.y;
  }
  dummy.updateMatrix();
  crown.setMatrixAt(index, dummy.matrix);
  if (!kind) emitters.push([x, y, z, h, Math.max(dummy.scale.x, dummy.scale.z)]);
  // Only a small selection of lower, non-woodland crowns represents fruit
  // trees. Attach fruit to the lower outer sprays, never to conifers.
  if (!kind && !forest && h < 9.5 && y < 55 && Math.sin(x * 0.31 + z * 0.19) > 0.985) {
   const count = 23;
   for (let j = 0; j < count; j++) {
    const a = j * 2.39996;
    const point = new THREE.Vector3(
     Math.cos(a) * (0.54 + 0.23 * Math.sin(j * 4.3)),
     -0.15 + 0.3 * Math.sin(j * 1.71),
     Math.sin(a) * (0.54 + 0.23 * Math.sin(j * 4.3))
    );
    fruit.add(point.applyMatrix4(dummy.matrix), false);
   }
  }
  // Use the LiDAR aspect ratio only as a palette cue. Narrow crowns
  // trend towards deeper, cooler greens without assuming evergreen status.
  const narrow = height ? 1 - THREE.MathUtils.smoothstep(radius / height, 0.17, 0.38) : 0;
  const hue =
   (kind ? 0.29 : plane ? 0.2 : 0.145) + random() * 0.055 + narrow * 0.035 + 0.025 * Math.sin(x * 0.004 + z * 0.005);
  crown.setColorAt(
   index,
   new THREE.Color().setHSL(
    hue,
    kind ? 0.31 : 0.36 + random() * 0.24,
    (kind ? 0.135 : plane ? 0.201 : 0.224) + random() * 0.079 - narrow * 0.028
   )
  );
  // Approximate: outside the centre no trunk is wider than 70 cm at its
  // foot. The shared shape alone gives a 40 m tree one of 2 m.
  const girth = centre(x, z) ? h : Math.min(h, 14);
  dummy.position.y = y;
  dummy.scale.set(girth, h, girth);
  dummy.updateMatrix();
  trunks.setMatrixAt(kind ? deciduous + index : index, dummy.matrix);
  if (kind) pineTrunks.setMatrixAt(index, dummy.matrix);
 });
 fruit.build(group);
 // Keep the forest edges irregular without moving any surveyed trees.
 // Small groups reuse the moving-view crown geometry and light model.
 const undergrowth = new THREE.InstancedMesh(templates[0].far, material, 1832);
 undergrowth.count = 0;
 undergrowth.name = 'Forest undergrowth';
 undergrowth.userData.excludeFromAO = true;
 for (const [x, y, z, forest] of locations) {
  if (!forest || y < 38 || Math.sin(x * 0.28 + z * 0.11) < 0.33) continue;
  for (let i = 0; i < 3 && undergrowth.count < 1800; i++) {
   const a = x + z + i * 0.87,
    u = x + Math.sin(a) * 4,
    v = z + Math.cos(a) * 4;
   if (covered(u, v) || onStreet(u, v) || hitsBuilding(u, v) || managedPlanting(u, v)) continue;
   const r = 1.26 + 0.58 * Math.cos(u * 2 + v);
   dummy.position.set(u, sampleHeight(g, u, v, true) + r * 0.41, v);
   dummy.rotation.y = a;
   dummy.scale.set(1.6 * r, r, 1.24 * r);
   dummy.updateMatrix();
   undergrowth.setMatrixAt(undergrowth.count, dummy.matrix);
   undergrowth.setColorAt(undergrowth.count++, new THREE.Color().setHSL(0.18 + 0.03 * i, 0.41, 0.151 + 0.047 * i));
  }
 }
 // Approximate the overhanging greenery on the two Prébarreau terraces
 // without changing the positions or the budget of the forest groups.
 for (const north of [false, true])
  for (let i = 0; i < 16; i++) {
   const u = 1.25 * i - 9.4,
    r = 1.3 + 0.47 * Math.cos(i * 4);
   dummy.position.set(...borePoint(u, north ? 14 : 8.6, north ? boreLength - 1.2 : 1.8));
   dummy.rotation.y = i;
   dummy.scale.set(2 * r, north ? 3 * r : r, 1.35 * r);
   dummy.updateMatrix();
   undergrowth.setMatrixAt(undergrowth.count, dummy.matrix);
   undergrowth.setColorAt(undergrowth.count++, new THREE.Color().setHSL(0.23, 0.43, 0.18 + 0.035 * (i % 3)));
  }
 if (undergrowth.count) group.add(undergrowth);
 // Small, scattered shrubs and wildflower drifts in mapped parks. The
 // terrain shader adds finer meadow flowers beyond these surveyed polygons.
 const shrubs = new THREE.InstancedMesh(templates[0].far, material, 850);
 shrubs.count = 0;
 shrubs.name = 'Spring shrubs';
 shrubs.userData.excludeFromAO = true;
 // Six species/palette combinations reuse low-poly cupped petals and real
 // stems, leaves and pollen centres. Each batch receives its own tint mesh.
 const flowerMat = new THREE.MeshStandardMaterial({roughness: 0.85, side: THREE.DoubleSide, vertexColors: true});
 const palette = [0xfff0d9, 0xe9b537, 0xb98bd3, 0xf0bab8, 0xd5748d, 0x817ccb];
 const flowers = palette.map((hue, i) => {
  const mesh = new THREE.InstancedMesh(gardenFlower(i % 3, hue), flowerMat, 1400);
  mesh.name = 'Spring wildflowers';
  mesh.count = 0;
  mesh.visible = false;
  mesh.userData.excludeFromAO = true;
  return mesh;
 });
 let flowerCount = 0;
 const hillLawns = [
  [
   [-120, -160],
   [-117, -160],
   [-117, -155],
   [-120, -155]
  ],
  [
   [-103, -158],
   [-101, -158],
   [-101, -156],
   [-103, -156]
  ],
  [
   [-100, -156],
   [-98, -156],
   [-98, -154],
   [-100, -154]
  ]
 ];
 for (const poly of [...hillLawns, ...(g.parks ?? [])]) {
  const hill = hillLawns.includes(poly);
  const xs = poly.map(p => p[0]),
   zs = poly.map(p => p[1]);
  const minX = Math.min(...xs),
   maxX = Math.max(...xs),
   minZ = Math.min(...zs),
   maxZ = Math.max(...zs);
  const area =
   Math.abs(
    poly.reduce((sum, p, i) => {
     const next = poly[(i + 1) % poly.length];
     return sum + p[0] * next[1] - p[1] * next[0];
    }, 0)
   ) * 0.5;
  const clusters = hill ? 7 : Math.max(4, Math.min(20, Math.round(Math.sqrt(area) * 0.24)));
  let planted = 0;
  // Stratified by polygon rather than left-to-right grid: flower patches
  // are spread through the whole park, including its far side.
  for (let attempt = 0; attempt < clusters * 20 && planted < clusters; attempt++) {
   const u = minX + random() * (maxX - minX),
    v = minZ + random() * (maxZ - minZ);
   if (!inside(u, v, poly) || (!hill && (hitsBuilding(u, v) || onStreet(u, v)))) continue;
   const y = ground.height(u, v);
   if (y < 0.8) continue;
   planted++;
   if (shrubs.count < 850 && !hill && !managedPlanting(u, v) && random() < 0.5 && !covered(u, v)) {
    const r = 0.45 + random() * 0.48;
    dummy.position.set(u, y + r * 0.35, v);
    dummy.rotation.set(0, random() * 6.28, 0);
    dummy.scale.set(r * 1.2, r * 0.7, r);
    dummy.updateMatrix();
    shrubs.setMatrixAt(shrubs.count, dummy.matrix);
    shrubs.setColorAt(shrubs.count++, new THREE.Color().setHSL(0.18 + random() * 0.09, 0.48, 0.22 + random() * 0.095));
   }
   const type = Math.floor(random() * flowers.length);
   for (let k = 0; k < (hill ? 15 : 12) && flowerCount < 7200; k++) {
    const mesh = flowers[(type + (k % 6 === 0 ? 1 : 0)) % flowers.length];
    if (mesh.count >= 1400) continue;
    const a = random() * 6.28,
     r = 0.06 + Math.sqrt(random()) * (hill ? 0.6 : 1.02);
    const px = u + Math.cos(a) * r,
     pz = v + Math.sin(a) * r;
    if (!inside(px, pz, poly) || (!hill && (hitsBuilding(px, pz) || onStreet(px, pz)))) continue;
    const h = ground.height(px, pz),
     size = 0.78 + random() * 0.94;
    dummy.position.set(px, h, pz);
    dummy.rotation.set((random() - 0.5) * 0.24, a, (random() - 0.5) * 0.24);
    dummy.scale.set(size, size * (0.81 + random() * 0.33), size);
    dummy.updateMatrix();
    // The café has planted borders and clear seating. Match its surveyed terrace level.
    if (Math.abs((terraceHeight(px, pz) ?? 0) - 39.51) < 0.024) continue;
    mesh.setMatrixAt(mesh.count++, dummy.matrix);
    flowerCount++;
   }
  }
 }
 for (const mesh of [shrubs, ...flowers])
  if (mesh.count) {
   mesh.computeBoundingSphere();
   group.add(mesh);
  }
 // The full placement is kept on the CPU; upload only the nearby plants.
 // The grass shader represents flower meadows when viewed from a distance.
 const flowerMatrices = flowers.map(mesh => new Float32Array(mesh.instanceMatrix.array.slice(0, mesh.count * 16)));
 let flowerCell = '',
  flowerRange = 0;
 function nearbyFlowers(camera: THREE.PerspectiveCamera, moving: boolean) {
  if (!flowers.some(mesh => mesh.visible)) return;
  const range = (phone ? 90 : 150) * (moving ? 0.72 : 1);
  const x = Math.floor(camera.position.x / 18),
   z = Math.floor(camera.position.z / 18);
  const key = x + '/' + z;
  if (key === flowerCell && range === flowerRange) return;
  flowerCell = key;
  flowerRange = range;
  flowers.forEach((mesh, kind) => {
   const data = flowerMatrices[kind];
   mesh.count = 0;
   for (let i = 0; i < data.length; i += 16) {
    if ((data[i + 12] - camera.position.x) ** 2 + (data[i + 14] - camera.position.z) ** 2 > range * range) continue;
    mesh.instanceMatrix.array.set(data.subarray(i, i + 16), mesh.count++ * 16);
   }
   mesh.instanceMatrix.needsUpdate = true;
  });
 }

 // Interpreted windblown drifts under selected deciduous trees. The leaf
 // profile is the five-vertex folded blade from the supplied Collegiale scene.
 const litterGeo = new THREE.BufferGeometry();
 litterGeo.setAttribute(
  'position',
  new THREE.Float32BufferAttribute(
   [-0.075, 0.008, 0, 0, 0.007, 0.036, -0.001, -0.008, -0.005, 0, 0.008, -0.036, 0.075, 0.007, 0],
   3
  )
 );
 litterGeo.setIndex([0, 1, 2, 1, 4, 2, 4, 3, 2, 3, 0, 2]);
 litterGeo.computeVertexNormals();
 const litter = new THREE.InstancedMesh(
  litterGeo,
  new THREE.MeshStandardMaterial({side: THREE.DoubleSide, roughness: 0.94}),
  12000
 );
 litter.name = 'Autumn leaf piles';
 litter.count = 0;
 litter.visible = false;
 litter.userData.excludeFromAO = true;
 const autumnColors = [0xa85925, 0xb9802e, 0xcc9c35, 0x8d5428, 0xb54e26, 0x8d793b];
 const drifts = [
  ...districtTrees.map(([x, z, r]) => [x, ground.height(x, z), z, 0, 0, r]),
  ...locations.filter(p => !p[6] && !p[3] && Math.sin(p[0] * 0.071 + p[2] * 0.113) > 0.83)
 ];
 for (const [x, y, z, , , radius] of drifts) {
  if (litter.count + 85 > 12000) break;
  const a = random() * 6.283,
   distance = Math.min(2.3, (radius || 2.5) * 0.57),
   px = x + Math.cos(a) * distance,
   pz = z + Math.sin(a) * distance;
  if (onStreet(px, pz) || hitsBuilding(px, pz)) continue;
  for (let j = 0; j < 85; j++) {
   const theta = random() * 6.283,
    r = Math.sqrt(random()) * 0.51;
   const u = px + Math.cos(theta) * r,
    v = pz + Math.sin(theta) * r * 0.78;
   const level = ground.height(u, v);
   if (Math.abs(level - y) > 1.1 || onStreet(u, v) || hitsBuilding(u, v)) continue;
   dummy.position.set(u, level + 0.036 + (0.51 - r) * 0.34 * random(), v);
   dummy.rotation.set((random() - 0.5) * 0.57, theta, (random() - 0.5) * 0.57);
   dummy.scale.setScalar(0.8 + random() * 0.7);
   dummy.updateMatrix();
   litter.setMatrixAt(litter.count, dummy.matrix);
   litter.setColorAt(litter.count++, new THREE.Color(autumnColors[j % autumnColors.length]));
  }
 }
 if (litter.count) {
  litter.computeBoundingSphere();
  group.add(litter);
 }
 for (const {crown, pine, trunks, pineTrunks, deciduous, total} of patches.values()) {
  if (pine.count) {
   crown.instanceMatrix.array.set(pine.instanceMatrix.array, deciduous * 16);
   if (!deciduous) crown.setColorAt(0, new THREE.Color());
   crown.instanceColor!.array.set(pine.instanceColor!.array, deciduous * 3);
   pine.computeBoundingSphere();
  }
  crown.count = total;
  // Spheres overlap the next block on rectangular patches. Use the
  // nearest edge of the actual trees for detail, spheres for culling.
  crown.computeBoundingBox();
  crown.computeBoundingSphere();
  crown.count = deciduous;
  trunks.computeBoundingSphere();
  if (pine.count) pineTrunks.computeBoundingSphere();
 }
 // Shared source-shaped individual geometry for the closest mapped city
 // crowns. Cap the active instance count so it doesn't penalise the panorama.
 const detailed = new THREE.InstancedMesh(
  createIndividualLeaves(820, 0.032),
  new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.81, side: THREE.DoubleSide}),
  96
 );
 detailed.name = 'Close individual broadleaves';
 detailed.castShadow = false;
 detailed.frustumCulled = false;
 detailed.userData.excludeFromAO = true;
 detailed.count = 0;
 const bareTwigs = new THREE.InstancedMesh(winterFine, bark, 96);
 bareTwigs.name = 'Fine winter twigs';
 bareTwigs.count = 0;
 bareTwigs.frustumCulled = false;
 group.add(detailed, bareTwigs);
 const closeTransform = new THREE.Matrix4(),
  closeColor = new THREE.Color(),
  closePosition = new THREE.Vector3();
 function updateCrowns(camera: THREE.PerspectiveCamera, moving: boolean) {
  nearbyFlowers(camera, moving);
  const scale = (Math.tan((camera.fov * Math.PI) / 360) / 0.445) * (phone ? 1.9 : 1);
  detailed.count = bareTwigs.count = 0;
  for (const {crown, pine, trunks, pineTrunks, deciduous, total} of patches.values()) {
   const distance = crown.boundingBox!.distanceToPoint(camera.position) * scale;
   const combined = crown.visible && distance > (moving ? 470 : 760);
   const tier = distance > (moving ? 95 : 210) ? 'far' : 'full';
   crown.geometry = combined ? distant : templates[0][tier];
   crown.count = combined ? total : deciduous;
   pine.visible = !combined;
   pine.geometry = combined ? distant : templates[1][tier];
   trunks.visible = distance < (moving ? 330 : 500);
   // Only the seasonal trees are bare: boughs and twigs never reach the
   // conifers that share the patch.
   const bare = !crown.visible && distance < 160;
   const leafy = distance < 85 ? branched : distantStem;
   trunks.geometry = bare ? winterMiddle : leafy;
   trunks.count = bare ? deciduous : total;
   pineTrunks.visible = bare && trunks.visible;
   pineTrunks.geometry = leafy;
   if (!crown.visible && distance < 100 && !moving) {
    for (let i = 0; i < deciduous && bareTwigs.count < 96; i++) {
     trunks.getMatrixAt(i, closeTransform);
     closePosition.setFromMatrixPosition(closeTransform);
     if (closePosition.distanceToSquared(camera.position) > 105 * 105) continue;
     bareTwigs.setMatrixAt(bareTwigs.count++, closeTransform);
    }
   }
   if (crown.name === 'Deciduous trees' && crown.visible && distance < 90 && !moving) {
    for (let i = 0; i < deciduous && detailed.count < 96; i++) {
     crown.getMatrixAt(i, closeTransform);
     closePosition.setFromMatrixPosition(closeTransform);
     if (closePosition.distanceToSquared(camera.position) > 105 * 105) continue;
     crown.getColorAt(i, closeColor);
     detailed.setMatrixAt(detailed.count, closeTransform);
     detailed.setColorAt(detailed.count++, closeColor.multiplyScalar(1.25));
    }
   }
  }
  detailed.visible = detailed.count > 0;
  bareTwigs.visible = bareTwigs.count > 0;
  bareTwigs.instanceMatrix.needsUpdate = true;
  detailed.instanceMatrix.needsUpdate = true;
  if (detailed.instanceColor) detailed.instanceColor.needsUpdate = true;
 }
 group.userData.count = locations.length;
 return Object.assign(group, {updateCrowns});
}
