import {arms, coast, type Point} from '../waterfront/trace.ts';

// SWISSIMAGE HIST 1946 © swisstopo, registered to today's map. See docs/time-shore.md.
const angle = (32.4 * Math.PI) / 180,
 c = Math.cos(angle),
 s = Math.sin(angle);
export const port = ([u, v]: Point): Point => [120 + c * u + s * v, -15 - s * u + c * v];
export const earlyArms = arms.map(path => path.map(port));
export const alreadyDry = 1700;

// Inferred fronts, not surveyed contours. See docs/history-1776-shore.md.
// The planted strip near DuPeyrou precedes the extensions to port and Crêt.
const walk = [
 [297, 20, 20, 20, 20, 20],
 [350, 2, 12, 12, 20, 25],
 [405, 12, 14, 14, 22, 30],
 [410, 12, 14, 14, 22, 30],
 [455, 9, 12, 12, 19, 27],
 [470, 0, 10, 10, 18, 25],
 [535, -12, -12, -5, 5, 11],
 [630, -28, -28, -28, -16, -10],
 [730, 6, 6, 6, 6, 22],
 [805, 45, 45, 45, 45, 45]
];
const extensions = [1776, 1787, 1802, 1820, 1830];

// David Colin's plan of 1776, from the reduced copy of 1922 printed by
// J. Bujard (fig. 1). Scene x,z read from the reproduction and registered on
// nine surveyed building corners. See docs/history-1776-shore.md.
// West to east: the shore below the Promenade-Noire, the walled outlet of
// the Seyon, the Place-d'Armes, the peninsula of La Salle, both banks of
// the Bassin and the strand towards the faubourg.
export const sheetWest = -216.17;
const sheetEast = 149;
const colinShore: Point[] = [
 [sheetWest, -36],
 [-176, -32],
 [-144, -21],
 [-119, -8],
 [-95, 6],
 [-70, 21],
 [-47, 34],
 [-32, 40],
 [-8, 64],
 [13, 81],
 [29, 92],
 [47, 109],
 [47, 72],
 [48, 62],
 [56, 58],
 [65, 62],
 [71, 164],
 [126, 145],
 [128, 146],
 [148, 111],
 [158, 100],
 [167, 86],
 [174, 84],
 [190, 82],
 [209, 85],
 [232, 88],
 [240, 62],
 [252, 52],
 [259, 42],
 [276, 24],
 [261, 15],
 [260, 2],
 [257, -12],
 [246, -11],
 [234, -2],
 [222, 11],
 [215, 21],
 [215, 32],
 [210, 46],
 [198, 60],
 [184, 74],
 [176, 74],
 [174, 67],
 [173, 55],
 [177, 38],
 [182, 24],
 [196, 4],
 [211, -12],
 [230, -37],
 [239, -52],
 [243, -77],
 [256.5, -78]
];
// Timber jetties at La Salle and the mole beyond the west wall of the outlet.
export const colinJetties: Point[][] = [
 [
  [158, 100],
  [177, 103]
 ],
 [
  [226, 69],
  [237, 94]
 ],
 [
  [253, 18],
  [276, 23],
  [284, 29]
 ],
 [
  [255, -15],
  [281, -20]
 ]
];
export const seyonMole: Point[] = [
 [47, 109],
 [51, 150],
 [54, 183]
];
// Metres into Colin's water, negative on his land.
const sheet = field([...colinShore, [256.5, -720], [sheetWest, -720], colinShore[0]], 140);
const lagoon = field([...colinShore.slice(32, 49), colinShore[32]], 1);
// Later dates are estimates. Keep the fills already dated by the model
// and bring Colin's other water up to the 1830 bank with the port works.
function colin(x: number, z: number, u: number, v: number) {
 const d = sheet(x, z);
 if (d <= 0) return alreadyDry;
 // The Bassin, abandoned from 1825 and closed in 1827, from its head.
 if (lagoon(x, z) < 0) return 1826 + 0.9 * Math.min(1, Math.max(0, u / 114));
 if (u > 8 && u < 78 && v <= 185) return 1826 + Math.max(0, v - 49) / 140;
 if (x >= 195) {
  const late = firstDry(u, v);
  return late > alreadyDry ? late : 1825 + 5 * Math.min(1, d / 60);
 }
 // The western bay, the former mouth and the Ostervald quay.
 const t = Math.min(1, d / 135);
 if (x < 50) return 1864 + 3 * t;
 if (x < 81) return 1848 + 5 * t;
 return 1838 + 2 * t;
}

// Estimated cross-shore limits v at stations u along the quay. See docs/time-shore.md.
// The northern basin cuts into this front until the correction and subsequent fill.
const years = [1850, 1854, 1859, 1876, 1877, 1879, 1882, 1886, 1889, 1890, 1909, 1923];
const fronts = [
 [50, 185, 185, 185, 185, 185, 185, 185, 185, 185, 185, 185, 185],
 [125, 175, 175, 175, 175, 175, 190, 190, 190, 190, 190, 190, 190],
 [149, 175, 175, 178, 178, 178, 182, 182, 182, 212, 270, 270, 270],
 [297, 180, 180, 180, 180, 180, 180, 180, 180, 212, 270, 270, 270],
 [320, 180, 180, 180, 180, 180, 180, 183, 183, 212, 270, 270, 270],
 [330, 120, 120, 140, 140, 145, 165, 183, 183, 212, 270, 270, 270],
 [405, 115, 115, 115, 115, 120, 145, 180, 180, 180, 180, 180, 180],
 [410, 30, 30, 30, 30, 45, 115, 180, 180, 180, 180, 180, 180],
 [470, 25, 25, 25, 25, 40, 110, 180, 180, 180, 180, 180, 180],
 [630, -10, -10, -10, -10, 10, 99, 180, 180, 180, 180, 180, 180],
 [805, 45, 45, 45, 45, 62, 120, 195, 195, 195, 195, 195, 195],
 [880, 75, 75, 75, 75, 78, 110, 205, 205, 205, 205, 205, 205]
];

// Ostervald, Siegfried 309 and SWISSIMAGE HIST. The two close pairs of
// stations at the gasworks preserve the re-entrant on the 1901 sheet.
const eastYears = [1850, 1877, 1879, 1882, 1901, 1909, 1923];
const eastFronts = [
 [880, 75, 78, 110, 205, 205, 205, 205],
 [895, 81, 85, 110, 189, 201, 201, 215],
 [905, 85, 88, 110, 130, 172, 172, 215],
 [925, 69, 72, 99, 106, 145, 145, 220],
 [956, 42, 42, 83, 90, 114, 114, 222],
 [1012, 30, 35, 79, 86, 111, 111, 231],
 [1108, 72, 73, 95, 100, 109, 109, 248],
 [1180, 51, 51, 81, 91, 118, 118, 260],
 [1200, 46, 46, 80, 88, 127, 127, 265],
 [1220, 41, 41, 79, 85, 111, 111, 269],
 [1270, 59, 59, 84, 89, 118, 118, 278],
 [1328, 80, 80, 93, 99, 138, 138, 295],
 [1344, 86, 86, 96, 100, 139, 139, 310],
 [1345, 86, 86, 96, 100, 110, 110, 310],
 [1368, 94, 94, 99, 102, 112, 112, 318],
 [1369, 94, 94, 99, 102, 138, 138, 318],
 [1420, 126, 126, 130, 133, 161, 161, 335],
 [1486, 164, 164, 170, 170, 215, 215, 340],
 [1540, 270, 270, 270, 270, 270, 270, 340]
];
function crossing(u: number, v: number, fronts: number[][], years: number[]) {
 let j = 1;
 while (u > fronts[j][0]) j++;
 const a = fronts[j - 1],
  b = fronts[j],
  t = (u - a[0]) / (b[0] - a[0]);
 let last = 0;
 for (let i = 0; i < years.length; i++) {
  const front = a[i + 1] + t * (b[i + 1] - a[i + 1]);
  if (v <= front) return i ? years[i - 1] + ((v - last) / (front - last)) * (years[i] - years[i - 1]) : alreadyDry;
  last = front;
 }
 return 1923;
}
function firstDry(u: number, v: number) {
 if (u <= 50 || u >= 1540 || v < -28) return alreadyDry;
 if (u > 880) return crossing(u, v, eastFronts, eastYears);
 // Before the 1844–47 casing, leave a projecting west mole and
 // the recess behind it. The east bathing mole predates 1830.
 if (u > 95 && u < 142) {
  const inset = Math.min(1, (u - 95) / 30, (142 - u) / 9);
  const edge = 175 + Math.max(0, 125 - u) / 7.5;
  const rim = edge - inset * 54;
  if (v > rim && v <= edge) return 1844 + (3 * (v - rim)) / (edge - rim);
 }
 // The later transverse spur encloses water on its inland side on both maps.
 // The 1826 town plan has no spur yet: bounded by that plan and Ostervald,
 // the year inside the interval is an estimate. See docs/history-plans-1826-1872.md.
 if (u >= 405 && u <= 481 && v >= 89 - 0.14 * (u - 405) && v <= 124 - 0.21 * (u - 405)) return 1838 + (u - 405) / 200;
 const date = crossing(u, v, fronts, years);
 // Ground of the Collège de la Promenade (1868): water behind the spur on the
 // 1861 plan, a built platform on the cadastral plan of 1869–72.
 if (date > 1866 && u > 405 && u <= 460 && v < 89 - 0.14 * (u - 405))
  return 1864 + 2 * Math.min(1, Math.max(0, (v - 25) / 60));
 if (date !== alreadyDry || u < 297 || u >= 805) return date;
 if (u <= 410 && v > 20) {
  // The bathing mole of 1824–25 is a thin pier about 60 m long on the 1826
  // plan. The broad projection around it is on Ostervald (1838–45): its
  // growth between the two is an estimate.
  if (u <= 309 && v <= 61) return 1824 + Math.min(0.6, (v - 20) / 70);
  return 1832 + 6 * Math.min(1, (v - 20) / 160);
 }
 return crossing(u, v, walk, extensions);
}
export function station(x: number, z: number): Point {
 return [c * (x - 120) - s * (z + 15), s * (x - 120) + c * (z + 15)];
}
// Local northern basin, November 1877 to July 1878. The lake-wide
// correction and the later relocation of the port have separate spans.
const drying = 1877 + 10 / 12;
const dry = 1878 + 6 / 12;
export function basinFront(year: number) {
 return (
  20 + 38 * Math.min(1, Math.max(0, (year - drying) / (dry - drying))) + 10.75 * Math.min(4, Math.max(0, year - 1886))
 );
}
export function exposed(x: number, z: number) {
 if (x < sheetWest || x > 1540 || z < -700 || z > 210) return alreadyDry;
 const [u, v] = station(x, z);
 if (u < sheetEast) return colin(x, z, u, v);
 if (x < 195 || z > 155) return alreadyDry;
 if (u < 297 && v > 20 && v <= 101)
  return v <= 58 ? drying + ((v - 20) * (dry - drying)) / 38 : 1886 + ((v - 58) * 4) / 43;
 return firstDry(u, v);
}
const promenade: Point[] = [
 [704, -183],
 [810, -252],
 [883, -298],
 [900, -293],
 [925, -293],
 [951, -300],
 [966, -314],
 [976, -335],
 [979, -355],
 [1006, -365],
 [1009, -361],
 [1020, -365],
 [1019, -370],
 [1098, -402],
 [1101, -395],
 [1116, -400],
 [1113, -409],
 [1203, -448],
 [1276, -477],
 // Navigation yard, outer pier and the basin behind the shed.
 [1319, -510],
 [1358, -514],
 [1449, -507],
 [1484, -503],
 [1484, -506],
 [1450, -512],
 [1430, -519],
 [1429, -551],
 [1439, -554],
 [1426, -576],
 [1392, -577],
 [1386, -581],
 [1367, -577],
 [1332, -576],
 [1315, -588],
 [1302, -630],
 [1307, -643],
 [1326, -651],
 [1341, -642],
 [1358, -648],
 [1377, -611],
 [1428, -601],
 [1474, -635],
 // Cove east of the brickworks, estimated to several metres on the 1946 aerial.
 [1510, -645],
 [1518, -636],
 [1536, -656],
 [1620, -670],
 [1688, -670]
];

// Only inspect segments crossing this horizontal band. Positive on land.
// Clip the distance beyond the widest fill, never the parity test.
export function field(ring: number[][], limit: number) {
 const rows = new Map<number, number[]>();
 for (let i = 1; i < ring.length; i++) {
  const a = ring[i - 1],
   b = ring[i],
   dx = b[0] - a[0],
   dz = b[1] - a[1];
  if (!dx && !dz) continue;
  const lo = Math.floor((Math.min(a[1], b[1]) - limit) / 20);
  const hi = Math.floor((Math.max(a[1], b[1]) + limit) / 20);
  for (let j = lo; j <= hi; j++) {
   const row = rows.get(j) ?? [];
   row.push(i);
   rows.set(j, row);
  }
 }
 return (x: number, z: number) => {
  let inside = false,
   best = limit * limit;
  const row = rows.get(Math.floor(z / 20));
  if (!row) return limit;
  for (const i of row) {
   const a = ring[i - 1],
    b = ring[i],
    u = x - a[0],
    v = z - a[1],
    dx = b[0] - a[0],
    dz = b[1] - a[1];
   if (a[1] > z !== b[1] > z && u < (v * dx) / dz) inside = !inside;
   if ((u > limit && x - b[0] > limit) || (u < -limit && x - b[0] < -limit)) continue;
   const t = Math.min(1, Math.max(0, (u * dx + v * dz) / (dx * dx + dz * dz)));
   best = Math.min(best, (u - t * dx) ** 2 + (v - t * dz) ** 2);
  }
  return (inside ? -1 : 1) * Math.sqrt(best);
 };
}

export function coastline(water: number[][][]) {
 const lake = water.reduce((a, b) => (a.length > b.length ? a : b));
 const west = lake.findIndex(([x, z]) => x === 196.72 && z === 142.03),
  east = lake.findIndex(([x, z]) => x === 1698.61 && z === -664.04);
 const recent = field(lake, 32);
 const historical = field([...lake.slice(0, west + 1), ...coast.map(port), ...promenade, ...lake.slice(east)], 210);
 function old(x: number, z: number) {
  let d = historical(x, z);
  if (d < 3 && x >= 210 && x <= 680 && z >= -205 && z <= 155) {
   for (const path of earlyArms)
    for (let i = 1; i < path.length; i++) {
     const [a, b] = path[i - 1],
      dx = path[i][0] - a,
      dz = path[i][1] - b;
     const t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
     d = Math.max(d, 2.5 - Math.hypot(x - a - t * dx, z - b - t * dz));
    }
  }
  return d;
 }
 const changing = (x: number, z: number) => x >= 196 && x <= 1700 && z < 155 && z > -700;
 function formed(x: number, z: number) {
  const d = recent(x, z);
  if (!changing(x, z)) return d < 0 ? 2100 : x < 196 ? exposed(x, z) : alreadyDry;
  const before = old(x, z);
  if (before >= 0) return exposed(x, z);
  if (d <= 0) return 2100;
  return fillStart(x, z) - before / speed(x, z);
 }
 return {lake, west, east, recent, old, changing, formed};
}

// Estimated metres per year from the furthest fill in the ten-year interval.
// Keep the small-boat basin navigable through the earlier Jeunes-Rives works.
// East of the yard use the ordinary 1960–70 estimate, not the basin closure.
export const fillStart = (x: number, z: number) => (x >= 1290 && x < 1486 && z < -560 ? 1969 : 1960);
export const speed = (x: number, z: number) =>
 fillStart(x, z) === 1969 ? 46 : 16.6 + Math.min(2.5, Math.max(0, x - 1350) / 75);
