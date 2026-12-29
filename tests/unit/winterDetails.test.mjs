import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after} from 'node:test';
import {gunzipSync} from 'node:zlib';
import {Group, MeshStandardMaterial, Mesh, PlaneGeometry} from 'three';
import {createServer} from 'vite';

const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
const {fountainWater} = await server.ssrLoadModule('/src/places/shared/fountain.ts');
const {setSeason, seasonalSurface} = await server.ssrLoadModule('/src/ground/season.ts');
const {models, casting} = await server.ssrLoadModule('/src/moving/residentRig.ts');

const count = group => {
 let vertices = 0;
 group.traverseVisible(o => (vertices += o.isMesh ? o.geometry.attributes.position.count : 0));
 return vertices;
};

test('summer parts leave the place in winter and come back', () => {
 setSeason(undefined, '2026-06-21');
 const kit = new Kit({});
 kit.at([5, 0, 0], 0, () => {
  kit.box([0, 0, 0], [1, 1, 1], 0xffffff);
  kit.summer(k => k.box([0, 2, 0], [1, 1, 1], 0xff0000));
  kit.fine(near => near.summer(k => k.box([0, 3, 0], [1, 1, 1], 0xff0000)));
 });
 const night = {value: 0},
  body = kit.build('test', night),
  near = kit.close.build('test fittings', night);
 assert.equal(count(body), 48);
 assert.equal(count(near), 24);
 setSeason(undefined, '2026-01-15');
 assert.equal(count(body), 24);
 assert.equal(count(near), 0);
 setSeason(undefined, '2026-06-21');
 assert.equal(count(body), 48);
});

test('garden jets stop in winter; street spouts run without snow', () => {
 const fountain = jets =>
  fountainWater({
   origin: [0, 0, 0],
   radius: 1,
   sides: 8,
   count: jets,
   yaw: 0,
   start: 0.1,
   reach: 0.6,
   height: 0.2,
   lift: 0.2,
   thickness: 0.02
  });
 const garden = fountain(8),
  street = fountain(1);
 setSeason(undefined, '2026-01-15');
 assert.deepEqual([garden.visible, street.visible], [false, true]);
 const paving = new Mesh(new PlaneGeometry(), new MeshStandardMaterial()),
  key = street.material.customProgramCacheKey();
 seasonalSurface(new Group().add(street, paving));
 assert.equal(street.material.customProgramCacheKey(), key);
 assert.match(paving.material.customProgramCacheKey(), /season/);
});

test('winter clothes cover arms and legs, never the face or the hands', () => {
 const data = gunzipSync(readFileSync(new URL('../../public/assets/residents.bin', import.meta.url)));
 const library = models(data.buffer.slice(data.byteOffset, data.byteOffset + data.length));
 let sleeves = 0,
  tights = 0;
 for (const {parts, winterParts, geometry, pivots} of library.slice(0, 12)) {
  const {position} = geometry.attributes;
  let hands = 0;
  parts.forEach((part, i) => {
   const y = position.getY(i);
   if (part) assert.equal(winterParts[i], part);
   else if (y > pivots[1].y) assert.equal(winterParts[i], 0, 'the face stays bare');
   else if (winterParts[i] === 1) sleeves++;
   else if (winterParts[i] === 2) tights++;
   else if (y < pivots[6].y - 0.23) hands++;
  });
  assert.ok(hands > 0);
 }
 assert.ok(sleeves > 0 && tights > 0);
 const cast = casting(library, new Group()),
  first = cast.assign(0, 1),
  summer = first.variants[0].attributes.color;
 assert.equal(cast.dress(true), true);
 assert.equal(cast.dress(true), false);
 assert.notEqual(first.variants[2].attributes.color, summer);
 // Distant geometry shares a single garment attribute across all levels.
 const garment = first.model.geometry.attributes.part;
 assert.equal(garment.array, first.model.winterParts);
 for (const {geometry} of first.model.levels) assert.equal(geometry.attributes.part, garment);
 for (const part of new Set(garment.array)) {
  const vertex = garment.array.indexOf(part);
  const color = first.variants[0].attributes.color.array;
  for (let j = 0; j < 3; j++) assert.equal(Math.round(first.palette[3 * part + j] * 255), color[3 * vertex + j]);
 }
 const second = cast.assign(1, 2),
  worn = second.variants[0].attributes.color;
 cast.dress(false);
 assert.equal(garment.array, first.model.parts);
 assert.equal(first.variants[0].attributes.color, summer);
 assert.notEqual(second.variants[0].attributes.color, worn, 'an outfit first seen in winter was a winter one');
 assert.equal(library[0].levels[1].geometry.attributes.part.array, library[0].parts);
});
