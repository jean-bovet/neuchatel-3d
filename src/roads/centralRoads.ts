import {street} from './street.ts';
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
 return street[road.id!]?.f?.(road, road.points) ?? road;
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
