import {cityData, cityJson} from '../data/cityData';
import * as THREE from 'three';
import {createCityMaterial, wallContact} from './buildingMaterials';
import {facadeLayout, central} from './facadeLayout';
import {chimneyStacks} from './chimneys';
import type {CameraGround} from '../ground/cameraGround';
import {RoofMap} from '../ground/roofMap';
import {stripOrder, trimTerrain} from '../ground/terrainRange';
import type {Geography} from '../data/geography';
import {createLandmarks} from './landmarks';
import {loadCollegialeBlend} from './collegialeBlend';
import {dressHouses, type District} from '../ground/district';
import type {BuildingManifest, LandmarkRecord, MeshRange} from './buildingTypes';
import {buildingNight} from '../rendering/evening';

// The long narrow survey shells at the parvis, western rampart and Château
// stair are masonry structures. Keep the survey triangles in the city batch.
const ramparts = new Set([
 'ID_477FA45B-523D-4649-A58A-E745318B7620',
 'ID_FE97E6CD-2672-4A45-832E-CC998172FD1A',
 'ID_92D1257E-3EE9-4239-ADA8-111DAD784CF9'
]);

// Surveyed parapet levels of the Évole terraces, each with its drop to the floor.
const evoleTerraces: Record<string, number[]> = {
 A7E2E4: [34, 1],
 C609B7: [28.6, 1],
 '1AD7C9': [28.5, 1],
 '2DCE24': [28.8, 1],
 DD62AC: [42.2, 1, 39.6, 1.15],
 DFB3DB: [36.8, 1],
 '11A6F6': [42.1, 1],
 D1D33A: []
};
function seedFor(id: string) {
 let seed = 2166136261;
 for (const char of id) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619);
 return (seed >>> 0) / 4294967295;
}

/** Shared measured buffers, with index ranges giving every landmark one owner. */
function cityIndices(p: THREE.BufferAttribute, excluded: MeshRange[], ground: CameraGround, upright: boolean) {
 const index: number[] = [];
 let cursor = 0;
 for (const range of excluded.sort((a, b) => a.firstVertex - b.firstVertex)) {
  while (cursor < range.firstVertex) index.push(cursor++);
  cursor = range.firstVertex + range.vertexCount;
 }
 while (cursor < p.count) index.push(cursor++);
 // Outside the centre, leave out triangles buried a metre or more. Look at
 // the corners first, then every two metres: a street cut can bare the middle
 // of a long wall. An upright triangle is highest along its sides, so skip
 // its inside. The survey runs foundations 3 m down.
 const v = p.array;
 const visible = (i: number, steps: number) => {
  for (let a = 0; a <= steps; a++)
   for (let b = 0; b <= steps - a; b += (upright && a && steps - a) || 1) {
    const s = a / steps,
     t = b / steps,
     r = 1 - s - t;
    const x = v[i] * r + v[i + 3] * s + v[i + 6] * t,
     z = v[i + 2] * r + v[i + 5] * s + v[i + 8] * t;
    if (central(x, z) || v[i + 1] * r + v[i + 4] * s + v[i + 7] * t > ground.height(x, z) - 1) return true;
   }
  return false;
 };
 const side = (a: number, b: number) => Math.hypot(v[a] - v[b], v[a + 2] - v[b + 2]);
 let keep = true;
 return index.filter((i, n) => {
  if (n % 3) return keep;
  i *= 3;
  return (keep =
   visible(i, 1) ||
   visible(i, Math.max(2, Math.ceil(Math.max(side(i, i + 3), side(i + 3, i + 6), side(i, i + 6)) / 2))));
 });
}

export async function buildingData() {
 const [data, buffer, landmarkData]: [BuildingManifest, ArrayBuffer, {landmarks: LandmarkRecord[]}] = await Promise.all(
  [
   cityJson<BuildingManifest>('/data/buildings-manifest.json'),
   cityData('/data/buildings.bin').then(r => {
    if (!r.ok) throw Error('Measured building geometry missing');
    return r.arrayBuffer();
   }),
   cityJson<{landmarks: LandmarkRecord[]}>('/data/landmarks.json').then(async data => {
    await loadCollegialeBlend();
    return data;
   })
  ]
 );
 return {data, buffer, landmarkData};
}

export function loadBuildings(
 district: District,
 geography: Geography,
 {data, buffer, landmarkData}: Awaited<ReturnType<typeof buildingData>>,
 ground: CameraGround
) {
 const start = performance.now();
 const group = new THREE.Group();
 // What the camera may not enter. A roof with no walls is a canopy or a
 // platform shelter: the camera passes under it.
 const roofs = new RoofMap();
 const {offset, count} = data.meshes.roofs.positions,
  array = new Float32Array(buffer, offset, count);
 for (const {meshes} of data.buildings)
  if (meshes.walls.vertexCount) roofs.add(array, meshes.roofs.firstVertex, meshes.roofs.vertexCount);
 roofs.trim();
 ground.roofs = roofs;
 performance.measure('city-roof-map', {start});
 const geometry = {} as Record<'walls' | 'roofs', THREE.BufferGeometry>;
 for (const [key, roof] of [
  ['walls', false],
  ['roofs', true]
 ] as const) {
  const {positions, colors} = data.meshes[key],
   g = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(new Float32Array(buffer, positions.offset, positions.count), 3);
  g.setAttribute('position', position);
  g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(buffer, colors.offset, colors.count), 3, true));
  // Only the wall material computes local elevation from the building base.
  const base = roof ? null : new Float32Array(position.count),
   seed = new Float32Array(position.count);
  for (const building of data.buildings) {
   const range = building.meshes[key],
    end = range.firstVertex + range.vertexCount;
   base?.fill(building.bounds[1], range.firstVertex, end);
   seed.fill(ramparts.has(building.id) ? -1 : seedFor(building.id), range.firstVertex, end);
   // Rue Jehanne-de-Hochberg 19. Carry the pale west render around the ordinary returns.
   if (building.id.startsWith('ID_8EA86092')) {
    // Keep the grey roof but omit the generic stack.
    if (roof) seed.fill(-2, range.firstVertex, end);
    else {
     const color = new THREE.Color(0xe8e5dd);
     for (let i = range.firstVertex; i < end; i++) g.getAttribute('color').setXYZ(i, color.r, color.g, color.b);
    }
   }
   // Chemin de la Boine 27. Estimated slate mansard above the garden.
   if (roof && building.id.startsWith('ID_F6C128E9')) {
    const paint = g.getAttribute('color');
    for (let i = range.firstVertex; i < end; i++) paint.setXYZ(i, 0.078, 0.074, 0.073);
   }
   // Rue des Sablons 30 and 32 share a brown tiled roof.
   if (roof && /^ID_(62549294|2848463E)/.test(building.id))
    for (let i = range.firstVertex; i < end; i++) g.getAttribute('color').setXYZ(i, 0.17, 0.099, 0.072);
   // Escalier du Château 2. Only the stepped street wall lies in this strip.
   if (!roof && building.id.startsWith('ID_5957E98D')) {
    const street = (i: number) => Math.abs(position.getZ(i) + 153.32 - 0.668 * (position.getX(i) + 75.86)) < 0.32;
    for (let i = range.firstVertex; i < end; i += 3)
     if (street(i) && street(i + 1) && street(i + 2)) seed.fill(-3, i, i + 3);
   }
   // Rue du Régional 1. Clear the procedural openings beneath the three fronts and darken the mansard.
   if (building.id.startsWith('ID_2DBC9924')) {
    seed.fill(roof ? -7 : -3, range.firstVertex, end);
    // The survey classifies the steep, nearly vertical mansard faces as walls.
    if (!roof)
     for (let i = range.firstVertex; i < end; i += 3)
      if (Math.min(position.getY(i), position.getY(i + 1), position.getY(i + 2)) > 24) seed.fill(-8, i, i + 3);
   }
   // Au Cristal. Plain render behind the rounded frontage, ordinary windows on the returns.
   if (roof && building.id.startsWith('ID_3B501364')) {
    seed.fill(-2, range.firstVertex, end);
    for (let i = range.firstVertex; i < end; i++) g.getAttribute('color').setXYZ(i, 0.42, 0.41, 0.38);
   }
   if (!roof && building.id.startsWith('ID_3B501364')) {
    const front = (i: number) => (position.getX(i) - 229.98) * 0.773 - (position.getZ(i) + 98.52) * 0.635 < 1.2;
    for (let i = range.firstVertex; i < end; i += 3)
     if (front(i) && front(i + 1) && front(i + 2)) seed.fill(-3, i, i + 3);
   }
   // Rue des Terreaux 2. Plain stone behind the shops and passage only.
   if (!roof && building.id.startsWith('ID_2CFCB142')) {
    const street = (i: number) => position.getX(i) < 178.1 && position.getZ(i) > -211;
    for (let i = range.firstVertex; i < end; i += 3)
     if (street(i) && street(i + 1) && street(i + 2)) seed.fill(-3, i, i + 3);
   }
   // Faubourg du Lac 7. Zinc on the front roof only, up to the back
   // of the shallow pitch. Leave the Hôpital wing and its finishes alone.
   if (roof && building.id.startsWith('ID_249E0F8E')) {
    const zinc = new THREE.Color(0xa5aaac);
    for (let i = range.firstVertex; i < end; i += 3) {
     if (Math.max(position.getZ(i), position.getZ(i + 1), position.getZ(i + 2)) < -186) continue;
     seed.fill(-2, i, i + 3);
     for (let j = i; j < i + 3; j++) g.getAttribute('color').setXYZ(j, zinc.r, zinc.g, zinc.b);
    }
   }
   // Faubourg de l’Hôpital 6. Continue the dark mansard finish above the street dormers.
   if (roof && building.id.startsWith('ID_F70CF01C')) seed.fill(-7, range.firstVertex, end);
   // Rue du Seyon 22. Estimated slate finish. The two dressed walls cover
   // the house pattern locally, leaving the unseen elevations alone.
   if (roof && building.id.startsWith('ID_2EE1EFB1')) seed.fill(-7, range.firstVertex, end);
   // Rue des Sablons 35 to 39. sablons35-place.ts dresses every wall.
   if (!roof && building.id.startsWith('ID_728B0A9C')) seed.fill(-3, range.firstVertex, end);
   // The long churchyard wall beside the Collégiale approach has exposed rubble.
   if (!roof && building.id === 'ID_477FA45B-523D-4649-A58A-E745318B7620') seed.fill(-1.25, range.firstVertex, end);
   if (building.id === 'ID_92D1257E-3EE9-4239-ADA8-111DAD784CF9') {
    seed.fill(-1.375, range.firstVertex, end);
    // The flat survey cap at the west return cuts across the fitted crenels.
    // Seat its high edge beneath the imported coping, on both the top and faces.
    for (let i = range.firstVertex; i < end; i++)
     if (position.getY(i) > 40 && position.getX(i) < -120) position.setY(i, 39.58);
   }
   // Évole workshops and tram hall share one surveyed envelope.
   if (building.id.startsWith('ID_9519AC9B')) seed.fill(roof ? -7 : -3, range.firstVertex, end);
   if (/^ID_(C7349254|16E933C6|F44E2F2E)/.test(building.id)) seed.fill(roof ? -6 : -3, range.firstVertex, end);
   // Place Pury 4 has its own dressed elevations and a slate mansard.
   if (building.id === 'ID_111CACD1-FA5F-4C21-B6D0-63BE1BE5E9FC') seed.fill(roof ? -7 : -3, range.firstVertex, end);
   if (building.id.startsWith('ID_174B61')) seed.fill(-4, range.firstVertex, end);
   // Glasshouses, campus and ice halls have no clay roof tiles.
   if (roof && /^ID_(A737FE|9AA414|BE4451|6EA468)/.test(building.id)) {
    seed.fill(-2, range.firstVertex, end);
    const color = new THREE.Color(building.id.startsWith('ID_A737FE') ? 0x68928e : 0x758288);
    for (let i = range.firstVertex; i < end; i++) g.getAttribute('color').setXYZ(i, color.r, color.g, color.b);
   }
   // Parking du Seyon: concrete decks, a gravel band and a walk, a planted
   // terrace, and two floors with a stair drum at each end.
   if (building.id.startsWith('ID_906B8C')) {
    seed.fill(-2, range.firstVertex, end);
    const paint = g.getAttribute('color'),
     tone = new THREE.Color();
    for (let i = range.firstVertex; i < end; i += 3) {
     const x = (position.getX(i) + position.getX(i + 1) + position.getX(i + 2)) / 3 + 68.26,
      z = (position.getZ(i) + position.getZ(i + 1) + position.getZ(i + 2)) / 3 + 360.95,
      y = [position.getY(i), position.getY(i + 1), position.getY(i + 2)];
     const a = 0.9666 * x + 0.2561 * z,
      top = Math.max(...y);
     tone.set(
      roof
       ? top > 37
        ? 0xb9b8b2
        : top > 36
          ? 0xa5674a
          : top > 30.4
            ? 0x6f8a45
            : Math.hypot(0.9666 * z - 0.2561 * x, a - Math.min(29.71, Math.max(0, a))) > 12.4
              ? 0x4f5354
              : 0x8b9095
       : Math.min(...y) > 30.4 && Math.abs(a - 14.85) < 12.4
         ? 0xcdc7b9
         : 0x9d978b
     );
     for (let j = i; j < i + 3; j++) paint.setXYZ(j, tone.r, tone.g, tone.b);
    }
   }
   // Maison du Prussien. Keep the surveyed hips and the low terrace.
   if (building.id.startsWith('ID_207AB8AA')) {
    seed.fill(-2, range.firstVertex, end);
    const paint = g.getAttribute('color'),
     tone = new THREE.Color(roof ? 0x765348 : 0xeadfc5);
    for (let i = range.firstVertex; i < end; i++) paint.setXYZ(i, tone.r, tone.g, tone.b);
   }
   // La Case à Chocs, the former Müller brewery: a white hall on the quay,
   // the anthracite theatre wing, the pink block on Évole and a rendered
   // house, under gravel, slate and tile. See docs/places/case-a-chocs.md.
   if (building.id.startsWith('ID_700EBF')) {
    seed.fill(-2, range.firstVertex, end);
    const paint = g.getAttribute('color'),
     tone = new THREE.Color();
    for (let i = range.firstVertex; i < end; i += 3) {
     const x = (position.getX(i) + position.getX(i + 1) + position.getX(i + 2)) / 3,
      z = (position.getZ(i) + position.getZ(i + 1) + position.getZ(i + 2)) / 3,
      y = [position.getY(i), position.getY(i + 1), position.getY(i + 2)];
     const top = Math.max(...y),
      low = Math.min(...y),
      flat = top - low < 0.05;
     // Metres east along the quay front and in from it; along and across
     // the pink block; and west of the theatre's party wall.
     const a = 0.834 * (x + 509.09) - 0.551 * (z - 135.35),
      c = -0.551 * (x + 509.09) - 0.834 * (z - 135.35),
      p = 0.707 * (x + 536.3 + z - 108.8),
      q = 0.707 * (z - 108.8 - x - 536.3),
      theatre = 0.763 * (x + 508.34) - 0.647 * (z - 134.85) < 0.6;
     const block = Math.abs(p) < 13.8 && q > -10.9 && q < 11.8,
      house = q < -10.6 && p < 0;
     tone.set(
      roof
       ? top > 20.5 || (flat && top > 17)
        ? 0x4c5560
        : top > 15
          ? flat
           ? 0x636667
           : 0x8b5e4a
          : top > 10.5 && !flat
            ? 0x5a5f66
            : top < 8
              ? 0x9a968c
              : top > 11.5
                ? 0x6c6f72
                : 0x5f6263
       : block && top > 10.5
         ? 0xdc8f80
         : house && top > 10.5
           ? 0xd8cdb4
           : top > 12.5 && c < 14 && a > -3.5
             ? 0xe4e2da
             : theatre
               ? top < 8
                ? 0xb9b4a6
                : low > 7.5 && top < 11.2
                  ? 0x703630
                  : 0x4b4e52
               : c < 1 && a > 0
                 ? 0xe4e2da
                 : 0xd3cbb8
     );
     for (let j = i; j < i + 3; j++) paint.setXYZ(j, tone.r, tone.g, tone.b);
    }
   }
   // The Évole chimney is a white shaft with no windows, also where a phone
   // draws it without its detail. See docs/places/evole-chimney.md.
   if (building.id.startsWith('ID_D1686C5A')) {
    seed.fill(-2, range.firstVertex, end);
    const white = new THREE.Color(0xe6e4dc);
    for (let i = range.firstVertex; i < end; i++) g.getAttribute('color').setXYZ(i, white.r, white.g, white.b);
   }
   if (roof && building.id.startsWith('ID_BF5F17')) seed.fill(-4, range.firstVertex, end);
   if (building.id.startsWith('ID_0932BD')) seed.fill(roof ? -7 : -9, range.firstVertex, end);
   // Rue de l'Évole 36 to 50: plain exposed-aggregate concrete under the
   // terraces of evole-place.ts. The survey gives the top of each parapet;
   // the terrace floor behind it is an estimated metre lower.
   const terraces = evoleTerraces[building.id.slice(3, 9)];
   if (terraces) {
    seed.fill(roof ? -6 : -2, range.firstVertex, end);
    const tone = new THREE.Color(0xa99d84);
    for (let i = range.firstVertex; i < end; i++) {
     if (!roof) g.getAttribute('color').setXYZ(i, tone.r, tone.g, tone.b);
     for (let j = 0; j < terraces.length; j += 2)
      if (Math.abs(position.getY(i) - terraces[j]) < 0.08) position.setY(i, terraces[j] - terraces[j + 1]);
    }
   }
   if (roof && /^ID_(A7E2E4|C609B7|1AD7C9|2DCE24|DD62AC|DFB3DB|11A6F6|D1D33A)/.test(building.id))
    seed.fill(-6, range.firstVertex, end);
   // Continue the café's zinc finish over the attached low survey pitches.
   if (roof && building.id === 'ID_1E977585-5B16-4725-BCD0-63404166CAC8' && range.vertexCount === 435)
    for (const [offset, count] of [
     [309, 36],
     [357, 27],
     [402, 12]
    ])
     seed.fill(-10, range.firstVertex + offset, range.firstVertex + offset + count);
   // The Beaux-Arts garden row has pale standing-seam and weathered metal roofs.
   if (roof && /^ID_(B93245|FF08AF|A62CF0|705325|251992|CF7F93|AC0EC8)/.test(building.id)) {
    const color = new THREE.Color(/^ID_(B93245|251992|CF7F93|AC0EC8)/.test(building.id) ? 0x78827b : 0xb3ada4);
    for (let i = range.firstVertex; i < end; i++) g.getAttribute('color').setXYZ(i, color.r, color.g, color.b);
   }
   if (building.id.startsWith('ID_A6268B')) {
    seed.fill(-3.25, range.firstVertex, end);
    // The survey extrudes the roof opening right down to ground level.
    // Recess only the inside wall faces to clear the covered grandstands.
    if (!roof)
     for (let i = range.firstVertex; i < end; i += 3) {
      let inside = true;
      for (let j = i; j < i + 3; j++) {
       const x = position.getX(j) - 1188.1,
        z = position.getZ(j) + 520.4;
       if (Math.abs(0.9165 * x - 0.4 * z) > 61 || Math.abs(0.4 * x + 0.9165 * z) > 42) inside = false;
      }
      if (!inside) continue;
      for (let j = i; j < i + 3; j++) {
       const x = position.getX(j) - 1188.1,
        z = position.getZ(j) + 520.4;
       const u = (0.9165 * x - 0.4 * z) * 1.2,
        v = (0.4 * x + 0.9165 * z) * 1.31;
       position.setXYZ(j, 1188.1 + 0.9165 * u + 0.4 * v, position.getY(j), -520.4 - 0.4 * u + 0.9165 * v);
      }
     }
   }
   // Freestanding stadium pylon, without residential windows.
   if (building.id.startsWith('ID_8ADE60')) seed.fill(-8, range.firstVertex, end);
   if (building.id.startsWith('ID_A0920B')) seed.fill(-7, range.firstVertex, end);
   if (building.id.startsWith('ID_A1974A')) {
    if (roof) seed.fill(-7, range.firstVertex, end);
    else
     for (let i = range.firstVertex; i < end; i += 3)
      if (Math.min(position.getY(i), position.getY(i + 1), position.getY(i + 2)) > 24) seed.fill(-8, i, i + 3);
   }
   if (roof && /^(ID_454341|ID_2DC1AA|ID_D11301|ID_CC85CE)/.test(building.id)) seed.fill(-6, range.firstVertex, end);
   if (building.id.startsWith('ID_A66844')) seed.fill(-5, range.firstVertex, end);
   if (roof && building.id.startsWith('ID_C05A1D')) {
    for (let i = range.firstVertex; i < end; i += 3)
     if (Math.max(position.getY(i), position.getY(i + 1), position.getY(i + 2)) < 9) seed.fill(-5, i, i + 3);
   }
   if (!roof && building.id.startsWith('ID_6AF6CE')) {
    for (let i = range.firstVertex; i < end; i += 3) {
     if (Math.max(position.getY(i), position.getY(i + 1), position.getY(i + 2)) > 22.9) seed.fill(-2.25, i, i + 3);
    }
   }
   // The survey joins the mast tip to the tower corners. The separate
   // octagonal lantern and mast in poste.ts retain its measured summit.
   if (roof && building.id.startsWith('ID_6AF6CE')) {
    for (let i = range.firstVertex; i < end; i++) if (position.getY(i) > 40) position.setY(i, 35.75);
   }
   if (!roof && building.id.startsWith('ID_1FE475')) seed.fill(-3, range.firstVertex, end);
   // Rue du Château 12. Replace just the two illustrative dormers on the
   // street and stair slopes. The other wings share this survey ID.
   if (roof && building.id.startsWith('ID_1E977585')) {
    const house = district.houses.find(h => h.id === building.id);
    if (house) house.dormers = house.dormers.filter(([x, , , , nz]) => x < -106 || nz < 0);
   }
   // Faubourg de l'Hôpital 21 keeps the entire surveyed shell under its stonework and slate.
   if (building.id.startsWith('ID_77CCEFBB')) seed.fill(roof ? -7 : -3, range.firstVertex, end);
   // Rue du Môle 5, Rue Pury 8 and Rue du Musée 9. Keep the surveyed
   // roofs and replace the painted house windows with the quay façades.
   if (!roof && /^ID_(40669F2A|C2E4C5AA|EC61BDA4)-/.test(building.id)) seed.fill(-3, range.firstVertex, end);
   // Grand-Rue 2. Suppress painted windows only on the two street walls
   // and their bevel. The party walls continue north or east of this box.
   if (!roof && building.id.startsWith('ID_59E896D4')) {
    const street = (i: number) => position.getX(i) < 54.7 && position.getZ(i) > -174;
    for (let i = range.firstVertex; i < end; i += 3)
     if (street(i) && street(i + 1) && street(i + 2)) seed.fill(-3, i, i + 3);
   }
   // Rue du Château 7 and 9. Only the two street faces lie on this line
   // through their shared corner (including the slight bend at the west end).
   if (!roof && /^ID_(559C58E6|BE4FEB47)/.test(building.id)) {
    for (let i = range.firstVertex; i < end; i += 3) {
     let j = i;
     for (; j < i + 3; j++) if (Math.abs(position.getZ(j) + 124.983 + 0.6 * (position.getX(j) + 46.572)) > 0.09) break;
     if (j === i + 3) seed.fill(-3, i, j);
    }
   }
   // Rue du Musée 1: the survey of 2023 still has the hipped roof. A glazed
   // floor stands there now, drawn in bellevue-place.ts on a flat terrace.
   if (building.id.startsWith('ID_80CD4140')) {
    seed.fill(roof ? -7 : -3, range.firstVertex, end);
    if (roof) for (let i = range.firstVertex; i < end; i++) position.setY(i, 26.7);
   }
   if (/^ID_(A091AA|A27E0C)/.test(building.id)) seed.fill(roof ? -6 : -3, range.firstVertex, end);
   if (roof && /^ID_(C05A1D|2990DE)/.test(building.id)) seed.fill(-7, range.firstVertex, end);
   if (building.id.startsWith('ID_204BD7')) {
    // Preserve the windows on the adjoining house in the same survey mesh.
    for (let i = range.firstVertex; i < end; i += 3) {
     let x = 0,
      z = 0;
     for (let j = i; j < i + 3; j++) {
      x += (position.getX(j) + 33.027) / 3;
      z += (position.getZ(j) + 140.651) / 3;
     }
     if (Math.max(Math.abs(0.7325 * x - 0.6809 * z), Math.abs(0.6809 * x + 0.7325 * z)) < 3.41)
      seed.fill(roof ? -7 : -3, i, i + 3);
    }
   }
   if (roof && building.id.startsWith('ID_2C5CB9')) {
    for (let i = range.firstVertex; i < end; i++) g.getAttribute('color').setXYZ(i, 0.155, 0.066, 0.044);
   }
   if (!roof && building.id.startsWith('ID_2C5CB9')) {
    for (let i = range.firstVertex; i < end; i += 3)
     if (position.getZ(i) > -69.5 && position.getX(i) > -10.5) seed.fill(-3, i, i + 3);
   }
  }
  // Only suppress the painted windows on triangles with matching 3D details.
  if (!roof)
   for (const house of district.houses)
    for (const chart of house.charts) {
     for (const first of chart.triangles) seed.fill(-2, first, first + 3);
    }
  if (base) g.setAttribute('aBuildingBase', new THREE.BufferAttribute(base, 1));
  g.setAttribute('aBuildingSeed', new THREE.BufferAttribute(seed, 1));
  if (!roof) {
   const layoutStart = performance.now();
   const layout = facadeLayout(geography, ground, data.buildings, position, seed);
   performance.measure('city-facades', {start: layoutStart});
   g.setAttribute('uv', new THREE.BufferAttribute(layout.uv, 2));
   g.setAttribute('facadeExtent', new THREE.BufferAttribute(layout.bounds, 2));
  }
  g.computeVertexNormals();
  geometry[key] = g;
  const city = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(g.attributes)) city.setAttribute(name, attribute);
  const excluded = landmarkData.landmarks.map(landmark => landmark.meshes[key]);
  const cafeFaces: MeshRange[] = [];
  const survey = data.buildings.find(building => building.id === 'ID_1E977585-5B16-4725-BCD0-63404166CAC8');
  // The café takes ownership of these faces in the bundled survey mesh. Keep
  // them visible until the replacement has loaded.
  if (roof && survey?.meshes.roofs.vertexCount === 435) {
   const first = survey.meshes.roofs.firstVertex;
   cafeFaces.push(
    {firstVertex: first + 273, vertexCount: 72},
    {firstVertex: first + 366, vertexCount: 18},
    {firstVertex: first + 396, vertexCount: 6}
   );
  }
  if (!roof && survey?.meshes.walls.vertexCount === 753)
   cafeFaces.push({firstVertex: survey.meshes.walls.firstVertex + 18, vertexCount: 3});
  city.setIndex(cityIndices(position, [...excluded, ...cafeFaces], ground, !roof));
  const mesh = new THREE.Mesh(city, createCityMaterial(roof, buildingNight));
  mesh.name = `city-${key}`;
  if (!roof) {
   mesh.userData.contactNormals = wallContact();
   // Survey walls have independent triangles in ascending vertex order.
   // As for streets, preserve overlap order and skip off-screen strips.
   stripOrder(city);
   trimTerrain(mesh);
  }
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  if (cafeFaces.length) {
   const fallback = new THREE.BufferGeometry();
   for (const [name, attribute] of Object.entries(g.attributes)) fallback.setAttribute(name, attribute);
   fallback.setIndex(
    cafeFaces.flatMap(({firstVertex, vertexCount}) => Array.from({length: vertexCount}, (_, i) => firstVertex + i))
   );
   const annex = new THREE.Mesh(fallback, mesh.material);
   annex.name = 'Survey café shell';
   annex.castShadow = annex.receiveShadow = true;
   group.add(annex);
  }
 }
 const landmarks = performance.now();
 performance.measure('city-shells', {start, end: landmarks});
 const monuments = createLandmarks(landmarkData.landmarks, geometry, buildingNight);
 group.add(monuments.group);
 const houses = performance.now();
 performance.measure('city-landmarks', {start: landmarks, end: houses});
 const joinery = dressHouses(district, buildingNight);
 group.add(joinery.group);
 const chimneys = performance.now();
 performance.measure('city-joinery', {start: houses, end: chimneys});
 const stacks = chimneyStacks(
  data.buildings,
  geometry.roofs,
  new Set([...district.houses, ...landmarkData.landmarks].map(item => item.id))
 );
 stacks.computeBoundingBox();
 group.add(stacks);
 performance.measure('city-chimneys', {start: chimneys});
 group.userData.landmarks = landmarkData.landmarks;
 group.userData.count = data.buildings.length;
 function updateTrim(camera: THREE.PerspectiveCamera, maximum: boolean) {
  // Half the view height in metres at each batch. Use the main camera
  // throughout reflection and shadow passes, with a 10% return band.
  const scale = 1 / camera.projectionMatrix.elements[5];
  joinery.updateTrim(camera, maximum, scale);
  stacks.visible =
   maximum || stacks.boundingBox!.distanceToPoint(camera.position) * scale < (stacks.visible ? 390 : 351);
  for (const {detail, center, reach = 300} of monuments.fittings) {
   const distance = center.distanceTo(camera.position);
   detail.visible = distance < 850 && (maximum || distance * scale < reach * (detail.visible ? 1 : 0.9));
  }
 }
 return {group, updateTrim};
}
