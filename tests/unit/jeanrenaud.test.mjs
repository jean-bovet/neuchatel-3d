import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Raycaster, Vector3} from 'three';
import {createServer} from 'vite';
import {
 gradeJeanrenaud,
 jeanrenaud,
 jeanrenaudApproach,
 jeanrenaudCover,
 jeanrenaudCut,
 jeanrenaudFloor,
 jeanrenaudPath
} from '../../src/roads/jeanrenaud.ts';
import {serrieresFloor, serrieresTunnel} from '../../src/roads/serrieresTunnel.ts';

const g = JSON.parse(readFileSync('public/data/geography.json'));
const road = id => g.roads.find(r => r.id === id);
const ground = {height: () => 13};
const quay = jeanrenaud(ground, () => {});
const a5 = serrieresTunnel(g, ground, () => {});
const up = new Vector3(0, 1, 0);
const down = new Vector3(0, -1, 0);

test('Quai Jeanrenaud follows both bends and keeps the floor inside the lining', () => {
 const points = road(317253539).points;
 for (let i = 1; i < points.length; i++) {
  const [x, z] = points[i - 1],
   [a, b] = points[i];
  for (let j = 0; j < 30; j++) {
   const u = x + ((a - x) * j) / 30;
   if (u >= -1850) continue;
   for (const offset of [-2.8, 2.8]) {
    const v = new Vector3(u, 8, z + ((b - z) * j) / 30 + offset);
    const h = jeanrenaudFloor(u, v.y, v.z);
    assert.ok(Math.abs(new Raycaster(v, down).intersectObject(quay)[0].point.y - h) < 0.001);
    assert.ok(Math.abs(new Raycaster(v, up).intersectObject(quay)[0].point.y - h - 4.65) < 0.001);
    assert.equal(jeanrenaudFloor(u, h + 4.66, v.z), undefined);
   }
  }
 }
 // The chord hits the south wall. From the last bend the exit is visible.
 const chord = new Raycaster(new Vector3(-1951, 9, 1002), new Vector3(101, -3, 1.34).normalize());
 assert.ok(chord.intersectObject(quay)[0].distance < 40);
 // A narrow sight line remains near the uphill edge of both mouths.
 const grazing = new Raycaster(new Vector3(-1952, 9.65, 998.5), new Vector3(102, -3.15, 1.2).normalize());
 assert.equal(grazing.intersectObject(quay).length, 0);
 const exit = new Raycaster(new Vector3(-1899.76, 8, 995.9), new Vector3(49.76, -1.5, 7.44).normalize());
 assert.equal(exit.intersectObject(quay).length, 0);
});

test('Separate camera bands above the A5 and below the crossing path', () => {
 const x = -1933.457,
  z = 998.27;
 const lower = serrieresFloor(x, 2, z),
  upper = jeanrenaudFloor(x, 9, z);
 assert.ok(Math.abs(lower - 0.05) < 0.01 && Math.abs(upper - 7.08) < 0.01);
 assert.equal(serrieresFloor(x, 9, z), undefined);
 assert.equal(jeanrenaudFloor(x, 2, z), undefined);
 assert.equal(jeanrenaudFloor(-1935.98, 12.27, 997.55), undefined);
 for (const [x, z] of [
  [-1862.79, 1014.05],
  [-1865.59, 1024.18]
 ]) {
  assert.equal(jeanrenaudFloor(x, 9, z), undefined);
  assert.ok(serrieresFloor(x, 2, z) < 1.65);
 }
 // Compare the actual vaulted ceiling, including its extra rise away
 // from the A5 entrance, with the upper slab across their overlap.
 let samples = 0;
 for (let x = -1952; x < -1850; x++)
  for (let z = 991; z < 1010; z++) {
   const deck = serrieresFloor(x, 2, z);
   if (deck === undefined || jeanrenaudFloor(x, 8, z) === undefined) continue;
   const roof = new Raycaster(new Vector3(x, deck + 2, z), up).intersectObject(a5)[0];
   const floor = new Raycaster(new Vector3(x, 8, z), down).intersectObject(quay)[0];
   assert.ok(floor.point.y - roof.point.y > 0.65);
   samples++;
  }
 assert.ok(samples > 100);
});

test('Only the approach strips are replaced and the A5 grid remains intact', () => {
 assert.ok(jeanrenaudCut(-1954, 998));
 assert.ok(jeanrenaudCut(-1850, 1000));
 assert.ok(jeanrenaudCut(-1850, 990, 7, 7));
 assert.ok(!jeanrenaudCut(-1850, 1010));
 const p = new Float32Array([-1850, 6, 1001, -1850, 3, 1010, -1936, 14, 998]);
 gradeJeanrenaud(p);
 assert.ok(p[1] > 9.7 && p[4] === 3 && p[7] === 14);
 assert.equal(jeanrenaudPath(553052867, -1848, 5), 11.4);
 assert.ok(jeanrenaudPath(1125456843, -1954, 8) > 12.8);
 assert.equal(jeanrenaudPath(1125456843, -1862.79, 8.97), 8.97);
 // Past the west portal it climbs onto the bank, which used to cover it.
 assert.ok(jeanrenaudPath(1125456843, -1964.6, 12.87) + 0.16 > 13.31 + 0.1);
 assert.equal(jeanrenaudPath(1125456843, -1970, 13.4), 13.4);
 assert.ok(jeanrenaudPath(553052865, -1870.2, 10.05) > 10.15);
 assert.ok(jeanrenaudPath(464078814, -1846.97, 9.6) > 9.94);
 // West of the steps it clears a crease of the ground, for 5 m only.
 assert.ok(Math.abs(jeanrenaudPath(464078814, -1850, 10.1, 1046) - 10.14) < 0.001);
 assert.equal(jeanrenaudPath(464078814, -1856, 10.2, 1039), 10.2);
 assert.equal(jeanrenaudPath(464078814, -1851, 9.7, 1053), 9.7);
 // The spur to Rue Guillaume-Farel rises over two crests and nowhere else.
 assert.ok(Math.abs(jeanrenaudPath(553052871, -1850.23, 12.35, 971.56) - 12.44) < 0.001);
 assert.ok(Math.abs(jeanrenaudPath(553052871, -1852.91, 11.87, 989.26) - 11.92) < 0.001);
 assert.equal(jeanrenaudPath(553052871, -1850.46, 12.1, 979.39), 12.1);
 // It meets the asphalt of Chaussée Isabelle-de-Charrière without a step.
 assert.equal(jeanrenaudPath(1125456843, -1998, 11.24), 11.24);
 assert.ok(Math.abs(jeanrenaudPath(1125456843, -2001.8, 11.14) - 11.02) < 0.001);
 assert.ok(jeanrenaudCover(-1951, 999, 10.1) > 12.6);
 assert.equal(jeanrenaudCover(-1862.79, 1014.05, 8.97), 8.97);
 assert.ok(jeanrenaudCover(-1964.6, 994.6, 12.87) > 13.2);
 assert.equal(jeanrenaudApproach(road(1125456843)), road(1125456843));
 assert.equal(jeanrenaudApproach(road(317253531)).points[0][0], -1959);
 assert.equal(jeanrenaudApproach(road(1312955107)).points.at(-1)[0], -1840);
});

test('The cover over the east portal carries both paths on the survey and leaves the road open', () => {
 // swissALTI3D, metres above the local origin, where the 20 m grid runs down to the road.
 const survey = [
  [-1850, 1001.43, 11.4],
  [-1852.86, 1001.43, 11.6],
  [-1855.71, 1001.43, 11.7],
  [-1855.71, 995.71, 11.9],
  [-1858.57, 1001.43, 11.8]
 ];
 const p = new Float32Array(survey.flatMap(([x, z]) => [x, 9.7, z]));
 gradeJeanrenaud(p);
 survey.forEach(([x, z, h], i) => assert.ok(Math.abs(p[3 * i + 1] - h) < 0.25, `${p[3 * i + 1]} at ${x},${z}`));
 // The bank stays low where it would bury the steps 553052868.
 const bank = new Float32Array([-1841.43, 9.5, 992.86, -1844.29, 9.5, 995.71]);
 gradeJeanrenaud(bank);
 assert.ok(bank[1] < 9.7 && bank[4] > 11.2);
 // Straight through the mouth, over both lanes and up to the lintel.
 const faces = [];
 jeanrenaud({height: x => (x > -1849.9 ? 4.2 : 11.4)}, (a, b, c, d) => faces.push(...a, ...b, ...c, ...a, ...c, ...d));
 const walls = new Mesh(
  new BufferGeometry().setAttribute('position', new Float32BufferAttribute(faces, 3)),
  new MeshBasicMaterial({side: DoubleSide})
 );
 const through = (offset, h) =>
  new Raycaster(new Vector3(-1840, h, 1004.83 + offset), new Vector3(-1, 0, -0.149).normalize(), 0, 12).intersectObject(
   walls
  ).length;
 for (const offset of [-3.2, 0, 3.2])
  for (const h of [5.2, 7, 9]) assert.equal(through(offset, h), 0, `${offset}, ${h}`);
 // One face closes it from the lintel to the paths.
 for (const h of [9.4, 10.4, 11.3]) assert.ok(through(0, h) > 0, `open at ${h}`);
});

test('A wall closes the drop below the path beside the west portal', () => {
 const faces = [];
 jeanrenaud({height: x => (x < -1964 ? 13.3 : 9)}, (...corners) => faces.push(corners.slice(0, 4)));
 const [[a, b], [c, d]] = [road(1125456843).points.at(-3), road(1125456843).points.at(-2)];
 const length = Math.hypot(c - a, d - b);
 for (let x = -1965.5; x < -1952; x++) {
  // The south edge of the drawn path, 0.83 m from its centreline.
  const z = b + ((x - a) * (d - b)) / (c - a) + (0.83 * length) / Math.abs(c - a);
  const wall = faces.find(f => f.every(p => Math.abs(p[0] - x) < 1.6 && Math.abs(p[2] - z) < 0.5));
  assert.ok(wall, `No wall at ${x}`);
  const heights = wall.map(p => p[1]);
  assert.ok(Math.max(...heights) > 12.9 && Math.min(...heights) < 13, `Wall height at ${x}`);
 }
});

test('The kerb of Chaussée Isabelle-de-Charrière opens where the path to the harbour starts', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const json = name => JSON.parse(readFileSync('public/data/' + name + '.json'));
  const city = json('geography');
  const {loadDistricts} = await server.ssrLoadModule('/src/data/geography.ts');
  const {gradePlaces} = await server.ssrLoadModule('/src/places/index.ts');
  await loadDistricts(city, json);
  city.coreTerrain = json('terrain-core').terrain;
  city.surfaceAreaIds = new Set();
  const {openings} = gradePlaces(city).find(plan => plan.name === 'serrieres');
  const start = road(1125456843).points.at(-1);
  assert.ok(openings.some(([x, z]) => x === start[0] && z === start[1]));
 } finally {
  await server.close();
 }
});

test('The kerb of Rue de la Coquemène opens onto the terrace and its footpath', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {network} = await server.ssrLoadModule('/src/roads/network.ts');
  // The five streets that meet at the end of the path, on flat ground.
  const roads = [32795606, 35535518, 40703680, 374180949, 374489773].map(road);
  const batch = {positions: [], colors: [], edges: [], indices: []};
  const {geometry} = network({...g, roads}, {height: () => 12}, batch).mesh;
  const [start, end] = ['startPoint', 'endPoint'].map(name => geometry.getAttribute(name));
  const kerb = [];
  for (let i = 0; i < geometry.instanceCount; i++)
   for (const p of [start, end])
    if (Math.hypot(p.getX(i) + 1861.88, p.getZ(i) - 944.48) < 9) kerb.push([p.getX(i), p.getZ(i)]);
  // South of the street: nothing across the mouth, and the pavement goes on west of it.
  const south = kerb.filter(([x, z]) => z > 946.8 && x > -1865);
  const last = Math.max(...south.map(p => p[0]));
  assert.ok(Math.abs(last + 1862.8) < 0.1, `The pavement ends at ${last}`);
  assert.equal(road(553052871).points.at(-1).join(), road(35535518).points.at(-1).join());
 } finally {
  await server.close();
 }
 // The path dips just enough to stay under the asphalt, and only there.
 assert.ok(Math.abs(jeanrenaudPath(553052871, -1860.5, 12.17, 946.7) - 12.15) < 0.001);
 assert.equal(jeanrenaudPath(553052871, -1859.7, 12.1, 948), 12.1);
});
