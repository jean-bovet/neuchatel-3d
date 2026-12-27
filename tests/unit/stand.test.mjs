import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';

test('Rue du Stand keeps the bank between the service lane, street and lower track', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const load = name => server.ssrLoadModule('/src/' + name + '.ts');
  const {indexGrades} = await load('ground/streetGrades');
  const {groundCuts} = await load('ground/groundCuts');
  const {CameraGround} = await load('ground/cameraGround');
  const {cutPositions} = await load('roads/rail');
  const {outerHeight} = await load('data/geography');
  const g = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
  g.coreTerrain = JSON.parse(readFileSync('public/data/terrain-core.json', 'utf8')).terrain;
  indexGrades(g.roads);
  const ground = new CameraGround();
  for (const cut of groundCuts(g)) {
   if (cut.minX > -2660 || cut.minX + cut.width < -2730 || cut.minZ > -110 || cut.minZ + cut.depth < -150) continue;
   ground.add(cut, cutPositions(cut, {height: (x, z) => outerHeight(g, x, z, true)}));
  }
  const height = (x, z) => ground.height(x, z);
  // The lane is 3.4 m wide. The street below it must stay down the bank.
  for (let x = -2724; x <= -2710; x++) {
   const z = -133.77 + ((x + 2729.46) * 1.09) / 25.09;
   assert.ok(Math.abs(height(x, z + 1.7) - height(x, z - 1.7)) < 0.2);
  }
  assert.ok(height(-2718, -133.27) - height(-2718, -123) > 2.5);
  // A 12% climb, with the lower track still on its own profile.
  const rise = height(-2667.35, -136.82) - height(-2701.15, -127.3);
  assert.ok(Math.abs(rise - 4.25) < 0.2);
  assert.ok(height(-2667.35, -136.82) - height(-2667, -125.81) > 2);
  // The service lane ends here. Its continuation on foot starts at the
  // same point, without the setback needed at a side street.
  const {network} = await load('roads/network');
  const lane = g.roads.find(r => r.id === 1589182577);
  const path = g.roads.find(r => r.id === 1589182581);
  assert.deepEqual(path.points[0], lane.points[0]);
  const batch = {positions: [], colors: [], edges: [], indices: []};
  const {radii} = network({...g, roads: [lane, path]}, {height: () => 187.5}, batch);
  assert.equal(radii.get(String(path.points[0])) ?? 0, 0);
  // Even on flat ground, only the upper road gets the hillside lift.
  // Both widths must end on the same line, including the raised height.
  const roads = g.roads.filter(r => r.id === 51870994 || r.id === 36914255);
  const positions = [];
  network({...g, roads}, {height: () => 185.31}, {positions, colors: [], edges: [], indices: []});
  const ends = [];
  for (let i = 0; i < positions.length; i += 3) {
   const x = positions[i] + 2701.15,
    z = positions[i + 2] + 127.3;
   if (Math.hypot(x, z) < 3 && Math.abs(7.45 * x - 2.24 * z) < 0.001) ends.push(positions[i + 1]);
  }
  assert.equal(ends.length, 4);
  assert.ok(Math.max(...ends) - Math.min(...ends) < 0.001);
 } finally {
  await server.close();
 }
});
