import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {coastline} from '../../src/history/shore/coast.ts';
import {opening} from '../../src/history/streets/early.ts';
import {links} from '../../src/history/streets/links.ts';
import {createStreets} from '../../src/history/streets/streets.ts';

test('rail arrives in stages on a subset of the measured corridors', () => {
 const g = JSON.parse(readFileSync(new URL('../../public/data/geography.json', import.meta.url)));
 const rail = g.railFeatures.filter(w => !w.tunnel);
 const years = rail.map(w => opening({...w, kind: 'rail'}));
 assert.deepEqual([...new Set(years)].sort(), [1859, 1860, 1872, 1901, 1946, undefined]);
 for (const [id, year] of [
  [32030607, 1859],
  [1219093732, 1859],
  [37136794, 1859],
  [35536176, 1860],
  [27838825, 1872], // station throat on the cadastral plan of 1869–72
  [33900010, 1901]
 ]) {
  assert.equal(years[rail.findIndex(w => w.id === id)], year);
 }
 assert.equal(years.filter(y => y === 1946).length, 17);
 assert.equal(years.filter(y => y === undefined).length, 143);
 for (const [name, year] of [
  ['Rue du Seyon', 1850],
  ['Avenue de la Gare', 1859],
  ['Rue Jean-Jacques-Lallemand', 1880],
  ['Avenue des Alpes', 1923],
  ['Passerelle du Millénaire', 2013],
  ["Passerelle de l'Utopie", 1991]
 ]) {
  const ways = g.roads.filter(w => w.name === name);
  assert.equal(Math.min(...ways.map(opening).filter(Number.isFinite)), year);
 }
 assert.equal(opening({kind: 'service', name: 'Place de la Gare'}), undefined);
 assert.equal(opening({kind: 'residential'}), undefined);
});

test('quay, town plan and aerial additions wait for land and skirt the former pitch', () => {
 const g = JSON.parse(readFileSync(new URL('../../public/data/geography.json', import.meta.url)));
 const {formed} = coastline(g.water);
 const ways = [...g.roads, ...g.railFeatures.map(w => ({...w, kind: 'rail'}))];
 const angle = (22 * Math.PI) / 180;
 for (const [year, ...ids] of [
  [1850, 39750461],
  [1861, 34374797, 244346896, 26094515], // Mayor-Déglon plan
  [1872, 27157858, 39267343], // Offenhäuser plan
  [1905, 27350417, 1007358191],
  [1946, 190903466, 132076362, 132076363, 56129645, 32113624, 1052497422]
 ]) {
  for (const id of ids) {
   const way = ways.find(w => w.id === id);
   assert.equal(opening(way), year);
   for (const point of way.points) assert.ok(formed(...point) < year);
  }
 }
 const [, start, end, ...path] = links.find(([id]) => id === 56129645);
 assert.deepEqual([start, end], [1946, 2005]);
 for (const [i, [x, z]] of path.slice(1).entries()) {
  const [a, b] = path[i];
  for (let t = 0; t <= 100; t++) {
   const east = a + ((x - a) * t) / 100;
   const south = b + ((z - b) * t) / 100;
   assert.ok(formed(east, south) < 1926);
   const u = (east - 1168) * Math.cos(angle) - (south + 513) * Math.sin(angle);
   const v = (east - 1168) * Math.sin(angle) + (south + 513) * Math.cos(angle);
   assert.ok(u > 57 + 3 || v > 44.5 + 3);
  }
 }
});

test('undated roads and extra tracks wait until after the aerial', async () => {
 const terrain = {minX: -100, minZ: -100, width: 200, depth: 200};
 const points = [
  [-15, 0],
  [15, 0]
 ];
 const roads = [
  {kind: 'residential', points},
  {kind: 'residential', name: 'Rue du Verger-Rond', points},
  {kind: 'secondary', name: 'Avenue des Alpes', points}
 ];
 const layer = await createStreets(
  {terrain, roads, railFeatures: [{points}]},
  () => 1,
  () => 1800,
  false,
  undefined,
  {trees: []}
 );
 const mesh = layer.roads.children[0];
 const {opened, surface} = mesh.geometry.attributes;
 const ways = new Set(Array.from(opened.array, (year, i) => [surface.getW(i), year + 1768].join('/')));
 assert.deepEqual(ways, new Set(['0/1768', '0/1946', '0/1923', '2/1768']));
 const shader = {uniforms: {}, vertexShader: '', fragmentShader: '#include <color_fragment>'};
 mesh.material.onBeforeCompile(shader);
 const source = shader.fragmentShader.replace(/\s/g, '');
 assert.ok(source.includes('if(dates.z<1769.)growth*=smoothstep(1946.,2023.,streetYear);'));
 assert.ok(source.includes('floatstart=dates.z>1945.5?1926.:dates.z-1.;'));
 assert.ok(source.includes('growth*=smoothstep(start,dates.z,streetYear);'));
 layer.dispose();
});

test('the earliest deck can span dry banks and still leaves byte zero to undated roads', async () => {
 const terrain = {minX: -50, minZ: -50, width: 100, depth: 100};
 const points = [
  [-15, 0],
  [15, 0]
 ];
 const roads = [{name: 'Rue de Flandres', kind: 'pedestrian', bridge: 'yes', points}];
 const layer = await createStreets(
  {terrain, roads},
  () => 6,
  x => (Math.abs(x) < 5 ? 2100 : 1700),
  true,
  undefined,
  {trees: []}
 );
 const {geometry, material} = layer.roads.children[0];
 assert.deepEqual(new Set(geometry.attributes.opened.array), new Set([1]));
 for (const i of geometry.index.array) assert.equal(geometry.attributes.timing.getX(i), 1700);
 const shader = {uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: ''};
 material.onBeforeCompile(shader);
 assert.match(shader.vertexShader, /1768\.\+opened/);
 layer.dispose();
});

function connected(ways, start) {
 const nodes = new Map();
 for (const way of ways) {
  for (const p of way.points) {
   const key = p.map(Math.round).join();
   if (!nodes.has(key)) nodes.set(key, []);
   nodes.get(key).push(way);
  }
 }
 const component = new Set(ways.filter(w => w.id === start));
 for (const way of component) {
  for (const p of way.points) {
   for (const next of nodes.get(p.map(Math.round).join())) component.add(next);
  }
 }
 return new Set(Array.from(component, w => w.id));
}

test('mapped corridors connect through historical junctions and the station', () => {
 const g = JSON.parse(readFileSync(new URL('../../public/data/geography.json', import.meta.url)));
 const roads = g.roads.filter(w => !w.tunnel);
 const rail = g.railFeatures.filter(w => !w.tunnel).map(w => ({...w, kind: 'rail'}));
 const byYear = (ways, y) => ways.filter(w => opening(w) <= y);
 for (const [year, streets, tracks] of [
  // Ruelle Bellevaux from the first frame, the Pommier ramp only from 1776.
  [1769, 52, 0],
  [1776, 53, 0],
  [1830, 59, 0],
  [1850, 133, 0],
  [1905, 355, 82],
  [1946, 467, 99]
 ]) {
  const mapped = byYear(roads, year);
  assert.equal(mapped.length, streets);
  assert.equal(byYear(rail, year).length, tracks);
  const active = links.filter(([, from, until]) => year >= from && year < until);
  for (const [id] of active) assert.ok(roads.some(w => w.id === id));
  const extra = active.map(([, , , ...points], i) => ({points, id: -1 - i}));
  const reachable = connected([...mapped, ...extra], 26480453);
  assert.equal(
   mapped.some(w => w.id === 1195121292),
   year >= 1776
  );
  if (year <= 1776) {
   assert.ok(reachable.has(994066563));
   for (const id of [31131506, 1349177644, 31976953, 866043146, 26699583, 26700102])
    assert.ok(reachable.has(id), String(id));
   assert.ok(!mapped.some(w => w.name === "Rue de l'Hôtel-de-Ville"));
  }
  assert.equal(reachable.has(758400646), year >= 1850);
  if (year >= 1905) {
   for (const id of [41993818, 30573024, 37489239, 55684558, 37299398]) assert.ok(reachable.has(id), String(id));
   assert.ok(connected(byYear(rail, year), 1219093732).has(57690879));
  }
  for (const id of [240451386, 625279391, 31797366, 462387172, 35473261]) assert.ok(!mapped.some(w => w.id === id));
 }
});

test('the two rows extend with the walk, share the shadow clock and wait for land', async () => {
 const terrain = {minX: 200, minZ: -600, width: 800, depth: 600};
 const roads = [{id: 26699583, kind: 'pedestrian', points: []}];
 for (const phone of [false, true]) {
  const formed = x => (x > 770 ? 1900 : 1700);
  const layer = await createStreets({terrain, roads}, () => 6, formed, phone, undefined, {trees: []});
  const {geometry, material} = layer.roads.children[0];
  const {opened, timing} = geometry.attributes;
  const years = new Set();
  for (let i = 0; i < opened.count; i++) if (timing.getY(i) === -1865) years.add(opened.getX(i) + 1768);
  const trees = layer.vegetation.children.flatMap(mesh => {
   const life = mesh.geometry.attributes.life;
   return Array.from({length: mesh.count}, (_, i) => ({
    x: mesh.instanceMatrix.array[16 * i + 12],
    start: life.getX(i),
    end: life.getY(i)
   })).filter(t => t.end === -1865);
  });
  assert.deepEqual(years, new Set([1769, 1787, 1802, 1812, 1820, 1830]));
  assert.ok(trees.every(t => years.has(t.start) && t.x <= 770));
  assert.equal(trees.filter(t => t.start === 1769).length, 20);
  assert.equal(trees.filter(t => t.start <= 1787).length, 58);
  assert.ok(trees.length > 90 && trees.length < 114);
  const first = layer.vegetation.children[0];
  const clocks = [material, first.material, first.customDepthMaterial].map(m => {
   const shader = {uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: ''};
   m.onBeforeCompile(shader);
   return shader.uniforms.streetYear;
  });
  for (const year of [1776, 1830, 1865, 2023, 1787, 1776]) {
   layer.update(year);
   assert.ok(clocks.every(c => c.value === year));
  }
  layer.dispose();
 }
});

test('street and tree dates retain early fill independently of the later growth curve', async () => {
 const terrain = {minX: -100, minZ: -100, width: 200, depth: 200};
 const points = [
  [-15, 0],
  [15, 0]
 ];
 const roads = [{kind: 'secondary', name: 'Avenue de la Gare', points}];
 const trees = [
  [-10, 0],
  [10, 0]
 ];
 const formed = x => (x < 0 ? 1800 : 1945);
 for (const phone of [false, true]) {
  const layer = await createStreets({terrain, roads}, () => 1, formed, phone, undefined, {trees});
  const mesh = layer.roads.children[0];
  const {opened, timing, position} = mesh.geometry.attributes;
  assert.deepEqual(new Set(opened.array), new Set([91]));
  assert.equal(timing.getX(0), 1800);
  const indices = mesh.geometry.index.array;
  for (let i = 0; i < indices.length; i += 3) {
   const tri = Array.from(indices.slice(i, i + 3));
   if (tri.some(j => position.getX(j) >= 0)) assert.ok(tri.every(j => timing.getX(j) === 1945));
  }
  const life = layer.vegetation.children[0].geometry.attributes.life;
  assert.equal(life.getZ(1), 1945);
  assert.ok(life.getX(1) < 1945 && life.getY(1) > 1946);
  const shader = {uniforms: {}, vertexShader: '', fragmentShader: ''};
  mesh.material.onBeforeCompile(shader);
  for (const y of [1850, 1858.75, 1945.25, 2023, 1858.75, 1850]) {
   layer.update(y);
   assert.equal(shader.uniforms.streetYear.value, y);
   assert.equal(mesh.geometry.attributes.opened, opened);
  }
  layer.dispose();
 }
});
