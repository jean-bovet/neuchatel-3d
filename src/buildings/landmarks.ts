import * as THREE from 'three';
import {LandmarkDetails, containsFacet, fitsFacet} from './landmarkGeometry';
import {wallContact} from './buildingMaterials';
import {castleEvening, collegialeClear} from '../roads/collegialePass';
import {landmarkMaterial} from './landmarkMaterials';
import {hochberg, hochbergPaint} from './hochberg';
import {blendChurch} from './collegialeBlend';
import {glazing} from './glazing';
import {cutWindowOpenings} from './windowOpenings';
import {terraceHeight} from '../ground/terraceHeight';
import type {Facade, LandmarkRecord} from './buildingTypes';

function point(face: Facade, u: number, y: number) {
 return new THREE.Vector3(...(face.p0 as [number, number, number]))
  .addScaledVector(new THREE.Vector3(...(face.tangent as [number, number, number])), u)
  .add(new THREE.Vector3(0, y - face.minY, 0));
}

/** Continuous horizontal wall intervals at a measured elevation. */
function intervals(face: Facade, y: number) {
 const result: [number, number][] = [];
 let start: number | undefined;
 for (let u = face.minU; u <= face.maxU + 0.2; u += 0.2) {
  const covered = u <= face.maxU && containsFacet(face, u, y);
  if (covered && start === undefined) start = u;
  if (!covered && start !== undefined) {
   result.push([start, u - 0.2]);
   start = undefined;
  }
 }
 return result;
}

// The two survey towers share coplanar wall charts across separate volumes.
// Anchor each arcade independently to the four measured corners at the parapet.
function towerDetails(details: LandmarkDetails) {
 for (const [x, z] of [
  [-153.635, -175.91],
  [-159.27, -186.54]
 ]) {
  for (const [nx, nz] of [
   [0.8834, -0.4686],
   [0.4686, 0.8834],
   [-0.8834, 0.4686],
   [-0.4686, -0.8834]
  ]) {
   const radius = Math.abs(nx) > 0.8 ? 3 : 3.06;
   const face: Facade = {
    normal: [nx, 0, nz],
    tangent: [-nz, 0, nx],
    p0: [x + nx * radius, 0, z + nz * radius],
    minU: -3,
    maxU: 3,
    minY: 0,
    maxY: 68.3,
    area: 0,
    triangles: []
   };
   details.belfry(face);
   if (nx < -0.8) continue;
   details.box(face, 0, 54.1, 6.06, 0.16, 0.22, 'stone');
   for (const side of [-1, 1]) details.archedWindow(face, side * 0.51, 54.36, 0.75, 2.37, {border: 0.105, mullions: 0});
  }
 }
}

function churchDetails(record: LandmarkRecord, roof: THREE.BufferGeometry) {
 const details = new LandmarkDetails(),
  placed: {p: THREE.Vector3; n: THREE.Vector3}[] = [];
 const unique = (f: Facade, u: number, y: number, radius: number) => {
  const p = point(f, u, y),
   n = new THREE.Vector3(...(f.normal as [number, number, number]));
  if (placed.some(a => a.p.distanceTo(p) < radius && a.n.dot(n) > 0.93)) return false;
  placed.push({p, n});
  return true;
 };
 // The surveyed west central gable, between its two measured buttresses.
 const west = record.facades.find(
  f =>
   f.normal[0] < -0.85 &&
   f.area > 90 &&
   f.maxU - f.minU < 8 &&
   f.maxY > 60 &&
   f.p0[0] * f.normal[0] + f.p0[2] * f.normal[2] > 85
 );
 if (west) {
  // The measured wall extends below the parvis. Set the threshold on its paving.
  const u = (west.minU + west.maxU) / 2;
  details.westPortal(west, u, 43.35);
  for (const side of [-1, 1]) {
   const edge = u + side * 2.57;
   details.box(west, edge, 49.47, 0.47, 18.35, 0.36, 'stone');
   details.box(west, edge, 43.04, 0.73, 5.3, 0.72, 'stone');
   details.box(west, edge, 45.73, 0.83, 0.23, 0.81, 'stone');
   for (const [y, width, depth] of [
    [43.56, 0.91, 0.86],
    [46.01, 0.74, 0.65],
    [49.32, 0.59, 0.47],
    [58.41, 0.61, 0.5]
   ]) {
    details.box(west, edge, y, width, 0.18, depth, 'stone');
    details.box(west, edge, y - 0.14, width - 0.07, 0.11, depth - 0.06, 'stone');
   }
   for (const [y, r] of [
    [50.03, 0.13],
    [58.72, 0.14]
   ]) {
    const start = point(west, u + side * 2.82, y - 2.8),
     end = point(west, u, y);
    if (y > 55) {
     start.y += 2.8;
     end.y += 2.9;
    }
    const normal = new THREE.Vector3().fromArray(west.normal);
    details.beam(start.addScaledVector(normal, 0.3), end.addScaledVector(normal, 0.3), r, 'stone');
    for (let k = 1; k <= 8; k++)
     details.box(
      west,
      u + (side * 2.82 * k) / 9,
      end.y - ((end.y - start.y) * k) / 9 - 0.25,
      0.18,
      0.31,
      0.34,
      'stone'
     );
   }
  }
  const apex = point(west, u, west.maxY);
  details.beam(apex, apex.clone().add(new THREE.Vector3(0, 1.48, 0)), 0.075, 'metal');
  details.beam(point(west, u - 0.49, 62.62), point(west, u + 0.49, 62.62), 0.075, 'metal');
  details.westRose(west, u, west.minY + 13.05, 2.12);
  details.quatrefoil(west, u, west.minY + 17.52);
 }
 towerDetails(details);
 for (const [index, face] of record.facades.entries()) {
  const width = face.maxU - face.minU;
  if (face === west) continue;
  if (index === 36) {
   details.sidePorch(face, (face.minU + face.maxU) / 2, 43.48);
   // Centre of the circular survey edges around the south stair.
   details.stairTurret({...face, p0: [-186.68, 0, -160.59], minY: 0}, 0);
   continue;
  }
  if ([4, 10, 18, 23, 30, 32, 44, 49].includes(index)) continue;
  if (index === 16 || index === 12) {
   for (const [a, b] of intervals(face, 55.6)) {
    if (b - a < 3) continue;
    details.box(face, (a + b) / 2, 57.28, b - a, 0.26, 0.31, 'stone');
    const bays = Math.max(1, Math.round((b - a) / 4.1));
    for (let k = 0; k < bays; k++)
     details.archedWindow(face, a + ((b - a) * (k + 0.5)) / bays, 54.55, 1.14, 2.23, {border: 0.145});
   }
   continue;
  }
  if (index === 3) {
   const center = (face.minU + face.maxU) / 2;
   // The lower wall extends past the east cheek of the south gable.
   // Intersect the measured wall at the rose height, above that step.
   const roseY = 54.4,
    edges: number[] = [];
   for (const tri of face.triangles)
    for (let i = 0; i < 3; i++) {
     const a = tri[i],
      b = tri[(i + 1) % 3];
     if (a[1] > roseY === b[1] > roseY) continue;
     const p = new THREE.Vector3(...(a as [number, number, number])).lerp(
      new THREE.Vector3(...(b as [number, number, number])),
      (roseY - a[1]) / (b[1] - a[1])
     );
     edges.push(p.sub(new THREE.Vector3().fromArray(face.p0)).dot(new THREE.Vector3().fromArray(face.tangent)));
    }
   const axis = edges.length ? (Math.min(...edges) + Math.max(...edges)) / 2 : center;
   details.roseWindow(face, axis, roseY, 1.92);
   for (const side of [-1, 1]) details.archedWindow(face, center + side * 1.32, 43.15, 1.4, 6.52, {pointed: true});
   continue;
  }
  if (index === 5 || index === 2 || index === 40) {
   for (const [a, b] of intervals(face, 47.7)) {
    if (b - a < 2) continue;
    const count = Math.max(1, Math.round((b - a) / 4.3)),
     span = (b - a) / count;
    details.box(face, (a + b) / 2, 51.22, b - a, 0.26, 0.34, 'stone');
    for (let k = 0; k < count; k++) {
     const u = a + span * (k + 0.5);
     if (index === 5 || index === 40) {
      // The nave openings sit high above the plinth on the south side.
      if (fitsFacet(face, u, 47.25, 1.45, 3.53)) details.archedWindow(face, u, 47.25, 1.12, 3.26, {mullions: 0});
      details.box(face, u, 43.32, span, 0.32, 0.22, 'stone');
      details.box(face, u, 43.55, span, 0.13, 0.31, 'stone');
      for (let j = 0; j < 6; j++)
       details.box(face, u - span / 2 + ((j + 0.5) * span) / 6, 51.01, 0.23, 0.31, 0.335, 'stone');
     } else if (fitsFacet(face, u, 43, 1.48, 5.95)) details.archedWindow(face, u, 43, 1.38, 5.95, {pointed: true});
     if (!k) continue;
     details.box(face, u - span / 2, 45.75, 0.68, 10.6, 0.55, 'stone');
     details.box(face, u - span / 2, 43.15, 0.88, 5.48, 0.94, 'stone');
     details.box(face, u - span / 2, 45.98, 1, 0.2, 1.02, 'stone');
    }
   }
   continue;
  }
  if (face.area > 35 && width > 2.3 && face.maxY > 49 && face.minY < 44) {
   for (const bottom of face.maxY > 67 ? [42] : [42.0, 53.0]) {
    const height = bottom > 50 ? 3.3 : 5.0;
    for (let u = face.minU + 1.2; u < face.maxU - 1.0; u += 3.9) {
     if (!fitsFacet(face, u, bottom, 1.35, height) || !unique(face, u, bottom + height / 2, 2.0)) continue;
     details.archedWindow(face, u, bottom, 1.02, height, {border: 0.17, mullions: 1});
    }
   }
  }
  // Photographic apse arcading: additive recesses constrained to the measured wall.
  if (face.normal[0] > 0.15 && face.maxY > 48.3 && face.maxY < 50.1 && face.minY < 36) {
   for (const bottom of [37.0, 47.85])
    for (let u = face.minU + 0.4; u < face.maxU - 0.3; u += 0.85) {
     if (fitsFacet(face, u, bottom, 0.58, 0.72) && unique(face, u, bottom + 0.36, 0.62))
      details.archedWindow(face, u, bottom, 0.48, 0.63, {border: 0.055, mullions: 0});
    }
  }
 }
 const p = roof.attributes.position,
  index = roof.index!,
  peaks: THREE.Vector3[] = [];
 for (let i = 0; i < index.count; i++) {
  const v = index.getX(i);
  if (p.getY(v) < record.bounds[4] - 0.15) continue;
  const peak = new THREE.Vector3(p.getX(v), p.getY(v), p.getZ(v));
  if (!peaks.some(a => a.distanceTo(peak) < 4)) peaks.push(peak);
 }
 for (const peak of peaks.slice(0, 2)) details.cross(peak.x, peak.y + 0.06, peak.z, 1.15);
 return details.build();
}

function castleDetails(record: LandmarkRecord, roof: THREE.BufferGeometry, walls: THREE.BufferGeometry) {
 const details = new LandmarkDetails(true),
  placed: THREE.Vector3[] = [];
 const gallery = record.facades.find(
  f => point(f, f.maxU, f.maxY).distanceTo(new THREE.Vector3(-106.644, 48.275, -172.496)) < 0.1
 );
 if (!gallery) throw Error('Missing surveyed Hochberg gallery');
 hochberg(gallery, details);
 const center = new THREE.Vector3(
  (record.bounds[0] + record.bounds[3]) / 2,
  0,
  (record.bounds[2] + record.bounds[5]) / 2
 );
 for (const [index, face] of record.facades.entries()) {
  if (face === gallery) continue;
  // The garden wing and the adjoining return use the photographed positions.
  if (index === 4) {
   for (const x of [1.46, 4.47, 7.47, 10.47, 13.32]) {
    details.casement(face, face.maxU - x, 48.6, 1.51, 2.14, false, true);
    details.casement(face, face.maxU - x, 45.23, 1.67, 2.08, false, true);
   }
   for (const x of [3.48, 7.2, 11.26]) details.casement(face, face.maxU - x, 40.56, 1.02, 1.86, false);
   continue;
  }
  if (index === 14) {
   const span = face.maxU - face.minU;
   details.casement(face, face.maxU - span * 0.66, 47.547, 0.87, 1.026, false);
   details.casement(face, face.maxU - span * 0.69, 40.735, 0.69, 1.09, false, false, 0.245);
   continue;
  }
  const span = face.maxU - face.minU;
  if (face.area < 22 || span < 1.95) continue;
  const middle = (face.minU + face.maxU) / 2;
  if (index === 2) {
   // Offsets from the west end of the courtyard elevation. The porch and
   // flower boxes use the same basis in places/cloister-place.ts.
   const at = (x: number) => face.maxU - x;
   details.courtyardGate(face, at(18.89), 42.91);
   for (const x of [1.68, 4.55, 7.42, 10.29, 14.61, 18.21]) {
    for (const y of [43.96, 47.44, 50.96]) {
     if (y < 46 && (x < 9 || x > 18)) continue;
     const u = at(x),
      w = x < 12 ? 1.72 : 1.28,
      h = x < 12 ? 2.17 : 1.78;
     if (!fitsFacet(face, u, y, w + 0.38, h + 0.18)) continue;
     details.casement(face, u, y, w, h, false, true);
     if (y < 50 || x < 12) details.courtyardFlowers(face, u, y, w * 0.84);
    }
   }
   details.box(face, middle, 53.98, span, 0.22, 0.36, 'wood');
   for (const x of [0.22, 11.59, 20.48]) {
    details.box(face, at(x), 48.5, 0.114, 10.84, 0.14, 'metal', 0.14);
    for (const y of [43.68, 46.82, 50.24, 53.35]) details.box(face, at(x), y, 0.18, 0.076, 0.315, 'metal');
   }
   continue;
  }
  if (index === 23 || index === 24) {
   for (let y = 44.14; y < 63; y += 3.45) {
    if (fitsFacet(face, middle, y, 0.94, 1.58)) details.casement(face, middle, y, 0.7, 1.27, false, true);
   }
   continue;
  }
  if (index === 3) details.portal(face, middle, 43.28, 2.02, 3.17, false);
  for (const y of [39.94, face.maxY - 0.34]) {
   for (const [a, b] of intervals(face, y)) {
    if (b - a <= 2) continue;
    // The lower facade's stringcourse returns against the door jambs.
    const runs =
     index === 55
      ? [
         [a, Math.min(b, -3.02)],
         [Math.max(a, -1.02), b]
        ]
      : [[a, b]];
    for (const [start, end] of runs) {
     if (end - start < 0.2) continue;
     details.box(face, (start + end) / 2, y, end - start, 0.22, 0.25, 'stone');
     details.box(face, (start + end) / 2, y - 0.19, end - start, 0.15, 0.14, 'stone');
    }
   }
  }
  for (const edge of [face.minU + 0.17, face.maxU - 0.17]) {
   for (let y = Math.max(31, face.minY) + 0.33; y < face.maxY - 0.3; y += 0.59) {
    const w = Math.floor(y / 0.59) % 2 ? 0.55 : 0.34;
    if (containsFacet(face, edge, y)) details.box(face, edge, y, w, 0.56, 0.092, 'stone');
   }
  }
  const columns = Math.max(1, Math.floor(span / 3.2)),
   spacing = span / columns;
  const firstFloor =
   index === 2 || index === 3 ? 43.94 : [53, 54].includes(index) ? 37.687 : Math.max(face.minY + 1.15, 33.1);
  for (let bottom = firstFloor; bottom < Math.min(face.maxY - 2.0, 54); bottom += 3.8) {
   for (let column = 0; column < columns; column++) {
    const u = face.minU + spacing * (column + 0.5),
     position = point(face, u, bottom + 1.1);
    if (
     !fitsFacet(face, u, bottom, 1.6, 2.2) ||
     placed.some(p => Math.abs(p.y - position.y) < 1.8 && Math.hypot(p.x - position.x, p.z - position.z) < 1.8)
    )
     continue;
    const normal = new THREE.Vector3(...(face.normal as [number, number, number]));
    const courtyard = position.clone().sub(center).dot(normal) < 0;
    // A buried window whose lintel would lie across the castle gate.
    if (bottom < 43 && collegialeClear(position.x, position.z)) continue;
    if ((terraceHeight(position.x + normal.x * 0.55, position.z + normal.z * 0.55) ?? -Infinity) > bottom) continue;
    // This low bay sits behind the cafe terrace return.
    if (index === 12 && u < middle && bottom < 37) continue;
    if (index === 3 && Math.abs(u - middle) < 2.55 && bottom < 47) continue;
    if (bottom < 37) details.archedWindow(face, u, bottom, 0.76, 1.39, {border: 0.15});
    else details.casement(face, u, bottom, 1.18, 1.94, courtyard && fitsFacet(face, u, bottom, 2.86, 2.08));
    placed.push(position);
   }
  }
 }
 // Inferred flues along measured ridges, embedded below both roof pitches.
 for (const [x, y, z, h] of [
  [-151.6, 58.7, -209.5, 1.62],
  [-162.3, 58.7, -203.85, 1.35],
  [-134.5, 62.6, -220.5, 1.54],
  [-125.8, 62.6, -224.56, 1.85],
  [-108.8, 59.2, -193.8, 1.48],
  [-139.1, 58.1, -201.15, 1.6]
 ])
  details.chimney(x, y, z, h);
 // Cap prominent hips and ridges directly on the survey mesh.
 const pos = roof.attributes.position,
  indices = roof.index!;
 const edges = new Map<string, THREE.Vector3>();
 for (let i = 0; i < indices.count; i += 3) {
  const vertices = [0, 1, 2].map(k => new THREE.Vector3().fromBufferAttribute(pos, indices.getX(i + k)));
  const normal = new THREE.Triangle(...(vertices as [THREE.Vector3, THREE.Vector3, THREE.Vector3])).getNormal(
   new THREE.Vector3()
  );
  for (let j = 0; j < 3; j++) {
   const a = vertices[j],
    b = vertices[(j + 1) % 3];
   if (a.distanceTo(b) < 2 || Math.min(a.y, b.y) < 45) continue;
   const key = [a, b]
    .map(p =>
     p
      .toArray()
      .map(v => v.toFixed(2))
      .join(',')
    )
    .sort()
    .join('/');
   const other = edges.get(key);
   if (other && normal.dot(other) < 0.95) details.beam(a, b, 0.115, 'wood');
   edges.set(key, normal);
  }
 }
 cutWindowOpenings(walls, details.openings);
 return details.build();
}

function prisonDetails(record: LandmarkRecord) {
 const details = new LandmarkDetails(),
  placed: THREE.Vector3[] = [];
 for (const face of record.facades) {
  if (face.maxY < 57 || face.maxU - face.minU < 4) continue;
  const u = (face.minU + face.maxU) / 2;
  for (const bottom of [43, 50])
   if (fitsFacet(face, u, bottom, 0.6, 1.6)) {
    const p = point(face, u, bottom);
    if (placed.some(q => q.distanceTo(p) < 1.8)) continue;
    details.archedWindow(face, u, bottom, 0.38, 1.3, {border: 0.1, mullions: 0});
    placed.push(p);
   }
  const span = face.maxU - face.minU;
  for (let merlon = face.minU + 0.2; merlon < face.maxU - 0.1; merlon += 1.35) {
   if (containsFacet(face, merlon, 57.7)) details.box(face, merlon, 58.35, 0.65, 0.7, 0.55, 'stone');
  }
  if (span < 10) details.box(face, u, 57.9, span, 0.15, 0.25, 'stone');
 }
 return details.build();
}

export function createLandmarks(
 records: LandmarkRecord[],
 source: Record<'walls' | 'roofs', THREE.BufferGeometry>,
 night: {value: number}
) {
 const group = new THREE.Group();
 group.name = 'Neuchatel landmarks';
 const fittings: {detail: THREE.Group; center: THREE.Vector3; reach?: number}[] = [];
 for (const record of records) {
  const model = new THREE.Group();
  model.name = record.key;
  model.userData.sourceId = record.id;
  const parts = {} as Record<'walls' | 'roofs', THREE.BufferGeometry>;
  for (const key of ['walls', 'roofs'] as const) {
   const geometry = new THREE.BufferGeometry();
   geometry.setAttribute('position', source[key].attributes.position);
   geometry.setAttribute('normal', source[key].attributes.normal);
   const range = record.meshes[key],
    indices = new Uint32Array(range.vertexCount);
   for (let i = 0; i < indices.length; i++) indices[i] = range.firstVertex + i;
   geometry.setIndex(new THREE.BufferAttribute(indices, 1));
   geometry.boundingBox = new THREE.Box3(
    new THREE.Vector3(...(record.bounds.slice(0, 3) as [number, number, number])),
    new THREE.Vector3(...(record.bounds.slice(3) as [number, number, number]))
   );
   geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new THREE.Sphere());
   parts[key] = geometry;
   const mesh = new THREE.Mesh(
    geometry,
    landmarkMaterial(record.key as 'collegiale' | 'chateau' | 'prisons', key === 'roofs', night)
   );
   mesh.name = `${record.key}-measured-${key}`;
   if (key === 'walls' && record.key === 'chateau') mesh.userData.contactNormals = wallContact();
   mesh.castShadow = true;
   mesh.receiveShadow = true;
   model.add(mesh);
  }
  const detail =
   record.key === 'collegiale'
    ? churchDetails(record, parts.roofs)
    : record.key === 'chateau'
      ? castleDetails(record, parts.roofs, parts.walls)
      : prisonDetails(record);
  if (record.key === 'collegiale') model.add(blendChurch(parts.roofs, night));
  if (record.key === 'chateau') {
   // The tourelle is beyond the castle wall; its own bounds keep the full
   // castle stone batch out of street views that only see the tourelle.
   const terrace = new LandmarkDetails();
   terrace.terraceEntrance(record.facades[54]);
   const entrance = terrace.build();
   entrance.name = 'Hochberg tourelle and door';
   entrance.visible = false;
   detail.add(entrance);
   fittings.push({detail: entrance, center: new THREE.Vector3(-84, 34, -179), reach: 50});
  }
  detail.name = `${record.key}-architectural-details`;
  model.userData.details = detail.userData.counters;
  // The prison's details take no carving and no evening light. They share
  // the trim's shader, with the light held at zero, instead of their own.
  const plain = record.key === 'prisons';
  {
   detail.traverse(child => {
    if (!(child instanceof THREE.Mesh)) return;
    if (plain || child.name !== 'landmark-glass') {
     const material: THREE.MeshStandardMaterial = child.material;
     const stone = !plain && child.name === 'landmark-stone';
     material.customProgramCacheKey = () =>
      stone ? (record.key === 'chateau' ? 'carved-limestone-hochberg' : 'carved-limestone') : 'landmark-trim';
     material.onBeforeCompile = s => {
      if (stone) {
       s.vertexShader =
        'varying vec3 vCarving;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCarving=position;');
       s.fragmentShader =
        'varying vec3 vCarving;\n' +
        s.fragmentShader.replace(
         '#include <color_fragment>',
         `#include <color_fragment>
        // Continuous across corners, fading before the pores become subpixel.
        vec3 grain=floor(vCarving*55.);
        float fleck=fract(sin(dot(grain,vec3(12.9898,78.233,37.719)))*43758.5453)-.5;
        float wear=sin(4.*vCarving.x+3.*vCarving.z+sin(vCarving.y*12.));
        diffuseColor.rgb*=vec3(1.13,1.07,1.)*(1.+.034*wear+.13*fleck*(1.-smoothstep(.009,.034,length(fwidth(vCarving)))));
      `
        );
      }
      if (stone && record.key === 'chateau') hochbergPaint(s);
      s.uniforms.uEvening = plain ? {value: 0} : night;
      s.fragmentShader =
       'uniform float uEvening;\n' +
       s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(${castleEvening})*uEvening;`
       );
     };
     return;
    }
    const church = record.key === 'collegiale';
    const material: THREE.MeshStandardMaterial = child.material;
    material.customProgramCacheKey = () => (church ? 'church-glazing' : 'castle-glazing');
    material.onBeforeCompile = s => {
     s.uniforms.uEvening = night;
     s.vertexShader =
      'attribute float aRoom;varying float vRoom;varying vec3 vPane;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPane=position;vRoom=aRoom;');
     s.fragmentShader =
      (church ? '' : glazing) +
      'varying float vRoom;varying vec3 vPane;uniform float uEvening;\n' +
      s.fragmentShader.replace(
       '#include <emissivemap_fragment>',
       `#include <emissivemap_fragment>
      ${
       church
        ? `
        float radius=length(vPane-vec3(-192.4,53.3,-162.));
        if(vRoom<0.){
          totalEmissiveRadiance+=diffuseColor.rgb*(.27+4.2*uEvening);
        }else if(radius<2.26){
          float pattern=sin(radius*13.)*cos(vPane.y*9.);
          totalEmissiveRadiance+=mix(vec3(.12,.29,.54),vec3(.88,.295,.067),.5+.5*pattern)*uEvening;
        }else if(vPane.y>43.&&vPane.y<54.)totalEmissiveRadiance+=vec3(.41,.21,.067)*uEvening;
      `
        : `
        float light=step(.58,vRoom);
        totalEmissiveRadiance+=windowSky(vPane,inverseTransformDirection(normal,viewMatrix),uEvening)*(.59+.35*vRoom);
        totalEmissiveRadiance+=vec3(1.,.54,.179)*(.068+light*.71)*uEvening;
      `
      }
    `
      );
    };
   });
  }
  model.add(detail);
  fittings.push({detail, center: parts.walls.boundingSphere!.center});
  group.add(model);
 }
 return {group, fittings};
}
