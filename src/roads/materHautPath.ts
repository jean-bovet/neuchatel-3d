import type {Passage} from './passages';
import type {Geography} from '../data/geography';

type Road = Geography['roads'][number];

// © OpenStreetMap contributors, path 758367597 (tunnel=yes, layer=-1), 2.95 m
// under the funicular to Chaumont. SWISSIMAGE and the 2025 swissSURFACE3D
// points show open ground beneath a viaduct: nothing is dug, so the piece lies
// on the surface, under the first viaduct of funicular.ts (docs/sources.md).
export const materHautPath = (id?: number) => id === 758367597;

// The asphalt of 45068026 stops here and the gravel continues. Tuck the gravel
// 0.3 m under it: a shared end node would hold the trail back by half a road.
export const materHautApproach = (r: Road) =>
 r.id === 45068026 ? {...r, points: [...r.points.slice(0, -1), [2365.57, -2276.22]]} : r;

// Farther up, the path crosses the cutting on a footbridge (funicular.ts). Its
// last piece on either side lies on the bank below the deck, and is not drawn.
export const materHautGap = (r: Road, i: number) =>
 (r.id === 751101565 && i === r.points.length - 1) || (r.id === 1187017139 && i < 3);

export const passage: Passage = {
 approach: [1, materHautApproach],
 gap: [2, materHautGap],
 details: {exposed: materHautPath}
};
