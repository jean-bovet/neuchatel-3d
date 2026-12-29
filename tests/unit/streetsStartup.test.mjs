import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after, before} from 'node:test';
import {createServer} from 'vite';

const {roads} = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const areas = [
 ['roulant', -1590, 470],
 ['serrieres', -1955, 760],
 ['vauseyon', -1770, -30],
 ['bellevaux', 1300, -1200]
];
const flat = {columns: 2, rows: 2, heights: [429, 429, 429, 429]};
let server, network;

before(async () => {
 server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 ({network} = await server.ssrLoadModule('/src/roads/network.ts'));
});
after(() => server.close());

// Startup time varies too much to test. The work behind it does not: looking
// the sheets up by name at every point of every street cost 10 ms.
test('The streets that ease onto a sheet are found once, not at every point', () => {
 let names = 0;
 const districts = areas.map(([name, minX, minZ]) => ({
  get name() {
   names++;
   return name;
  },
  minX,
  minZ,
  width: 380,
  depth: 280,
  ...flat
 }));
 const terrain = {minX: -3000, minZ: -2500, width: 6000, depth: 5000, ...flat};
 const batch = {positions: [], colors: [], edges: [], indices: []};
 network({roads: roads.filter(r => r.kind === 'residential'), districts, terrain}, {height: () => 0}, batch);
 assert.ok(batch.positions.length > 3e4, 'The streets are drawn');
 assert.ok(names <= areas.length, `${names} lookups by name`);
});

test('A listed street still comes down to its sheet, and only near it', () => {
 // Rue de la Coquemène leaves the Serrières sheet, 11.5 cm lower there.
 const street = roads.filter(r => r.id === 35535518);
 const draw = name => {
  const batch = {positions: [], colors: [], edges: [], indices: []};
  const [, minX, minZ] = areas[1];
  network({roads: street, districts: [{name, minX, minZ, width: 380, depth: 280}]}, {height: () => 0}, batch);
  return batch.positions.filter((_, i) => i % 3 === 1);
 };
 const eased = draw('serrieres'),
  plain = draw('elsewhere');
 assert.equal(eased.length, plain.length);
 const drops = plain.map((h, i) => h - eased[i]);
 assert.ok(Math.max(...drops) > 0.05, `Eased by ${Math.max(...drops)} m`);
 assert.ok(Math.min(...drops) >= 0);
});
