import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after, before} from 'node:test';
import {createServer} from 'vite';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
// The painted sheets, without their heights.
const districts = [
 [-1590, 470],
 [-2330, 770],
 [-1770, -30],
 [1310, -1110]
].map(([minX, minZ], i) => ({
 name: ['roulant', 'serrieres', 'vauseyon', 'bellevaux'][i],
 minX,
 minZ,
 width: 380,
 depth: 280
}));
const ground = 10;
let server, network, kerbEntry;

before(async () => {
 server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 ({network} = await server.ssrLoadModule('/src/roads/network.ts'));
 ({kerbEntry} = await server.ssrLoadModule('/src/places/bellevaux.ts'));
});
after(() => server.close());

// Height of the asphalt above level ground, by position, for one road alone.
function drawn(id, change = {}, height = () => ground) {
 const road = {...roads.find(r => r.id === id), ...change};
 // Store the ground itself as the profile, so only the clearance counts.
 if (road.rim) road.rim = road.points.map(([x, z]) => height(x, z));
 const batch = {positions: [], colors: [], edges: [], indices: []};
 network({roads: [road], districts}, {height}, batch);
 const rows = [];
 for (let i = 0; i < batch.positions.length; i += 3)
  rows.push([
   batch.positions[i],
   batch.positions[i + 1] - height(batch.positions[i], batch.positions[i + 2]),
   batch.positions[i + 2]
  ]);
 return rows;
}
// Lowest and highest clearance between two distances from a point.
const range = (rows, [x, z], from, to) => {
 const h = rows
  .filter(p => {
   const d = Math.hypot(p[0] - x, p[2] - z);
   return d >= from && d <= to;
  })
  .map(p => p[1]);
 assert.ok(h.length, `Nothing drawn ${from} to ${to} m from ${x}, ${z}`);
 return [Math.min(...h), Math.max(...h)];
};

const joins = [
 ['Rue de Pain-Blanc', 35536365, [-2326.8, 909.6]],
 ['Chemin de Chantemerle', 35567627, [1562.4, -1107.1]],
 ['East of Bellevaux', 35966961, [1687.1, -997.8]],
 ['Chemin de Bel-Air, north', 33487161, [1313.1, -1042]],
 ['Chemin de Bel-Air, middle', 33487161, [1313, -1012.2]]
];

test('Five surveyed roads meet their painted sheet without a step', () => {
 for (const [name, id, at] of joins) {
  const rows = drawn(id);
  const [low, high] = range(rows, at, 0, 3);
  // The sheet lies 1.7 cm above the ground. Stay above it, by about 1 cm.
  assert.ok(low > 0.02 && low < 0.035, `${name} starts ${low} m above the ground`);
  assert.ok(high < 0.1, `${name} climbs to ${high} m at once`);
  // The easing ends 5 m outside the sheet, up to 12 m along a slanting road.
  const far = range(rows, at, 15, 22);
  for (const h of far) assert.ok(Math.abs(h - 0.18) < 0.001, `${name} is ${h} m above the ground beyond the easing`);
 }
});

test('A road held level across comes down to the ground of its sheet', () => {
 // A cross slope of 12% beside the middle join of Chemin de Bel-Air. Away from
 // the sheet the downhill edge stands well above the ground.
 const height = (x, z) => ground + 0.12 * (0.518 * (x - 1313) + 0.855 * (z + 1012.2));
 const rows = drawn(33487161, {}, height);
 const [low, high] = range(rows, [1313, -1012.2], 0, 3);
 assert.ok(low > 0.02 && low < 0.035, `It starts at ${low} m`);
 assert.ok(high < 0.15, `Its downhill edge climbs to ${high} m at once`);
 const [, beyond] = range(rows, [1313, -1012.2], 13, 22);
 assert.ok(beyond > 0.55, `Its downhill edge is ${beyond} m high beyond the easing`);
});

test('Bel-Air south, Avenue de Bellevaux and the lane near (1601, -833) meet the Bellevaux sheet', () => {
 for (const [id, at, full] of [
  [33487161, [1312.8, -925.9], 0.18],
  [39727171, [1313.2, -921.2], 0.115],
  [1589223028, [1600.8, -833.1], 0.18]
 ]) {
  const rows = drawn(id);
  // Level roads have no middle row: the edges lie up to 3.1 m to the side.
  const [low, high] = range(rows, at, 0, 3.5);
  assert.ok(low > 0.02 && low < 0.035, `${id} starts at ${low} m`);
  assert.ok(high < 0.09, `${id} climbs to ${high} m at once`);
  // Bel-Air ends at the junction, while the easing still runs.
  if (id !== 33487161)
   for (const h of range(rows, at, 13, 16)) assert.ok(Math.abs(h - full) < 0.001, `${id} is ${h} m beyond the easing`);
 }
});

test('Bel-Air south comes down to the ground on a cross slope', () => {
 const height = (x, z) => ground + 0.12 * (0.35 * (x - 1312.8) + 0.93 * (z + 925.9));
 const [low, high] = range(drawn(33487161, {}, height), [1312.8, -925.9], 0, 3.5);
 assert.ok(low > 0.02 && low < 0.035, `It starts at ${low} m`);
 assert.ok(high < 0.15, `Its downhill edge climbs to ${high} m at once`);
});

test('Avenue de Bellevaux follows the dip beside Bel-Air where it meets the sheet', () => {
 // A hollow 10 cm deep between the middle and the south edge of the avenue.
 const height = (x, z) => ground - 0.1 * Math.max(0, 1 - Math.hypot(x - 1312.9, z + 922.7) / 1.4);
 const [low, high] = range(drawn(39727171, {}, height), [1312.9, -922.7], 0, 0.8);
 assert.ok(low > 0.02 && high < 0.05, `It stands ${low} to ${high} m above the hollow`);
});

test('The other joins of Avenue de Bellevaux keep their height', () => {
 const rows = drawn(39727171);
 for (const at of [
  [1688, -1034.7],
  [1676, -1112]
 ])
  for (const h of range(rows, at, 0, 12)) assert.ok(Math.abs(h - 0.115) < 0.001, `${at}: ${h}`);
});

test('Only the two slanting joins of Bellevaux shorten the climb of the sheet kerbs', () => {
 assert.equal(kerbEntry(1562.6, -1103.4), 1.1);
 assert.equal(kerbEntry(1312, -928), 1.1);
 for (const [x, z] of [
  [1313.1, -1042],
  [1313, -1012.2],
  [1687.1, -997.8],
  [1310, -917],
  [1600.8, -833.1]
 ])
  assert.equal(kerbEntry(x, z), 3, `${x}, ${z}`);
});

test('Tivoli and Martenet meet the Port-Roulant sheet', () => {
 for (const [id, z] of [
  [30573024, 699],
  [44680235, 724.6]
 ]) {
  const [low] = range(drawn(id), [-1587.2, z], 0, 3);
  assert.ok(low > 0.02 && low < 0.035, `${id} starts at ${low} m`);
 }
});

test("Rue de l'Evole keeps its own easing", () => {
 const rows = drawn(40705398);
 const [low] = range(rows, [-1213, 504.3], 0, 3);
 assert.ok(Math.abs(low - 0.03) < 0.001, `${low}`);
 for (const h of range(rows, [-1200, 492], 0, 4)) assert.ok(Math.abs(h - 0.18) < 0.001, `${h}`);
});

test('A road without surveyed heights is not eased below the ground', () => {
 for (const [, id] of joins)
  for (const [, h, z] of drawn(id, {rim: undefined})) {
   // The south end of Bel-Air is eased from the ground, not from its survey.
   const least = id === 33487161 && z > -935 ? 0.0299 : 0.1149;
   assert.ok(h >= least, `${id}: ${h}`);
  }
});
