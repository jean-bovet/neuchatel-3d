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
const {place} = await server.ssrLoadModule('/src/places/hopital21-place.ts');

function geometry(draw) {
 const kit = new Kit({});
 draw(kit);
 const points = [];
 let triangles = 0;
 for (const part of [kit, kit.close]) {
  for (const batch of Object.values(part?.batches ?? {})) {
   const mesh = batch.build();
   if (!mesh) continue;
   triangles += mesh.index.count / 3;
   const position = mesh.getAttribute('position');
   for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) - 330.15,
     z = position.getZ(i) + 295.85;
    points.push([0.795 * x - 0.606 * z, position.getY(i), 0.606 * x + 0.795 * z]);
   }
  }
 }
 return {points, triangles};
}

const full = geometry(place.draw),
 far = geometry(place.far);
test('the surveyed shell at the official entrance keeps its walls and roof', () => {
 const survey = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
 const block = survey.buildings.find(b => b.id.startsWith('ID_77CCEFBB'));
 assert.deepEqual(block.bounds, [316.369, 3.549, -308.931, 343.93, 22.002, -282.77]);
 const source = readFileSync('src/buildings/buildings.ts', 'utf8');
 assert.ok(
  source.includes("if (building.id.startsWith('ID_77CCEFBB')) seed.fill(roof ? -7 : -3, range.firstVertex, end);")
 );
});

test('both models fit the block with the canopy northwest and steps southeast', () => {
 for (const {points} of [full, far]) {
  for (const [x, y, z] of points) assert.ok(Math.abs(x) < 12.2 && Math.abs(z) < 11.1 && y > 3.3 && y < 23.6);
  assert.ok(points.some(([x, y, z]) => Math.abs(x) < 3.5 && y > 11 && y < 12 && z < -10));
  assert.ok(points.some(([x, y, z]) => Math.abs(x) > 11 && y < 9 && z > 10));
  assert.ok(points.some(([, y]) => y > 23.3));
  for (const sign of [-1, 1]) {
   for (const x of [-9.27, -5.88, -2.52, 0, 2.52, 5.88, 9.27]) {
    assert.ok(
     points.some(([u, y, z]) => Math.abs(u - x) < 0.04 && Math.abs(y - 11.75) < 0.02 && sign * z > 7.8),
     'fanlight at ' + x
    );
   }
  }
 }
});
test('phones at a distance skip the finer pieces', () => {
 assert.ok(far.triangles > 0 && far.triangles < full.triangles * 0.65);
 assert.ok(full.triangles < 14000);
});
test('the courtyard has a searchable view in four languages', async () => {
 const view = JSON.parse(readFileSync('src/stages.json')).find(row => row.id === 'hopital21');
 assert.equal(view.area, 'town');
 assert.equal(view.name, 'Faubourg de l’Hôpital 21 · Courtyard');
 assert.ok(Math.hypot(view.target[0] - 325, view.target[2] + 302) < 3);
 // The viewer translates each part of a name separated by a middle dot.
 for (const [lang, label] of Object.entries({en: 'Courtyard', fr: 'Cour', de: 'Innenhof', it: 'Cortile'})) {
  globalThis.document = {documentElement: {lang}};
  try {
   const {viewName} = await server.ssrLoadModule('/src/app/locale.ts?lang=' + lang);
   assert.equal(viewName(view.name), 'Faubourg de l’Hôpital 21 · ' + label);
  } finally {
   delete globalThis.document;
  }
 }
});
