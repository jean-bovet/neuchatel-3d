export const modes = {car: 1, bicycle: 2, bus: 4} as const;
export type Mode = keyof typeof modes;
export type Point = {x: number; z: number};
type Control = '' | 'stop' | 'give_way' | 'traffic_signals' | 'mini_roundabout';
type Section = [from: number, to: number, mask: number, ...offsets: number[]];
type Way = [
 id: number,
 kind: string,
 forward: number,
 lanes: number,
 cycle: number,
 busLanes: number,
 backward: number,
 backLanes: number,
 backCycle: number,
 backBusLanes: number,
 layer: number,
 bridge: string,
 tunnel: string,
 roundabout: number,
 sections: Section[]
];
type Turn = [fromWay: number, via: number, toWay: number, mask: number, only: number, priorWay: number];
// A driveway, parking aisle or garage entrance: the street it joins, its
// kind and weight, who may use it and which way, the point on the street in
// centimetres and the deltas of the first metres of its path, from the
// street inwards. `use` adds up the modes, 4 for the way out and 8 for the
// way in.
type AccessData = [way: number, kind: number, weight: number, use: number, x: number, z: number, ...offsets: number[]];
export interface NetworkData {
 nodes: [number, number, Control][];
 ways: Way[];
 turns: Turn[];
 accesses?: AccessData[];
}
const accessKinds = ['drive', 'parking', 'garage'] as const;
export interface Access {
 kind: (typeof accessKinds)[number];
 weight: number;
 // The modes it is open to, as in an edge, and whether it is driven out
 // onto the street and in from it: a one-way aisle is only one of them.
 mask: number;
 out: boolean;
 in: boolean;
 // The path from the street inwards, in metres. The first point is on the street.
 points: Point[];
 // Each direction of the street at that point, and how far along it.
 sides: {edge: Edge; distance: number}[];
}

const facilities = ['', 'lane', 'track', 'share_busway', 'shared_lane', 'opposite'] as const;
export interface Edge {
 id: number;
 section: number;
 from: number;
 to: number;
 way: number;
 kind: string;
 forward: boolean;
 mask: number;
 lanes: number;
 busLanes: number;
 cycle: (typeof facilities)[number];
 layer: number;
 bridge: string;
 tunnel: string;
 roundabout: boolean;
 points: Point[];
 length: number;
}
export interface Junction extends Point {
 control: Control;
 outgoing: Edge[];
 incoming: Edge[];
 turns: Turn[];
}

export function permits(edge: {mask: number}, mode: Mode) {
 return Boolean(edge.mask & modes[mode]);
}

function distance(a: Point, b: Point) {
 return Math.hypot(a.x - b.x, a.z - b.z);
}

function itinerary(mode: Mode, steps: Edge[]) {
 const points = steps.flatMap((edge, i) => (i ? edge.points.slice(1) : edge.points));
 return {mode, steps, points, length: steps.reduce((sum, edge) => sum + edge.length, 0)};
}

export type Cost = (edge: Edge, previous?: Edge) => number;

interface Visit {
 edge: Edge;
 previous?: Visit;
 travelled: number;
 estimate: number;
}

export function createNetwork(data: NetworkData) {
 const nodes: Junction[] = data.nodes.map(([x, z, control]) => ({
  x: x / 100,
  z: z / 100,
  control,
  incoming: [],
  outgoing: [],
  turns: []
 }));
 const edges: Edge[] = [];
 let section = 0;
 for (const [way, kind, f, fl, fc, fb, b, bl, bc, bb, layer, bridge, tunnel, round, sections] of data.ways) {
  for (const [start, end, mask, ...offsets] of sections) {
   let [x, z] = data.nodes[start];
   const points = [{x: x / 100, z: z / 100}];
   for (let i = 0; i < offsets.length; i += 2) {
    x += offsets[i];
    z += offsets[i + 1];
    points.push({x: x / 100, z: z / 100});
   }
   points.push({x: nodes[end].x, z: nodes[end].z});
   let length = 0;
   for (let i = 1; i < points.length; i++) length += distance(points[i - 1], points[i]);
   for (const forward of [true, false]) {
    const access = mask & (forward ? f : b);
    if (!access) continue;
    const edge: Edge = {
     id: edges.length,
     section,
     way,
     kind,
     forward,
     from: forward ? start : end,
     to: forward ? end : start,
     mask: access,
     lanes: forward ? fl : bl,
     busLanes: forward ? fb : bb,
     cycle: facilities[forward ? fc : bc],
     layer,
     bridge,
     tunnel,
     roundabout: Boolean(round),
     points: forward ? points : points.slice().reverse(),
     length
    };
    edges.push(edge);
    nodes[edge.from].outgoing.push(edge);
    nodes[edge.to].incoming.push(edge);
   }
   section++;
  }
 }
 const viaWays = new Set<number>();
 for (const rule of data.turns) {
  nodes[rule[1]].turns.push(rule);
  if (rule[5]) viaWays.add(rule[0]);
 }

 // Where along an edge a point lies, and how far off it.
 function along(edge: Edge, point: Point) {
  let best = Infinity,
   at = 0,
   passed = 0;
  for (let i = 1; i < edge.points.length; i++) {
   const a = edge.points[i - 1],
    b = edge.points[i],
    length = distance(a, b);
   const t = Math.min(
    1,
    Math.max(0, ((point.x - a.x) * (b.x - a.x) + (point.z - a.z) * (b.z - a.z)) / (length * length || 1))
   );
   const off = distance(point, {x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t});
   if (off < best) {
    best = off;
    at = passed + t * length;
   }
   passed += length;
  }
  return {off: best, distance: at};
 }
 const byWay = new Map<number, Edge[]>();
 for (const edge of data.accesses ? edges : []) {
  const list = byWay.get(edge.way);
  if (list) list.push(edge);
  else byWay.set(edge.way, [edge]);
 }
 const accesses: Access[] = [];
 for (const [way, kind, weight, use, x, z, ...offsets] of data.accesses ?? []) {
  const points = [{x: x / 100, z: z / 100}];
  for (let i = 0, u = x, v = z; i < offsets.length; i += 2) {
   u += offsets[i];
   v += offsets[i + 1];
   points.push({x: u / 100, z: v / 100});
  }
  // Both directions of the section of that way on which the point lies.
  const found = (byWay.get(way) ?? []).map(edge => ({edge, ...along(edge, points[0])}));
  const nearest = Math.min(...found.map(f => f.off));
  const sides = found.filter(f => f.off < nearest + 0.01).map(({edge, distance}) => ({edge, distance}));
  if (nearest < 1) {
   accesses.push({
    kind: accessKinds[kind],
    weight,
    mask: use & 3,
    out: Boolean(use & 4),
    in: Boolean(use & 8),
    points,
    sides
   });
  }
 }

 function next(mode: Mode, edge: Edge, previous?: Edge) {
  if (!permits(edge, mode)) return [];
  const node = nodes[edge.to];
  return node.outgoing.filter(candidate => {
   if (edge.section === candidate.section || !permits(candidate, mode)) return false;
   for (const [from, , to, mask, only, prior] of node.turns) {
    if (edge.way !== from || !(mask & modes[mode]) || (prior && prior !== previous?.way)) continue;
    if ((candidate.way === to) !== Boolean(only)) return false;
   }
   return true;
  });
 }

 // A* on arrivals, since reaching the same node from another way may unlock a turn.
 // The single via-way restriction also needs the preceding arrival.
 // `cost` is what an edge counts for after the one before it, in metres.
 // It must be at least the length of the edge, so that the straight
 // distance left never overestimates. No way that counts for more than
 // `limit` is looked at, so a search for a short trip stays short.
 function search(
  mode: Mode,
  starts: Edge[],
  arrived: (edge: Edge) => boolean,
  target: Point,
  cost?: Cost,
  limit = Infinity
 ) {
  const queue: Visit[] = [];
  const best = new Map<number, Visit>();
  function key(edge: Edge, previous?: Visit) {
   return edge.id + (viaWays.has(edge.way) && previous ? (previous.edge.id + 1) * edges.length : 0);
  }
  function add(edge: Edge, previous?: Visit) {
   const travelled = (previous?.travelled ?? 0) + (cost?.(edge, previous?.edge) ?? edge.length);
   const id = key(edge, previous);
   if (travelled >= (best.get(id)?.travelled ?? Infinity)) return;
   const estimate = arrived(edge) ? travelled : travelled + distance(nodes[edge.to], target);
   if (estimate > limit) return;
   const visit = {edge, previous, travelled, estimate};
   best.set(id, visit);
   let lo = 0,
    hi = queue.length;
   while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (queue[mid].estimate > estimate) lo = mid + 1;
    else hi = mid;
   }
   queue.splice(lo, 0, visit);
  }
  for (const edge of starts) if (permits(edge, mode)) add(edge);
  while (queue.length) {
   const visit = queue.pop()!;
   if (visit !== best.get(key(visit.edge, visit.previous))) continue;
   if (arrived(visit.edge)) {
    const steps: Edge[] = [];
    for (let cursor: Visit | undefined = visit; cursor; cursor = cursor.previous) steps.push(cursor.edge);
    return itinerary(mode, steps.reverse());
   }
   for (const edge of next(mode, visit.edge, visit.previous?.edge)) add(edge, visit);
  }
 }
 function route(mode: Mode, from: number, to: number) {
  if (!nodes[from] || !nodes[to] || from === to) return;
  return search(mode, nodes[from].outgoing, edge => edge.to === to, nodes[to]);
 }
 // From one directed edge to another, both included and each driven once.
 // With a `limit`, only when the whole way counts for no more than that.
 function between(mode: Mode, start: Edge, goal: Edge, cost?: Cost, limit?: number) {
  return search(mode, [start], edge => edge === goal, nodes[goal.from], cost, limit);
 }

 // Build ambient trips without a destination. A dead end terminates the trip.
 function generate(mode: Mode, start: Edge, metres: number, random = Math.random) {
  if (!permits(start, mode) || !(metres > 0)) return;
  const steps = [start];
  const seen = new Set([start.section]);
  let length = start.length;
  while (length < metres) {
   const choices = next(mode, steps[steps.length - 1], steps[steps.length - 2]).filter(e => !seen.has(e.section));
   if (!choices.length) break;
   const choice = choices[Math.floor(random() * choices.length)];
   steps.push(choice);
   seen.add(choice.section);
   length += choice.length;
  }
  return itinerary(mode, steps);
 }

 return {nodes, edges, accesses, next, route, between, generate};
}

export type TrafficNetwork = ReturnType<typeof createNetwork>;
