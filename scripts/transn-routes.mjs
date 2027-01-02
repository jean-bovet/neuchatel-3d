// Compile continuous directed street paths offline. See docs/transn.md for the Overpass query.
import {readFileSync, writeFileSync} from 'node:fs';
import {createNetwork, permits} from '../src/moving/network/index.ts';
import {platforms} from './transn-platforms.mjs';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const network = createNetwork(read('public/data/traffic-network.json'));
const timetable = read('public/data/transn.json');
const relations = read(process.argv[2]);
const streets = network.edges.filter(edge => permits(edge, 'bus'));
const evidence = {};
for (const {tags, members, id} of relations.elements) {
 if (!timetable.patterns.some(p => p.line === tags.ref)) continue;
 const line = (evidence[tags.ref] ??= {ids: [], ways: new Set()});
 line.ids.push(id);
 for (const m of members) if (m.type === 'way' && !m.role.includes('platform')) line.ways.add(m.ref);
}

// A distant terminus is only a clock anchor. Use a nearer corridor beyond the
// clipping rectangle and apportion travel time in the animation.
function anchor(stop) {
 if (stop.x < -3000 && stop.z > 0) return {x: -1178, z: 472};
 if (stop.z < -2400) return {x: -1650, z: 95};
 if (stop.x > 3000) return {x: 1117, z: -558};
 return stop;
}

function project(edge, stop) {
 let best,
  along = 0;
 for (let i = 1; i < edge.points.length; i++) {
  const a = edge.points[i - 1],
   b = edge.points[i];
  const dx = b.x - a.x,
   dz = b.z - a.z,
   length = Math.hypot(dx, dz);
  if (!length) continue;
  const x = stop.x - a.x,
   z = stop.z - a.z;
  const t = Math.max(0, Math.min(1, (x * dx + z * dz) / (length * length)));
  const error = Math.hypot(x - t * dx, z - t * dz);
  const left = (dx * z - dz * x) / length < -1;
  if (!best || error < best.error) best = {edge, error, left, at: along + t * length};
  along += length;
 }
 return best;
}

// Candidate costs are expressed in equivalent metres. Preserve competing
// approaches through a stop until the following calls disambiguate direction.
function match(line, stops) {
 // Both 16 and 450 link Case à Chocs with the mountains via the same
 // approach. Use 450 as a hint but count 16 as inferred in the audit.
 const ways = evidence[line === '16' ? '450' : line]?.ways;
 const penalty = edge => (ways && !ways.has(edge.way) ? 2.5 : 1);
 const candidates = stops.map(stop =>
  streets
   .map(e => project(e, anchor(stop)))
   .filter(c => c && c.error < 80)
   .map(c => ({...c, cost: c.error * 9 + (c.left ? 45 : 0) + (penalty(c.edge) - 1) * 35}))
   .sort((a, b) => a.cost - b.cost)
   .slice(0, 18)
 );
 let states = candidates[0].map(c => ({...c, path: [c.edge], calls: [c.at], travelled: 0}));
 for (let i = 1; i < stops.length; i++) {
  const best = new Map(),
   arrivals = new Map(),
   queue = [];
  function enter(state) {
   const {edge, cost, at, path, calls} = state;
   const rate = penalty(edge);
   for (const goal of candidates[i]) {
    if (goal.edge !== edge || goal.at < at) continue;
    const total = cost + (goal.at - at) * rate + goal.cost;
    if (total < (arrivals.get(edge)?.cost ?? Infinity))
     arrivals.set(edge, {
      ...goal,
      cost: total,
      path,
      travelled: state.travelled,
      calls: [...calls, state.travelled + goal.at]
     });
   }
   const total = cost + (edge.length - at) * rate;
   if (total >= (best.get(edge) ?? Infinity)) return;
   best.set(edge, total);
   queue.push({...state, cost: total});
  }
  for (const state of states) enter(state);
  while (queue.length) {
   queue.sort((a, b) => b.cost - a.cost);
   const state = queue.pop();
   if (state.cost !== best.get(state.edge)) continue;
   if (state.cost > Math.min(...Array.from(arrivals.values(), s => s.cost)) + 450) break;
   for (const edge of network.next('bus', state.edge, state.path.at(-2))) {
    enter({
     edge,
     at: 0,
     cost: state.cost,
     path: [...state.path, edge],
     calls: state.calls,
     travelled: state.travelled + state.edge.length
    });
   }
  }
  states = [...arrivals.values()];
  if (!states.length) throw Error(line + ' ' + stops[i - 1].name + ' to ' + stops[i].name);
 }
 return states.sort((a, b) => a.cost - b.cost)[0];
}

const paths = [],
 keys = new Map(),
 indices = [];
for (const {line, calls, direction} of timetable.patterns) {
 const key = [line, ...calls.map(c => c[0])].join('|');
 if (!keys.has(key)) {
  const stops = calls.map(c => timetable.stops[c[0]]);
  const {path, calls: offsets} = match(line, stops);
  // The feed decides the streets. A reviewed platform only moves the call
  // along them, within 60 m, and never past a neighbouring call.
  calls.forEach(([id], j) => {
   const platform = platforms[id];
   if (!platform) return;
   // A trip that starts here begins at the feed's point. Where the platform
   // lies further back, start on the street that leads in.
   for (let k = 0; !j && k < 4; k++) {
    const first = project(path[0], platform);
    if (first.at > 0.5) break;
    const lead = streets
     .filter(e => e !== path[0] && network.next('bus', e).includes(path[0]))
     .map(e => project(e, platform))
     .filter(c => c && !c.left && c.error < first.error)
     .sort((a, b) => a.error - b.error)[0];
    if (!lead) break;
    path.unshift(lead.edge);
    for (let i = 0; i < offsets.length; i++) offsets[i] += lead.edge.length;
   }
   let start = 0,
    best;
   for (const edge of path) {
    if (start < offsets[j] + 60 && start + edge.length > offsets[j] - 60) {
     const c = project(edge, platform);
     const at = start + c.at;
     if (!c.left && Math.abs(at - offsets[j]) <= 60 && (!best || c.error < best.error)) best = {error: c.error, at};
    }
    start += edge.length;
   }
   const at = best && best.at - platform.short;
   // A variant matched to another street keeps the feed's point.
   if (!best || best.error > 15 || at <= (offsets[j - 1] ?? -1) || at >= (offsets[j + 1] ?? Infinity)) {
    console.error('Platform off the path:', line, direction, id);
    return;
   }
   offsets[j] = at;
  });
  const marks = offsets.map(x => Math.round(x * 100));
  const legs = [];
  let start = 0;
  for (const edge of path) {
   for (let j = 1; j < marks.length; j++) {
    const length = Math.min(start + edge.length, marks[j] / 100) - Math.max(start, marks[j - 1] / 100);
    if (length <= 0) continue;
    const leg = (legs[j] ??= {missing: 0, structures: new Set()});
    if (!evidence[line]?.ways.has(edge.way)) leg.missing += length;
    if (edge.tunnel || edge.bridge) leg.structures.add(edge.way);
   }
   start += edge.length;
  }
  for (let i = 1; i < stops.length; i++) {
   const length = (marks[i] - marks[i - 1]) / 100;
   const a = anchor(stops[i - 1]),
    b = anchor(stops[i]);
   const ratio = length / Math.max(1, Math.hypot(a.x - b.x, a.z - b.z));
   console.log(
    paths.length,
    line,
    direction,
    stops[i - 1].name.replace('Neuchâtel, ', ''),
    '→',
    stops[i].name.replace('Neuchâtel, ', ''),
    '|',
    Math.round(length),
    ratio.toFixed(1),
    Math.round(legs[i]?.missing ?? 0),
    [...(legs[i]?.structures ?? [])].join(',')
   );
  }
  keys.set(key, paths.length);
  paths.push({edges: path.map(e => e.id), marks});
 }
 indices.push(keys.get(key));
}
const ids = Object.fromEntries(Object.entries(evidence).map(([line, v]) => [line, v.ids.sort((a, b) => a - b)]));
const result = {
 source: '© OpenStreetMap contributors, ODbL 1.0',
 relations: ids,
 version: timetable.version,
 paths,
 indices
};
writeFileSync('public/data/transn-routes.json', JSON.stringify(result) + '\n');
