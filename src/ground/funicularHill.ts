// The hill under the upper part of the Chaumont funicular. The regional grid
// has one point every 320 m there, so the surveyed ground of this strip replaces it.
// Rows are 10 m apart. Columns follow the track, which keeps its cuttings open.
export interface Hill {
 minX: number;
 maxX: number;
 south: number;
 step: number;
 offsets: number[];
 axis: number[];
 heights: number[];
}

export function hillStrip(hill: Hill, city: (x: number, z: number) => number) {
 const {minX, maxX, south, step, offsets, axis} = hill,
  columns = offsets.length + 6,
  rows = axis.length,
  depth = step * (rows - 1);
 const xyz = new Float64Array(3 * columns * rows);
 let level = 0,
  i = 0;
 axis.forEach((centre, r) => {
  // The survey starts in the south, the grid in the north.
  const row = rows - 1 - r,
   z = south - step * r;
  const a = centre + offsets[0],
   b = centre + offsets[offsets.length - 1];
  const xs = [0, 1, 2].map(k => minX + ((a - minX) * k) / 3);
  xs.push(...offsets.map(o => centre + o), ...[1, 2, 3].map(k => b + ((maxX - b) * k) / 3));
  xs.forEach((x, c) => {
   level += hill.heights[i++];
   // Meet the city's own ground over its last 40 m.
   const t = Math.min(1, (step * r) / 40);
   xyz.set([x, t < 1 ? city(x, south) * (1 - t) + (level / 10) * t : level / 10, z], 3 * (row * columns + c));
  });
 });
 // The ground around the strip has a point every 20 m along its sides.
 for (let row = 1; row < rows - 1; row += 2)
  for (const c of [0, columns - 1]) {
   const at = 3 * (row * columns + c) + 1;
   xyz[at] = (xyz[at - 3 * columns] + xyz[at + 3 * columns]) / 2;
  }
 return {grid: {minX, minZ: south - depth, width: maxX - minX, depth, columns, rows}, xyz};
}

type Strip = {columns: number; minZ: number; depth: number; rows: number};
// Height on the drawn triangles, whose columns lean with the track.
export function stripHeight(xyz: ArrayLike<number>, g: Strip, x: number, z: number) {
 const v = Math.max(0, Math.min(g.rows - 1, ((z - g.minZ) * (g.rows - 1)) / g.depth)),
  row = Math.min(Math.floor(v), g.rows - 2),
  b = v - row;
 const mix = (p: number, q: number, k: number) => xyz[3 * p + k] * (1 - b) + xyz[3 * q + k] * b;
 let top = row * g.columns;
 const last = top + g.columns - 2;
 while (top < last && mix(top + 1, top + 1 + g.columns, 0) < x) top++;
 const low = top + g.columns,
  // The west edge, the diagonal and the east edge at this z.
  stops = [
   [top, low],
   [top + 1, low],
   [top + 1, low + 1]
  ].map(([p, q]) => [mix(p, q, 0), mix(p, q, 1)]);
 const [from, to] = x < stops[1][0] ? stops : stops.slice(1);
 const t = Math.max(0, Math.min(1, (x - from[0]) / (to[0] - from[0] || 1)));
 return from[1] + t * (to[1] - from[1]);
}
