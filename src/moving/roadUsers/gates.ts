import {type Cost, type Edge, permits, type Point, type TrafficNetwork} from '../network/index.ts';
import {density, type Fleet} from './path.ts';

// The real places where a trip begins or ends: the border of the map, the
// end of a street, a tunnel, a driveway, a car park or a garage. Cars and
// cyclists come onto the road and leave it there, and nowhere else in view.

export interface Gate extends Point {
 kind: 'border' | 'end' | 'tunnel' | 'drive' | 'parking' | 'garage';
 // The directed section joined or left, and how far along it.
 edge: Edge;
 distance: number;
 // The path off the street, from the street outwards. `x` and `z` are its
 // far end, or the point on the street when there is none.
 lead?: Point[];
 // An estimate of the share of trips, not a count.
 weight: number;
}

// Metres from the edge of the mapped streets within which a street that
// stops was cut by the extract and carries on in reality.
const margin = 45;
// The hidden service spur, driven like a tunnel.
const spur = 1594817131;
export const concealed = (edge: Edge) => Boolean(edge.tunnel) || edge.way === spur;

function place(edge: Edge, metres: number): Point {
 let passed = 0;
 for (let i = 1; i < edge.points.length; i++) {
  const a = edge.points[i - 1],
   b = edge.points[i],
   length = Math.hypot(b.x - a.x, b.z - a.z);
  if (passed + length >= metres || i === edge.points.length - 1) {
   const t = Math.min(1, Math.max(0, (metres - passed) / (length || 1)));
   return {x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t};
  }
  passed += length;
 }
 return edge.points[0];
}

// Metres that turning back on oneself counts for when a trip looks for its
// way: nobody drives round a traffic island to come back the way they came.
const reversal = 250;
function reverses(from: Edge, to: Edge) {
 const a = from.points[from.points.length - 2],
  b = from.points[from.points.length - 1],
  c = to.points[1];
 const x = b.x - a.x,
  z = b.z - a.z,
  u = c.x - b.x,
  v = c.z - b.z;
 // More than 120 degrees.
 return x * u + z * v < -0.5 * Math.hypot(x, z) * Math.hypot(u, v);
}

// A metre of a slow street counts for more, so that trips keep to the
// larger streets as drivers do. Never less than the length of the edge.
export function cost(mode: Fleet): Cost {
 const factor =
  mode === 'bicycle'
   ? (edge: Edge) => (edge.cycle || edge.kind === 'cycleway' ? 1 : 1.3)
   : (edge: Edge) =>
      /^(motorway|primary|secondary)/.test(edge.kind)
       ? 1
       : /^(service|living_street|pedestrian)$/.test(edge.kind)
         ? 2.75
         : 1.2;
 return (edge, previous) => edge.length * factor(edge) + (previous && reverses(previous, edge) ? reversal : 0);
}

export function createGates(network: TrafficNetwork) {
 const {nodes, edges, accesses} = network;
 let west = Infinity,
  east = -Infinity,
  north = Infinity,
  south = -Infinity;
 for (const {x, z} of nodes) {
  west = Math.min(west, x);
  east = Math.max(east, x);
  north = Math.min(north, z);
  south = Math.max(south, z);
 }
 const outer = ({x, z}: Point) => x < west + margin || x > east - margin || z < north + margin || z > south - margin;

 function build(mode: Fleet) {
  const onward = new Map<Edge, Edge[]>(),
   back = new Map<Edge, Edge[]>();
  const open = edges.filter(edge => permits(edge, mode));
  // The edges with a way on, and those with a way in.
  const ahead = new Set<Edge>(),
   behind = new Set<Edge>();
  const into = new Map<number, Edge[]>();
  for (const edge of open) into.set(edge.to, [...(into.get(edge.to) ?? []), edge]);
  for (const edge of open) {
   // Some turns depend on the street one came from. Keep those allowed
   // whichever it was: a way that is counted on must always be there.
   // Whether a street stops is another matter: any turn makes it go on.
   let list = network.next(mode, edge);
   if (list.length) ahead.add(edge);
   for (const other of list) behind.add(other);
   for (const previous of into.get(edge.from) ?? []) {
    const allowed = network.next(mode, edge, previous);
    list = list.filter(other => allowed.includes(other));
   }
   onward.set(edge, list);
   for (const other of list) {
    const from = back.get(other);
    if (from) from.push(edge);
    else back.set(other, [edge]);
   }
  }
  function reach(start: Edge, links: Map<Edge, Edge[]>) {
   const seen = new Set([start]),
    queue = [start];
   while (queue.length) {
    for (const other of links.get(queue.pop()!) ?? []) {
     if (!seen.has(other)) {
      seen.add(other);
      queue.push(other);
     }
    }
   }
   return seen;
  }
  // The streets that hang together: a trip needs a way from its start to
  // them, and from them to its end. Try a few starts and keep the largest.
  let leaving = new Set<Edge>(),
   arriving = new Set<Edge>(),
   size = -1;
  for (let i = 0; i < 8 && open.length; i++) {
   const hub = open[Math.floor(((i + 0.5) * open.length) / 8)];
   const to = reach(hub, onward),
    from = reach(hub, back);
   let both = 0;
   for (const edge of to) if (from.has(edge)) both++;
   if (both > size) {
    size = both;
    arriving = to;
    leaving = from;
   }
  }

  const sources: Gate[] = [],
   sinks: Gate[] = [];
  function add(list: Gate[], kind: Gate['kind'], edge: Edge, distance: number, weight: number, lead?: Point[]) {
   if (!(list === sources ? leaving : arriving).has(edge) || !(weight > 0)) return;
   const point = lead ? lead[lead.length - 1] : place(edge, distance);
   list.push({kind, edge, distance, lead, weight, x: point.x, z: point.z});
  }
  for (const edge of open) {
   const busy = density(edge, mode);
   if (concealed(edge)) {
    if (edge.length > 60) {
     add(sources, 'tunnel', edge, edge.length / 2, busy * 6);
     add(sinks, 'tunnel', edge, edge.length / 2, busy * 6);
    }
    continue;
   }
   if (!behind.has(edge)) {
    const border = outer(nodes[edge.from]);
    add(sources, border ? 'border' : 'end', edge, 0, busy * (border ? 12 : 3));
   }
   if (!ahead.has(edge)) {
    const border = outer(nodes[edge.to]);
    add(sinks, border ? 'border' : 'end', edge, edge.length, busy * (border ? 12 : 3));
   }
  }
  for (const access of accesses) {
   // A cyclist uses a driveway like anyone, but not a car park.
   if ((mode === 'bicycle' && access.kind !== 'drive') || !permits(access, mode)) continue;
   const sides = access.sides.filter(side => permits(side.edge, mode) && !concealed(side.edge));
   // A large car park sends out more cars, though not in proportion.
   // Shared between the directions that lead somewhere: on a dead end one
   // drives out one way and comes in the other.
   const weight = access.weight ** 0.75;
   for (const [list, usable, open] of [
    [sources, leaving, access.out],
    [sinks, arriving, access.in]
   ] as const) {
    const ways = open ? sides.filter(side => usable.has(side.edge)) : [];
    for (const {edge, distance} of ways) add(list, access.kind, edge, distance, weight / ways.length, access.points);
   }
  }
  // `leaving` holds the sections from which a trip finds its way out.
  return {sources, sinks, leaving};
 }

 return {car: build('car'), bicycle: build('bicycle')};
}

export type Gates = ReturnType<typeof createGates>;
