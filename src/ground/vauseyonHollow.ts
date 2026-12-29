import {unit} from './streetGrades.ts';

// The Seyon runs in a hollow beside the viaduct at Vauseyon, 4 to 8 m below the slope
// that the 20 m grid lays across it. A ledge follows the foot of the rock from the
// footbridge, and steps climb from there to the footway round the yard.
// swissALTI3D (© swisstopo) every 2.5 m from (-1300, 70), in thirds of a metre from
// 32 m: '0' is 32, 'a' 35.3 and 'A' 44.
const survey = [
 'ccbbhjlrwBEGG',
 'tjlcccahmqADG',
 'FBxdbba87alyG',
 'MJzvlba4457rA',
 'LKIEyqe44448k',
 'NKJHCvn64444e',
 'QLIIExma4333d',
 'RNIHFxnea422g',
 'SOKHEwnif74bE',
 'VQLGBvnkiimDG',
 'WSIFAwuAyGGFF',
 'XLGGDAEJGGFFF'
];
const from = (i: number, j: number) => {
 const c = survey[Math.min(11, Math.max(0, j))].charCodeAt(Math.min(12, Math.max(0, i)));
 return 32 + (c - (c > 96 ? 87 : c > 64 ? 29 : 48)) / 3;
};
const ground = (x: number, z: number) => {
 const u = (x + 1300) / 2.5,
  v = (z - 70) / 2.5,
  i = Math.floor(u),
  j = Math.floor(v),
  row = (k: number) => from(i, k) + (u - i) * (from(i + 1, k) - from(i, k));
 return row(j) + (v - j) * (row(j + 1) - row(j));
};
// The footway round the hollow keeps its own grade.
const footway = [
 [-1303.28, 77.17],
 [-1297.7, 80.9],
 [-1293.2, 88.9],
 [-1293.7, 93.6],
 [-1287.2, 104.5]
];
// Axis and level of the ledge and the climb: swissTLM3D 48083727 and 48833375 with
// heights from the laser survey swissSURFACE3D (© swisstopo).
const ledge = [
 [-1296.12, 72.47, 38.1],
 [-1293.8, 73, 38.1],
 [-1293.7, 75.8, 38.2],
 [-1289.4, 77.2, 38.2],
 [-1285.1, 80.1, 38.3],
 [-1283.8, 82.6, 38.2],
 [-1283.2, 87.5, 37.6],
 [-1281.8, 89.8, 37.6],
 [-1281.3, 93.5, 38.7],
 [-1284.1, 94.2, 38.9],
 [-1290.1, 92.6, 44.6],
 [-1291.4, 91.8, 45.9],
 [-1293.2, 88.9, 46.3]
];
// Distance to the nearest leg, and the level there.
function nearest(line: number[][], x: number, z: number) {
 let best = [Infinity, 0];
 for (let i = 1; i < line.length; i++) {
  const [a, b, h] = line[i - 1],
   [c, d, k] = line[i],
   t = unit(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)),
   far = Math.hypot(x - a - t * (c - a), z - b - t * (d - b));
  if (far < best[0]) best = [far, h + t * (k - h)];
 }
 return best;
}

export const vauseyonHollow = {
 way: 1267465533,
 minX: -1310,
 minZ: 70,
 width: 40,
 depth: 40,
 columns: 85,
 rows: 85,
 open: false,
 shape(x: number, z: number, h: number) {
  const edge = unit((x + 1300) / 3) * unit((-1270 - x) / 3) * unit((z - 70) / 3) * unit((97.5 - z) / 2);
  const bank = h + edge * unit((nearest(footway, x, z)[0] - 1.4) / 1.2) * (ground(x, z) - h),
   [far, level] = nearest(ledge, x, z);
  return bank + unit((1.9 - far) / 0.6) * (level - bank);
 }
};
