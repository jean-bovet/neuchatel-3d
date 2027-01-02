import type {Geography} from '../../data/geography';
import type {Edge, Point, TrafficNetwork} from '../network';

export type Road = Geography['roads'][number];
export type Fleet = 'car' | 'bicycle';
export type Surface = (x: number, z: number, edge: Edge) => number;

// Split or reclassified ways in the newer routing extract. Only the first two
// coincide exactly. Keep the partly unmapped service spur off the screen.
const aliases = new Map([
 [1485281221, 1485281220],
 [1594725108, 39752833],
 [1594817129, 967635175],
 [1594817132, 385037284],
 [1597627861, 39753035]
]);
export function roadId(edge: Edge) {
 return aliases.get(edge.way) ?? edge.way;
}

export function density(edge: Edge, mode: Fleet) {
 if (mode === 'bicycle') {
  if (edge.way === 39750461) return 5;
  if (edge.cycle || edge.kind === 'cycleway') return 2.2;
  return /^(footway|path|pedestrian)$/.test(edge.kind) ? 1.1 : 0.55;
 }
 if (/^(motorway|primary)/.test(edge.kind)) return 4;
 if (/^(secondary|tertiary)/.test(edge.kind)) return 2;
 return edge.kind === 'service' ? 0.25 : 0.85;
}

export function speed(edge: Edge, mode: Fleet) {
 if (mode === 'bicycle') return edge.kind === 'footway' ? 3.6 : 5.2;
 if (edge.roundabout) return 5;
 if (edge.kind === 'motorway') return 22;
 if (/^(primary|secondary|motorway_link)/.test(edge.kind)) return 11;
 return /^(service|living_street)$/.test(edge.kind) ? 4 : 7.5;
}

// What a point of a path can be: the node of a junction, or the place where
// the trip joins its first street or leaves its last, with the metres
// along that street.
interface Known {
 junction?: number;
 gate?: 'joins' | 'leaves';
 along?: number;
 // Whether the trip turns left there, across the other direction.
 left?: boolean;
}
type Knot = Point & Known & {edge: Edge; distance: number};
// Metres under which two points are one place.
const same = 0.001;
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
function mix(a: Point, b: Point, t: number) {
 return {x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t};
}

// Metres from the mapped axis to the side of the street.
export function halfWidth(edge: Edge, road: Road | undefined) {
 return typeof road?.width === 'number'
  ? road.width / 2
  : /^(primary|secondary|motorway)$/.test(edge.kind)
    ? 3.5
    : edge.kind === 'tertiary'
      ? 3
      : edge.kind === 'residential'
        ? 2.63
        : 1.7;
}

// Metres to the right of the mapped axis.
export function offset(edge: Edge, bike: boolean, road: Road | undefined, twoWay: boolean) {
 if (edge.roundabout) return bike ? 1.05 : 0;
 if (/^(footway|pedestrian|cycleway|path|track)$/.test(edge.kind)) return twoWay ? 0.55 : 0;
 const half = halfWidth(edge, road);
 if (bike) return Math.max(0.4, half - (edge.cycle ? 0.48 : 0.68));
 if (!twoWay && edge.lanes < 2) return 0;
 return Math.min(half - 1, half * 0.48) - (edge.busLanes || edge.cycle === 'lane' ? 0.32 : 0);
}

// Where a trip joins its first edge and leaves its last, in metres along
// each. `lead` is the path off the street, a driveway for instance: its
// first point is on the street, the others are driven before or after.
export interface Ends {
 from?: {distance: number; lead?: Point[]};
 to?: {distance: number; lead?: Point[]};
}

// Offset before rounding. Join the two offset endpoints halfway across a
// junction and trim adjacent straights for a quadratic turn, in travel order.
export function pathFor(
 steps: Edge[],
 mode: Fleet,
 network: TrafficNetwork,
 roads: Map<number, Road>,
 ends: Ends = {}
) {
 const raw: Knot[] = [];
 // The knot of the first mapped point of the first and of the last edge,
 // and the mapped points themselves.
 let firstPoints: Point[] = [],
  lastPoints: Point[] = [],
  lastBase = 0;
 for (const edge of steps) {
  const twoWay = network.nodes[edge.to].outgoing.some(e => e.section === edge.section && e.id !== edge.id);
  const side = offset(edge, mode === 'bicycle', roads.get(roadId(edge)), twoWay);
  // Rue du Vauseyon was resurveyed between extracts. Follow the rendered
  // three-piece carriageway through the bend, preserving the graph ends.
  let pts = edge.points;
  if (edge.way === 1597627861 && roads.has(39753035) && roads.has(865754559)) {
   const bends = [...roads.get(39753035)!.points.slice(1), ...roads.get(865754559)!.points.slice(1)];
   if (!edge.forward) bends.reverse();
   pts = [pts[0], ...bends.map(([x, z]) => ({x, z})), pts[pts.length - 1]];
  }
  if (!raw.length) firstPoints = pts;
  lastPoints = pts;
  lastBase = Math.max(0, raw.length - 1);
  for (let i = 0; i < pts.length; i++) {
   const a = pts[Math.max(0, i - 1)],
    b = pts[Math.min(i + 1, pts.length - 1)],
    scale = side / (gap(a, b) || 1);
   let {x, z} = pts[i];
   if (edge.way === 39750461) {
    // The raised Osterwald strip is parallel to, but south of, the OSM line.
    const shift = -14.94 - ((x - 116) * 0.54346 + (z - 194) * 0.83945);
    x += shift * 0.54346;
    z += shift * 0.83945;
   }
   x -= (b.z - a.z) * scale;
   z += (b.x - a.x) * scale;
   if (i === 0 && raw.length) {
    const last = raw[raw.length - 1];
    // The raised quay is the fixed alignment. Averaging with the older
    // service-road endpoint pulls the entire 86 m straight off its strip.
    // Keep the lane endpoint and let the rounded turn join the side road.
    if (edge.way === 39750461) Object.assign(last, {x, z});
    else if (last.edge.way !== 39750461) Object.assign(last, mix(last, {x, z}, 0.5));
    last.edge = edge;
   } else {
    raw.push({x, z, edge, distance: 0, junction: i === pts.length - 1 ? edge.to : undefined});
   }
  }
 }
 // The lane point this far along an edge, between two of its knots.
 function cut(base: number, points: Point[], metres: number) {
  let passed = 0;
  for (let i = 1; ; i++) {
   const length = gap(points[i - 1], points[i]);
   if (passed + length >= metres || i === points.length - 1) {
    const t = Math.min(1, Math.max(0, (metres - passed) / (length || 1)));
    return {index: base + i - 1, point: mix(raw[base + i - 1], raw[base + i], t)};
   }
   passed += length;
  }
 }
 const first = steps[0],
  last = steps[steps.length - 1];
 const joins = ends.from && cut(0, firstPoints, ends.from.distance),
  leaves = ends.to && cut(lastBase, lastPoints, ends.to.distance);
 const off = (points: Point[] | undefined, edge: Edge): Knot[] =>
  (points ?? []).slice(1).map(({x, z}) => ({x, z, edge, distance: 0}));
 // A trip that begins or ends exactly at a knot keeps that knot, with its
 // junction and the edge after it: two knots in one place would lose both.
 if (leaves) {
  const gate = {gate: 'leaves', along: ends.to!.distance} as const;
  raw.length = leaves.index + 1;
  const knot = raw[leaves.index];
  if (gap(knot, leaves.point) < same) Object.assign(knot, gate);
  else raw.push({...leaves.point, edge: last, distance: 0, ...gate});
  raw.push(...off(ends.to!.lead, last));
 }
 if (joins) {
  const gate = {gate: 'joins', along: ends.from!.distance} as const;
  const lead = off(ends.from!.lead, first).reverse(),
   knot = raw[joins.index + 1];
  if (knot?.junction !== undefined && gap(knot, joins.point) < same) {
   raw.splice(0, joins.index + 1, ...lead);
   Object.assign(knot, gate);
  } else raw.splice(0, joins.index + 1, ...lead, {...joins.point, edge: first, distance: 0, ...gate});
 }
 const line: Knot[] = [raw[0]];
 function append(point: Point, edge: Edge, known?: Known) {
  const last = line[line.length - 1],
   length = gap(last, point);
  // The same place twice: what is known of it stays with the first.
  const knot = length < same ? last : {x: point.x, z: point.z, edge, distance: last.distance + length};
  if (known?.junction !== undefined) knot.junction = known.junction;
  if (known?.gate) Object.assign(knot, {gate: known.gate, along: known.along, left: known.left});
  if (knot !== last) line.push(knot);
 }
 for (let i = 1; i < raw.length - 1; i++) {
  const a = raw[i - 1],
   b = raw[i],
   c = raw[i + 1];
  const r = Math.min(mode === 'car' ? 5.5 : 2.5, gap(a, b) * 0.44, gap(b, c) * 0.44);
  // East and south are positive: a turn to the right has a positive product.
  const left = b.gate ? (b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x) < 0 : undefined;
  if (r < 0.1) {
   append(b, b.edge, {...b, left});
   continue;
  }
  const u = mix(b, a, r / gap(a, b)),
   v = mix(b, c, r / gap(b, c));
  append(u, a.edge);
  for (let j = 1; j <= 6; j++) {
   const t = j / 6,
    point = mix(mix(u, b, t), mix(b, v, t), t);
   if (j !== 3) {
    append(point, j < 3 ? a.edge : b.edge);
    continue;
   }
   // The middle of the turn stands for the corner. How far along the
   // street it is: measured on the side of the corner that is the street.
   let along = b.along;
   if (along !== undefined) {
    const [from, to] = b.gate === 'joins' ? [b, c] : [a, b];
    along += ((point.x - b.x) * (to.x - from.x) + (point.z - b.z) * (to.z - from.z)) / gap(from, to);
   }
   append(point, b.edge, {junction: b.junction, gate: b.gate, along, left});
  }
 }
 const end = raw[raw.length - 1];
 append(end, end.edge, {gate: end.gate, along: end.along});
 return line;
}

export function at(line: Knot[], metres: number) {
 let lo = 0,
  hi = line.length - 1;
 while (hi - lo > 1) {
  const mid = (lo + hi) >> 1;
  if (line[mid].distance <= metres) lo = mid;
  else hi = mid;
 }
 const a = line[lo],
  b = line[hi];
 const t = Math.min(1, Math.max(0, (metres - a.distance) / (b.distance - a.distance)));
 return {...mix(a, b, t), edge: a.edge};
}

export function roadLevel(edge: Edge, x: number, z: number, ground: Surface, road?: Road) {
 if (edge.way === 39750461) return 5.012;
 if (edge.bridge) {
  const a = edge.points[0],
   b = edge.points[edge.points.length - 1];
  const t = Math.min(1, gap(a, {x, z}) / (gap(a, b) || 1));
  return ground(a.x, a.z, edge) * (1 - t) + ground(b.x, b.z, edge) * t + 0.15;
 }
 if (road?.rim) {
  let best = 4,
   height: number | undefined;
  for (let i = 1; i < road.rim.length; i++) {
   const [ax, az] = road.points[i - 1],
    dx = road.points[i][0] - ax,
    dz = road.points[i][1] - az;
   const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
   const distance = Math.hypot(x - ax - t * dx, z - az - t * dz);
   if (distance >= best) continue;
   best = distance;
   height = road.rim[i - 1] * (1 - t) + road.rim[i] * t;
  }
  if (height !== undefined) return Math.max(height, ground(x, z, edge)) + 0.13;
 }
 return ground(x, z, edge) + 0.14;
}
