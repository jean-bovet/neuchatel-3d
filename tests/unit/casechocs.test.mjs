import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after} from 'node:test';
import {createServer} from 'vite';

// La Case à Chocs (#244): the landmark adds detail on the surveyed brewery
// and leaves the covered drive of perrierPass alone.
const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
const {place, letters} = await server.ssrLoadModule('/src/places/casechocs-place.ts');
const {perrierCeilings} = await server.ssrLoadModule('/src/roads/perrierPass.ts');

const kit = new Kit({});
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
 near = drawn(kit.close),
 summer = drawn(kit.terrace);
const every = [...always.points, ...near.points, ...summer.points];
// Metres east along the quay front from the theatre corner, and out from it:
// the frame of the front in perrierPass.ts.
const quay = ([x, , z]) => [0.834 * (x + 509.09) - 0.551 * (z - 135.35), 0.551 * (x + 509.09) + 0.834 * (z - 135.35)];

const manifest = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
const brewery = manifest.buildings.find(b => b.id.startsWith('ID_700EBF3C'));

test('the detail stays on the surveyed brewery', () => {
 const [x0, , z0, x1, y1, z1] = brewery.bounds;
 assert.ok(every.length > 1000);
 for (const [x, y, z] of every) {
  // The blade sign and the bollard stand up to 2.5 m in front of the walls.
  assert.ok(x > x0 - 2.5 && x < x1 + 2.5 && z > z0 - 2.5 && z < z1 + 2.5, `(${x}, ${z}) is off the footprint`);
  assert.ok(y > 3.5 && y < y1, `${y} m is outside the surveyed heights`);
 }
 // Only the tall block reaches above the hall's parapet and the chimney.
 for (const [x, y] of every) if (y > 17.6) assert.ok(x < -530, `${y} m at x ${x}`);
});

test('the drive of the covered passage stays clear', () => {
 const [low, soffit] = perrierCeilings;
 for (const p of every) {
  const [d, out] = quay(p);
  if (d > 0.95 && d < 8.65 && out > -13 && out < 1.5) assert.ok(p[1] > low, `${p} stands in the drive`);
  // Nothing covers the white lintel that perrierPass draws above the opening.
  if (d > 0.95 && d < 8.65 && out > -0.4 && out < 1.5) assert.ok(p[1] > 9.6, `${p} hangs over the lintel`);
 }
 assert.equal(soffit, 8.7);
});

test('the name is spelled in plain dots on the blue board', () => {
 const boxes = [];
 letters({box: (p, size) => boxes.push([p, size])}, 'CASE À CHOCS', 0, 0, 0, 1);
 const rows = Array.from({length: 7}, () => Array(47).fill(' '));
 for (const [[x, y]] of boxes) rows[6 - Math.floor(y)][Math.floor(x)] = '#';
 assert.deepEqual(
  rows.map(row => row.join('').trimEnd()),
  [
   '                     #',
   '',
   '### ### ### ###     ###     ### # # ### ### ###',
   '#   # # #   #       # #     #   # # # # #   #',
   '#   ### ### ###     ###     #   ### # # #   ###',
   '#   # #   # #       # #     #   # # # # #     #',
   '### # # ### ###     # #     ### # # ### ### ###'
  ]
 );
 // On the building: inside the blue board of perrierPass, half a metre in
 // (east 0.9 to 6.5 m, 8.05 to 8.7 m up), and just in front of it.
 const [low, soffit] = perrierCeilings;
 const name = near.points.filter(p => Math.abs(quay(p)[1] + 0.47) < 0.03 && quay(p)[0] < 10 && p[1] < 9);
 assert.equal(name.length, boxes.length * 24);
 for (const p of name) {
  const [d] = quay(p);
  assert.ok(d > 0.9 && d < 6.5 && p[1] > low && p[1] < soffit, `${p} is off the board`);
 }
});

test('most of the detail is drawn only from near', () => {
 assert.ok(always.triangles <= 1300, `${always.triangles} triangles at every distance`);
 assert.ok(near.triangles <= 6000, `${near.triangles} triangles from near`);
 assert.ok(summer.triangles <= 100);
});

test('the overview and the entrance are views, named in four languages', () => {
 const stages = JSON.parse(readFileSync('src/stages.json', 'utf8'));
 const locale = readFileSync('src/app/locale.ts', 'utf8');
 const [overview, entrance] = ['casechocs', 'caseentree'].map(id => stages.find(row => row.id === id));
 assert.equal(overview.name, 'La Case à Chocs');
 assert.equal(entrance.name, 'La Case à Chocs · Main entrance');
 // The place name stays as it is; the second part is a word the viewer already translates.
 assert.match(locale, /'Main entrance': \['[^']+', '[^']+', '[^']+'\]/);
 for (const view of [overview, entrance]) {
  assert.equal(view.area, 'town');
  // Both look at the brewery, from outside its walls.
  const [x0, , z0, x1, , z1] = brewery.bounds;
  assert.ok(view.target[0] > x0 && view.target[0] < x1 && view.target[2] > z0 && view.target[2] < z1);
 }
 // The entrance view stands on the quay, in front of the drive.
 const [d, out] = quay(entrance.eye);
 assert.ok(d > 0.9 && d < 12 && out > 8 && out < 20, `${d} m east, ${out} m out`);
});

test('the surveyed shell is recoloured without house windows', () => {
 const source = readFileSync('src/buildings/buildings.ts', 'utf8');
 const block = source.slice(source.indexOf("startsWith('ID_700EBF')"));
 assert.match(block.slice(0, 200), /seed\.fill\(-2, range\.firstVertex, end\)/);
});
