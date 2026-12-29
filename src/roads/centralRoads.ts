import type {Geography} from '../data/geography';
import type {XY} from '../places/shared/kit';

// Share the axes of the custom paving with its raised edges.
export const hopitalAxis: XY[] = [
 [204.33, -179.95],
 [235, -192],
 [255, -202],
 [276, -214],
 [334.33, -247.51],
 [344.52, -253.6],
 [353.83, -260.44]
];
export const desor: XY[] = [
 [925, -478],
 [973, -372]
];
export const breguet: XY[] = [
 [951, -418],
 [1041, -456]
];
export const puryLane: XY[] = [
 [19, 95],
 [34, 56],
 [39, 41],
 [43, 28],
 [45, 4]
];

// These ways already have full-width, terrain-following asphalt. Register
// them with the other custom streets so neither strip pass draws them again.
export const centreSurfaces = [
 // Premier-Mars roundabout and split approaches (avenue-place.ts).
 1315025728, 625279388, 625279389, 625279391, 1315025726, 1315025725,
 // Église Rouge (rouge-place.ts).
 32538643, 132076362,
 // Place Pury bus platforms, forecourt and access lanes (pury-place.ts).
 266377644, 1314965775, 886346845, 57691602, 741258292, 1469217997, 1126010588
];

// Clip at source nodes before computing offsets, lengths and junction arms.
// Leave the original geography intact for routing and the painted surfaces.
export function centreApproach(road: Geography['roads'][number]) {
 const {id, points} = road;
 switch (id) {
  case 117527569:
   // The straight two-node chord crosses the garden wall. Follow the
   // continuous upper shelf in the 2 m survey back to the mapped steps.
   return {
    ...road,
    width: 2.8,
    points: [points[0], [170, -424.5], [161, -416.6], [156, -414.1], [141, -404.25], [134, -400], points[1]],
    rim: [49.65, 48.63, 48.77, 48.52, 48.65, 48.51, 46.99]
   };
  case 51622182:
   // The Godet sheet ends on a north-south section at x = -353.
   return {...road, points: [[-352.85, 53.49], ...points.slice(1)]};
  case 104030497:
   // The tram-side access ends inside the widened Godet approach.
   return {...road, points: points.slice(0, -1)};
  case 37299405:
   // Keep the service lane above the bank, following swissALTI3D
   // down the ramp. Retain the existing port ground beneath it.
   return {...road, width: 4.1, rim: [4.65, 1.85, 2.06, 2.09, 2.01]};
  case 113470165:
   // Stop where the permanent lower quay takes over the lane.
   return {
    ...road,
    width: 4.1,
    points: [...points.slice(0, 3), [380.13, -81.79], points[3], [396.58, -90.65]],
    rim: [2.01, 2.08, 1.92, 1.78, 1.82, 1.77]
   };
  case 24959531:
   // Stop both Pommier kerbs with the asphalt before computing the
   // junction arms. The last leg crosses the paved stair landing.
   return {...road, points: points.slice(0, -1), rim: road.rim!.slice(0, -1)};
  case 31128857:
   // Stop Oratoire on the Bercles asphalt, before its uphill shoulder
   // climbs the bank. Interpolate the rim 3.4 m along the first leg.
   return {...road, points: [[11.42, -305.42], ...points.slice(1)], rim: [14.74, ...road.rim!.slice(1)]};
  case 31799297:
   // Ease the Rocher fork into the westbound tangent. The straight
   // chord creates a kerb across the merge before the refuge starts.
   return {...road, points: [...points.slice(0, -1), [655, -886.3], [653, -882.55], points.at(-1)!]};
  case 35431604:
   return {...road, points: points.slice(0, 4)}; // Oriette to Godet
  case 32795527:
   return {...road, points: points.slice(2)}; // Balance from Godet
  case 26700102:
   return {...road, points: points.slice(9)}; // end of faubourgs.ts
  case 321474664:
   return {...road, points: points.slice(-2)}; // east of Université
  case 706206933:
   return {...road, points: points.slice(0, 3)}; // west of the sheet
  default:
   return road;
 }
}

// Retain the north arm at Beaux-Arts for the rounded corners. Its actual
// asphalt and kerbs are already drawn up to the junction by avenue-place.ts.
export function onPourtalesSheet(id: number, z: number) {
 return id === 37299398 && z < -238.39;
}

// Pavement setbacks at junctions whose other arms live on a painted sheet.
export function centreSetbacks(id: number, length: number, cuts: number[][][], breaks: Set<number>) {
 function open(from: number, to: number) {
  breaks.add(from);
  breaks.add(to);
  for (const side of cuts) side.push([from, to]);
 }
 if (id === 35431604) open(length - 3, length);
 // East kerb only, at the custom station ramp.
 if (id === 32017342 || id === 32275867) {
  const d = id === 32017342 ? 3.05 : length - 6.3;
  breaks.add(d);
  cuts[0].push(id === 32017342 ? [0, d] : [d, length]);
 }
 if (id === 31128857) open(0, 1.4); // Keep the kerb back from the Bercles carriageway.
 if (id === 32795527) open(0, 7); // turn extends past the Godet service lane
 if (id === 706206933) {
  cuts[0].push([0, length]); // no pavement between carriageways
  open(0, 5);
  open(length - 10, length); // first zebra of the Premier-Mars sheet
 }
}

// The local extract has no travel directions. Avoid drawing an opposing
// lane where the mapped axes form pairs, a loop or a historic forecourt.
export const centreGaps = new Set<number>([
 // Separate carriageway at the Sablons refuge, Avenue de la Gare.
 625276406,
 // Ends of the hand-painted Premier-Mars avenue.
 706206933, 321474664, 471108666,
 // Halles, Promenade-Noire and Pury connections.
 26202609, 886346844, 1158128714, 1314965769, 1314965771, 1314965772, 27654323, 1314965751, 1314965774,
 // The two sides of the Écluse fork.
 35678224, 43873956, 48050657, 48050661, 865754586, 865754587,
 // Roundabout and short divided approaches at the Rocher.
 35567914, 31799297, 151411835, 151411837, 151411838, 151411839, 35567916, 151411827,
 // Louis-Perrier and Max-Petitpierre separated lakefront carriageways.
 1150168676, 1528264911, 1528264912, 46698760, 1312955396, 1312955397, 1312955398, 1312955399, 389763310, 1150168677,
 31799905, 1150175695, 1150175694, 1150175690, 389763309, 37323359, 706206935, 169487319,
 // Avenue Fornachon west of Rue des Chansons: SWISSIMAGE shows no centre line.
 374364465
]);
