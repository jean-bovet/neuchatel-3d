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

test('Quai Jeanrenaud dips before the east portal without lowering the path above', () => {
 for (const [x, z, h] of [
  [-1952, 1002.11, 7.65],
  [-1899.76, 995.9, 6.037],
  [-1860, 1001.85, 4.315],
  [-1850, 1003.34, 4.5]
 ])
  assert.ok(Math.abs(jeanrenaudFloor(x, 8, z) - h) < 0.001);
 assert.ok(jeanrenaudCover(-1860, 1001.85, 0) > 9.87);
});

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
  assert.ok(Math.abs(serrieresFloor(x, 2, z) - (z < 1020 ? 2.25 : 2.13)) < 0.01);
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
   assert.ok(Math.abs(jeanrenaudFloor(x, 8, z) - (7.65 - ((x + 1952) * 3.15) / 102)) < 0.001);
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

test('The steps down to Rue Guillaume-Farel stand clear of the bank and meet both footways', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const load = name => server.ssrLoadModule('/src/' + name + '.ts');
  const {indexGrades, refineCell} = await load('ground/streetGrades');
  const {groundCuts} = await load('ground/groundCuts');
  const {CameraGround} = await load('ground/cameraGround');
  const {cutPositions} = await load('roads/rail');
  const {outerHeight, sampleHeight} = await load('data/geography');
  const {citySteps} = await load('roads/citySteps');
  const drawn = await load('roads/jeanrenaud');
  const city = {...g, coreTerrain: JSON.parse(readFileSync('public/data/terrain-core.json')).terrain};
  indexGrades(city.roads);
  drawn.jeanrenaudCells(refineCell);
  const ground = new CameraGround();
  for (const c of groundCuts(city)) {
   if (c.minX > -1810 || c.minX + c.width < -1870 || c.minZ > 1010 || c.minZ + c.depth < 960) continue;
   const points = cutPositions(c, {height: (x, z) => outerHeight(city, x, z, true)});
   if (c.open && c.minZ === 990 && c.minX <= -1850) drawn.gradeJeanrenaud(points);
   ground.add(c, points);
  }
  const steps = road(553052868),
   parts = [];
  citySteps({...city, roads: [steps]}, ground, {breakPath() {}, add: (...part) => parts.push(part)}, new Map());
  const [[a, b], [c, d]] = steps.points,
   length = Math.hypot(c - a, d - b),
   // Metres down from the top, and south of the axis.
   at = (s, w) => [a + ((c - a) * s - (d - b) * w) / length, b + ((d - b) * s + (c - a) * w) / length],
   down = ([x, , z]) => ((x - a) * (c - a) + (z - b) * (d - b)) / length;
  // Each tread is a pair of parts, 0.78 m on either side of the axis.
  const treads = parts.filter(p => p[7] === -0.1);
  assert.equal(treads.length, 62);
  // A flat slab carries the top tread over the seam with the footway, which turns there.
  const slab = treads[60];
  assert.ok(Math.abs(slab[1] + slab[6] - 11.52) < 0.001);
  assert.ok(Math.abs(down(slab) - 1.04) < 0.01 && down(slab) - Math.hypot(slab[4], slab[5]) < -0.08);
  const tops = [];
  for (let i = 0; i < 60; i += 2) {
   const top = treads[i][1] + treads[i][6],
    low = down(treads[i]);
   tops.push(top);
   for (let s = low - 0.69; s <= low; s += 0.085)
    for (const w of [-0.78, -0.4, 0, 0.4, 0.78]) {
     const [x, z] = at(s, w);
     assert.ok(top > ground.height(x, z) + 0.1, `tread ${i / 2} in the bank at ${s}, ${w}`);
     assert.ok(top > sampleHeight(city, x, z) + 0.19, `bedding through tread ${i / 2} at ${s}, ${w}`);
     assert.ok(top - ground.height(x, z) < 1, `tread ${i / 2} above the bank at ${s}, ${w}`);
    }
  }
  for (let i = 1; i < 30; i++) assert.ok(Math.abs(tops[i] - tops[i - 1] - 0.1667) < 0.001);
  // Bare landings at both ends, level with the first and last riser.
  const landing = s => sampleHeight(city, ...at(s, 0)) + 0.18;
  for (const s of [0, 0.5, 0.9, 22, 22.5, 23, 24])
   for (const w of [-1, 0, 1]) {
    const [x, z] = at(s, w);
    assert.ok(landing(s) > ground.height(x, z) + 0.01, `landing in the bank at ${s}, ${w}`);
   }
  assert.ok(Math.abs(tops[29] - 11.52) < 0.01);
  assert.ok(Math.abs(tops[29] - landing(0.9)) < 0.1 && Math.abs(tops[0] - landing(22) - 0.17) < 0.06);
  // The footway over the Quai Jeanrenaud is drawn 16 cm above its floor.
  assert.ok(Math.abs(jeanrenaudPath(553052867, a, 5) + 0.16 - landing(0)) < 0.1);
  // Beside the top landing the lintel or the bank stands level with it: no open drop.
  const lids = [];
  drawn.jeanrenaud(ground, (p, q, r, s) => lids.push(...p, ...q, ...r, ...p, ...r, ...s));
  const lid = new Mesh(
   new BufferGeometry().setAttribute('position', new Float32BufferAttribute(lids, 3)),
   new MeshBasicMaterial({side: DoubleSide})
  );
  for (let s = 0; s <= 2; s += 0.25)
   for (const w of [-2, -1.5, -1.1, 1.1, 1.5, 2]) {
    const [x, z] = at(s, w),
     hit = new Raycaster(new Vector3(x, 20, z), new Vector3(0, -1, 0)).intersectObject(lid)[0];
    const side = Math.max(ground.height(x, z), hit?.point.y ?? -Infinity);
    assert.ok(landing(0) - side < 0.7, `drop to ${side} at ${s}, ${w}`);
   }
  const lower = sampleHeight(city, ...road(1125466661).points[0]);
  assert.ok(Math.abs(landing(24) - 0.18 - lower) < 0.05);
  // swissALTI3D reads 6.3 m from the lowest tread to the street.
  const link = road(1125466661).points;
  for (const s of [22, 23, 24]) assert.ok(Math.abs(sampleHeight(city, ...at(s, 0)) - 6.3) < 0.1, `foot at ${s}`);
  for (const t of [0, 0.25, 0.5, 0.75, 1]) {
   const [x, z] = [0, 1].map(i => link[0][i] + t * (link[1][i] - link[0][i]));
   assert.ok(Math.abs(sampleHeight(city, x, z) - 6.3) < 0.15, `footway at ${t}`);
  }
 } finally {
  await server.close();
 }
});

test('The ground between the two east portals lies level at the foot of the wall', () => {
 // Both squares beside the Quai Jeanrenaud go, and the A5 keeps its own.
 const step = 20 / 7;
 assert.ok(jeanrenaudCut(-1850, 1010 - step) && jeanrenaudCut(-1850 - step, 1010 - step));
 assert.ok(!jeanrenaudCut(-1850 - step, 1010) && !jeanrenaudCut(-1850, 1010));
 assert.ok(!jeanrenaudCut(-1850 - step, 1010 - 2 * step) && !jeanrenaudCut(-1850 - 2 * step, 1010 - step));
 assert.ok(!jeanrenaudCut(-1850 + step, 1010 - step));
 // The survey reads 4.4 m there. The ground still holds the crest at x = -1850.
 const faces = [];
 const height = (x, z) => (z < 1009 && x < -1849 ? 11.4 : 4.4);
 const face = (a, b, c, d) => faces.push(...a, ...b, ...c, ...a, ...c, ...d);
 jeanrenaud({height}, face);
 const drawn = new Mesh(
  new BufferGeometry().setAttribute('position', new Float32BufferAttribute(faces, 3)),
  new MeshBasicMaterial({side: DoubleSide})
 );
 for (const [x, z] of [
  [-1849.5, 1007.8],
  [-1849.5, 1009.8],
  [-1848, 1008.5],
  [-1847.3, 1009.9],
  [-1850.5, 1008.5],
  [-1852, 1009.8]
 ]) {
  const [top] = new Raycaster(new Vector3(x, 20, z), down).intersectObject(drawn);
  assert.ok(top && Math.abs(top.point.y - 4.4) < 0.1, `${top?.point.y} at ${x}, ${z}`);
 }
 // Nor does a slit open at its foot, or a hole beside the lintel above.
 const over = (x, z) => new Raycaster(new Vector3(x, 20, z), down).intersectObject(drawn)[0]?.point.y;
 for (let x = -1852.8; x < -1850; x += 0.05) assert.ok(over(x, 1007.7 - (x + 1850) * 0.776) > 4.3, `slit at ${x}`);
 assert.ok(over(-1850.05, 1007.18) > 11.3);
 // No bank stands in front of the wall, which starts at x = -1849.7.
 const across = new Raycaster(new Vector3(-1840, 7, 1009), new Vector3(-1, 0, 0), 0, 9.6);
 assert.equal(across.intersectObject(drawn).length, 0);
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
