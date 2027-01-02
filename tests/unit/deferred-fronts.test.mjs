import assert from 'node:assert/strict';
import test from 'node:test';
import {createServer} from 'vite';
import {deferredFronts} from '../../scripts/deferred-fronts.mjs';

const draw = () => {};
const front = {draw, far: draw, facade: true};
const target = [400, 20, 0];

test('a front with only a target waits for the nearby script like one with a view', () => {
 const own = {
  view: front,
  plain: {...front, target},
  pale: {...front, target, limestone: true},
  opening: {...front, target: [100, 0, 0]},
  signed: {...front, target, signs: draw},
  solid: {draw, target}
 };
 const sites = [
  {id: 'view', target},
  {id: 'built-in', target}
 ];
 for (const id in own) if (own[id].target) sites.push({id, target: own[id].target});
 assert.deepEqual(deferredFronts(sites, own, [0, 0, 0], 185), {
  view: {},
  plain: {target},
  pale: {limestone: true, target}
 });
});

test('the viewer still knows where a front stands before its drawing code arrives', async () => {
 // As in the built viewer: no file for the front, only what the build recorded.
 const server = await createServer({
  configFile: false,
  appType: 'custom',
  server: {middlewareMode: true, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true},
  plugins: [
   {
    name: 'built-viewer',
    enforce: 'pre',
    transform(code, id) {
     if (!id.endsWith('/src/places/index.ts')) return;
     return code
      .replaceAll('import.meta.env.SSR', 'false')
      .replace('import.meta.env.DEFERRED_FRONTS', JSON.stringify({plain: {limestone: true, target}}));
    }
   }
  ]
 });
 try {
  const {own, places, preparedPlaces, sites} = await server.ssrLoadModule('/src/places/index.ts');
  const {limestonePlaces} = await server.ssrLoadModule('/src/places/shared/kit.ts');
  assert.equal(own.plain.facade, true);
  assert.deepEqual(
   sites.filter(site => site.id === 'plain'),
   [{id: 'plain', target}]
  );
  assert.ok(preparedPlaces.includes('plain') && limestonePlaces.includes('plain'));
  assert.ok(!places.some(view => view.id === 'plain'), 'it has no menu view');
 } finally {
  await server.close();
 }
});
