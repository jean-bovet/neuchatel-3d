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
const {place} = await server.ssrLoadModule('/src/places/escalier4-place.ts');

function model(draw) {
 const kit = new Kit({});
 draw(kit);
 return kit;
}
const near = model(place.draw),
 far = model(place.far);

function triangles(kit) {
 return Object.values(kit.batches).reduce((n, batch) => n + (batch.build()?.index.count ?? 0) / 3, 0);
}

test('both levels of detail keep the three, six and one upper bays on their surveyed faces', () => {
 for (const kit of [near, far]) {
  // Project the glazing onto each wall, allowing for the projecting end bay.
  for (const [x, z, u, v, bottom, count] of [
   [-80.66, -156.74, -75.81, -153.4, 26.08, 3],
   [-106.02, -140.24, -85.04, -150.38, 26.4, 6],
   [-85.04, -150.38, -82.02, -155.08, 26.4, 1]
  ]) {
   const dx = u - x,
    dz = v - z,
    length = Math.hypot(dx, dz);
   const bays = new Set();
   for (const finish of ['glass', 'pane']) {
    const p = kit.batches[finish].build()?.getAttribute('position');
    if (!p) continue;
    for (let i = 0; i < p.count; i += 4) {
     const a = (p.getX(i) + p.getX(i + 1)) / 2 - x,
      b = p.getZ(i) / 2 + p.getZ(i + 1) / 2 - z;
     const distance = (b * dx - a * dz) / length,
      along = (a * dx + b * dz) / length;
     if (Math.abs(p.getY(i + 2) - bottom) < 0.01 && distance > 0 && distance < 1.2 && along > 0 && along < length)
      bays.add(along.toFixed(1));
    }
   }
   assert.equal(bays.size, count);
  }
 }
});

test('the phone keeps the fronts from afar without the close detail', () => {
 assert.ok(triangles(far) > 0 && triangles(far) < 2000);
 assert.equal(far.close, undefined);
 assert.ok(triangles(near.close) > 0);
 assert.ok(triangles(near) + triangles(near.close) < 4000);
});

test('the castle menu names the stair foot in four languages', () => {
 const view = JSON.parse(readFileSync('src/stages.json', 'utf8')).find(row => row.id === 'escalier4');
 assert.equal(view.area, 'castle');
 assert.match(view.name, /Escalier du Château 4/);
 const labels = readFileSync('src/app/locale.ts', 'utf8').split(`'${view.name}':`)[1];
 assert.match(labels, /^\s*\[\s*'[^']+',\s*'[^']+',\s*'[^']+'\s*\]/);
});
