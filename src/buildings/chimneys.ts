import * as T from 'three';
import type {BuildingRecord} from './buildingTypes';

// Illustrative roof furniture. SWISSIMAGE (centre.jpg) informs the paired
// lights, dark zinc caps and sparse pale plant on flat roofs, not addresses.
// Keep the old town, individually modelled roofs and landmark silhouettes clear.
export function chimneyStacks(buildings: BuildingRecord[], roofs: T.BufferGeometry, excluded: Set<string>) {
 const p = roofs.getAttribute('position'),
  seed = roofs.getAttribute('aBuildingSeed');
 const a = new T.Vector3(),
  b = new T.Vector3(),
  c = new T.Vector3(),
  n = new T.Vector3();
 const blocks: {matrix: T.Matrix4; color: number}[] = [];
 const up = new T.Vector3(0, 1, 0),
  triangle = new T.Triangle(a, b, c);
 const read = (i: number) => triangle.setFromAttributeAndIndices(p, i, i + 1, i + 2);
 // Include neighbouring survey shells, even those with custom detail.
 const cells = new Map<number, BuildingRecord[]>(),
  cell = (x: number) => Math.floor(x / 32);
 for (const record of buildings) {
  const [l, , t, r, , b] = record.bounds;
  for (let i = cell(l - 4); i <= cell(r + 4); i++)
   for (let j = cell(t - 4); j <= cell(b + 4); j++) {
    const id = i * 10000 + j;
    if (!cells.has(id)) cells.set(id, []);
    cells.get(id)!.push(record);
   }
 }
 const other = new T.Triangle(),
  box = new T.Box3();
 for (const building of buildings) {
  if (
   excluded.has(building.id) ||
   /^ID_(1FE475|2C5CB9|6F677A|6AF6CE|B93245|FF08AF|A62CF0|705325|251992|CF7F93|AC0EC8)/.test(building.id)
  )
   continue;
  const [west, base, north, east, top, south] = building.bounds;
  const x = (west + east) / 2,
   z = (north + south) / 2;
  if (x < -1870 || x > 1710 || z < -1020 || z > 700) continue;
  if (x > -312 && x < 440 && z > -420 && z < 220) continue;
  if (top - base < 8 || top - base > 31 || east - west > 41 || south - north > 41) continue;
  const {firstVertex, vertexCount} = building.meshes.roofs;
  const key = seed.getX(firstVertex);
  if (!(key > 0.18)) continue;
  let best = 35,
   flat = false,
   slope = -1;
  const centre = new T.Vector3();
  for (let i = firstVertex; i < firstVertex + vertexCount; i += 3) {
   read(i);
   const max = Math.max(a.y, b.y, c.y);
   if (max < top - 1.3) continue;
   n.crossVectors(b.sub(a), c.sub(a));
   const area = Math.abs(n.y);
   if (area <= best) continue;
   const pitch = area / n.length();
   const level = pitch > 0.9999 && area > 135 && max > top - 0.2 && key > 0.45;
   if (!level && (pitch < 0.63 || pitch > 0.957)) continue;
   flat = level;
   best = area;
   slope = i;
   centre
    .copy(a)
    .addScaledVector(b, 1 / 3)
    .addScaledVector(c, 1 / 3);
  }
  if (best === 35) continue;
  read(slope);
  triangle.getNormal(n);
  if (n.y < 0) n.negate();
  const across = new T.Vector3().crossVectors(up, n).normalize();
  if (flat) across.subVectors(b, a).normalize();
  const down = new T.Vector3().crossVectors(across, n);
  const axes = new T.Matrix4().makeBasis(across, n, down);
  const nearby = cells.get(cell(centre.x) * 10000 + cell(centre.z))!;
  const fits = (point: T.Vector3, w: number, d: number) => {
   if (
    ![-1, 1].every(s =>
     [-1, 1].every(t =>
      triangle.containsPoint(
       point
        .clone()
        .addScaledVector(across, w * s)
        .addScaledVector(down, d * t)
      )
     )
    )
   )
    return false;
   const radius = Math.hypot(w, d);
   box.min.copy(point).addScalar(-radius);
   box.max.copy(point).addScalar(radius);
   box.max.y = point.y + 2.6;
   for (const {bounds, meshes} of nearby) {
    if (
     bounds[4] < box.min.y ||
     bounds[0] > box.max.x ||
     bounds[3] < box.min.x ||
     bounds[2] > box.max.z ||
     bounds[5] < box.min.z
    )
     continue;
    const {firstVertex: start, vertexCount: count} = meshes.roofs;
    for (let i = start; i < start + count; i += 3) {
     if (i === slope) continue;
     other.setFromAttributeAndIndices(p, i, i + 1, i + 2);
     if (box.intersectsTriangle(other)) return false;
    }
   }
   return true;
  };
  if (!fits(centre, flat ? 1.6 : 0.62, flat ? 1.2 : 0.66)) continue;
  const outward = new T.Vector3().crossVectors(across, up).normalize();
  const basis = new T.Matrix4().makeBasis(across, up, outward);
  const block = (dx: number, y: number, w: number, d: number, height: number, color: number) => {
   const location = new T.Vector3(dx, y, 0).applyMatrix4(flat ? axes : basis).add(centre);
   blocks.push({
    matrix: (flat ? axes : basis)
     .clone()
     .scale(new T.Vector3(w, height, d))
     .setPosition(location),
    color
   });
  };
  if (flat) {
   // Raised curb, air handler, recessed grille band and weather hood.
   block(0, 0.09, 2.42, 1.42, 0.22, 0x575758);
   block(0, 0.57, 2.24, 1.28, 0.74, 0xaaa99f);
   block(0, 1.05, 2.19, 1.24, 0.22, 0x434b4c);
   block(0, 1.21, 2.34, 1.37, 0.1, 0xc4c4bb);
   continue;
  }
  const h = 1.15 + key * 0.84;
  block(0, (h - 0.42) / 2, 0.88, 0.59, h + 0.42, key > 0.53 ? 0xb99978 : 0xa66e54);
  block(0, h + 0.065, 0.99, 0.74, 0.13, 0xe1c6a0);
  for (const dx of [-0.25, 0.25]) block(dx, h + 0.31, 0.25, 0.28, 0.36, 0x695a50);
  block(0, h + 0.55, 1.11, 0.82, 0.12, key > 0.67 ? 0x505657 : 0x724431);
  blocks.push({
   matrix: axes
    .clone()
    .scale(new T.Vector3(1.122, 0.132, 1.148))
    .setPosition(centre),
   color: 0x545453
  });
  if (best < 46) continue;
  for (const side of [-1, 1]) {
   const anchor = [0.73, 1.52, 0.04, -0.95]
    .map(v =>
     centre
      .clone()
      .addScaledVector(across, 1.624 * side)
      .addScaledVector(down, v)
    )
    .find(point => fits(point, 0.68, 1.02));
   if (!anchor) continue;
   // Substitute a zinc-capped dormer for selected steep skylights. The
   // footprint stays inside the same checked rectangle on the pitch.
   if (n.y < 0.83 && key > 0.55) {
    const run = 1.54 * n.y,
     rise = 1.54 * Math.hypot(n.x, n.z);
    const front = anchor.clone().addScaledVector(down, 0.77);
    const panel = (z: number, y: number, w: number, height: number, d: number, color: number) => {
     const origin = front.clone().addScaledVector(outward, z);
     origin.y += y;
     blocks.push({
      matrix: basis
       .clone()
       .scale(new T.Vector3(w, height, d))
       .setPosition(origin),
      color
     });
    };
    panel(-run / 2, rise / 2, 1.12, rise + 0.15, run, 0xbab19e);
    panel(-run / 2, rise + 0.125, 1.26, 0.1, run + 0.1, 0x535959);
    panel(0.018, 0.51, 0.86, 0.75, 0.045, 0x263b46);
    panel(0.048, 0.51, 0.046, 0.76, 0.04, 0xe1d5ba);
    panel(0.045, 0.103, 1.04, 0.067, 0.13, 0x777875);
    continue;
   }
   const light = (u: number, v: number, y: number, w: number, d: number, depth: number, color: number) => {
    const location = anchor.clone().addScaledVector(across, u).addScaledVector(down, v).addScaledVector(n, y);
    blocks.push({
     matrix: axes
      .clone()
      .scale(new T.Vector3(w, depth, d))
      .setPosition(location),
     color
    });
   };
   light(0, 0, 0.045, 1.29, 1.74, 0.111, 0x5d5a54);
   light(0, 0, 0.136, 1.087, 1.53, 0.118, 0xcabfae);
   light(0, 0, 0.198, 0.94, 1.366, 0.035, 0x344856);
   light(0, 0, 0.228, 0.039, 1.372, 0.036, 0xadaaa2);
  }
 }
 const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial({roughness: 0.93}), blocks.length);
 mesh.name = 'Residential chimney stacks';
 const color = new T.Color();
 blocks.forEach(({matrix, color: tint}, i) => {
  mesh.setMatrixAt(i, matrix);
  mesh.setColorAt(i, color.setHex(tint));
 });
 mesh.castShadow = mesh.receiveShadow = true;
 return mesh;
}
