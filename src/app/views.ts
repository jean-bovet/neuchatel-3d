import {places} from '../places';
import {phone} from './phone';

export type View = {position: number[]; target: number[]; fov?: number};
// Where the viewer opens: from over the lake to the south-east, the quay in front and the Château above the old town roofs.
// A phone held upright opens low over the lake in front of the Mont-Blanc garden, the Banque cantonale and the Château.
export const phoneOpening: Required<View> = {position: [27, 50, 278], target: [-37, 5, 86], fov: 40};
export const opening: Required<View> = phone
 ? phoneOpening
 : {position: [300, 188, 442], target: [-15, 5, -75], fov: 40};
// tests/unit/whats-new.test.mjs reads the names of the built-in views from here.
export const views: Record<string, View> = {
 lake: {position: [80, 20, 400], target: [-150, 44, -170], fov: 40},
 // Look west from above the port, across the old town towards Castle Hill.
 roofs: {position: [353, 130, 76], target: [-32, 20, -112], fov: 34},
 port: {position: [492, 33, 76], target: [386, 5, -51], fov: 43},
 panorama: {position: [-800, 1150, -1700], target: [200, 0, 700]}
};
views.station = {position: [684.24, 140, -504.43], target: [554.24, 45, -694.43]};
views.alps = {position: [-40, 175, -580], target: [2100, 235, 800], fov: 34};
views.chaumont = {position: [2800, 980, -4600], target: [200, 30, 1400]};
export const monumentViews = {
 terrace: {position: [-198, 63, -105], target: [-164, 51, -161], fov: 51},
 garden: {position: [-110, 49, -147], target: [-116, 41, -168], fov: 54},
 houses: {position: [-161, 44.5, -135.2], target: [-148, 39, -132], fov: 55},
 dusk: {position: [-209, 74, -79], target: [-155, 49, -173], fov: 41},
 night: {position: [-220, 52, -133], target: [-190, 50, -163], fov: 54},
 parviseglise: {position: [-231, 61, -140], target: [-191, 48, -160], fov: 49},
 ascent: {position: [-139, 41, -142.6], target: [-161, 37, -133.3], fov: 52},
 escalier: {position: [-112, 36.1, -156.45], target: [-124, 36.8, -156.3], fov: 53},
 landing: {position: [-189, 37.4, -117], target: [-199, 38.6, -137], fov: 50},
 bend: {position: [-128, 45, -148], target: [-129, 39, -161], fov: 57},
 cour: {position: [-114, 50, -201], target: [-126, 44, -210], fov: 56},
 hochberg: {position: [-74, 52, -143], target: [-99, 40.2, -175], fov: 48},
 collegiale: {position: [-151, 70, -101], target: [-169, 61, -175], fov: 46},
 portal: {position: [-214, 50, -141], target: [-192, 51, -162], fov: 48},
 chateau: {position: [-65, 69, -126], target: [-122, 48, -198], fov: 39},
 courtyard: {position: [-122, 46, -197], target: [-129, 51.4, -216], fov: 58}
};
// The hour that suits a view.
export const districtHours: Record<string, number> = {terrace: 17, garden: 13, houses: 16, dusk: 21.6, night: 22.4};
export function fillLandmarkMenu(monumentMenu: HTMLSelectElement) {
 monumentMenu.add(new Option('Collégiale · West portal', 'portal'), 2);
 monumentMenu.add(new Option('Château · Courtyard', 'courtyard'), 4);
 monumentMenu.add(new Option('Guillaume Farel', 'farel'), 3);
 monumentMenu.add(new Option('Château · Armoiries', 'hochberg'), 5);
 for (const [id, title] of [
  ['parviseglise', 'Parvis de la Collégiale'],
  ['ascent', 'Rue de la Collégiale'],
  ['escalier', 'Escalier du Château'],
  ['cour', 'Château · Paving'],
  ['landing', 'Collégiale · Steps'],
  ['bend', 'Château · Approach']
 ]) {
  monumentMenu.add(new Option(title, id));
 }
 for (const [id, title] of Object.entries({
  terrace: 'Church terrace',
  garden: 'Château gardens',
  houses: 'Old town façades',
  dusk: 'Hill at dusk',
  night: 'Parvis at night'
 })) {
  monumentMenu.add(new Option(title, id));
 }
 for (const {id, name, eye, target, fov, hour} of places) {
  views[id] = {position: eye, target, fov};
  districtHours[id] = hour;
  monumentMenu.add(new Option(name, id));
 }
 monumentMenu.add(new Option('Panorama', 'panorama'));
 monumentMenu.add(new Option('Alpine panorama', 'alps'));
 monumentMenu.add(new Option('Above Chaumont', 'chaumont'));
}
