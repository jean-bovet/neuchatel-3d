type Point = {x: number; y: number; z: number};

// One-metre cells in squares of sixteen. Only the squares that hold a building
// exist, about a quarter of the city's area, in one shared array. A cell is
// one byte: half metres above the floor of its square, rounded up, and zero
// for open sky. Roofs in one square differ by 46 m at most.
const side = 16,
 offset = 1 << 15,
 below = 60;
// The camera stays this far above a roof and this far from a wall. It climbs
// anything lower than a step (a garden wall, a kiosk, the pitch of a roof) and
// stops in front of anything higher.
const above = 1,
 beside = 0.4,
 climb = 2.5,
 stride = 0.5;

/** The highest roof over every square metre, drawn once from the roof triangles. */
export class RoofMap {
 private squares = new Map<number, number>();
 private floors: number[] = [];
 private cells = new Uint8Array(1 << 16);
 private highest = -Infinity;

 /** Memory held, in bytes. */
 get bytes() {
  return this.cells.byteLength;
 }

 /** Triangles as nine numbers each, in metres east, up and south. */
 add(p: ArrayLike<number>, first = 0, count = p.length / 3) {
  for (let i = first * 3, end = (first + count) * 3; i < end; i += 9) {
   const ax = p[i],
    az = p[i + 2],
    bx = p[i + 3],
    bz = p[i + 5],
    cx = p[i + 6],
    cz = p[i + 8];
   const area = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
   if (Math.abs(area) < 1e-6) continue;
   const x1 = Math.floor(Math.max(ax, bx, cx)),
    z1 = Math.floor(Math.max(az, bz, cz));
   for (let z = Math.floor(Math.min(az, bz, cz)); z <= z1; z++)
    for (let x = Math.floor(Math.min(ax, bx, cx)); x <= x1; x++) {
     // The centre of the cell, so a roof never widens into the street.
     const u = ((bz - cz) * (x + 0.5 - cx) + (cx - bx) * (z + 0.5 - cz)) / area,
      v = ((cz - az) * (x + 0.5 - cx) + (ax - cx) * (z + 0.5 - cz)) / area;
     if (u < 0 || v < 0 || u + v > 1) continue;
     const y = u * p[i + 1] + v * p[i + 4] + (1 - u - v) * p[i + 7],
      key = (Math.floor(x / side) + offset) * 65536 + Math.floor(z / side) + offset;
     let square = this.squares.get(key);
     // Half a metre more, for the rounding up below.
     if (y + 0.5 > this.highest) this.highest = y + 0.5;
     if (square === undefined) {
      this.squares.set(key, (square = this.floors.length));
      this.floors.push(Math.floor(y) - below);
      if ((square + 1) * side * side > this.cells.length) {
       const grown = new Uint8Array(this.cells.length * 2);
       grown.set(this.cells);
       this.cells = grown;
      }
     }
     const cell = square * side * side + (x & (side - 1)) + (z & (side - 1)) * side,
      height = Math.max(1, Math.min(255, Math.ceil((y - this.floors[square]) * 2)));
     if (height > this.cells[cell]) this.cells[cell] = height;
    }
  }
 }

 /** Give back the room left for squares that never came. */
 trim() {
  this.cells = this.cells.slice(0, this.floors.length * side * side);
 }

 /** Top of the roof over this point, or -Infinity under open sky. */
 top(x: number, z: number) {
  x = Math.floor(x);
  z = Math.floor(z);
  const square = this.squares.get((Math.floor(x / side) + offset) * 65536 + Math.floor(z / side) + offset);
  if (square === undefined) return -Infinity;
  const height = this.cells[square * side * side + (x & (side - 1)) + (z & (side - 1)) * side];
  return height ? this.floors[square] + height / 2 : -Infinity;
 }

 /** Lowest camera height over this point, walls kept at arm's length. */
 floor(x: number, z: number) {
  return (
   Math.max(
    this.top(x - beside, z - beside),
    this.top(x + beside, z - beside),
    this.top(x - beside, z + beside),
    this.top(x + beside, z + beside)
   ) + above
  );
 }

 // Walk towards the goal. Stop in front of a wall, and report how far it got.
 private walk(at: Point, to: Point) {
  const dx = to.x - at.x,
   dz = to.z - at.z,
   dy = to.y - at.y;
  const steps = Math.min(20000, Math.ceil(Math.hypot(dx, dz) / stride));
  const {x, y, z} = at;
  for (let i = 1; i <= steps; i++) {
   const t = i / steps,
    floor = this.floor(x + dx * t, z + dz * t);
   if (at.y < floor - climb) return (i - 1) / steps;
   at.x = x + dx * t;
   at.z = z + dz * t;
   at.y = Math.max(y + dy * t, floor);
  }
  return 1;
 }

 /**
  * Move the camera from a point it was allowed to be at towards `to`, which is
  * changed to where it may go: stopped at a wall and slid along it. Returns the
  * lowest height allowed there. A camera that starts under a roof (a named
  * view in an arcade) is left alone until it comes out.
  */
 move(from: Point, to: Point) {
  // Most moves pass above every roof in the city: nothing to look up.
  if (Math.min(from.y, to.y) > this.highest + above) return -Infinity;
  if (from.y < this.floor(from.x, from.z) - 0.01) return -Infinity;
  const at = {x: from.x, y: from.y, z: from.z};
  if (this.walk(at, to) < 1) {
   // Which way the wall faces, from the closed cells around the stop.
   let nx = 0,
    nz = 0;
   for (let a = 0; a < 16; a++) {
    const x = Math.cos((a * Math.PI) / 8),
     z = Math.sin((a * Math.PI) / 8);
    for (const r of [0.75, 1.5])
     if (at.y < this.floor(at.x + x * r, at.z + z * r) - climb) {
      nx += x;
      nz += z;
     }
   }
   const length = Math.hypot(nx, nz) || 1,
    rx = to.x - at.x,
    rz = to.z - at.z,
    into = (rx * nx + rz * nz) / length;
   // Slide along the wall with what is left of the move.
   this.walk(at, {x: at.x + rx - (into * nx) / length, y: to.y, z: at.z + rz - (into * nz) / length});
  }
  to.x = at.x;
  to.z = at.z;
  return this.floor(at.x, at.z);
 }
}
