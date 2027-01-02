import {createNetwork} from '../../../src/moving/network/index.ts';

// A small street network for tests. Nodes are [x, z, control] in metres.
// Ways are [kind, node path, options], open to every mode in both directions
// unless `oneway` is set; `tunnel` hides one; `bends` are the points in
// metres between the two nodes of a way of one section. Driveways and car parks are
// [way number from 1, kind, weight, path in metres from the street inwards].
export function streets(nodes, ways, accesses = []) {
 const network = createNetwork({
  nodes: nodes.map(([x, z, control = '']) => [x * 100, z * 100, control]),
  accesses: accesses.map(([way, kind, weight, path, use = 15]) => [
   way,
   ['drive', 'parking', 'garage'].indexOf(kind),
   weight,
   use,
   ...path.flatMap(([x, z], i) => (i ? [(x - path[i - 1][0]) * 100, (z - path[i - 1][1]) * 100] : [x * 100, z * 100]))
  ]),
  ways: ways.map(([kind, path, {oneway = false, roundabout = false, tunnel = '', bends = []} = {}], i) => [
   i + 1,
   kind,
   7,
   1,
   0,
   0,
   oneway ? 0 : 7,
   oneway ? 0 : 1,
   0,
   0,
   0,
   '',
   tunnel,
   roundabout ? 1 : 0,
   path.slice(1).map((to, j) => [
    path[j],
    to,
    7,
    ...[nodes[path[j]], ...bends].slice(1).flatMap(([x, z], k) => {
     const [fromX, fromZ] = [nodes[path[j]], ...bends][k];
     return [(x - fromX) * 100, (z - fromZ) * 100];
    })
   ])
  ]),
  turns: []
 });
 const edge = (from, to) => network.edges.find(e => e.from === from && e.to === to);
 // The directed sections through a list of nodes.
 const through = (...path) => path.slice(1).map((to, i) => edge(path[i], to));
 return {network, edge, through};
}

// Two streets crossing at node 0, 80 m long each way: north 1, east 2,
// south 3, west 4. The north-south street is the larger one.
export function crossroads({control = '', minor = 'residential', west = [4, 0], signs = []} = {}) {
 return streets(
  [[0, 0, control], [0, -80], [80, 0], [0, 80], [-80, 0], ...signs],
  [
   ['primary', [1, 0, 3]],
   [minor, [...west, 2]]
  ]
 );
}
