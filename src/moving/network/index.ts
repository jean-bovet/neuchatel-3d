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
export interface NetworkData {
 nodes: [number, number, Control][];
 ways: Way[];
 turns: Turn[];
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

export function permits(edge: Edge, mode: Mode) {
 return Boolean(edge.mask & modes[mode]);
}

function distance(a: Point, b: Point) {
 return Math.hypot(a.x - b.x, a.z - b.z);
}

function itinerary(mode: Mode, steps: Edge[]) {
 const points = steps.flatMap((edge, i) => (i ? edge.points.slice(1) : edge.points));
 return {mode, steps, points, length: steps.reduce((sum, edge) => sum + edge.length, 0)};
}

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
 function route(mode: Mode, from: number, to: number) {
  if (!nodes[from] || !nodes[to] || from === to) return;
  const queue: Visit[] = [];
  const best = new Map<number, Visit>();
  function key(edge: Edge, previous?: Visit) {
   return edge.id + (viaWays.has(edge.way) && previous ? (previous.edge.id + 1) * edges.length : 0);
  }
  function add(edge: Edge, previous?: Visit) {
   const travelled = (previous?.travelled ?? 0) + edge.length;
   const id = key(edge, previous);
   if (travelled >= (best.get(id)?.travelled ?? Infinity)) return;
   const estimate = travelled + distance(nodes[edge.to], nodes[to]);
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
  for (const edge of nodes[from].outgoing) if (permits(edge, mode)) add(edge);
  while (queue.length) {
   const visit = queue.pop()!;
   if (visit !== best.get(key(visit.edge, visit.previous))) continue;
   if (visit.edge.to === to) {
    const steps: Edge[] = [];
    for (let cursor: Visit | undefined = visit; cursor; cursor = cursor.previous) steps.push(cursor.edge);
    return itinerary(mode, steps.reverse());
   }
   for (const edge of next(mode, visit.edge, visit.previous?.edge)) add(edge, visit);
  }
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

 return {nodes, edges, next, route, generate};
}

export type TrafficNetwork = ReturnType<typeof createNetwork>;
