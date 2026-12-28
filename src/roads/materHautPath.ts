import type {Geography} from '../data/geography';

type Road = Geography['roads'][number];

// © OpenStreetMap contributors, path 758367597 (tunnel=yes, layer=-1), 2.95 m
// under the funicular to Chaumont. SWISSIMAGE and the 2025 swissSURFACE3D
// points show open ground beneath a viaduct: nothing is dug, so the piece lies
// on the surface. The viewer draws the line on a straight approximate axis
// some 78 m farther east, so no deck stands here (docs/sources.md).
export const materHautPath = (id?: number) => id === 758367597;

// The asphalt of 45068026 stops here and the gravel continues. Tuck the gravel
// 0.3 m under it: a shared end node would hold the trail back by half a road.
export const materHautApproach = (r: Road) =>
 r.id === 45068026 ? {...r, points: [...r.points.slice(0, -1), [2365.57, -2276.22]]} : r;
