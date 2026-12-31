import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after} from 'node:test';
import {createServer} from 'vite';

const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
const {place} = await server.ssrLoadModule('/src/places/prussien-place.ts');
const kit = new Kit({});
place.draw(kit);
const read = path => readFileSync(path, 'utf8');
const house = JSON.parse(read('public/data/buildings-manifest.json')).buildings.find(b =>
 b.id.startsWith('ID_207AB8AA')
);

function geometry(k) {
 const points = [];
 let triangles = 0;
 for (const [finish, batch] of Object.entries(k.batches)) {
  const g = batch.build();
  if (!g) continue;
  triangles += g.index.count / 3;
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) points.push({x: p.getX(i), y: p.getY(i), z: p.getZ(i), finish});
 }
 return {points, triangles};
}
const always = geometry(kit),
 near = geometry(kit.close);

test('Maison du Prussien stays below the surveyed ridge and within the house and its court', () => {
 const [west, base, north, east, ridge, south] = house.bounds;
 for (const {x, y, z} of [...always.points, ...near.points]) {
  assert.ok(
   y >= base && y <= ridge && x > west - 4 && x < east + 15 && z > north - 12 && z < south + 1,
   `${x},${y},${z}`
  );
  if (y > 56.21) assert.ok(x < east + 1 && z > north - 1, `${x},${y},${z}`);
 }
 const source = read('src/buildings/buildings.ts');
 const block = source.slice(source.indexOf("startsWith('ID_207AB8AA')"));
 assert.match(block.slice(0, 160), /seed\.fill\(-2, range\.firstVertex, end\)/);
});

test('two bays face the court and six face south, with a smaller attic pair under the hip', () => {
 const panes = always.points.filter(p => p.finish === 'glass' || p.finish === 'pane');
 // The two ends of a pane’s outer top edge each belong to three faces.
 const rows = (dx, dz) =>
  [55.45, 58.75, 62, 64.95].map(
   (y, i) =>
    panes.filter(
     p =>
      Math.abs(p.y - y - (i === 3 ? 0.54 : 0.83)) < 0.01 &&
      Math.abs((p.x + 1364) * dx + (p.z - 77.05) * dz - 0.13) < 0.012
    ).length / 6
  );
 assert.deepEqual(rows(0.702, -0.712), [2, 2, 2, 2]);
 assert.deepEqual(rows(0.712, 0.702), [6, 6, 6, 0]);
});

test('the kiosk stands on the court and the wheel stays beside the gorge path', () => {
 assert.ok(always.points.some(p => p.x > -1356 && p.x < -1350 && p.z > 74 && p.y > 55.5));
 assert.ok(near.points.filter(p => p.x > -1366 && p.x < -1360 && p.z < 61 && p.y > 50).length > 200);
 assert.ok(always.triangles <= 1150, always.triangles);
 assert.ok(near.triangles > always.triangles && near.triangles <= 9000, near.triangles);
});

test('the wide area view looks into the house and translates the forecourt', () => {
 const stage = JSON.parse(read('src/stages.json')).find(s => s.id === 'prussien');
 assert.equal(stage.area, 'wide');
 assert.equal(stage.name, 'Maison du Prussien · Forecourt');
 assert.match(read('src/app/locale.ts'), /Forecourt: \['Parvis', 'Vorplatz', 'Piazzale'\]/);
 const [x, , z] = stage.target,
  [west, , north, east, , south] = house.bounds;
 assert.ok(x > west && x < east && z > north && z < south && stage.eye[0] > east);
});
