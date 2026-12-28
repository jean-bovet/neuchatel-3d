import type {CameraGround} from './cameraGround';
import {inside, outerHeight, sampleGrid, sampleHeight, type Geography, type TerrainGrid} from '../data/geography';
import {cutting, eastCut, openPassage, roadCuts, type RoadCut} from '../roads/rail';
import {gradeCuts, graded, hasGrade, unit} from './streetGrades';
import {falaisesGround, falaisesPatch} from '../roads/falaisesPassage';
import {saarsBank} from '../roads/saarsPass';
import {favargeWall} from '../roads/favargeWall';
import {cadolles} from '../roads/cadolles';
import {acaciasRamp} from '../roads/acaciasRamp';
import {evoleSteps} from '../roads/evoleSteps';
import {berthoudesWall} from '../roads/berthoudesWall';
import {vauseyonHollow} from './vauseyonHollow';

// Squares where a graded cut is narrower than the 2.9 m grid can show, at
// a third of it instead: the underpass of Passage des Deurres. Every point of
// the squares around them is then one of theirs, so the shared edge is closed.
// Each belongs to a passage, and is left out with it where the map holds no
// floor for it.
// The trench under the Nid-du-Crô roundabout also shapes its two ends, and
// the squares at the top of Chemin de la Favarge the wall beside it and the
// mouth of its service road. Those are drawn one by one, like an insert.
type Shape = (x: number, z: number, h: number, level: (x: number, z: number) => number) => number;
const narrow: (typeof falaisesPatch & {way: number; shape?: Shape; open?: boolean; shared?: RoadCut['shared']})[] = [
 // Rue du Stand: the service lane runs above the street. The 2.9 m grid
 // spreads the bank onto the lane. Keep the surveyed centre level across
 // the lane and let the bank start beyond its 1.7 m half-width.
 {
  way: 1589182577,
  minX: -2730,
  minZ: -150,
  width: 40,
  depth: 40,
  columns: 43,
  rows: 43,
  open: false,
  shape(x, z, h, level) {
   const centre = -133.77 + ((x + 2729.46) * 1.09) / 25.09;
   const weight = Math.min(1, (x + 2730) / 4, (-2704.37 - x) / 3, 3.5 - Math.abs(z - centre));
   return weight > 0 ? h + weight * (level(x, centre) - h) : h;
  }
 },
 saarsBank,
 favargeWall,
 // Narrow banks separate Chemin Gabriel from its service lane and
 // the uphill loop from the forest track. Keep both edges supported.
 {way: 1587665878, minX: -2770, minZ: -10, width: 60, depth: 20, columns: 64, rows: 22, open: false},
 {way: 334752473, minX: -2630, minZ: -50, width: 40, depth: 20, columns: 43, rows: 22, open: false},
 // The yard below it (35474168) starts at the edge of the model, where a grade
 // cannot reach. Carry the surveyed rise and cross slope on from its first
 // stop: metres along the yard, east, and across it, south. The square to the
 // north holds the street above and stays as it is.
 {
  way: 35474168,
  minX: -2990,
  minZ: 50,
  width: 20,
  depth: 20,
  columns: 57,
  rows: 22,
  open: false,
  shape(x, z, h) {
   const along = 0.952 * (x + 2983.39) + 0.307 * (z - 53.48),
    across = 0.952 * (z - 53.48) - 0.307 * (x + 2983.39);
   return h + unit(-along) * unit((6.4 - Math.abs(across)) / 3.4) * (148.7 - along * (0.1 - 0.01 * across) - h);
  }
 },
 // The path below Route de Neuchâtel follows a surveyed bench, 1 to 3 m from
 // the edge of the road. The 2.9 m grid tilts the path with the bank between
 // them. Keep the road's level to the edge of its asphalt, then let the bank
 // fall to the bench.
 {
  way: 967342300,
  minX: -1890,
  minZ: -1670,
  width: 40,
  depth: 60,
  columns: 43,
  rows: 43,
  open: false,
  shape(x, z, h, level) {
   const road = 0.263 * (z + 1611.2) - 1854.6,
    path = 0.4883 * (z + 1666.96) - 1881.83,
    crest = road - 4.1,
    toe = Math.min(path + 1.45, crest - 0.8);
   if (x >= road || x <= toe) return h;
   const top = level(road + 2, z),
    bank = top + unit((crest - x) / (crest - toe)) * (level(toe, z) - top);
   return h + Math.min(1, road - x, (z + 1670) / 4) * (bank - h);
  }
 },
 cadolles,
 acaciasRamp,
 evoleSteps,
 ...berthoudesWall,
 vauseyonHollow,
 // East of the second garage by Rue des Berthoudes a terrace stands level at
 // 59.7 m up to a wall 1 m from the footway below. The 2.9 m grid slopes from
 // the garage to the footway instead. Metres down from the street and west.
 {
  way: 1590066079,
  minX: 2730,
  minZ: -2030,
  width: 40,
  depth: 20,
  columns: 43,
  rows: 22,
  open: false,
  shape(x, z, h) {
   const down = 0.524 * (x - 2725.55) + 0.852 * (z + 2038.35),
    west = 0.524 * (z + 2038.35) - 0.852 * (x - 2725.55);
   return h + Math.max(0, 59.7 - h) * unit((27 - down) / 0.9) * unit(-7.3 - west) * unit((z + 2030) / 3);
  }
 },
 {way: 58442143, minX: -2270, minZ: 510, width: 40, depth: 40, columns: 43, rows: 43},
 {way: 1150911147, ...falaisesPatch, shape: falaisesGround}
];
const passages = (g: Geography) => narrow.filter(t => openPassage(g, t.way));

// Areas with a finer ground of their own.
export const fineAreas = (g: Geography) => [
 g.coreTerrain,
 ...(g.districts ?? []),
 cutting,
 eastCut,
 ...roadCuts,
 ...passages(g)
];

// Refined ground outside the detailed areas: along graded streets, then
// the inserts in rail.ts.
export function groundCuts(g: Geography): RoadCut[] {
 const fine = fineAreas(g);
 // Squares beside the centre meet its own ground at the shared edge.
 return [
  ...gradeCuts(
   (x, z) => (inside(g.coreTerrain!, x, z, -1) ? sampleHeight : outerHeight)(g, x, z, true),
   (x, z) => fine.some(t => t && inside(t, x, z))
  ),
  // Their edge follows the squares around them, as outerHeight does.
  ...passages(g).map(t => ({
   ...t,
   open: t.open ?? true,
   grade: (x: number, z: number) => {
    if (!inside(t, x, z) && !t.shared?.(x, z)) return outerHeight(g, x, z, true);
    const level = (x: number, z: number) => graded(x, z, sampleGrid(g.terrain, x, z, true));
    return t.shape ? t.shape(x, z, level(x, z), level) : level(x, z);
   }
  })),
  // East of the station yard, the Rue de Gibraltar insert shapes its road
  // over the street grades that enter it. The Favarge insert takes the
  // grade of the service road that loops through its south side, 15 m clear
  // of the fitted approaches. The other inserts were fitted without them.
  ...roadCuts.map(c =>
   c.minX === 1070
    ? {
       ...c,
       // Chemin de Belleroche keeps its surveyed level where the insert would shape it,
       // as do the garden path and the stairs above it, clear of the lane on the ledge.
       // The yard behind Rue des Fahys (73909155) lies level at the foot of the bank below
       // Chemin des Liserons, whose own grade stays out.
       grade: (x: number, z: number, h: number) =>
        (x > 1120 && z > -945) ||
        (x >= 1130 && x <= 1165 && x + z >= 170) ||
        (x < 1096 && z < -1046 && x + 1.72 * z > -760)
         ? graded(x, z, c.grade(x, z, h))
         : c.grade(x, z, x < 1185 ? h : graded(x, z, h))
      }
    : c.minX === 2310
      ? {
         ...c,
         grade: (x: number, z: number, h: number) => (z < -1728 ? graded(x, z, c.grade(x, z, h)) : c.grade(x, z, h))
        }
      : c
  )
 ];
}

// The railway inserts carry on the grades of the streets that enter them.
export function gradedGround(g: Geography, ground: Pick<CameraGround, 'height'>) {
 return {height: (x: number, z: number) => (hasGrade(x, z) ? sampleHeight(g, x, z, true) : ground.height(x, z))};
}

// The edge of an insert and the refined squares beside it have their points at
// different places, so slits of up to a metre open between them on a slope.
// Upright pieces close them: four points each, outer edge first. The order
// around the insert turns each piece towards the lower side. An edge shared with
// another insert has the same points on both sides.
export function rimGaps(t: TerrainGrid, ground: Pick<CameraGround, 'height'>, shared?: RoadCut['shared']) {
 const {minX, minZ, width, depth, columns} = t,
  gaps: number[] = [],
  step = width / (columns - 1);
 for (const [x, z, dx, dz, size] of [
  [minX, minZ + depth, 1, 0, width],
  [minX + width, minZ + depth, 0, -1, depth],
  [minX + width, minZ, -1, 0, width],
  [minX, minZ, 0, 1, depth]
 ]) {
  let last: number[] = [],
   open = false;
  const stops = [
   ...Array.from({length: size / step + 1}, (_, i) => i * step),
   ...Array.from({length: size * 0.35}, (_, i) => i / 0.35)
  ].sort((a, b) => a - b);
  for (const d of stops) {
   const u = x + d * dx,
    v = z + d * dz,
    inner = sampleGrid(t, u, v),
    outer = shared?.(u, v) ? inner : ground.height(u, v),
    wide = Math.abs(inner - outer) > 0.003;
   const pair = [u, outer, v, u, inner, v];
   if (open || (last.length && wide)) gaps.push(...last, ...pair);
   last = pair;
   open = wide;
  }
 }
 return gaps;
}
