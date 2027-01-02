import assert from 'node:assert/strict';
import test from 'node:test';
import {createServer} from 'vite';

const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
const {showsLight, withoutSides} = await server.ssrLoadModule('/src/places/shared/light.ts');
const {batchFacades} = await server.ssrLoadModule('/src/places/shared/facades.ts');
const {makePlace, own} = await server.ssrLoadModule('/src/places/index.ts');
const {Group, PerspectiveCamera} = await server.ssrLoadModule('three');
await server.close();

test('the body stays within 430 m and at the highest quality', () => {
 assert.equal(showsLight(430, true, false), false);
 assert.equal(showsLight(431, true, false), true);
 assert.equal(showsLight(470, false, false), false);
 assert.equal(showsLight(471, false, false), true);
 assert.equal(showsLight(5000, true, true), false);
});

test('a shallow box keeps its outward face and a deep one all six', () => {
 const k = new Kit({});
 withoutSides(d =>
  d.at([10, 0, 0], Math.PI / 2, () => {
   d.box([0, 1, 0], [1, 1, 0.2], 0xffffff);
   d.box([0, 5, 0], [1, 1, 1], 0xffffff);
  })
 )(k);
 const {index, attributes} = k.batches.solid.build();
 assert.equal(index.count / 3, 2 + 12);
 for (let i = 0; i < 4; i++) {
  assert.ok(Math.abs(attributes.position.getX(i) - 10.1) < 1e-5, 'the face is the one pointing out');
  assert.equal(attributes.normal.getX(i), 1);
 }
});

test('the two versions share one draw and never show together', () => {
 const kit = makePlace('hochberg19', {});
 assert.equal(makePlace('hochberg19', {}, false).light, undefined, 'phones do not build it');
 const city = new Group(),
  pool = new Map();
 const body = kit.build('hochberg19', {value: 0}, pool),
  light = kit.light.build('hochberg19 afar', {value: 0}, pool);
 city.add(body, light);
 batchFacades(city, [body, light]);
 const drawn = city.children.filter(o => o.isMesh);
 assert.equal(drawn.length, 3, 'solid, pane and glass');
 const camera = new PerspectiveCamera(60, 1, 0.1, 2000);
 camera.position.set(-800, 60, 150);
 camera.lookAt(-417, 36, -43);
 camera.updateMatrixWorld();
 const shown = afar => {
  light.visible = afar;
  body.visible = !afar;
  return drawn.reduce((sum, mesh) => {
   mesh.onBeforeRender(null, null, camera);
   return sum + mesh.geometry.drawRange.count / 3;
  }, 0);
 };
 const size = k => Object.values(k.batches).reduce((sum, b) => sum + (b.build()?.index.count ?? 0) / 3, 0);
 assert.equal(shown(false), size(kit));
 assert.equal(shown(true), size(kit.light));
});

test('limestone fronts keep their finish from afar', () => {
 const pool = new Map();
 const kit = new Kit({});
 kit.box([0, 0, 0], [1, 1, 1], 0xffffff);
 assert.ok(own.hopital21.limestone);
 const [near] = kit.build('hopital21', {value: 0}, pool).children,
  [far] = kit.build('hopital21 afar', {value: 0}, pool).children;
 assert.equal(near.material, far.material);
});
