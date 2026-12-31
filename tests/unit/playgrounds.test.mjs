import assert from 'node:assert/strict';
import test, {after} from 'node:test';
import {Group, Vector3} from 'three';
import {createServer} from 'vite';

const server = await createServer({
 configFile: false,
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const {streetFurniture} = await server.ssrLoadModule('/src/roads/streetFurniture.ts');
const {playgrounds, playground} = await server.ssrLoadModule('/src/roads/playgrounds.ts');
const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
const ground = {height: (x, z) => 10 + x * 0.035 - z * 0.04};

test('each play area shares the street finish and disappears as a whole at distance', () => {
 const roads = new Group();
 const update = streetFurniture({}, ground, roads);
 const sites = playgrounds.map(p => roads.getObjectByName('Street furniture · ' + p.name));
 assert.equal(sites.length, 2);
 for (const [i, site] of sites.entries()) {
  const [x, z] = playgrounds[i].position;
  update(new Vector3(x, ground.height(x, z) + 1.8, z));
  assert.deepEqual(
   sites.filter(s => s.visible),
   [site]
  );
  assert.equal(site.children.length, 1);
  assert.equal(site.children[0].material, sites[0].children[0].material);
 }
 update(new Vector3(0, 200, 500));
 assert.ok(sites.every(s => !s.visible));
});

test('a relocated pad follows a sloping survey and only equipment reserves pedestrian space', () => {
 for (const source of playgrounds) {
  const site = {...source, position: [20, 30, 45], court: undefined};
  const k = new Kit({});
  playground(k, ground, site);
  const p = k.batches.solid.build().attributes.position;
  const [width, depth] = site.outline;
  const vertices = (Math.ceil(width / 0.8) + 1) * (Math.ceil(depth / 0.8) + 1);
  for (let i = 0; i < vertices; i++) {
   assert.ok(Math.abs(p.getY(i) - ground.height(p.getX(i), p.getZ(i)) - site.lift) < 0.0001);
  }
  assert.equal(k.g.furniture.length, site.pieces.length);
  for (const [a, b, u, v, seat, r] of k.g.furniture) {
   assert.equal(seat, 0);
   assert.ok(r > 0 && Math.hypot((a + u) / 2 - 20, (b + v) / 2 - 30) < width / 2);
  }
 }
});
