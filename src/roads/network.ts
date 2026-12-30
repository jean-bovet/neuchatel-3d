import type {CameraGround} from '../ground/cameraGround';
import {inside, toEdge, type Geography} from '../data/geography';
import {hiddenTunnel, muletsDeck, rimHeight} from './rail';
import {roadOffsets} from '../ground/terrain';
import {Pavements} from './pavements';
import {citySteps} from './citySteps';
import {centreSteps} from './centreSteps';
import {retaining} from './retaining';
import {walkBanks} from './raisedWalks';
import {pathStyle} from './paths';
import {crossingRamp} from './crossings';
import {centreKerbs} from './centreKerbs';
import {centreGaps, centreApproach, onPourtalesSheet, centreSetbacks} from './centralRoads';
import {cocoApproach} from './champCoco';
import {estApproach} from './tunnelEst';
import {monruzApproach} from './monruz';
import {passRibbon} from './monruzPass';
import {slipApproach} from './monruzSlip';
import {rampApproach} from './champCocoRamps';
import {vauseyonApproach} from './vauseyon';
import {easeVauseyon} from './vauseyonJoins';
import {landing, landingWalk} from './suchiezSteps';
import {roulantApproach} from './portRoulant';
import {ouestApproach} from './tunnelOuest';
import {nidApproach} from './nidRamp';
import {falaisesApproach as falaisesWestApproach} from './falaisesWest';
import {serrieresApproach} from './serrieresTunnel';
import {seyonApproach} from './seyon';
import {jeanrenaudApproach} from './jeanrenaud';
import {falaisesSlab} from './falaisesPassage';
import {favargeApproach} from './favargePath';
import {materHautApproach} from './materHautPath';
import {undividedEast, noWalkEast, onMazelSheet, littoral} from './eastRoads';
import {eastKerbs} from './eastKerbs';
import {laneRuns} from './laneRuns';
import {protectedWest, customWest, westApproach, sampleBridgeBank, tivoliLink, tivoliSection} from './westRoads';

type Road = Geography['roads'][number];
const approaches = [
 favargeApproach,
 materHautApproach,
 estApproach,
 monruzApproach,
 slipApproach,
 jeanrenaudApproach,
 seyonApproach,
 serrieresApproach,
 roulantApproach,
 ouestApproach,
 nidApproach,
 falaisesWestApproach,
 vauseyonApproach,
 cocoApproach,
 rampApproach,
 centreApproach
];
function tunnelApproach(road: Road) {
 for (const trim of approaches) road = trim(road);
 return road;
}

// Surveyed roads that step down 16 to 22 cm onto a painted sheet, clear of any
// junction, with the southern limit of the easing. The south end of Chemin de
// Bel-Air (33487161) meets the sheet inside a junction, eased in `joins`.
const sheetJoins = new Map([
 [35536365, Infinity], // Rue de Pain-Blanc
 [35567627, Infinity], // Chemin de Chantemerle
 [35966961, Infinity], // East of Bellevaux
 [33487161, -980]
]);

type Arm = {angle: number; way: Way; at: number; dir: number};
type Way = {
 road: Road;
 width: number;
 walk: number;
 paint: boolean;
 dist: number[];
 offset: number[][];
 cuts: number[][][];
 gaps: number[];
 breaks: Set<number>;
 lanes?: number[][];
};
type Point = {
 x: number;
 z: number;
 nx: number;
 nz: number;
 d: number;
 deck?: number;
 rim?: number;
 taper?: number;
 level?: number;
 ease?: number;
 left?: Point;
 right?: Point;
};
export type Batch = {positions: number[]; colors: number[]; edges: number[]; indices: number[]};

// Use distance along the complete way so a short OSM segment at a corner
// doesn't restart the stripe pattern or shorten a pavement setback.
function sample(w: Way, d: number): Point {
 const {
  dist,
  offset,
  road: {points}
 } = w;
 let i = 1;
 while (i < dist.length - 1 && d > dist[i]) i++;
 const t = (d - dist[i - 1]) / (dist[i] - dist[i - 1] || 1);
 const lerp = (a: number[][], j: number) => a[i - 1][j] + t * (a[i][j] - a[i - 1][j]);
 const x = lerp(points, 0);
 // Surveyed upper road alongside the railway over Rue de Grise-Pierre.
 const deck = w.road.id === 36136125 ? Math.min(1, Math.max(0, (31 - Math.abs(x + 1407)) / 18)) : 0;
 // Surveyed centre heights hold the downhill shoulder above the cutting.
 const profile = w.road.rim;
 // At the edge of a surveyed run fade back to the existing grade.
 const rim = profile && i < profile.length ? profile[i - 1] + t * (profile[i] - profile[i - 1]) : undefined;
 const taper = profile && i === profile.length ? 1 - t : undefined;
 // The south approach to the Mulets bridge falls evenly over its last 25 m,
 // within 6 cm of the survey. Before that the ground stands higher.
 const lip = w.road.id === 32479115 && x < 1915 ? muletsDeck - 0.0614 * (x - 1895.89) : undefined;
 return {
  x,
  z: lerp(points, 1),
  nx: lerp(offset, 0),
  nz: lerp(offset, 1),
  d,
  deck,
  rim: lip ?? (taper ? profile![i - 1] : rim),
  taper,
  // Every point holds the same fields from the start: the loops below read
  // them by the hundred thousand, and mixed objects make each read slower.
  level: undefined,
  ease: undefined,
  left: undefined,
  right: undefined
 };
}

// The painted sheets lie 1.8 cm above their ground, the network 11.5 or 18 cm.
// These streets start 3 cm above it where they leave the sheet, with their
// kerbs level with its own, and climb to the height of the network over 8 m.
const joins: Record<string, number[]> = {
 roulant: [40705398, 30573024, 44680234, 44680235, 1593990708, 374018698],
 serrieres: [157637741, 157637743, 158080365, 35535518],
 bellevaux: [33487161, 39727171, 1589223028]
};
// Rue des Battieux is the network's own again above the Tivoli bridge. The
// join of Rue des Troncs in Peseux, on the far side of the sheet, stays as it is.
// At Bellevaux only the junction of Bel-Air with the west end of the avenue is
// eased here: the avenue's other joins stay as they are.
const apart = (id: number, p: Point) =>
 (id === 157637741 && p.z > 800) ||
 (id === 157637743 && p.x < -2100) ||
 (id === 33487161 && p.z <= -980) ||
 (id === 39727171 && p.x > 1330);

function side(p: Point, s: number): Point {
 return {
  x: p.x + s * p.nx,
  z: p.z + s * p.nz,
  nx: p.nx * s,
  nz: p.nz * s,
  d: p.d,
  deck: p.deck,
  rim: p.rim,
  taper: p.taper,
  level: undefined,
  ease: p.ease,
  left: undefined,
  right: undefined
 };
}

// Outside the high-resolution insets a city-sized mask would be mostly
// empty. Batch road ribbons instead and reuse the pilot kerb profile.
export type Audit = (id: number, kind: 'network' | 'legacy', length: number, start: number) => void;
export function network(g: Geography, ground: CameraGround, batch: Batch, audit?: Audit) {
 const {positions, colors, edges, indices} = batch;
 const ways = new Map<number, Way>(),
  nodes = new Map<string, Arm[]>(),
  radii = new Map<string, number>();
 const paving = new Pavements();
 // Carry both approaches to the Tivoli abutment above the valley floor.
 const excluded = (r: Road, x: number, z: number) =>
  (r.id === 157637741 && z > 825) || (r.id === 32795606 && z < 875) || r.id === tivoliLink
   ? false
   : onPourtalesSheet(r.id!, z) || (!protectedWest.has(r.id!) && g.districts?.some(t => inside(t, x, z, 3)));
 for (const source of g.roads) {
  if (passRibbon(source)) continue;
  // The shared Parcs slab already covers the final segment. Avoid
  // drawing another lane down the side of the gorge underneath it.
  const road =
   source.id === 865754561
    ? {...source, points: source.points.slice(0, -1)}
    : source.id === 158080366 || source.id === tivoliLink
      ? westApproach(source)
      : tunnelApproach(source);
  const {points, kind, id} = road;
  if (!id || points.length < 2 || (road.bridge && road.bridge !== 'no') || hiddenTunnel(road)) continue;
  if (!/^(primary|secondary|tertiary|residential|living_street|unclassified|service|motorway|.*_link)$/.test(kind))
   continue;
  if (g.surfaceAreaIds?.has(id) || id === 31976953 || customWest.has(id)) continue;
  const major = /^(primary|secondary|tertiary)$/.test(kind);
  const avenue = id === 39727171 || id === 974776889;
  // Belleroche is a single lane on a ledge only 4.76 m from Gibraltar.
  // A lane between houses carries its measured width (lane-widths.py).
  // A way that is a lane for part of its length carries runs (laneRuns).
  const lane = typeof road.width === 'number' ? road.width : undefined;
  const width =
   id === 865754595
    ? 5.25
    : id === 386334774 || lane
      ? (lane ?? 3.1) / 2
      : avenue
        ? 3.1
        : major
          ? kind === 'tertiary'
           ? 3
           : 3.5
          : kind === 'residential'
            ? 2.63
            : kind === 'service'
              ? 1.7
              : kind === 'motorway'
                ? 3.5
                : 2.1;
  const dist = [0];
  for (let i = 1; i < points.length; i++)
   dist.push(dist[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const closed = String(points[0]) === String(points.at(-1));
  const walk =
   closed ||
   id === 386334774 ||
   lane ||
   noWalkEast.has(id) ||
   protectedWest.has(id) ||
   (!major && !/^(residential|living_street)$/.test(kind))
    ? 0
    : avenue
      ? 1.45
      : major
        ? 1.42
        : 1.12;
  const paint =
   major && id !== 865754595 && !closed && !centreGaps.has(id) && !undividedEast.has(id) && !protectedWest.has(id);
  const way: Way = {
   road,
   width,
   walk,
   paint,
   dist,
   offset: roadOffsets(points, width),
   cuts: [[], []],
   gaps: [],
   breaks: new Set(dist)
  };
  // Taper from the 13.6 m painted avenue to the narrower Faubourg du Lac junction.
  if (id === 321474664) way.offset[0] = way.offset[0].map(v => (v * 6.8) / width);
  if (id === 51622182) way.offset[0] = [0, -6.07];
  // The Tivoli link keeps the section of its bridge past both street mouths.
  if (id === tivoliLink) Object.assign(way, tivoliSection, {offset: roadOffsets(points, tivoliSection.width)});
  ways.set(id, way);
  points.forEach(([x, z], i) => {
   const key = String(points[i]),
    arms = nodes.get(key) ?? [];
   for (const dir of [-1, 1]) {
    const q = points[i + dir];
    if (q && Math.abs(dist[i + dir] - dist[i]) > 0.02)
     arms.push({angle: Math.atan2(q[1] - z, q[0] - x), way, at: dist[i], dir});
   }
   nodes.set(key, arms);
  });
  laneRuns(way, nodes, roadOffsets);
 }
 // The road approaches meet the short overpass at the original rim,
 // not the newly resolved railway floor beneath the deck.
 const y = (x: number, z: number, deck = 0) => {
  const h = ground.height(x, z);
  if (deck) return h + (47.7 - h) * deck + 0.115;
  // The oblique kerbs still cross the cut there. Up to 3.3 m from the track their
  // faces hang above it. Farther out they reach down to the bank.
  const over = Math.abs(x - 1895) < 12 && Math.abs(0.364 * (x - 1895.08) + 0.931 * (z + 1330.52)) < 3.3;
  return (over ? Math.max(h, rimHeight(x, z, h)) : h) + 0.115;
 };
 // The shoulder, crown, asphalt and kerbs all meet at the same three points
 // of a cross-section. Look each one up once and share it between them.
 const level = (p: Point) => (p.level ??= y(p.x, p.z) - 0.115 * (p.ease ?? 0));
 // Few streets ease onto a sheet. Find theirs once, not at every point of the city.
 const eased = new Map(g.districts?.flatMap(t => (joins[t.name] ?? []).map(id => [id, t] as const)));
 const station = (w: Way, d: number) => {
  const p = sample(w, d),
   t = eased.get(w.road.id!);
  if (t && !apart(w.road.id!, p)) {
   // The drive beside Rue de Tivoli takes 4 m: the ground outside comes closer to it.
   const run = w.road.id === 1593990708 ? 4 : 8;
   p.ease = Math.max(0, Math.min(1, (toEdge(t, p.x, p.z) - 3) / run + 1));
   if (p.rim !== undefined) p.rim -= 0.115 * p.ease;
  }
  // The network takes Rue des Battieux over from the Serrières sheet at z 825.
  // There the sheet follows its ground, 10 cm under the surveyed heights.
  if (w.road.id === 157637741 && p.z >= 824.9 && p.z < 833) {
   p.ease = Math.min(0.95, (833 - p.z) / 8);
   if (p.rim !== undefined) p.rim += (ground.height(p.x, p.z) - 0.115 - p.rim) * p.ease;
  }
  return p;
 };
 const flank = (p: Point, s: number) => (s > 0 ? (p.left ??= side(p, 1)) : (p.right ??= side(p, -1)));
 const surface = (p: Point) => {
  const h = p.deck ? y(p.x, p.z, p.deck) : level(p);
  return p.rim === undefined ? h : h + Math.max(0, p.rim + 0.115 - h) * (p.taper ?? 1);
 };
 // A sheet follows its ground, a little below the survey. Let a surveyed road
 // come down to that ground with the easing.
 const settle = (w: Way, p: Point) => {
  if (!p.ease || p.rim === undefined || !sheetJoins.has(w.road.id!)) return p;
  // Bel-Air south crosses the edge at a slant: its north side arrives earlier.
  const south = w.road.id === 33487161 && p.z > -980;
  p.rim -= Math.max(0, surface(p) - level(p)) * Math.min(1, p.ease * (south ? 1.3 : 1));
  return p;
 };
 function vertex(p: Point, stripe = 0, lift = 0) {
  const i = positions.length / 3;
  positions.push(p.x, surface(p) + lift - (lift - 0.03) * (p.ease ?? 0), p.z);
  colors.push(0.122, 0.13, 0.125);
  edges.push(stripe, p.d);
  return i;
 }
 // Retain the downhill edge on exposed banks. Follow the same breaks
 // as the kerb, keeping the stone cap clear of junctions and crossings.
 const banks: number[][] = [];
 let previous: number[] = [];
 function curb(p: Point, width: number, join?: boolean) {
  // Lower the kerb to the asphalt where it narrows to nothing.
  const rise = 0.018 + 0.102 * Math.min(crossingRamp(p.x, p.z), 4 * width - 0.4);
  // The island on Place de la Fontaine is too small for two pavements.
  if (Math.hypot(p.x + 2969.3, p.z - 354.9) < 5.6) width = 0.4;
  const scale = width / (Math.hypot(p.nx, p.nz) || 1);
  const dx = p.nx * scale,
   dz = p.nz * scale,
   h = surface(p);
  // Positive back heights lift the outer edge on uphill banks.
  const delta = y(p.x + dx, p.z + dz, p.deck) - 0.115 * (p.ease ?? 0) - h;
  paving.add(p.x, h, p.z, p.d, dx, dz, rise, delta > 0.06 ? delta : Math.min(-0.16, delta - 0.16));
  if (join !== undefined) {
   const drop = rise > 0.11 ? -delta : 0;
   const edge = [p.x + dx, p.z + dz, h, p.d, dx / width, dz / width, drop];
   if (join && Math.max(drop, previous[6]) >= 0.5) banks.push(previous, edge);
   previous = edge;
  }
 }
 function cut(a: Arm, s: number, length: number) {
  const {way: w, at, dir} = a;
  const end = Math.max(0, Math.min(w.dist.at(-1)!, at + dir * length));
  w.cuts[s * dir > 0 ? 1 : 0].push([Math.min(at, end), Math.max(at, end)]);
  w.breaks.add(end);
  return settle(w, side(station(w, end), s * dir));
 }
 // Sort the arms around a shared node. Each adjacent pair contributes
 // one rounded corner, never a strip of pavement across the junction.
 for (const [key, arms] of nodes) {
  if (!arms.length) continue;
  const first = arms[0],
   center = settle(first.way, station(first.way, first.at));
  if (excluded(first.way.road, center.x, center.z)) continue;
  // The Stand footpath continues straight from the end of the service
  // lane. A junction setback here leaves 1.7 m of grass between them.
  if (arms.length === 1 && first.way.road.id === 1589182577 && first.at === 0) continue;
  // The steps below the garden wall run along the edge of the yard of
  // Belleroche. A setback of half its width would swallow them.
  if (arms.length === 1 && first.way.road.id === 386334777) continue;
  // Lower Râteau continues straight across the open side of the
  // Raffinerie corner. The usual setback leaves 2.1 m unpaved.
  if (key !== '9.89,-259.21') radii.set(key, Math.max(...arms.map(a => a.way.width)));
  if (arms.length < 2 || (arms.length === 2 && arms[0].way === arms[1].way)) continue;
  // A portal split on a bend is still one street. Use the same mitre on
  // both ways to close the outside pavement as well as the inner kerb.
  const ledge = arms.length === 2 && arms.some(a => a.way.road.id === 386334774);
  // Rue du Lac in Peseux is also split, at Rue Jämes-Paris, at a drive
  // and where it becomes Place de la Fontaine. Join its two halves there.
  const lac = arms.some(a => a.way.road.id === 1485281222 || a.way.road.id === 374364468),
   // The square runs straight on into its exit, where its own lane turns back.
   exit = arms.some(a => a.way.road.id === 39438443),
   pair = lac ? arms.filter(a => a.way.walk && a.way.road.id !== 1485281220 && !(exit && a.dir === 1 && a.at)) : arms,
   through = lac && pair.length === 2;
  // Rue des Tunnels (39267344, 1312964410) bends by a degree between its two
  // halves above the A5, and Rue du Suchiez (43967213, 1333517363) by 14° below its steps.
  // The two lower Gare arms also share a mitre beneath the separate station apron.
  const bend = (key === '-1434.05,184.94' || key === '-1852.43,62.53' || key === '345.49,-603') && arms.length === 2;
  if (
   ledge ||
   through ||
   bend ||
   (arms.length === 2 &&
    arms.some(a => a.way.road.tunnel === 'yes') &&
    first.way.width === arms[1].way.width &&
    first.way.walk === arms[1].way.walk)
  ) {
   const place = (a: Arm) => a.way.dist.indexOf(a.at),
    neighbour = (a: Arm) => a.way.road.points[place(a) + a.dir];
   const joint = roadOffsets(
    [neighbour(pair[0]), [center.x, center.z], neighbour(pair[1])],
    ledge ? 1.55 : first.way.width
   )[1];
   pair.forEach((a, i) => {
    a.way.offset[place(a)] = joint.map(v => v * a.dir * (i ? 1 : -1));
   });
   if (arms.length === 2) continue;
  }
  // Chemin Henri-Spinner has no pavement, but SWISSIMAGE shows its mouth on
  // Chemin de Maujobia about 10 m wide. Round both corners of the pavement
  // into it, and leave the one opposite whole.
  const mouth = key === '-1370.77,-282.69',
   raised = mouth ? 0.05 : 0;
  arms.sort((a, b) => a.angle - b.angle);
  if (arms.filter(a => a.way.road.kind !== 'service').length > 2) for (const {way, at} of arms) way.gaps.push(at);
  for (let i = 0; i < arms.length; i++) {
   const a = arms[i],
    b = arms[(i + 1) % arms.length];
   const angle = b.angle - a.angle + (i === arms.length - 1 ? Math.PI * 2 : 0);
   // The two square ends at Serre leave the outside of the turn open.
   const outer = key === '374.73,-476.95' && angle > Math.PI;
   if ((!outer && angle > (through ? 3.05 : Math.PI + 0.15)) || angle < 0.08) continue;
   const sin = Math.max(0.15, Math.sin(angle)),
    cos = Math.cos(angle);
   const setback = (u: Arm, v: Arm) => Math.min(10, Math.max(0, (v.way.width + u.way.width * cos) / sin));
   if ((!a.way.walk && !b.way.walk) || (mouth && angle > 3.05)) continue;
   const corner = mouth || (a.way.walk && b.way.walk);
   const run = corner ? Math.min(2.8, Math.max(0, (Math.PI - angle) * 1.7)) : 0;
   const ta = outer ? 0 : setback(a, b),
    tb = outer ? 0 : setback(b, a);
   const start = cut(a, 1, ta + run),
    end = cut(b, -1, tb + run);
   if (
    angle < 1.1 &&
    [a, b].some(arm => arm.way.road.id === 33487161) &&
    [a, b].some(arm => arm.way.road.id === 39727171)
   )
    continue;
   if (!corner || angle < 0.45 || (!outer && angle > 3.05)) continue;
   const cx = outer ? start.x + end.x - center.x : center.x + Math.cos(a.angle) * ta - Math.sin(a.angle) * a.way.width;
   const cz = outer ? start.z + end.z - center.z : center.z + Math.sin(a.angle) * ta + Math.cos(a.angle) * a.way.width;
   if (Math.hypot(start.x - cx, start.z - cz) > 5 || Math.hypot(end.x - cx, end.z - cz) > 5) continue;
   const origin = vertex(center, 0, raised);
   paving.breakPath();
   let prev = start,
    along = 0;
   for (let j = 0; j <= 6; j++) {
    const t = j / 6,
     u = 1 - t;
    const x = u * u * start.x + 2 * u * t * cx + t * t * end.x,
     z = u * u * start.z + 2 * u * t * cz + t * t * end.z;
    along += Math.hypot(x - prev.x, z - prev.z);
    // Carry the surveyed floor through the corner fan as well as its kerb.
    const rim =
     start.rim !== undefined || end.rim !== undefined ? u * surface(start) + t * surface(end) - 0.115 : undefined;
    const p = {
     x,
     z,
     nx: u * start.nx + t * end.nx,
     nz: u * start.nz + t * end.nz,
     d: along,
     rim,
     ease: u * (start.ease ?? 0) + t * (end.ease ?? 0)
    };
    const k = vertex(p, 0, raised);
    if (j) indices.push(origin, k, k - 1);
    curb(p, Math.max(0.1, u * a.way.walk + t * b.way.walk));
    prev = p;
   }
  }
 }
 for (const w of ways.values()) {
  const {road, dist, breaks, gaps} = w;
  // The forest track above Chemin Gabriel meets the north kerb 5.54 m
  // along the loop, measured where their two offset edges intersect.
  if (road.id === 967355127) {
   breaks.add(5.54);
   w.cuts[0].push([0, 5.54]);
  }
  // SWISSIMAGE shows no kerb in the last 4.6 m of Rue de la Coquemène, where
  // the terrace above Serrières harbour opens onto the asphalt (553052871).
  if (road.id === 35535518) {
   const mouth = dist.at(-1)! - 4.6;
   breaks.add(mouth);
   w.cuts[1].push([mouth, dist.at(-1)!]);
  }
  // Nor across Passage du Temple, over the first 6 m of Rue Guillaume-Farel.
  if (road.id === 32795606) {
   breaks.add(6);
   w.cuts[1].push([0, 6]);
  }
  // Rue Martenet has no pavement at the foot of the wall under Chemin-Vieux.
  if (road.id === 44680235) {
   breaks.add(222);
   w.cuts[0].push([222, dist.at(-1)!]);
  }
  // Where the wall ends the two streets run together without one.
  if (road.id === 44680234) w.cuts[1].push([282, dist.at(-1)!]);
  // The yard of Belleroche is open to the lane on the ledge.
  if (road.id === 386334777) {
   breaks.add(2.8);
   for (const cuts of w.cuts) cuts.push([2.8, dist.at(-1)!]);
  }
  const steps = road.id === 1333517363;
  if (steps) for (const [d] of landing) breaks.add(d);
  // The bank above Maujobia creases between two sections here.
  if (road.id === 44680663) breaks.add(321);
  if (road.id === 157637741) breaks.add(366.7);
  const inLane = (d: number) => !!w.lanes?.some(([a, b]) => d > a && d < b);
  // The paired carriageways above the Falaises tunnel cross a steep
  // terrain seam. Sample both halves and keep the old strip clearance.
  const crease = road.id === 40189254 || road.id === 706206931 || littoral.has(road.id!);
  // Recorbe, Gratte-Semelle and both Tertre lanes cross diagonal terrain creases.
  const serviceBank = road.id === 33282437 || road.id === 94403168 || road.id === 90926373 || road.id === 117527569;
  const ridge =
   road.id === 26699603 || crease || road.id === 26211758 || road.id === 1589223028 || road.id === 36136021;
  const hillside =
   road.rim?.length === road.points.length ||
   road.id === 736304491 || // Rue du Stand over the crest at Trembley.
   road.id === 1315428528 ||
   road.id === 35479273 ||
   road.id === 27157858 ||
   road.id === 37884642 ||
   road.id === 49508397;
  const lift = road.id !== 26699603 && (ridge || hillside) ? 0.065 : 0;
  // At Mont-Riant and Mail the diagonal edge cuts through a steep bank.
  // Use the same cross-sections as a bridge abutment just around the join.
  const seam = road.id === 374020233 ? -1110 : road.id === 974776889 ? -830 : undefined;
  for (let i = 1; i < dist.length; i++) {
   const span = dist[i] - dist[i - 1];
   const [x, z] = road.points[i];
   const count = Math.ceil(
    span /
     // The inland bank cuts diagonally across the Quai du Port ramp.
     (road.id === 117527569 || (road.id === 37299405 && i === 1)
      ? 1.1
      : serviceBank
        ? 1.45
        : ridge
          ? 1.8
          : Math.abs(x) < 1100 && Math.abs(z) < 1000
            ? 2.6
            : 4.6)
   );
   for (let j = 0; j < count; j++) {
    const d = dist[i - 1] + (span * j) / count;
    if (j) breaks.add(d);
    // Follow the grade change at an inset and overlap its diagonal edges.
    const p = sample(w, d);
    if (g.districts?.some(t => inside(t, p.x, p.z, -8) && !inside(t, p.x, p.z, 9))) {
     const n = Math.ceil((span / count) * (seam !== undefined && Math.abs(p.z - seam) < 14 ? 3 : 1));
     for (let k = 1; k < n; k++) breaks.add(d + ((span / count) * k) / n);
    }
   }
  }
  centreSetbacks(road.id!, dist.at(-1)!, w.cuts, breaks);
  // Sample the crest on the first Grands-Pins bend without changing its rim.
  if (road.id === 31739258) for (let d = 9; d <= 17; d += 0.5) breaks.add(d);
  if (road.id === 32017342) gaps.push(1);
  if (road.id === 32275867) gaps.push(dist.at(-1)!);
  // Follow the toe of the Stand bank as it turns into the service lane.
  if (road.id === 51870994) for (let d = 1; d <= 15; d++) breaks.add(dist.at(-1)! - d);
  const bank = sampleBridgeBank(road.id!, dist.at(-1)!, breaks);
  const samples = [...breaks].sort((a, b) => a - b).map(d => station(w, d));
  const south = sheetJoins.get(road.id!);
  if (south !== undefined && road.rim?.length === road.points.length)
   for (const p of samples) {
    if (p.z > south) continue;
    const ease = Math.min(1, Math.max(...(g.districts ?? []).map(t => (toEdge(t, p.x, p.z) + 5) / 8)));
    if (ease > 0)
     for (const q of [p, flank(p, 1), flank(p, -1)]) {
      q.level = level(q) - 0.115 * ease;
      q.rim! -= 0.115 * ease;
      q.ease = ease;
     }
   }
  easeVauseyon(road.id!, samples, flank, surface, ground, w.cuts);
  if (road.id === 51622182) {
   // Match the existing Godet sheet over the rail cutting. The outer
   // edge is higher than the approach, especially beside the tram.
   for (const p of samples) {
    if (p.d >= 9) break;
    for (const q of [p, flank(p, -1), flank(p, 1)]) {
     const t = Math.max(0, Math.min(1, (q.z - 53.49 + 5) / 9));
     const sheet = 4.52 + 0.525 * t * t * (3 - 2 * t);
     const h = level(q);
     q.level = h + Math.max(0, sheet - h) * (1 - p.d / 9);
    }
   }
  }
  const port = road.id === 37299405 || road.id === 113470165;
  if (port) {
   // Ease the asphalt towards the painted approaches on both sides.
   for (const p of samples) {
    p.ease = 0.65;
    p.rim! -= 0.115;
   }
  }
  // Across the fork the wider approach meets a straight, raised section
  // without a crown. Extend that same line to both edges of the approach.
  if (road.id === 51870994 && ways.has(36914255)) {
   const upper = ways.get(36914255)!;
   const start = sample(upper, 0),
    end = samples.at(-1)!,
    left = surface(flank(start, 1)),
    right = surface(flank(start, -1)),
    ratio = w.width / upper.width;
   const rise = (left + right) / 2 + 0.065 - level(end);
   // Ease the extra clearance over the last three metres.
   for (const p of samples) if (end.d - p.d < 3) p.level = level(p) + rise * (1 - (end.d - p.d) / 3);
   end.nx = start.nx * ratio;
   end.nz = start.nz * ratio;
   for (const s of [-1, 1]) flank(end, s).level = level(end) + (s * ratio * (left - right)) / 2;
  }
  // Support the downhill shoulder on steep banks. Keep the correction
  // away from junctions and the ends of surveyed sections.
  if (road.rim && w.walk) {
   const joins = new Set([0, dist[road.rim.length - 1], ...w.cuts.flat(2)]);
   road.points.forEach((p, i) => {
    if (nodes.get(String(p))!.length > 2) joins.add(dist[i]);
   });
   // Allow a 20 cm rise to the uphill kerb. Limit the support to
   // 80 cm above the existing lane and 1.5 m above the survey.
   const base = samples.map(p => p.rim);
   for (const p of samples) {
    if (p.rim === undefined || p.taper !== undefined || joins.has(p.d)) continue;
    const edge = Math.max(level(flank(p, 1)), level(flank(p, -1))) - 0.115;
    // A lane has no kerb to take that rise.
    const rise = inLane(p.d) ? 0 : 0.2;
    if (edge <= p.rim + rise) continue;
    const held = Math.min(edge - rise, surface(p) - 0.115 + 0.8, p.rim + 1.5);
    // The centre comes down to the ground again where a painted sheet starts.
    // Chemin de la Papeterie lets go sooner: its downhill edge stood 26 cm over the corner.
    const ease = Math.min(1, (p.ease ?? 0) * (road.id === 158080365 ? 2 : 1));
    p.rim = south === undefined ? held + (p.rim - held) * ease : held;
   }
   // Limit the added height from both approaches. Preserve survey
   // grades where the road itself is steeper than this transition.
   for (const step of [1, -1])
    for (let i = step > 0 ? 1 : samples.length - 2; i >= 0 && i < samples.length; i += step) {
     const p = samples[i],
      q = samples[i - step];
     if (p.rim !== undefined && q.rim !== undefined)
      p.rim = Math.max(base[i]!, Math.min(p.rim, q.rim + 0.16 * Math.abs(p.d - q.d)));
    }
   for (const p of samples) if (p.left) p.left.rim = p.right!.rim = p.rim;
   for (const p of samples) if (p.ease) for (const q of [p, flank(p, 1), flank(p, -1)]) settle(w, q);
  }
  // The lane 86914149 needs its centre to meet the crown of Chemin des Ravières.
  const middle =
   ridge || road.id === 86914149 || (w.width > 2.1 && !(undividedEast.has(road.id!) && noWalkEast.has(road.id!)));
  const usable = (p: Point, q: Point) => q.d - p.d > 0.01 && !excluded(road, (p.x + q.x) / 2, (p.z + q.z) / 2);
  // On planar ground the side vertices already describe the crown.
  // Share each row across both spans so transitions never leave a crack.
  // Keep the centre on Matile where the downhill kerb changes grade.
  const crown = (p: Point) =>
   // Keep the surveyed centre even where the inland edge rises up
   // the bank. A chord between the edges would lift it by up to 60 cm.
   port ||
   (middle &&
    (w.paint ||
     ridge ||
     road.id === 374364465 || // Avenue Fornachon has no paint but keeps its centre.
     (road.id === 32904657 && Math.abs(p.x - 742) < 11) ||
     Math.abs(level(p) - (level(flank(p, 1)) + level(flank(p, -1))) / 2) > 0.015));
  let last = -1,
   painted = false,
   previousCrown = false,
   bankRow = -1;
  // Ease the common end of the Pommier ribbon and kerbs under the setts.
  if (road.id === 24959531) {
   const end = sample(w, dist.at(-1)!);
   end.rim = undefined;
   end.ease = 0.65;
   samples[samples.length - 1] = end;
  }
  for (let i = 1; i < samples.length; i++) {
   const p = samples[i - 1],
    q = samples[i];
   // The ground dips between Avenue de Bellevaux and the south end of Bel-Air.
   const dip = road.id === 39727171 && !!(p.ease || q.ease);
   if (!usable(p, q)) {
    last = bankRow = -1;
    continue;
   }
   audit?.(road.id!, 'network', q.d - p.d, p.d);
   // Place de la Fontaine turns back sharply at its exit. The exit and the
   // rounded corner already pave these two metres, where the strip would fold.
   if (road.id === 374364468 && p.d >= dist[5] && q.d <= dist[6]) {
    last = bankRow = -1;
    continue;
   }
   const paint =
    w.paint && !onMazelSheet(road.id!, (p.x + q.x) / 2) && !gaps.some(d => Math.abs((p.d + q.d) / 2 - d) < 5);
   // The banks also cut diagonally across the lanes. Sample across
   // those few metres at the same spacing as along the road.
   if (
    serviceBank ||
    (bank !== undefined && Math.abs((p.d + q.d) / 2 - bank) < (road.id === 36136125 ? 60 : 14)) ||
    (seam !== undefined && Math.abs((p.z + q.z) / 2 - seam) < 7) ||
    (road.id === 49508397 && Math.abs(p.x - 557) < 10) ||
    (road.id === 32148543 && Math.abs(p.x + 713) < 8) ||
    (road.id === 1315428528 && Math.abs(p.x + 682) < 9) ||
    (road.id === 35479273 && Math.abs(p.x - 1070) < 9) ||
    // Rue Martenet beside the end of Chemin-Vieux, which stands 0.4 m higher.
    (road.id === 44680235 && p.x > -1592) ||
    dip
   ) {
    // The narrow service lanes need fewer samples than the bridge banks.
    const half = serviceBank ? 2 : 7;
    // The first row on Rue Martenet meets the plain section before it without a gap.
    const row = (p: Point, plain = false) => {
     const first = positions.length / 3;
     // The last downhill shoulder at Recorbe and the Tertre service
     // bend need the same clearance as other hillside ribbons.
     const clearance =
      (road.id === 33282437 && p.x < 576) || (road.id === 90926373 && p.x < 185) ? 0.065 : hillside ? lift : 0;
     for (let j = half; j >= -half; j--) {
      const q = side(p, j / half),
       t = Math.abs(j) / half;
      if (plain || dip) {
       const chord = surface(p) * (1 - t) + surface(flank(p, j)) * t;
       // Straight across, then along the ground as the avenue comes down to it.
       q.level = plain ? chord : chord + (level(q) - chord) * (p.ease ?? 0);
       q.rim = undefined;
      }
      vertex(q, paint ? -10 + (w.width * j) / half : 0, clearance);
     }
     return first;
    };
    const a = bankRow < 0 || painted !== paint ? row(p, road.id === 44680235) : bankRow,
     b = row(q);
    for (let j = 0; j < 2 * half; j++) indices.push(a + j, b + j, a + j + 1, b + j, b + j + 1, a + j + 1);
    bankRow = b;
    last = -1;
    painted = paint;
    continue;
   }
   bankRow = -1;
   const row = (p: Point, hasCrown: boolean) => {
    const k = vertex(flank(p, 1), paint ? -10 + w.width : 0, lift);
    if (hasCrown) vertex(p, paint ? -10 : 0, lift);
    vertex(flank(p, -1), paint ? -10 - w.width : 0, lift);
    return k;
   };
   const fresh = last < 0 || painted !== paint;
   const ca = fresh ? crown(p) : previousCrown,
    cb = crown(q);
   const a = fresh ? row(p, ca) : last,
    b = row(q, cb);
   if (cb && !ca) indices.push(a, b, b + 1, a, b + 1, a + 1, a + 1, b + 1, b + 2);
   else {
    indices.push(a, b, a + 1, b, b + 1, a + 1);
    if (ca) indices.push(a + 1, b + 1, a + 2);
    if (cb) indices.push(b + 1, b + 2, a + 2);
   }
   last = b;
   painted = paint;
   previousCrown = cb;
  }
  // Lanes without a footway still need a retaining face at exposed edges.
  if (!w.walk && !road.rim) continue;
  for (const s of [-1, 1]) {
   const cuts = w.cuts[s > 0 ? 1 : 0];
   // The last bend joins the Prébarreau bridge, painted on the Écluse sheet.
   if (road.id === 65537902) cuts.push([dist.at(-1)! - (s < 0 ? 13 : 6), dist.at(-1)!]);
   // Bel-Air and Bellevaux merge almost parallel across the inset edge.
   // Leave the shared throat free of facing kerbs on both approaches.
   if (road.id === 33487161 && s < 0) cuts.push([dist.at(-1)! - 14, dist.at(-1)!]);
   if (road.id === 39727171 && s > 0) {
    const at = dist[road.points.findIndex(([x, z]) => x === 1307.43 && z === -919.98)];
    if (at !== undefined) cuts.push([at - 13, at + 1]);
   }
   paving.breakPath();
   let connected = false;
   for (let i = 1; i < samples.length; i++) {
    const p = samples[i - 1],
     q = samples[i],
     d = (p.d + q.d) / 2;
    if (!usable(p, q) || onMazelSheet(road.id!, (p.x + q.x) / 2) || cuts.some(([a, b]) => d >= a && d <= b)) {
     paving.breakPath();
     connected = false;
     continue;
    }
    if (!w.walk || (road.id === 86127843 && d > dist.at(-2)!) || inLane(d)) {
     const edge = (p: Point) => {
      const a = flank(p, s),
       h = surface(a),
       drop = falaisesSlab(a.x, a.z) ? 0 : h - ground.height(a.x, a.z),
       // The cap of the wall under Chemin-Vieux keeps its full width where the lane narrows.
       full = road.id === 44680234 ? Math.hypot(a.nx, a.nz) : w.width;
      return [a.x, a.z, h, a.d, a.nx / full, a.nz / full, drop];
     };
     const a = edge(p),
      b = edge(q);
     if (Math.max(a[6], b[6]) > 0.3) banks.push(a, b);
     if (connected) paving.breakPath();
     connected = false;
     continue;
    }
    const walk = (p: Point) => {
     // Carry the existing kerb back to the paths on the Sablons apron.
     if (road.id === 625276406 && s < 0) return w.walk + Math.max(0, Math.min(2.2, p.x - 393, 411 - p.x));
     return steps && s > 0 ? landingWalk(p.d) : w.walk;
    };
    if (!connected) {
     // The pavement starts at kerb width beside the Maujobia lane (1154058125)
     // so its square end does not stand on the asphalt.
     const a = flank(p, s),
      atLane = Math.abs(a.x + 1300.8) + Math.abs(a.z + 324.81) < 0.1;
     curb(a, atLane ? 0.24 : walk(p), false);
    }
    curb(flank(q, s), walk(q), true);
    connected = true;
   }
  }
 }
 eastKerbs(g, paving, ways);
 centreKerbs(paving, ground);
 walkBanks(g, ground, banks, pathStyle, roadOffsets);
 for (let i = 0; i < banks.length; i++) {
  if (!(i % 2)) paving.breakPath();
  const [x, z, h, d, n, m, drop] = banks[i];
  const cap = drop >= 0.5 && banks[i + (i % 2 ? 1 : -1)] === banks[i];
  paving.add(x - n * 0.22, h - 0.26, z - m * 0.22, d, n * 0.26, m * 0.26, cap ? 0.5 : 0.34, -Math.max(0.1, drop));
 }
 // The Charles-Knapp sheet has no network node at the stair head.
 radii.set('53.75,-848.65', 3.1);
 centreSteps(g, ground, batch, radii, audit);
 citySteps(g, ground, paving, radii);
 retaining(ground, paving);
 const mesh = paving.mesh();
 mesh.name = 'Street pavements';
 return {ways, mesh, radii};
}
