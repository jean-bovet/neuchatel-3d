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
const {place} = await server.ssrLoadModule('/src/places/puryquay-place.ts');
const manifest = JSON.parse(readFileSync('public/data/buildings-manifest.json'));
const survey = readFileSync('public/data/buildings.bin');

function measure(draw) {
 const kit = new Kit({});
 draw(kit);
 const windows = [];
 let triangles = 0;
 for (const part of [kit, kit.close]) {
  for (const [kind, batch] of Object.entries(part?.batches ?? {})) {
   const g = batch.build();
   if (!g) continue;
   triangles += g.index.count / 3;
   const p = g.getAttribute('position');
   for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
     y = p.getY(i),
     z = p.getZ(i);
    assert.ok(x > 63 && x < 129 && z > 128 && z < 170 && y > 4 && y < 22.47);
    // One centre per upright pane, excluding roof lights and dormers.
    if ((kind === 'glass' || kind === 'pane') && i % 4 === 0 && y < 17) {
     windows.push([(x + p.getX(i + 3)) / 2, (z + p.getZ(i + 3)) / 2]);
    }
   }
  }
 }
 return {windows, triangles};
}

test('each surveyed quay wall has five bays on three floors, also on distant phones', () => {
 const near = measure(place.draw),
  far = measure(place.far);
 assert.ok(far.triangles < near.triangles * 0.65 && near.triangles < 16000);
 for (const [id, a, b] of [
  ['40669F2A', [65.25, 167.6], [81.17, 166.44]],
  ['C2E4C5AA', [81.17, 166.44], [97.07, 165.28]],
  ['EC61BDA4', [110.79, 160.48], [127.06, 149.78]]
 ]) {
  const {firstVertex, vertexCount} = manifest.buildings.find(row => row.id.startsWith('ID_' + id)).meshes.walls;
  const offset = manifest.meshes.walls.positions.offset + 12 * firstVertex;
  for (const [x, z] of [a, b])
   assert.ok(
    Array.from({length: vertexCount}, (_, i) => offset + 12 * i).some(
     i => Math.hypot(survey.readFloatLE(i) - x, survey.readFloatLE(i + 8) - z) < 0.01
    )
   );
  const dx = b[0] - a[0],
   dz = b[1] - a[1],
   length = Math.hypot(dx, dz);
  for (const {windows} of [near, far]) {
   const front = windows.filter(([x, z]) => {
    const distance = ((z - a[1]) * dx - (x - a[0]) * dz) / length;
    const along = ((x - a[0]) * dx + (z - a[1]) * dz) / length;
    return distance > 0.2 && distance < 0.32 && along > 0 && along < length;
   });
   assert.equal(front.length, 15, id);
   assert.equal(new Set(front.map(([x]) => x.toFixed(2))).size, 5);
  }
 }
});

test('the waterfront appears in Places in all four languages', () => {
 const view = JSON.parse(readFileSync('src/stages.json')).find(row => row.id === 'puryquay');
 assert.equal(view.area, 'water');
 assert.equal(view.name, 'Rue Pury waterfront');
 assert.match(
  readFileSync('src/app/locale.ts', 'utf8'),
  /'Rue Pury waterfront': \[\s*'[^']+',\s*'[^']+',\s*'[^']+'\s*\]/
 );
});
