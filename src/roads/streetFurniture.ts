import * as T from 'three';
import type {CameraGround} from '../ground/cameraGround';
import type {Geography} from '../data/geography';
import {lampsOn} from '../rendering/hillLight';
import {Kit, iron, type XY, type PlaceFinishes} from '../places/shared/kit';
import {cylinder} from '../places/shared/batch';
import {playground, playgrounds} from './playgrounds';

// © OpenStreetMap contributors (ODbL), Overpass 2026-12-20. Node centres
// projected to LV95, rounded to 0.1 m. Profiles, headings and heights inferred.
// Keep the custom Jardin anglais and Galets runs separate.
type Site = {
 play?: (typeof playgrounds)[number];
 name: string;
 benches?: [number, number, number][];
 lamps?: XY[];
 posts?: XY[];
 yieldSigns?: [number, number, number][];
};
const sites: Site[] = [
 ...playgrounds.map(play => ({name: play.name, play})),
 {
  name: 'Quai Eugène-Borel',
  benches: [
   [-381.5, 122.1, 86],
   [-379.7, 110.9, 76],
   [-375.5, 99.2, 69]
  ],
  lamps: [
   [-380.6, 138.6],
   [-379.6, 116.6],
   [-372.1, 94.3]
  ]
 },
 {
  name: 'Eastern promenade',
  benches: [
   [992.6, -241.7, 23],
   [1017.4, -252.4, 23],
   [1037.2, -260.9, 23],
   [1058.9, -269.8, 23],
   [1106.2, -290.7, 22]
  ],
  lamps: [
   [1002.6, -247.4],
   [1026.2, -257.3],
   [1049.2, -266.7],
   [1072.4, -276.6],
   [1095.4, -286.6],
   [1118, -296.3]
  ]
 },
 {
  name: 'Prébarreau',
  posts: [
   [-366.2, -175.8],
   [-365.4, -177.1],
   [-364.6, -178.5],
   [-364, -180.2],
   [-363.8, -181.7],
   [-363.7, -183.5]
  ]
 },
 {
  name: 'Port approach',
  posts: [
   [442, -123.2],
   [443.4, -122.4],
   [444.2, -121.2],
   [445.1, -119.8],
   [446, -118.7],
   [446.6, -117.4],
   [447.5, -116.3]
  ]
 },
 // Give-way nodes 14141334495 and 14141334496 mark lane positions.
 // Move to the right verge in the tagged direction of travel.
 {
  name: 'Côte and Rosière',
  yieldSigns: [
   [-755.4, -275.3, 114],
   [-754, -261.9, 10]
  ]
 }
];

export function streetFurniture(g: Geography, ground: CameraGround, roads: T.Object3D) {
 const finishes: PlaceFinishes = new Map();
 const batches = sites.map(site => {
  const k = new Kit(g);
  if (site.play) playground(k, ground, site.play);
  for (const [x, z, yaw] of site.benches ?? []) k.bench(x, ground.height(x, z), z, (yaw * Math.PI) / 180);
  for (const [x, z] of site.lamps ?? []) k.lamp(x, ground.height(x, z), z);
  for (const [x, z] of site.posts ?? []) {
   const y = ground.height(x, z);
   k.post([x, y + 0.35, z], 0.087, 0.087, 1.1, iron, 8);
   k.post([x, y + 0.79, z], 0.09, 0.09, 0.085, 0xeee9dc, 8);
   k.post([x, y + 0.92, z], 0.094, 0.062, 0.07, iron, 8);
  }
  for (const [x, z, yaw] of site.yieldSigns ?? []) {
   k.at([x, ground.height(x, z), z], (yaw * Math.PI) / 180, () => {
    k.post([0, 1.16, 0], 0.047, 0.047, 2.8, 0x818985, 7);
    const face = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2);
    k.add(cylinder(3), [0, 2.49, 0.07], 0xbd211b, 'solid', [0.53, 0.05, 0.53], face);
    k.add(cylinder(3), [0, 2.49, 0.1], 0xfff9ea, 'solid', [0.36, 0.018, 0.36], face);
   });
  }
  (g.furniture ??= []).push(...k.seats, ...k.lamps, ...(site.posts ?? []));
  const group = k.build('Street furniture · ' + site.name, lampsOn, finishes);
  const bounds = new T.Box3().setFromObject(group);
  roads.add(group);
  return {group, bounds};
 });
 return (eye: T.Vector3) => {
  for (const {group, bounds} of batches) group.visible = bounds.distanceToPoint(eye) < 185;
 };
}
