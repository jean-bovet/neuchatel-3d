import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after} from 'node:test';
import {createServer} from 'vite';

// The Bourbaki and 1914-18 memorial (#259): a stele on a plinth and a step,
// at the mapped point, with plain plaques.
const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
const {place, centre} = await server.ssrLoadModule('/src/places/bourbaki-place.ts');

const ground = 39.2;
const kit = new Kit({});
kit.height = () => ground;
place.draw(kit);
/** Every drawn corner of a kit, and its triangles. */
function drawn(k) {
 const points = [];
 let triangles = 0;
 for (const batch of Object.values(k?.batches ?? {})) {
  const geometry = batch.build();
  if (!geometry) continue;
  const p = geometry.getAttribute('position');
  for (let i = 0; i < p.count; i++) points.push([p.getX(i), p.getY(i), p.getZ(i)]);
  triangles += geometry.index.count / 3;
 }
 return {points, triangles};
}
const always = drawn(kit),
 near = drawn(kit.close);

test('the memorial stands on the mapped point', () => {
 // OpenStreetMap node 9286031320, in model metres.
 assert.deepEqual(centre, [1638.9, -925.8]);
 for (const [x, y, z] of [...always.points, ...near.points]) {
  assert.ok(Math.hypot(x - centre[0], z - centre[1]) < 3.5, `(${x}, ${z}) is off the memorial`);
  assert.ok(y > ground - 1.1 && y < ground + 4.6, `${y} m`);
 }
 // The stele is the only part above the plinth, and it is slender.
 for (const [x, y, z] of always.points)
  if (y > ground + 1.3) assert.ok(Math.hypot(x - centre[0], z - centre[1]) < 0.65, `${y} m at (${x}, ${z})`);
});

test('the plaques are plain slabs on the south side', () => {
 // Two thin white boxes face south (+z): one on the plinth, one on the step.
 // A box has twelve corners on each of its faces: four, shared by three faces.
 for (const out of [0.6, 1.625])
  assert.equal(always.points.filter(([, , z]) => Math.abs(z - centre[1] - out) < 0.001).length, 12, `${out} m south`);
 assert.equal(place.signs, undefined, 'no lettering is drawn');
});

test('it is small, and the chain is drawn only from near', () => {
 assert.ok(always.triangles <= 130, `${always.triangles} triangles at every distance`);
 assert.ok(near.triangles > 0 && near.triangles <= 140, `${near.triangles} triangles from near`);
});

test('it has a view, named in four languages', () => {
 const view = JSON.parse(readFileSync('src/stages.json', 'utf8')).find(row => row.id === 'bourbaki');
 assert.equal(view.name, 'Bourbaki memorial');
 assert.equal(view.area, 'town');
 assert.ok(Math.hypot(view.target[0] - centre[0], view.target[2] - centre[1]) < 1);
 // The view stands south of the memorial, where the plaques can be read.
 assert.ok(view.eye[2] > centre[1] + 8);
 const named = /'Bourbaki memorial': \[\s*'[^']+',\s*'[^']+',\s*'[^']+'\s*\]/;
 assert.ok(named.test(readFileSync('src/app/locale.ts', 'utf8')), 'French, German and Italian names');
});
