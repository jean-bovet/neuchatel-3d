import type {Edge, Point, TrafficNetwork} from '../network/index.ts';

// Illustrative right of way on the mapped graph. Every value here is an
// estimate: the extract carries no lane connections, signal plans or
// the direction a sign faces.

const classes: Record<string, number> = {
 motorway: 6,
 motorway_link: 5,
 primary: 5,
 primary_link: 5,
 secondary: 4,
 secondary_link: 4,
 tertiary: 3,
 tertiary_link: 3,
 unclassified: 2,
 residential: 2,
 living_street: 1
};

type Vector = [x: number, z: number];
// The signal heads of one junction: the direction of its first phase, and
// whether every governed approach lies on that one axis.
interface Cluster {
 id: number;
 axis?: Vector;
 crossing: boolean;
}

// Seconds. Opposite approaches share a green, then the cross street.
// A light with a single axis is a pedestrian crossing, red now and then.
export const signalCycle = 40;
const green = 17;
const crossingCycle = 48;
const crossingRed = 8;
// Metres: heads this close form one light, and a sign or a head this far
// along the street from a junction still belongs to it.
const joinSignals = 30;
const signFrom = 30;
const headFrom = 40;
// Metres between two swept lines below which the movements conflict. Wider
// tests catch more brushing corners but lock the tight junctions of the centre.
const conflictGap = 1;

// Direction of travel over the last or first stretch of a section.
function heading(edge: Edge, end: boolean): Vector {
 const p = edge.points;
 const [a, b] = end ? [p[p.length - 2], p[p.length - 1]] : [p[0], p[1]];
 const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
 return [(b.x - a.x) / length, (b.z - a.z) / length];
}

// A point of the section, measured from its junction end.
function along(edge: Edge, metres: number, end: boolean) {
 const p = end ? edge.points.slice().reverse() : edge.points;
 let left = metres;
 for (let i = 1; i < p.length; i++) {
  const length = Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z);
  if (left <= length || i === p.length - 1) {
   const t = Math.min(1, left / (length || 1));
   return {x: p[i - 1].x + (p[i].x - p[i - 1].x) * t, z: p[i - 1].z + (p[i].z - p[i - 1].z) * t};
  }
  left -= length;
 }
 return p[0];
}

function separation(a: Point, b: Point, c: Point, d: Point) {
 function toSegment(p: Point, u: Point, v: Point) {
  const x = v.x - u.x,
   z = v.z - u.z;
  const t = Math.min(1, Math.max(0, ((p.x - u.x) * x + (p.z - u.z) * z) / (x * x + z * z || 1)));
  return Math.hypot(p.x - u.x - t * x, p.z - u.z - t * z);
 }
 const side = (p: Point, u: Point, v: Point) => (v.x - u.x) * (p.z - u.z) - (v.z - u.z) * (p.x - u.x);
 if (side(a, c, d) * side(b, c, d) < 0 && side(c, a, b) * side(d, a, b) < 0) return 0;
 return Math.min(toSegment(a, c, d), toSegment(b, c, d), toSegment(c, a, b), toSegment(d, a, b));
}

export function createJunctions(network: TrafficNetwork) {
 const {nodes} = network;
 const degree = nodes.map(n => new Set([...n.outgoing.map(e => e.to), ...n.incoming.map(e => e.from)]).size);
 const twoWay = (edge: Edge) => nodes[edge.to].outgoing.some(e => e.section === edge.section);

 // The junction reached by driving on from a section, through bends only,
 // within a limit: the section that enters it and the metres to it.
 function junctionAhead(first: Edge, limit: number) {
  let edge = first,
   length = edge.length;
  while (degree[edge.to] === 2 && length < limit) {
   const onward = nodes[edge.to].outgoing.find(e => e.section !== edge.section);
   if (!onward) break;
   edge = onward;
   length += edge.length;
  }
  if (degree[edge.to] > 2 && length < limit) return {edge, length};
 }

 // A give-way or stop sign is mapped on the approach, a few metres before
 // the junction it governs. Carry it to the section entering that junction.
 const signs = new Map<number, 'stop' | 'give_way'>();
 nodes.forEach((node, i) => {
  if ((node.control !== 'stop' && node.control !== 'give_way') || degree[i] !== 2) return;
  let best: ReturnType<typeof junctionAhead>;
  for (const first of node.outgoing) {
   const found = junctionAhead(first, signFrom);
   if (found && found.length < (best?.length ?? Infinity)) best = found;
  }
  if (best) signs.set(best.edge.id, node.control);
 });

 // Signal heads around one junction are mapped as separate nodes.
 const clusters = new Map<number, Cluster>();
 const lights = nodes.flatMap((node, i) => (node.control === 'traffic_signals' ? [i] : []));
 const group = new Map(lights.map(i => [i, i]));
 function root(i: number): number {
  const parent = group.get(i)!;
  if (parent === i) return i;
  const top = root(parent);
  group.set(i, top);
  return top;
 }
 for (const a of lights) {
  for (const b of lights) {
   if (a < b && Math.hypot(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z) < joinSignals) group.set(root(a), root(b));
  }
 }
 // A head on a street governs the traffic driving on to the nearest
 // junction, not the traffic that has just left it. With no junction near,
 // it is a crossing and stops both directions. A light mapped on the
 // junction itself governs every approach.
 const governed = new Set<number>();
 for (const i of lights) {
  const reach = nodes[i].incoming.map(edge => {
   if (degree[i] > 2) return 0;
   const onward = nodes[i].outgoing.find(e => e.section !== edge.section);
   return (onward && junctionAhead(onward, headFrom)?.length) ?? Infinity;
  });
  const nearest = Math.min(...reach);
  nodes[i].incoming.forEach((edge, k) => {
   if (reach[k] === nearest) governed.add(edge.id);
  });
 }
 const phase = (edge: Edge, c: Cluster) => {
  const [x, z] = heading(edge, true);
  return Math.abs(x * c.axis![0] + z * c.axis![1]) > Math.SQRT1_2 ? 0 : 1;
 };
 for (const i of lights) {
  const id = root(i);
  let c = clusters.get(id);
  if (!c) clusters.set(id, (c = {id, crossing: true}));
  for (const edge of nodes[i].incoming) {
   if (!governed.has(edge.id)) continue;
   c.axis ??= heading(edge, true);
   if (phase(edge, c)) c.crossing = false;
  }
 }

 // True while the section must wait at the light at its end.
 function red(edge: Edge, time: number) {
  if (!governed.has(edge.id)) return false;
  const c = clusters.get(root(edge.to))!;
  const shift = (c.id * 7.3) % signalCycle;
  if (c.crossing) return (time + shift) % crossingCycle < crossingRed;
  const t = (time + shift + phase(edge, c) * (signalCycle / 2)) % signalCycle;
  return t >= green;
 }

 // The swept line of a movement: entry lane, junction centre, exit lane.
 const sweeps = new Map<number, Point[]>();
 function sweep(from: Edge, to: Edge) {
  const key = from.id * network.edges.length + to.id;
  let line = sweeps.get(key);
  if (line) return line;
  const lane = (edge: Edge, end: boolean) => {
   const p = along(edge, Math.min(7, edge.length * 0.45), end),
    [x, z] = heading(edge, end),
    side = twoWay(edge) ? 1.2 : 0;
   return {x: p.x - z * side, z: p.z + x * side};
  };
  const a = lane(from, true),
   b = lane(to, false),
   node = nodes[from.to];
  const mid = {x: (a.x + b.x + 2 * node.x) / 4, z: (a.z + b.z + 2 * node.z) / 4};
  line = [];
  for (let i = 0; i <= 6; i++) {
   const t = i / 6,
    u = 1 - t;
   line.push({x: u * u * a.x + 2 * u * t * mid.x + t * t * b.x, z: u * u * a.z + 2 * u * t * mid.z + t * t * b.z});
  }
  sweeps.set(key, line);
  return line;
 }

 // Two movements through one junction conflict when they merge or when
 // their swept lines nearly touch. The same approach never does: those
 // vehicles follow each other.
 // One entry per pair of movements met so far, in either order. Movements
 // number at most the square of the sections, so a pair fits a double.
 const conflicts = new Map<number, boolean>();
 const movements = network.edges.length ** 2;
 function conflict(fromA: Edge, toA: Edge, fromB: Edge, toB: Edge) {
  if (fromA.id === fromB.id) return false;
  if (toA.id === toB.id) return true;
  const p = fromA.id * network.edges.length + toA.id,
   q = fromB.id * network.edges.length + toB.id;
  const key = Math.min(p, q) * movements + Math.max(p, q);
  let result = conflicts.get(key);
  if (result !== undefined) return result;
  const a = sweep(fromA, toA),
   b = sweep(fromB, toB);
  result = false;
  for (let i = 1; i < a.length && !result; i++) {
   for (let j = 1; j < b.length; j++) {
    if (separation(a[i - 1], a[i], b[j - 1], b[j]) < conflictGap) {
     result = true;
     break;
    }
   }
  }
  conflicts.set(key, result);
  return result;
 }

 // Signed turn in radians, positive to the left.
 function turn(from: Edge, to: Edge) {
  const [ax, az] = heading(from, true),
   [bx, bz] = heading(to, false);
  return Math.atan2(bx * az - bz * ax, ax * bx + az * bz);
 }

 // Higher goes first. Circulating traffic, then the larger road, then the
 // approach without a sign, then the movement that is not a left turn.
 // Equal approaches are served in order of arrival.
 function rank(from: Edge, to: Edge) {
  return (
   (from.roundabout ? 100 : 0) +
   (classes[from.kind] ?? 0) * 4 -
   (signs.has(from.id) ? 2 : 0) -
   (turn(from, to) > 0.6 ? 1 : 0)
  );
 }

 return {
  // A node where paths can cross, as opposed to a bend or a mapped sign.
  real: (node: number) => degree[node] > 2,
  // A node where a vehicle may have to wait.
  gate: (node: number) => degree[node] > 2 || nodes[node].control === 'traffic_signals',
  stop: (edge: Edge) => signs.get(edge.id) === 'stop',
  sign: (edge: Edge) => signs.get(edge.id),
  red,
  conflict,
  turn,
  rank
 };
}

export type Junctions = ReturnType<typeof createJunctions>;
