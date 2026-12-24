import * as T from 'three';
import type {TerrainGrid} from '../data/geography';

const alignment: [number, number][] = [
 [-341.9, 57.5],
 [-331.9, 54.2],
 [-310.2, 48],
 [-298.2, 45.8],
 [-286.3, 43.7],
 [-270.9, 41.5],
 [-254.9, 39.7],
 [-229.7, 38.2],
 [-209.4, 38.8],
 [-196.8, 40.4],
 [-183.3, 42.9],
 [-170, 46.4],
 [-156, 51.3],
 [-144.9, 55.8],
 [-141.9, 57.2]
];
export const railLine = new T.CatmullRomCurve3(alignment.map(([x, z]) => new T.Vector3(x, 5.22, z)));
railLine.arcLengthDivisions = 420;
// Keep the original curve and its distance parameter intact for the two
// landmark cameras. Chainages below run east from the western end at Port-de-Serrières.
function section(points: [number, number, number][]) {
 const line = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
 // Unequal survey intervals otherwise cause small velocity pulses at nodes.
 line.arcLengthDivisions = (points.length - 1) * 160;
 return line;
}
export const west = section(
 [
  [-1827, 1042.2, 3.83],
  [-1803.9, 1044.2, 3.82],
  [-1752.2, 1049, 3.8],
  [-1734, 1050.4, 3.79],
  [-1719.9, 1050.1, 3.81],
  [-1702.4, 1047.3, 3.86],
  [-1693.1, 1044.8, 3.87],
  [-1661, 1033.7, 3.88],
  [-1642.7, 1026.2, 3.9],
  [-1623, 1015.5, 3.94],
  [-1613.8, 1009.3, 3.96],
  [-1598.7, 998, 3.98],
  [-1560.2, 967.8, 3.96],
  [-1527.9, 942.3, 3.93],
  [-1489.2, 911.8, 3.85],
  [-1472.4, 897.3, 3.8],
  [-1458.2, 884.7, 3.77],
  [-1430.2, 856.6, 3.73],
  [-1402.4, 824.8, 3.67],
  [-1370.3, 785.3, 3.63],
  [-1337.4, 745, 3.57],
  [-1304.3, 705.1, 3.55],
  [-1270.6, 667.2, 3.54],
  [-1255.2, 650.8, 3.47],
  [-1234.9, 630.1, 3.38],
  [-1197.8, 594.5, 3.23],
  [-1160.3, 561, 3.08],
  [-1125.1, 529.8, 3.12],
  [-1094.1, 503.2, 3.15],
  [-1080.4, 492.6, 3.17],
  [-1066.7, 482.9, 3.22],
  [-1049.9, 472.2, 3.27],
  [-1031.7, 461.9, 3.34],
  [-993.5, 442, 3.37],
  [-967, 428.6, 3.44],
  [-950.6, 420.3, 3.41],
  [-908.5, 398.8, 3.3],
  [-866.9, 377.5, 3.26],
  [-843.6, 365.9, 3.16],
  [-824.4, 355.3, 3.1],
  [-808.5, 345.8, 3.16],
  [-793, 335.5, 3.16],
  [-758.7, 310.8, 3.13],
  [-725.2, 286.2, 3.14],
  [-691.8, 262.3, 3.28],
  [-679.7, 254.2, 3.36],
  [-667, 246.6, 3.43],
  [-655.7, 240.1, 3.54],
  [-641.7, 232.8, 3.68],
  [-614.9, 219.7, 4],
  [-591.4, 208.1, 4.22],
  [-577.2, 200.4, 4.29],
  [-563.5, 192, 4.36],
  [-541.6, 177.4, 4.45],
  [-522.2, 164.4, 4.47],
  [-513.7, 158.6, 4.47],
  [-475, 133, 4.46],
  [-439.5, 109.4, 4.25],
  [-422, 98, 4.23],
  [-412, 91.4, 4.24],
  [-390, 78.5, 4.32],
  [-379.1, 72.9, 4.44],
  [-365.1, 66.4, 4.75],
  [-353.1, 61.5, 5.07],
  [-341.9, 57.5, 5.22]
 ].map(([x, z, y]): [number, number, number] => [x, y, z])
);
export const east = section([
 [-141.9, 5.22, 57.2],
 [-84.4, 5.36, 83],
 [-48.2, 5.35, 99.5],
 [-31.2, 5.31, 107.2],
 [-13.5, 5.3, 115.2]
]);
export const bayStart = west.getLength(),
 bayEnd = bayStart + railLine.getLength();
export const pury = bayEnd + east.getLength() - 21;
// Arc table has 160 subdivisions per interval, so surveyed stops are exact knots.
function chainage(x: number) {
 const knot = west.points.findIndex(p => p.x === x);
 if (knot < 0) throw new Error('Missing Littorail knot');
 return west.getLengths()[160 * knot];
}
export const port = chainage(-1803.9),
 champ = chainage(-1255.2),
 evole = chainage(-390);

// Constrain only the 20 m triangles underneath the ballast. A coarse vertex
// can also belong to a bank, so weight its correction by its contribution to
// the rendered height and leave lake vertices and the core seam fixed.
export function gradeLittorail(t: TerrainGrid) {
 const dx = t.width / (t.columns - 1),
  dz = t.depth / (t.rows - 1);
 const end = chainage(-967);
 for (let d = 0; d <= end; d += 1) {
  const p = west.getPointAt(d / west.getLength()),
   a = west.getTangentAt(d / west.getLength());
  for (const side of [-1.6, 0, 1.6]) {
   const u = (p.x - side * a.z - t.minX) / dx,
    v = (p.z + side * a.x - t.minZ) / dz;
   const i = Math.floor(u),
    j = Math.floor(v),
    x = u - i,
    z = v - j,
    k = i + j * t.columns;
   if (p.x - side * a.z >= -990) continue;
   const ids = x + z <= 1 ? [k, k + 1, k + t.columns] : [k + t.columns + 1, k + t.columns, k + 1];
   const weights = x + z <= 1 ? [1 - x - z, x, z] : [x + z - 1, 1 - x, 1 - z];
   const limit = p.y + 429 - 0.39;
   let h = 0,
    norm = 0;
   for (let m = 0; m < 3; m++) {
    const id = ids[m];
    h += weights[m] * (t.waterMask?.[id] ? Math.min(t.heights[id], 428.3) : t.heights[id]);
    if (t.waterMask?.[id] || t.minX + (id % t.columns) * dx >= -990) weights[m] = 0;
    norm += weights[m] ** 2;
   }
   // Only cut intrusions. Fill low spots with the track's retaining faces.
   if (h > limit && norm > 0.1) for (let m = 0; m < 3; m++) t.heights[ids[m]] -= (weights[m] * (h - limit)) / norm;
  }
 }
}
export function routePoint(d: number, out: T.Vector3) {
 if (d < bayStart) return west.getPointAt(d / bayStart, out);
 if (d > bayEnd) return east.getPointAt((d - bayEnd) / east.getLength(), out);
 return railLine.getPointAt((d - bayStart) / railLine.getLength(), out);
}
