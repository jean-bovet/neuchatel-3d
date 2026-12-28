import {unit} from '../ground/streetGrades.ts';

// The footway above Rue des Berthoudes runs on a retaining wall, 5 to 7 m
// from the centre of the street, and goes down to it by steps. The 2.9 m grid
// spreads that 4 m drop into a bank that hides the wall and tips the pavement.
// swissALTI3D is level from the street to the foot of the wall: keep that
// level as far as the axis of the footway and of its steps, and let the ground
// rise under their paving. Every square is drawn: merging the flat ones would
// move the ground under the asphalt.
// Metres along the straight street from its corner at (2806.61, -2086.66), and
// metres to its north, of each corner of the axis (OSM 1590066071).
const wallAxis = [
 [27.9, 6.5],
 [36.5, 6.5],
 [38.95, 7.6],
 [44.45, 7.6],
 [50.15, 6.35],
 [57.6, 6.03]
];
function wallGround(x: number, z: number, h: number, level: (x: number, z: number) => number) {
 const dx = x - 2806.61,
  dz = z + 2086.66,
  along = 0.847 * dx - 0.5317 * dz,
  north = -0.5317 * dx - 0.847 * dz;
 if (north <= 0) return h;
 let i = 1;
 while (i < wallAxis.length - 1 && along > wallAxis[i][0]) i++;
 const [a, b] = wallAxis[i - 1],
  [c, d] = wallAxis[i],
  behind = north - b - unit((along - a) / (c - a)) * (d - b);
 // Beside the wall the bank starts behind the pavement.
 const front = unit(Math.min((along - 25.5) / 1.5, (60 - along) / 2)),
  pavement = unit((5 - north) / 0.8),
  hold = Math.max(front * unit(0.5 - behind / 0.2), pavement);
 return h + hold * (level(2806.61 + 0.847 * along, -2086.66 - 0.5317 * along) - h);
}

// Two rectangles that leave out the square of Rue de la Dîme below the street.
// They have the same points on the 20 m they share, where nothing is to fill.
const shared = (x: number, z: number) => z === -2110 && x >= 2830 && x <= 2850;
export const berthoudesWall = [
 {minX: 2810, minZ: -2110},
 {minX: 2830, minZ: -2130}
].map(corner => ({
 way: 1590066071,
 ...corner,
 width: 40,
 depth: 20,
 columns: 65,
 rows: 33,
 open: false,
 shape: wallGround,
 shared
}));
