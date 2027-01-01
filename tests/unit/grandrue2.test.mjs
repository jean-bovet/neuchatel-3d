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
const {place} = await server.ssrLoadModule('/src/places/grandrue2-place.ts');

function triangles(kit) {
 return Object.values(kit.batches).reduce((n, batch) => n + (batch.build()?.index.count ?? 0) / 3, 0);
}

test('Grand-Rue 2 keeps both shop fronts and six upper bays on phones', () => {
 for (const draw of [place.draw, place.far]) {
  const k = new Kit({});
  draw(k);
  const panes = Object.values(k.batches)
   .flatMap(batch => batch.pieces)
   .filter(({color}) => [0x253a40, 0x615646, 0x34474c].includes(color))
   .map(({matrix}) => matrix.elements.slice(12, 15));
  for (const west of [true, false]) {
   const side = panes.filter(([x]) => (west ? x < 47.78 : x >= 47.78));
   assert.equal(side.filter(([, y]) => y < 9).length, 3);
   for (const level of [11, 14.5, 17.7]) {
    const row = side.filter(([, y]) => Math.abs(y - level) < 0.2);
    assert.equal(row.length, 3);
    // Each pane lies just outside its surveyed wall, facing the fountain.
    for (const [x, , z] of row) {
     const wall = west ? -173.767 + (x - 42.477) * 0.946 : -165.322 + (x - 54.621) * 0.501;
     assert.ok(z > wall && z < wall + 0.25);
    }
   }
   assert.equal(side.filter(([, y]) => y > 19.6).length, 2);
  }
 }
});

test('the distant front drops the close detail and stays within the street frontage', () => {
 const near = new Kit({});
 const far = new Kit({});
 place.draw(near);
 place.far(far);
 assert.equal(far.close, undefined);
 assert.equal(Object.values(far.batches).filter(batch => batch.vertexCount).length, 1);
 assert.ok(triangles(far) < 1300);
 assert.ok(triangles(near.close) > 0);
 assert.ok(triangles(near) + triangles(near.close) < 2400);
 for (const kit of [near, near.close, far]) {
  for (const batch of Object.values(kit.batches)) {
   const p = batch.build()?.getAttribute('position');
   if (!p) continue;
   for (let i = 0; i < p.count; i++) {
    assert.ok(p.getX(i) > 42 && p.getX(i) < 55.5);
    assert.ok(p.getZ(i) > -176 && p.getZ(i) < -164.6);
    assert.ok(p.getY(i) > 5.8 && p.getY(i) < 24.67);
   }
  }
 }
});

test('the old town view names the address in all four languages', () => {
 const view = JSON.parse(readFileSync('src/stages.json', 'utf8')).find(row => row.id === 'grandrue2');
 assert.equal(view.name, 'Grand-Rue 2 · Shopfront');
 assert.equal(view.area, 'old');
 const labels = /'Grand-Rue 2 · Shopfront': \[('Grand-Rue 2 · [^']+',? *){3}\]/;
 assert.match(readFileSync('src/app/locale.ts', 'utf8'), labels);
});
