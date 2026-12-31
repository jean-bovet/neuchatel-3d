import {cityJson} from './cityData';
import {graded, hasWall, indexGrades} from '../ground/streetGrades';
import {besideTrack, trackFacet, trackSquare} from '../ground/chansonsTrack';
import {seyonGrades} from '../roads/seyon';
import {tunnelsBench} from '../ground/tunnelsBench';
import {annexBed, channelBed, channelInset} from '../places/serrieresGrade';
export const ORIGIN = [2561200, 1204500, 429] as const;
export interface Geography {
 furniture?: number[][];
 prepareFurniture?: () => Promise<void>;
 hill?: TerrainGrid;
}
export interface Geography {
 districts?: (TerrainGrid & {name: string})[];
}
export interface Geography {
 streetApproaches?: Set<number>;
}
export const districtNames = ['roulant', 'serrieres', 'vauseyon', 'bellevaux'];
type Area = Pick<TerrainGrid, 'minX' | 'minZ' | 'width' | 'depth'>;
export const toEdge = (t: Area, x: number, z: number) =>
 Math.min(x - t.minX, t.minX + t.width - x, z - t.minZ, t.minZ + t.depth - z);
export function inside(t: Area, x: number, z: number, margin = 0) {
 return toEdge(t, x, z) > margin;
}
export async function loadDistricts(
 g: Geography,
 read = (name: string) => cityJson<TerrainGrid>('/data/' + name + '.json')
) {
 channelBed(g.terrain);
 // Châble: swissTLM3D 2026-02 underpass 03B93911 gives about 469.04 LN02
 // at the path start. Allow for paving and preserve the 10 m sample onward.
 const lower = g.roads.find(r => r.id === 49771173)?.grade?.[0];
 if (lower?.[0] === 0 && lower.length >= 3) {
  lower[2] += lower[1] - 399;
  lower[1] = 399;
 }
 indexGrades(seyonGrades(g.roads));
 g.districts = await Promise.all(
  districtNames.map(async name => {
   const tile = await read(name);
   if (name === 'serrieres') channelInset(tile);
   tile.heights.forEach((h, i) => {
    const x = tile.minX + (i % tile.columns) * 2,
     z = tile.minZ + Math.floor(i / tile.columns) * 2;
    const weight = Math.min(1, toEdge(tile, x, z) / 20);
    if (weight < 1) h = h * weight + (429 + sampleGrid(g.terrain, x, z, true)) * (1 - weight);
    tile.heights[i] = 429 + (weight ? graded(x, z, h - 429) : outerHeight(g, x, z, true));
   });
   // After the blend into the outer grid, which is what dug the forecourt.
   if (name === 'serrieres') annexBed(tile);
   if (name === 'vauseyon') tunnelsBench(tile, g.roads);
   return {...tile, name};
  })
 );
}
export interface TerrainGrid {
 minX: number;
 minZ: number;
 width: number;
 depth: number;
 columns: number;
 rows: number;
 heights: number[];
 waterMask?: boolean[];
}
export interface Geography {
 origin: number[];
 terrain: TerrainGrid;
 coreTerrain?: TerrainGrid;
 water: number[][][];
 roads: {
  id?: number;
  points: number[][];
  pavingEnd?: number[];
  rim?: number[];
  grade?: number[][];
  shelf?: number | (number | null)[];
  flights?: number[][]; // Stairs with their own levels (citySteps.ts).
  // One width for the whole way, or runs: start, end and width in metres.
  // Measured on lanes between houses, estimated on old town walking streets.
  width?: number | number[][];
  kind: string;
  bridge?: string;
  tunnel?: string;
 }[];
 parks?: number[][][];
 surfaceAreaIds?: Set<number>;
}
export function sampleGrid(t: TerrainGrid, x: number, z: number, rendered = false): number {
 const u = Math.max(0, Math.min(t.columns - 1.001, ((x - t.minX) / t.width) * (t.columns - 1))),
  v = Math.max(0, Math.min(t.rows - 1.001, ((z - t.minZ) / t.depth) * (t.rows - 1))),
  i = Math.floor(u),
  j = Math.floor(v),
  a = u - i,
  b = v - j;
 const h = (ix: number, iz: number) => {
  const index = iz * t.columns + ix;
  return rendered && t.waterMask?.[index] ? Math.min(t.heights[index], 428.3) : t.heights[index];
 };
 return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b - ORIGIN[2];
}
// Avenue des Alpes crosses the west boundary where the core has zero
// weight. Use one swissALTI3D profile on both sides of the shared edge.
// The 7.45% climb follows OSM 170086738. Fade outside its two footways.
function alpes(x: number, z: number, h: number) {
 if (x < -1006 || x > -974 || z < -325 || z > -270) return h;
 const u = x + 990,
  v = z + 295.7;
 const across = Math.abs(0.581 * u + 0.814 * v);
 const weight = Math.max(0, Math.min(1, (10 - across) / 3, (16 - Math.abs(u)) / 8));
 return h + weight * (103.56 + 0.0745 * (0.814 * u - 0.581 * v) - h);
}

// Graded ground outside the detailed areas. Along the lines of the 20 m grid
// it is straight between the points of the refined squares (seven steps), so
// that a finer neighbour meets them without a crack. Between two squares
// with a wall there are 56 steps.
export function outerHeight(g: Geography, x: number, z: number, rendered: boolean): number {
 const across = (x - 10) % 20;
 const at = (d: number) => {
  const u = across ? x + d : x,
   v = across ? z : z + d;
  const h = trackSquare(u, v)
   ? trackFacet(u, v, (x, z) => sampleGrid(g.terrain, x, z, rendered))
   : sampleGrid(g.terrain, u, v, rendered);
  return besideTrack(u, v) ? h : alpes(u, v, graded(u, v, h));
 };
 if (across && (z - 10) % 20) return at(0);
 const u = across ? 0 : 1,
  step = hasWall(x - u, z + u - 1) && hasWall(x + u, z + 1 - u) ? 2.8 : 0.35,
  f = ((x + z) * step + 1e4) % 1;
 return at(-f / step) * (1 - f) + at((1 - f) / step) * f;
}
export function sampleHeight(g: Geography, x: number, z: number, rendered = false): number {
 const local = g.hill;
 if (rendered && local && toEdge(local, x, z) >= 0) return sampleGrid(local, x, z);
 const c = g.coreTerrain;
 if (c && toEdge(c, x, z) >= 0) {
  const blend = Math.min(1, toEdge(c, x, z) / 20);
  return alpes(x, z, sampleGrid(g.terrain, x, z, rendered) * (1 - blend) + sampleGrid(c, x, z, rendered) * blend);
 }
 if (g.districts) for (const tile of g.districts) if (inside(tile, x, z)) return sampleGrid(tile, x, z);
 return outerHeight(g, x, z, rendered);
}
