import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';
import {Raycaster, Vector3} from 'three';

const read = name => JSON.parse(readFileSync('public/data/' + name + '.json', 'utf8'));

test('Rue des Usines meets the lane beside the channel without a lip at either end', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {loadDistricts} = await server.ssrLoadModule('/src/data/geography.ts');
  const {makePlace} = await server.ssrLoadModule('/src/places/index.ts');
  const {CameraGround} = await server.ssrLoadModule('/src/ground/cameraGround.ts');
  const g = read('geography');
  await loadDistricts(g, read);
  const paving = makePlace('vallon', g).pavement.build('vallon paving', {value: 0});
  paving.updateMatrixWorld(true);
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
  // Start below the high road bridge.
  const top = (x, z) => {
   ray.ray.origin.set(x, 22, z);
   return ray.intersectObject(paving, true)[0]?.point.y;
  };
  // Largest change over 5 cm along the road, within 2 m of the join, at one offset across it.
  const lip = ([x, z], [dx, dz], across) => {
   let most = 0,
    last;
   for (let d = -2; d <= 2; d += 0.05) {
    const y = top(x + d * dx - across * dz, z + d * dz + across * dx);
    assert.ok(y !== undefined, `Nothing drawn at ${d} m along, ${across} m across`);
    if (last !== undefined) most = Math.max(most, Math.abs(y - last));
    last = y;
   }
   return most;
  };
  // Downstream: the pavement on the river side, then the whole carriageway.
  for (const across of [-3.4, -1.8, -0.9, 0, 0.9, 1.8, 2.7, 3.4]) {
   const step = lip([-1949.14, 820.43], [0.678, 0.735], across);
   assert.ok(step < 0.02, `${step} m at the lower join, ${across} m across`);
  }
  // Upstream: the asphalt on both sides of the pavement's end, and the pavement.
  for (const across of [-4.2, -3.6, -3, -1.8, -0.9]) {
   const step = lip([-1985, 773], [0.501, 0.865], across);
   // At -4.2 m the edge of the pavement itself is crossed.
   if (across !== -4.2) assert.ok(step < 0.025, `${step} m at the upper join, ${across} m across`);
  }
  // The part between the lane and the parapet, beside the houses.
  for (const across of [0.9, 1.8, 2.7, 3.5]) {
   const step = lip([-1985, 773], [0.501, 0.865], across);
   assert.ok(step < 0.02, `${step} m at the upper join, ${across} m across`);
  }
  // Across the lane the street runs on to the walls of the houses, at the
  // level of swissALTI3D (2021, 2 m grid), and leaves the lane without a lip.
  for (const [x, z, survey] of [
   [-1987.2, 775.5, 18.82],
   [-1984.8, 779.3, 18.65],
   [-1982.7, 783.3, 18.51],
   [-1981, 788.1, 18.22],
   [-1978.5, 791.7, 18.13],
   [-1967.7, 804.7, 17.44],
   [-1962.8, 809.8, 17.17],
   [-1961.7, 812.4, 16.97],
   [-1959.5, 814.9, 16.86]
  ]) {
   const h = top(x, z);
   assert.ok(Math.abs(h - survey) < 0.2, `The street at ${x}, ${z} stands at ${h}, the survey at ${survey}`);
  }
  for (const [from, to] of [
   [
    [-1983.8, 775.5],
    [-1.9, 0.85]
   ],
   [
    [-1977.5, 788.5],
    [-1.78, 0.9]
   ],
   [
    [-1965.4, 807],
    [-1.52, 1.3]
   ],
   [
    [-1960.4, 812.8],
    [-1.52, 1.3]
   ]
  ]) {
   let last;
   for (let d = -0.5; d <= 0.5; d += 0.05) {
    const y = top(from[0] + (d * to[0]) / 2, from[1] + (d * to[1]) / 2);
    assert.ok(y !== undefined, `Nothing drawn beside the lane at ${from}`);
    if (last !== undefined) assert.ok(Math.abs(y - last) < 0.02, `${y - last} m at the edge of the lane, ${from}`);
    last = y;
   }
  }
  // Past the corners of the houses the street meets the yards without a step.
  for (const [x, z, dx, dz] of [
   [-1973.9, 799.4, 0.4, 0.92],
   [-1969.6, 804.4, 0.75, 0.66],
   [-1962.5, 810.9, 0.75, 0.66]
  ]) {
   let last;
   for (let d = -0.5; d <= 0.5; d += 0.05) {
    const y = top(x + d * dx, z + d * dz);
    assert.ok(y !== undefined, `Nothing drawn at the corner ${x}, ${z}`);
    if (last !== undefined) assert.ok(Math.abs(y - last) < 0.02, `${y - last} m at the corner ${x}, ${z}`);
    last = y;
   }
  }
  // The ground stays under the street at the south corner of the upper house,
  // and the yard behind it keeps the level of the survey.
  const ground = new CameraGround();
  const serrieres = g.districts.find(d => d.name === 'serrieres');
  ground.add(serrieres, new Float32Array(serrieres.heights.flatMap(h => [0, h - 429, 0])));
  for (const [x, z] of [
   [-1976.6, 795.4],
   [-1976.1, 796.4],
   [-1975.6, 796.8],
   [-1975, 797.8],
   [-1974, 799],
   [-1973.4, 800],
   [-1973, 797]
  ]) {
   const over = ground.height(x, z) - top(x, z);
   assert.ok(over < -0.02 && over > -0.5, `The ground at ${x}, ${z} stands ${over} m over the street`);
  }
  for (const [x, z, y] of [
   [-1976, 802, 17.99],
   [-1978, 804, 17.91],
   [-1976, 804, 17.75]
  ])
   assert.ok(Math.abs(ground.height(x, z) - y) < 0.03, `The yard at ${x}, ${z} stands at ${ground.height(x, z)}`);
  // Both pavements of Rue Guillaume-Farel are closed where they start.
  for (const [x, z, y] of [
   [-1946.12, 881.74, 25.3],
   [-1942.11, 876.78, 23.5]
  ]) {
   const look = new Raycaster(new Vector3(x + 0.777, y, z + 0.629), new Vector3(-0.777, 0, -0.629), 0, 1.3);
   assert.ok(look.intersectObject(paving, true).length, `The pavement at ${x}, ${z} is open`);
  }
  // Both parapets keep their height.
  for (const [x, z, y] of [
   [-1990.32, 772.8, 20.13],
   [-1946.12, 829.53, 17.03]
  ]) {
   const h = top(x, z);
   assert.ok(Math.abs(h - y) < 0.02, `The parapet at ${x}, ${z} stands at ${h}`);
  }
 } finally {
  await server.close();
 }
});
