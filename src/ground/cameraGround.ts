import type {TerrainGrid} from '../data/geography';
import {keepArray} from '../rendering/releaseCopies';
import {stripHeight} from './funicularHill.ts';
import type {RoofMap} from './roofMap';
import {tunnelFloor as prebarreauFloor} from '../roads/rail';
import {cocoFloor} from '../roads/champCoco';
import {estFloor} from '../roads/tunnelEst';
import {monruzFloor} from '../roads/monruz';
import {passDeck, passFloor} from '../roads/monruzPass';
import {slipFloor} from '../roads/monruzSlip';
import {rampFloor} from '../roads/champCocoRamps';
import {immobiliereFloor} from '../roads/immobiliere';
import {corbetsEast, corbetsFloor, corbetsHead, corbetsWest} from '../roads/corbetsPass';
import {collegialeFloor, collegialeKeep} from '../roads/collegialePass';
import {passageKeep} from '../roads/passageOutline';
import {amandiersFloor, amandiersKeep} from '../roads/amandiersPass';
import {meuronFloor, meuronKeep} from '../roads/meuronPass';
import {poteauxFloor, poteauxKeep} from '../roads/poteauxPass';
import {puryFloor} from '../roads/puryPass';
import {stationFloor} from '../roads/stationPass';
import {sablonsDeck, sablonsFloor} from '../roads/sablonsPass';
import {prebarreauPathFloor} from '../roads/prebarreauPath';
import {universityFloor} from '../roads/universityPass';
import {favargeDeck, favargeFloor} from '../roads/favargePath';
import {casseBrasFloor} from '../roads/casseBrasPass';
import {poudrieresFloor} from '../roads/poudrieresPass';
import {saarsDeck, saarsFloor} from '../roads/saarsPass';
import {mailleferFloor} from '../roads/mailleferPass';
import {bouvierDeck, bouvierFloor} from '../roads/bouvierPass';
import {hippDeck, hippFloor} from '../roads/hippPass';
import {marvalFloor, marvalKeep} from '../roads/marvalPass';
import {ravinesFloor} from '../roads/ravinesPass';
import {martenetDeck, martenetFloor, martenetKeep} from '../roads/martenetPass';
import {sourceFloor} from '../roads/sourcePass';
import {usinesPassFloor, usinesPassKeep} from '../roads/usinesPass';
import {chableFloor, chableDeck} from '../roads/chablePass';
import {chateauEvoleFloor, chateauEvoleKeep} from '../roads/chateauEvolePass';
import {seyonFloor} from '../roads/seyon';
import {walkFloor} from '../roads/raisedWalks';
import {serrieresFloor} from '../roads/serrieresTunnel';
import {jeanrenaudFloor} from '../roads/jeanrenaud';
import {roulantFloor} from '../roads/portRoulant';
import {ouestFloor, ouestLid} from '../roads/tunnelOuest';
import {nidFloor, nidDeck} from '../roads/nidRamp';
import {falaisesDeck, falaisesFloor as westFloor} from '../roads/falaisesWest';
import {tertreDeck, tertreFloor, tertreKeep} from '../roads/tertrePass';
import {vauseyonFloor} from '../roads/vauseyon';
import {croixStreet} from '../places/croixLevels';
import {falaisesFloor} from '../roads/falaisesPassage';
import {hallesPassFloor, hallesPassKeep} from '../roads/hallesPass';
import {donjonFloor, donjonKeep} from '../roads/donjonPass';
import {perrierFloor, perrierKeeps} from '../roads/perrierPass';

export const tunnelFloor = (x: number, y: number, z: number) =>
 prebarreauFloor(x, y, z) ??
 cocoFloor(x, y, z) ??
 estFloor(x, y, z) ??
 monruzFloor(x, y, z) ??
 passFloor(x, y, z) ??
 slipFloor(x, y, z) ??
 rampFloor(x, y, z) ??
 immobiliereFloor(x, y, z) ??
 corbetsFloor(x, y, z) ??
 collegialeFloor(x, y, z) ??
 amandiersFloor(x, y, z) ??
 meuronFloor(x, y, z) ??
 poteauxFloor(x, y, z) ??
 puryFloor(x, y, z) ??
 stationFloor(x, y, z) ??
 sablonsFloor(x, y, z) ??
 prebarreauPathFloor(x, y, z) ??
 universityFloor(x, y, z) ??
 favargeFloor(x, y, z) ??
 casseBrasFloor(x, y, z) ??
 poudrieresFloor(x, y, z) ??
 saarsFloor(x, y, z) ??
 mailleferFloor(x, y, z) ??
 bouvierFloor(x, y, z) ??
 hippFloor(x, y, z) ??
 marvalFloor(x, y, z) ??
 ravinesFloor(x, y, z) ??
 martenetFloor(x, y, z) ??
 sourceFloor(x, y, z) ??
 usinesPassFloor(x, y, z) ??
 chableFloor(x, y, z) ??
 tertreFloor(x, y, z) ??
 vauseyonFloor(x, y, z) ??
 roulantFloor(x, y, z) ??
 ouestFloor(x, y, z) ??
 nidFloor(x, y, z) ??
 westFloor(x, y, z) ??
 serrieresFloor(x, y, z) ??
 jeanrenaudFloor(x, y, z) ??
 seyonFloor(x, y, z) ??
 hallesPassFloor(x, y, z) ??
 chateauEvoleFloor(x, y, z) ??
 donjonFloor(x, y, z) ??
 perrierFloor(x, y, z) ??
 falaisesFloor(x, y, z);

// Each covered way through a building may keep a hand-moved camera off its
// walls, by changing the point it is given: see `passageKeep`. One line per
// passage. Poses it must leave alone are passed on with `free`, for a keep
// that remembers where the camera was. Under soil no roof stops a step through
// the wall, and it looks free: `handY`, the height a hand-made move started
// from, is there for every such move and for no scripted one. `goalX` and
// `goalZ` are where the move was going before the roof check changed it.
type Keep = (p: Point, free: boolean, placed: boolean, handY?: number, goalX?: number, goalZ?: number) => unknown;
const keeps: Keep[] = [
 marvalKeep,
 meuronKeep,
 poteauxKeep,
 hallesPassKeep,
 donjonKeep,
 collegialeKeep,
 chateauEvoleKeep,
 passageKeep(corbetsWest, [2, 5], () => corbetsHead - 0.3),
 passageKeep(corbetsEast, [1, 3], () => corbetsHead - 0.3),
 amandiersKeep,
 usinesPassKeep,
 ...perrierKeeps,
 (p, _, placed, handY) => tertreKeep(p, handY === undefined, placed),
 martenetKeep
];

const covered = (x: number, y: number, z: number) => tunnelFloor(x, y, z) !== undefined;
import {terraceHeight} from './hochbergTerraces';

type Grid = Pick<TerrainGrid, 'minX' | 'minZ' | 'width' | 'depth' | 'columns' | 'rows'>;
type Point = {x: number; y: number; z: number};
type Surface = Grid & {xyz: ArrayLike<number>; shiftedRows: boolean; shiftedColumns: boolean};

// Side of the squares that remember their grids, and how many fit on each
// side of the city centre. Together they span the city and its near shore;
// the outermost ones also stand for everything beyond.
const square = 64,
 reach = 64,
 span = 2 * reach + 1;
const place = (v: number) => Math.max(0, Math.min(span - 1, Math.floor(v / square) + reach));
const cellSize = (g: Grid) => g.width / (g.columns - 1);

// Castle Hill pulls rows sideways by less than one cell along the retaining
// wall. Intersect the column at fraction a with the actual triangle edges.
function hillHeight(xyz: ArrayLike<number>, g: Grid, col: number, row: number, a: number, z: number) {
 for (let r = Math.max(0, row - 1); r <= Math.min(g.rows - 2, row + 1); r++) {
  const top = (r * g.columns + col) * 3 + 1,
   bottom = top + 3 * g.columns;
  const north = xyz[top + 1] * (1 - a) + xyz[top + 4] * a;
  const south = xyz[bottom + 1] * (1 - a) + xyz[bottom + 4] * a;
  if (z < north || z > south || north === south) continue;
  const diagonal = xyz[bottom + 1] * (1 - a) + xyz[top + 4] * a;
  const middle = xyz[bottom] * (1 - a) + xyz[top + 3] * a;
  if (z === diagonal) return middle;
  if (z < diagonal) {
   const start = xyz[top] * (1 - a) + xyz[top + 3] * a;
   return start + ((middle - start) * (z - north)) / (diagonal - north);
  }
  const end = xyz[bottom] * (1 - a) + xyz[bottom + 3] * a;
  return middle + ((end - middle) * (z - diagonal)) / (south - diagonal);
 }
}

// Reuse the rendered XYZ buffers. The regional mesh also starts with a
// regular grid, followed by extra vertices for the seam around the city.
export class CameraGround {
 // Building the city asks for hundreds of thousands of heights. Look only at
 // the grids near each one, so a small local cut costs nothing elsewhere.
 private squares: Surface[][] = [];
 private x = NaN;
 private z = NaN;
 private floor = 0;
 private lastY = NaN;
 private free = true;
 private inside = false;
 /** Buildings, once loaded. Tours, named views and their transitions ignore them. */
 roofs?: RoofMap;
 /** The last move met a wall and ended somewhere else than asked. */
 blocked = false;

 /** Lowest camera height at the spot last constrained, roofs included. */
 get rest() {
  return this.floor;
 }

 /** Ground or roof, whichever is higher: what a zoom aims at. */
 surface(x: number, z: number) {
  return Math.max(this.height(x, z), this.roofs?.top(x, z) ?? 0);
 }

 add(grid: Grid, xyz: ArrayLike<number>, shiftedRows = false, shiftedColumns = false) {
  keepArray(xyz);
  const {minX, minZ, width, depth, columns, rows} = grid;
  // The metre of margin keeps rounding at a shared edge from hiding a grid.
  for (let i = place(minX - 1); i <= place(minX + width + 1); i++)
   for (let j = place(minZ - 1); j <= place(minZ + depth + 1); j++) {
    const near = (this.squares[i + j * span] ??= []);
    near.push({minX, minZ, width, depth, columns, rows, xyz, shiftedRows, shiftedColumns});
    near.sort((a, b) => cellSize(a) - cellSize(b));
   }
  this.x = NaN;
 }

 height(x: number, z: number) {
  const terrace = terraceHeight(x, z);
  if (terrace !== undefined) return terrace;
  // Grids that can cover the point, finest first.
  const grids = this.squares[place(x) + place(z) * span] ?? [];
  for (let i = 0; i < grids.length; i++) {
   const g = grids[i],
    xyz = g.xyz;
   const dx = x - g.minX,
    dz = z - g.minZ;
   if (dx < 0 || dx > g.width || dz < 0 || dz > g.depth) continue;
   if (g.shiftedColumns) return stripHeight(xyz, g, x, z);
   const u = (dx * (g.columns - 1)) / g.width,
    v = (dz * (g.rows - 1)) / g.depth;
   const col = Math.min(Math.floor(u), g.columns - 2),
    row = Math.min(Math.floor(v), g.rows - 2);
   const a = u - col,
    b = v - row,
    top = 3 * (row * g.columns + col) + 1,
    bottom = top + 3 * g.columns;
   if (g.shiftedRows) {
    const y = hillHeight(xyz, g, col, row, a, z);
    if (y !== undefined) return y;
   }
   // Match PlaneGeometry's diagonal instead of averaging across a ridge.
   const h =
    a + b <= 1
     ? xyz[top] * (1 - a - b) + xyz[top + 3] * a + xyz[bottom] * b
     : xyz[bottom + 3] * (a + b - 1) + xyz[top + 3] * (1 - b) + xyz[bottom] * (1 - a);
   // Surface streets and footways follow the lid over the lower carriageway.
   return Math.max(
    ouestLid(x, z, h),
    croixStreet(x, z) ?? h,
    tertreDeck(x, z) ?? h,
    vauseyonFloor(x, undefined, z) ?? h,
    nidDeck(x, z) ?? h,
    passDeck(x, z) ?? h,
    favargeDeck(x, z) ?? h,
    saarsDeck(x, z) ?? h,
    sablonsDeck(x, z) ?? h
   );
  }
  return 0;
 }

 // Lowest camera height allowed over this spot.
 minimum(x: number, z: number) {
  return Math.max(
   2,
   walkFloor(x, z, this.height(x, z)) + 1.8,
   (hippDeck(x, z) ?? martenetDeck(x, z) ?? falaisesDeck(x, z) ?? bouvierDeck(x, z) ?? chableDeck(x, z) ?? 0) + 1.8
  );
 }

 // Once per destination, bend an obstructed path over the ridge instead of
 // bouncing along every contour. The per-frame floor still catches thin walls.
 arc(from: Point, to: Point) {
  const dx = to.x - from.x,
   dz = to.z - from.z;
  const distance = Math.hypot(dx, dz);
  let lift = 0;
  for (let i = 1; i < 32; i++) {
   const t = i / 32;
   const x = from.x + t * dx,
    z = from.z + t * dz,
    y = from.y + t * (to.y - from.y);
   const deck = tunnelFloor(x, y, z);
   const rise = (deck === undefined ? this.minimum(x, z) : deck + 1.8) - y;
   lift = Math.max(lift, rise / (4 * t * (1 - t)));
  }
  return Math.min(lift, distance * 0.2);
 }

 // Return the lift so flight can translate the aim by the same amount.
 // `placed` is for a caller that did not move the camera itself: a jump of
 // more than 5 m is then a camera set down from outside, not a move to follow.
 constrain(p: Point, scripted: boolean, placed = false) {
  const {x, z} = p,
   from = {x: this.x, y: this.lastY, z: this.z},
   far = Math.hypot(x - from.x, z - from.z),
   within = this.inside;
  let moved = within || far !== 0 || this.free !== scripted,
   roof = -Infinity,
   out = scripted;
  // A hand-made move stops at walls and rests on roofs. The first one after
  // a scripted pose starts from wherever that pose left the camera.
  if (moved && this.roofs && !scripted && !Number.isNaN(this.x + this.lastY)) {
   const {roofs} = this,
    backs = p.y - from.y > far / 5 && !roofs.closed(from, within),
    enters = within ? roofs.fits(from, p, covered) : covered(x, p.y, z);
   if (placed && far > 5) roof = enters ? roof : roofs.move({x, y: p.y, z}, p);
   // A step that leaves a covered way meets the walls and ceiling around it.
   // One that backs up and away from the street does not enter: it rises in
   // front of the building, as at any other wall.
   else if (!enters || (backs && roofs.closed(p))) {
    roof = roofs.move(from, p, within && !backs ? covered : undefined);
    // One stopped on a roof stays there: the way under it may be a passage.
    if (!within && covered(p.x, p.y, p.z)) p.y = Math.max(p.y, roof);
   }
   // It enters by a mouth, not through a house or its roof. A long step may
   // not change passages through the houses either.
   else if (within ? far > 2 : !roofs.closed(from)) roof = roofs.move(from, p, covered);
   // Checked all the way into the open: nothing is left to hold it to. A way
   // under soil has no roof to check against, so its keep must still answer.
   out = !covered(p.x, p.y, p.z) && (!within || roofs.closed(from));
  }
  for (const keep of keeps) keep(p, out, placed, scripted ? undefined : from.y, x, z);
  this.blocked = p.x !== x || p.z !== z;
  // Held short of the goal: the roof there no longer counts.
  if (this.blocked && this.roofs) roof = Math.min(roof, this.roofs.floor(p.x, p.z));
  moved ||= this.blocked;
  const deck = tunnelFloor(p.x, p.y, p.z);
  this.inside = deck !== undefined;
  if (deck !== undefined) {
   this.x = p.x;
   this.z = p.z;
   this.free = scripted;
   this.floor = deck + 1.8;
   const lift = Math.max(0, this.floor - p.y);
   this.lastY = p.y += lift;
   return lift;
  }
  if (moved) {
   this.x = p.x;
   this.z = p.z;
   this.free = scripted;
   this.floor = Math.max(this.minimum(p.x, p.z), roof);
  }
  const requested = p.y,
   gap = requested - this.floor;
  if (scripted && Math.abs(gap) < 1) {
   // Round off entry and exit over a metre on either side of contact.
   // Tours and transitions supply an absolute position on every frame.
   p.y = this.floor + (gap + 1) ** 2 * 0.25;
  } else if (!scripted && this.lastY > requested && this.lastY < this.floor + 1 && this.lastY > this.floor) {
   // Ease the last metre of manual descent. Never integrate a correction
   // while stationary or resist a movement away from the surface.
   const room = this.lastY - this.floor;
   p.y = this.lastY - Math.min(room, (this.lastY - requested) * Math.max(0.12, room));
  } else if (gap < 0) p.y = this.floor;
  this.lastY = p.y;
  return p.y - requested;
 }
}
