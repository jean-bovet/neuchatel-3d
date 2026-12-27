type Point = {x: number; y: number; z: number};
/** True inside a covered way: open to the camera although a roof is above it. */
type Covered = (x: number, y: number, z: number) => boolean;

// One-metre cells in squares of sixteen. Only the squares that hold a building
// exist, about a quarter of the city's area, in one shared array. A cell is
// one byte: half metres above the floor of its square, rounded up, and zero
// for open sky. Roofs in one square differ by 46 m at most.
const side = 16,
 offset = 1 << 15,
 below = 60;
// The camera stays this far above a roof and this far from a wall. It climbs
// anything lower than a step (a garden wall, a kiosk, the pitch of a roof) and
// stops in front of anything higher. It rises no closer than `head` to a
// ceiling: the view starts 1 m ahead of the eye, and would open it.
const above = 1,
 beside = 0.4,
 climb = 2.5,
 head = 0.6,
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

 /** Whether a covered way has room for this step, headroom included. */
 fits(from: Point, {x, y, z}: Point, covered: Covered) {
  return covered(x, y > from.y ? y + head : y, z);
 }

 /**
  * Whether a building closes this point: too far below its roof to climb it.
  * Under a roof, from a covered way, even a low one cannot be climbed.
  */
 closed({x, y, z}: Point, under = false) {
  return y < this.floor(x, z) - (under ? 0 : climb);
 }

 // Walk towards the goal. Stop in front of a wall, and report how far it got.
 // Inside a covered way the ceiling holds the camera down, up to a metre
 // lower where a beam crosses.
 private walk(at: Point, to: Point, covered?: Covered) {
  const dx = to.x - at.x,
   dz = to.z - at.z,
   dy = to.y - at.y;
  const steps = Math.min(20000, Math.ceil(Math.hypot(dx, dz, covered ? dy : 0) / stride));
  const {x, y, z} = at;
  for (let i = 1; i <= steps; i++) {
   const t = i / steps,
    e = x + dx * t,
    s = z + dz * t,
    floor = this.floor(e, s);
   let under: number | undefined;
   // From on top of a roof there is no way under it: one stride falls no deeper.
   if (covered && y + dy * t < floor && at.y < floor && at.y - y - dy * t < 1.1)
    for (let k = -1; k <= 10 && under === undefined; k++) {
     const h = k < 0 ? y + dy * t : at.y - k / 10;
     if (covered(e, h > at.y ? h + head : h, s)) under = h;
    }
   if (under === undefined && this.closed({x: e, y: at.y, z: s}, covered && this.closed(at, true)))
    return (i - 1) / steps;
   at.x = e;
   at.z = s;
   at.y = under ?? Math.max(y + dy * t, floor);
  }
  return 1;
 }

 /**
  * Move the camera from a point it was allowed to be at towards `to`, which is
  * changed to where it may go: stopped at a wall and slid along it. Returns the
  * lowest height allowed there. A camera that starts under a roof (a named
  * view in an arcade) is left alone until it comes out, unless `covered` tells
  * which points under the roofs are open: it then stays in there or leaves by
  * a mouth. One that rises straight up against the ceiling goes out the
  * shortest way.
  */
 move(from: Point, to: Point, covered?: Covered) {
  // Most moves pass above every roof in the city: nothing to look up.
  if (Math.min(from.y, to.y) > this.highest + above) return -Infinity;
  if (!covered && from.y < this.floor(from.x, from.z) - 0.01) return -Infinity;
  const at = {x: from.x, y: from.y, z: from.z};
  const stopped = this.walk(at, to, covered) < 1,
   far = Math.hypot(to.x - from.x, to.z - from.z),
   rise = to.y - from.y;
  if (covered && rise > far / 5 && at.y < to.y - 1e-6 && this.closed(at, true)) {
   // Up against the ceiling. Going straight up, the way out is sideways.
   if (!covered((at.x = from.x), at.y, (at.z = from.z))) at.y = from.y;
   if (!far) {
    const out = this.wayOut(at, covered),
     part = Math.min(1, rise / out.far);
    this.walk(at, {x: at.x + out.x * part, y: at.y, z: at.z + out.z * part}, covered);
   }
  } else if (stopped) {
   // Which way the wall faces, from the closed cells around the stop.
   let nx = 0,
    nz = 0;
   for (let a = 0; a < 16; a++) {
    const x = Math.cos((a * Math.PI) / 8),
     z = Math.sin((a * Math.PI) / 8);
    for (const r of [0.75, 1.5])
     if (
      this.closed({x: at.x + x * r, y: at.y, z: at.z + z * r}, !!covered) &&
      !covered?.(at.x + x * r, at.y, at.z + z * r)
     ) {
      nx += x;
      nz += z;
     }
   }
   const length = Math.hypot(nx, nz) || 1,
    rx = to.x - at.x,
    rz = to.z - at.z,
    into = (rx * nx + rz * nz) / length;
   // Slide along the wall with what is left of the move.
   this.walk(at, {x: at.x + rx - (into * nx) / length, y: to.y, z: at.z + rz - (into * nz) / length}, covered);
  }
  to.x = at.x;
  to.z = at.z;
  // Held under the ceiling, or on the roof it met on the way down.
  if (covered && (at.y > to.y || covered(at.x, at.y, at.z))) to.y = at.y;
  return this.floor(at.x, at.z);
 }

 // The nearest open sky in a straight line under the ceiling.
 private wayOut({x, y, z}: Point, covered: Covered) {
  let best = {x: 0, z: 0, far: 60};
  for (let a = 0; a < 64; a++)
   for (let far = stride; far < best.far; far += stride) {
    const e = Math.cos((a * Math.PI) / 32) * far,
     s = Math.sin((a * Math.PI) / 32) * far;
    if (!this.closed({x: x + e, y, z: z + s}, true)) best = {x: e, z: s, far};
    else if (!covered(x + e, y, z + s)) break;
   }
  return best;
 }
}
