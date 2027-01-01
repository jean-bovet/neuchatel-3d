// Finer ground in the centre, where a street runs beside a retaining wall.
// The 4 m grid spreads such a wall across the street or the terrace above
// it: the road leans, or the bank stands on the carriageway. Each insert
// replaces the 4 m squares along one wall by 0.5 m ones. There the ground is
// level up to the foot of the wall, steps up at once, and is held at the
// level found behind the wall before it returns to the ground around it.
// The same heights answer sampleHeight and the camera ground, so that roads,
// trees and furniture stand on the insert. See docs/sources.md.
import {finerGround} from '../data/geography';

type Level = (x: number, z: number) => number;
type Insert = {
 name: string;
 // The axis of the street, in the model's metres. Distances along it are
 // measured from the first point, offsets from it towards the wall.
 from: number[];
 to: number[];
 // Which side of the axis the wall stands on: 1 to the left of travel as
 // drawn on the map (z runs south), -1 to the right.
 side: number;
 // Metres along the axis, the level of the street there, and the distance of
 // the foot of the wall from the axis. A fourth value is the level behind
 // the wall; without it the ground found `far` metres behind is kept.
 rows: number[][];
 // Where the insert starts and ends along the axis, and the length over
 // which it comes in and goes out.
 ends: number[];
 // The level street reaches from this offset to the wall. Beyond it, the
 // ground comes back over `fade` metres.
 open: number;
 fade: number;
 // Behind the wall the upper level is kept for `hold` metres, and is back on
 // the ground around it `far` metres from the wall.
 hold: number;
 far: number;
};

const step = 0.5,
 cell = 4,
 west = -990,
 north = -990,
 // The face of the wall leans this much, so that no two points of the
 // ground share a place. The stone face drawn in front of it is upright.
 batter = 0.1;
const unit = (v: number) => Math.max(0, Math.min(1, v));

const inserts: Insert[] = [
 // The ramp of Quai du Port (OSM 37299405), from the promenade down to the
 // lower quay. swissALTI3D 2021 at 0.5 m: a level lane with the promenade
 // wall 3.1 m inland of the mapped axis (2.65 to 3.5 m). The lane keeps the
 // heights of the road drawn on it (waterfrontWays.ts).
 {
  name: 'Quai du Port',
  from: [277.11, -20.53],
  to: [330.81, -57.12],
  side: 1,
  rows: [
   [0, 4.65, 3.1],
   [64.98, 1.85, 3.1]
  ],
  // The wall goes on past the bend at 65 m, along the lower quay. There the
  // paving of the promenade is drawn down the bank and would have to be cut
  // at the wall first, so the insert ends at the bend.
  ends: [0, 3, 66, 6],
  open: -2.05,
  fade: 0.5,
  hold: 1.5,
  far: 5
 },
 // Rue du Roc (OSM 151411831), between its fifth and sixth mapped points:
 // on the uphill side a wall 3.1 to 5 m high holds a terrace at 76.7 to
 // 76.95 m, 3.65 to 5.15 m from the axis (swissALTI3D 2021 at 0.5 m, read
 // to about 0.5 m on sections every 2 m). The street keeps its surveyed
 // level as far as the wall. The wall turns away after 21.5 m.
 {
  name: 'Rue du Roc',
  from: [677.44, -912.63],
  to: [695.44, -926.24],
  side: 1,
  rows: [
   [0, 70.79, 5.3, 76],
   [2, 71.09, 5.15, 76.2],
   [4, 71.36, 4.95, 76.7],
   [6, 71.66, 4.3, 76.7],
   [8, 71.96, 4.15, 76.75],
   [10, 72.21, 3.9, 76.9],
   [14, 72.77, 3.65, 76.9],
   [18, 73.32, 3.95, 76.94],
   [22, 73.89, 3.9, 76.95]
  ],
  ends: [1, 2, 21.5, 1.5],
  open: 2.75,
  fade: 1,
  hold: 4,
  far: 6
 }
];

function frame(i: Insert) {
 const dx = i.to[0] - i.from[0],
  dz = i.to[1] - i.from[1],
  length = Math.hypot(dx, dz),
  ux = dx / length,
  uz = dz / length;
 // With z running south, the left of travel is (uz, -ux).
 return {ux, uz, nx: i.side * uz, nz: -i.side * ux};
}

function prepare(i: Insert) {
 const {ux, uz, nx, nz} = frame(i),
  [x0, z0] = i.from,
  [start, rise, end, fall] = i.ends;
 const along = (x: number, z: number) => (x - x0) * ux + (z - z0) * uz,
  across = (x: number, z: number) => (x - x0) * nx + (z - z0) * nz,
  point = (s: number, t: number) => [x0 + s * ux + t * nx, z0 + s * uz + t * nz];
 function row(s: number) {
  const {rows} = i;
  let k = 1;
  while (k < rows.length - 1 && s > rows[k][0]) k++;
  const a = rows[k - 1],
   b = rows[k],
   f = unit((s - a[0]) / (b[0] - a[0]));
  return a.map((v, n) => v + f * (b[n] - v));
 }
 const reach = Math.max(...i.rows.map(r => r[2])) + i.far,
  least = i.open - i.fade;
 // The 4 m squares that the insert can change.
 const cells = new Set<number>();
 const corners = [point(start, least), point(end, least), point(end, reach), point(start, reach)];
 const xs = corners.map(c => c[0]),
  zs = corners.map(c => c[1]);
 const minX = west + cell * Math.floor((Math.min(...xs) - west) / cell),
  minZ = north + cell * Math.floor((Math.min(...zs) - north) / cell),
  maxX = west + cell * Math.ceil((Math.max(...xs) - west) / cell),
  maxZ = north + cell * Math.ceil((Math.max(...zs) - north) / cell);
 const key = (x: number, z: number) => Math.floor((x - west) / cell) + 1024 * Math.floor((z - north) / cell);
 for (let x = minX; x < maxX; x += cell)
  for (let z = minZ; z < maxZ; z += cell) {
   // A square and the band are apart when one axis of either separates them.
   const s = [0, 1, 2, 3].map(n => along(x + (n & 1) * cell, z + (n >> 1) * cell)),
    t = [0, 1, 2, 3].map(n => across(x + (n & 1) * cell, z + (n >> 1) * cell));
   if (Math.max(...s) > start && Math.min(...s) < end && Math.max(...t) > least && Math.min(...t) < reach)
    cells.add(key(x, z));
  }
 const has = (x: number, z: number) => x >= minX && x <= maxX && z >= minZ && z <= maxZ && cells.has(key(x, z));
 function height(x: number, z: number, level: Level) {
  const h = level(x, z),
   s = along(x, z),
   t = across(x, z),
   weight = unit((s - start) / rise) * unit((end - s) / fall);
  if (!weight || t <= least || t >= reach) return h;
  const [, street, foot, terrace] = row(s),
   behind = t - foot,
   // Without a level for the street, the ground below the wall stays as it is.
   low = Number.isNaN(street) ? h : h + weight * unit((t - least) / i.fade) * (street - h);
  if (behind <= 0) return low;
  const [x1, z1] = point(s, foot + i.far),
   high = h + weight * unit((i.far - behind) / (i.far - i.hold)) * ((terrace ?? level(x1, z1)) - h);
  return behind >= batter ? high : low + ((high - low) * behind) / batter;
 }
 // Which side of the wall a point of the fine grid is on, when near it.
 function beside(x: number, z: number) {
  const s = along(x, z);
  if (s <= start || s >= end) return 0;
  const behind = across(x, z) - row(s)[2];
  return Math.abs(behind) > 1 ? 0 : behind > batter / 2 ? 1 : -1;
 }
 // The same point brought onto the foot of the wall, or onto its top.
 const snap = (x: number, z: number, top: boolean) => {
  const s = along(x, z);
  return point(s, row(s)[2] + (top ? batter : 0));
 };
 return {...i, minX, minZ, maxX, maxZ, cells, has, height, beside, snap, point, row, key};
}
const prepared = inserts.map(prepare);

/** The insert that replaces the 4 m ground at a point, if any. */
export function insertAt(x: number, z: number) {
 for (const i of prepared) if (i.has(x, z)) return i;
}
// From here on sampleHeight answers with the inserts.
finerGround(insertAt);

/** The ground of an insert at a point, from the level the 4 m ground gives. */
export const insertHeight = (x: number, z: number, level: Level) => insertAt(x, z)?.height(x, z, level);

/** Whether an insert replaces the 4 m square whose north-west corner is here. */
export const insertCell = (x: number, z: number) => !!insertAt(x + cell / 2, z + cell / 2);

/**
 * The points and triangles that replace the 4 m squares of each insert.
 * A point on the edge of an insert lies on a line of the 4 m grid and keeps
 * its level. The points beside a wall are brought onto its foot and its top,
 * so that the face between them is straight whatever its direction.
 */
export function insertMeshes() {
 return prepared.map(i => {
  const points: number[] = [],
   edge: boolean[] = [],
   faces: number[] = [],
   sides: number[] = [],
   index = new Map<number, number>();
  const n = cell / step;
  const inside = (x: number, z: number) => i.cells.has(i.key(x, z));
  function vertex(x: number, z: number) {
   const k = Math.round((x - west) / step) + 8192 * Math.round((z - north) / step);
   let at = index.get(k);
   if (at === undefined) {
    index.set(k, (at = edge.length));
    points.push(x, z);
    // It touches up to four squares: all of them must belong to the insert.
    const e = 0.01;
    edge.push(!(inside(x - e, z - e) && inside(x + e, z - e) && inside(x - e, z + e) && inside(x + e, z + e)));
    sides.push(i.beside(x, z));
   }
   return at;
  }
  for (let x = i.minX; x < i.maxX; x += cell)
   for (let z = i.minZ; z < i.maxZ; z += cell) {
    if (!inside(x + 1, z + 1)) continue;
    for (let row = 0; row < n; row++)
     for (let col = 0; col < n; col++) {
      const a = vertex(x + col * step, z + row * step),
       b = vertex(x + col * step, z + (row + 1) * step),
       c = vertex(x + (col + 1) * step, z + row * step),
       d = vertex(x + (col + 1) * step, z + (row + 1) * step);
      // The same diagonal as the 4 m squares.
      faces.push(a, b, c, b, d, c);
     }
   }
  // A triangle with points on both sides of the wall becomes part of its face.
  const moved = new Set<number>();
  for (let f = 0; f < faces.length; f += 3) {
   const corners = [faces[f], faces[f + 1], faces[f + 2]],
    around = corners.map(c => sides[c]);
   if (around.includes(1) && around.includes(-1)) for (const c of corners) if (!edge[c]) moved.add(c);
  }
  for (const c of moved) {
   const [x, z] = i.snap(points[2 * c], points[2 * c + 1], sides[c] > 0);
   points[2 * c] = x;
   points[2 * c + 1] = z;
  }
  return {name: i.name, points, edge, faces, moved: [...moved]};
 });
}

/** The area of each insert, for the camera ground. */
export const insertAreas = () =>
 prepared.map(i => ({
  minX: i.minX,
  minZ: i.minZ,
  width: i.maxX - i.minX,
  depth: i.maxZ - i.minZ,
  columns: (i.maxX - i.minX) / step + 1,
  rows: (i.maxZ - i.minZ) / step + 1,
  has: i.has
 }));

/**
 * The stone face of each wall, as sections of the shared kerb profile: the
 * top of the wall, the way out over the street, the height of the coping and
 * the drop to the street. Sections are 2 m apart and end where the wall is
 * lower than 25 cm. The 30 cm thickness and the 10 cm coping are estimates.
 */
export function insertWalls(
 height: Level,
 add: (x: number, y: number, z: number, along: number, dx: number, dz: number, rise: number, back: number) => void,
 breakPath: () => void
) {
 for (const i of prepared) {
  const {nx, nz} = frame(i),
   [start, , end] = i.ends,
   count = Math.ceil((end - start) / 2);
  let open = false;
  breakPath();
  for (let k = 0; k <= count; k++) {
   const s = start + ((end - start) * k) / count,
    foot = i.row(s)[2],
    [x, z] = i.point(s, foot + batter),
    [tx, tz] = i.point(s, foot + batter + 0.05),
    [lx, lz] = i.point(s, foot - 0.25),
    top = height(tx, tz),
    drop = top - height(lx, lz);
   if (drop < 0.25) {
    if (open) breakPath();
    open = false;
    continue;
   }
   add(x, top, z, s, -0.3 * nx, -0.3 * nz, 0.1, -drop - 0.1);
   open = true;
  }
  breakPath();
 }
}
