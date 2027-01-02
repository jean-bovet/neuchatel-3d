import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';

// Every front written as a sheet is checked here. It needs no test of its own.
const files = readdirSync('src/places').filter(
 name => name.endsWith('-place.ts') && /from '\.\/shared\/sheet'/.test(readFileSync('src/places/' + name, 'utf8'))
);
const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
const {paintOffset, windowAt} = await server.ssrLoadModule('/src/places/shared/sheet.ts');
const {modelledWalls} = await server.ssrLoadModule('/src/ground/district.ts');
const fronts = [];
for (const name of files) fronts.push([name, await server.ssrLoadModule('/src/places/' + name)]);
await server.close();

const manifest = JSON.parse(readFileSync('public/data/buildings-manifest.json')),
 raw = readFileSync('public/data/buildings.bin');
/** The survey's triangles of one building, seen from above. */
function survey(building, part) {
 const {offset, count} = manifest.meshes[part].positions,
  xyz = new Float32Array(raw.buffer, raw.byteOffset + offset, count),
  {firstVertex, vertexCount} = building.meshes[part],
  triangles = [];
 for (let i = firstVertex; i < firstVertex + vertexCount; i += 3)
  triangles.push([i, i + 1, i + 2].map(j => [xyz[j * 3], xyz[j * 3 + 2], xyz[j * 3 + 1]]));
 return triangles;
}
function toSegment([x, z], [a, b], [c, d]) {
 const l = (c - a) ** 2 + (d - b) ** 2,
  t = l ? Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l)) : 0;
 return Math.hypot(x - a - t * (c - a), z - b - t * (d - b));
}
function heightAt([p, q, r], [x, z]) {
 const side = ([a, b], [c, d]) => (c - a) * (z - b) - (d - b) * (x - a);
 const a = side(q, r),
  b = side(r, p),
  c = side(p, q);
 if (Math.min(a, b, c) < 0 && Math.max(a, b, c) > 0) return -Infinity;
 return a + b + c ? (a * p[2] + b * q[2] + c * r[2]) / (a + b + c) : -Infinity;
}

/** Everything wrong with the walls of a sheet, in words. */
function problems({walls}) {
 const found = [];
 for (const [n, wall] of walls.entries()) {
  const say = text => found.push(`wall ${n}: ${text}`);
  const length = Math.hypot(wall.right[0] - wall.left[0], wall.right[1] - wall.left[1]);
  const {
   bays = [],
   rows = [],
   shut = [],
   shops = [],
   dormers,
   bands = [],
   corners = [],
   stacks = [],
   pipes = []
  } = wall;
  const inOrder = (what, items) => {
   const sorted = [...items].sort((a, b) => a.at - b.at);
   for (const [i, {at, w}] of sorted.entries()) {
    if (at - w / 2 < 0 || at + w / 2 > length) say(`${what} at ${at} leaves the wall, ${length.toFixed(2)} m long`);
    if (i && at - w / 2 < sorted[i - 1].at + sorted[i - 1].w / 2 - 0.001)
     say(`${what} at ${at} overlaps the one at ${sorted[i - 1].at}`);
   }
  };
  const rising = (what, pair) => pair && !(pair[1] > pair[0]) && say(`${what} must go from low to high`);
  rising('wall', wall.wall);
  rising('ground', wall.ground);
  rising('foot', wall.foot);
  if (!bays.length !== !rows.length) say('bays and rows are only drawn together');
  // A window takes the room of its stone frame, or of its open shutters.
  const room = ({w, leaf = 0.48}) => Math.max(w + 0.34, leaf && w + 2 * leaf + 0.1);
  for (const row of rows) {
   if (row.w < 0.3 || row.h < 0.3) say('a window is under 30 cm');
   inOrder(
    'window',
    bays.map(at => ({at, w: room(row)}))
   );
  }
  const levels = rows
   .map(r => [
    Math.min(
     r.y - r.h / 2,
     ...bays.map((_, b) => {
      const {y, h} = windowAt(r, b);
      return y - h / 2;
     })
    ) - 0.14,
    r.y + r.h / 2 + 0.14 + (r.rise ?? 0) + (r.crown === 'crest' ? 0.34 : r.crown ? 0.6 : 0)
   ])
   .sort(([a], [b]) => a - b);
  for (const [i, [foot, head]] of levels.entries()) {
   if (foot < wall.wall[0] || head > wall.wall[1]) say(`row ${i} leaves the painted wall`);
   if (i && foot < levels[i - 1][1]) say(`row ${i} overlaps the row below, with its frame and ornament`);
   for (const y of bands) if (y + 0.08 > foot && y - 0.08 < head) say(`the band at ${y} crosses row ${i}`);
  }
  for (const [b, r] of shut) if (!(b in bays && r in rows)) say(`there is no window ${b}, ${r} to close`);
  inOrder('shop', shops);
  for (const {at, w, from, to} of shops) {
   if (w < 0.4 || to - from < 0.8) say(`the shop at ${at} is too small to draw`);
   if (levels.length && to > levels[0][0] && bays.some(x => Math.abs(x - at) < (w + room(rows[0])) / 2))
    say(`the shop at ${at} reaches into the windows above`);
  }
  if (dormers) {
   if (dormers.w < 0.6 || dormers.h < 0.6) say('the dormers are too small to draw');
   inOrder(
    'dormer',
    dormers.list.map(({at}) => ({at, w: dormers.w + 0.22}))
   );
  }
  for (const c of corners) {
   rising('corners', [c.from, c.to]);
   if (!(c.step >= 0.2)) say('corner stones need a step of 20 cm or more');
  }
  if (wall.eaves?.brackets !== undefined && !(wall.eaves.brackets >= 0.2)) say('brackets need 20 cm or more');
  for (const at of [...pipes, ...stacks.map(s => s.at)])
   if (at < 0 || at > length) say(`a pipe or chimney at ${at} leaves the wall`);
 }
 return found;
}
// Look squarely at this wall. In (along, height, outward) coordinates
// heightAt gives the signed distance of the survey from the sheet line.
function project(left, triangles, length, dx, dz) {
 return triangles
  .map(tri =>
   tri.map(([x, z, y]) => [(x - left[0]) * dx + (z - left[1]) * dz, y, (z - left[1]) * dx - (x - left[0]) * dz])
  )
  .filter(tri => {
   return tri.some(([x]) => x > 0) && tri.some(([x]) => x < length);
  });
}
function projection({left, wall, eaves}, triangles, length, dx, dz) {
 const faces = project(left, triangles, length, dx, dz);
 let worst = 0;
 const steps = Math.ceil(length / 0.05);
 for (const t of [0.1, 0.3, 0.5, 0.7, 0.9]) {
  const y = wall[0] + t * (Math.min(eaves?.y ?? Infinity, wall[1]) - wall[0]);
  for (let i = 0; i < steps; i++) {
   const p = [((i + 0.5) * length) / steps, y];
   // A ray through a short return can also hit another wing of the house.
   let nearest = -Infinity;
   for (const face of faces) {
    const depth = heightAt(face, p);
    if (Math.abs(depth) < Math.abs(nearest)) nearest = depth;
   }
   worst = Math.max(worst, nearest);
  }
 }
 return worst;
}

function blocked({left, right, wall}, building, length, dx, dz) {
 // Start just inside the sheet since surveyed party walls can overlap
 // by the same 35 cm allowed when matching a sheet to its own survey.
 const nearby = manifest.buildings.filter(
  ({id, bounds: [x, , z, X, , Z]}) =>
   id !== building.id &&
   x <= Math.max(left[0], right[0]) + 1.5 &&
   X >= Math.min(left[0], right[0]) - 1.5 &&
   z <= Math.max(left[1], right[1]) + 1.5 &&
   Z >= Math.min(left[1], right[1]) - 1.5
 );
 const faces = nearby.flatMap(b => project(left, survey(b, 'walls'), length, dx, dz));
 let hits = 0;
 const columns = 11,
  rows = 5;
 for (let i = 0; i < columns; i++)
  for (let j = 0; j < rows; j++) {
   const p = [(length * (i + 0.5)) / columns, wall[0] + ((wall[1] - wall[0]) * (j + 0.5)) / rows];
   if (
    faces.some(face => {
     const depth = heightAt(face, p);
     return depth >= -0.35 && depth <= 1.5;
    })
   )
    hits++;
  }
 return hits > (columns * rows) / 2;
}

/** Where a sheet leaves the surveyed walls, or faces into the house. */
function astray({walls}, building) {
 const triangles = survey(building, 'walls'),
  lines = triangles.flatMap(([a, b, c]) => [
   [a, b],
   [b, c],
   [c, a]
  ]),
  roof = survey(building, 'roofs'),
  found = [];
 for (const [n, {left, right, dormers}] of walls.entries()) {
  const length = Math.hypot(right[0] - left[0], right[1] - left[1]),
   dx = (right[0] - left[0]) / length,
   dz = (right[1] - left[1]) / length;
  const depth = projection(walls[n], triangles, length, dx, dz);
  if (blocked(walls[n], building, length, dx, dz))
   found.push(`wall ${n} faces another building within 1.5 m over most of its area`);
  if (depth > paintOffset)
   found.push(`wall ${n}: survey projects ${depth.toFixed(4)} m against ${paintOffset} m of paint`);
  for (const t of [0, 0.25, 0.5, 0.75, 1]) {
   const p = [left[0] + dx * length * t, left[1] + dz * length * t];
   const off = Math.min(...lines.map(([a, b]) => toSegment(p, a, b)));
   if (off > 0.35) found.push(`wall ${n} is ${off.toFixed(2)} m off the survey at ${Math.round(t * 100)} %`);
  }
  // Facing the wall with its left end on the left, the house is straight ahead.
  // A long probe can cross the whole width of a short return.
  const step = Math.min(length, 1.5);
  const ahead = [(left[0] + right[0]) / 2 + dz * step, (left[1] + right[1]) / 2 - dx * step];
  if (!roof.some(t => Number.isFinite(heightAt(t, ahead))))
   found.push(`wall ${n} faces into the house. Swap left and right`);
  if (!dormers) continue;
  const {list, out, y, h} = dormers;
  for (const {at} of list) {
   const face = [left[0] + dx * at - dz * out, left[1] + dz * at + dx * out];
   const top = Math.max(...roof.map(t => heightAt(t, face)));
   const label = `wall ${n} dormer at ${at}`;
   if (!Number.isFinite(top)) found.push(`${label} misses the roof`);
   else if (y - h / 2 > top + 0.15)
    found.push(`${label} floats ${(y - h / 2 - top).toFixed(2)} m above the roof at ${top.toFixed(2)}`);
   else if (y + h / 2 <= top) found.push(`${label} is buried under the roof at ${top.toFixed(2)}`);
  }
 }
 return found;
}
function measure(draw) {
 const k = new Kit({});
 draw(k);
 const count = kit =>
  Object.values(kit?.batches ?? {}).reduce((sum, batch) => sum + (batch.build()?.index.count ?? 0) / 3, 0);
 const heights = Object.values(k.batches).flatMap(batch => {
  const p = batch.build()?.getAttribute('position');
  return p ? Array.from({length: p.count}, (_, i) => p.getY(i)) : [];
 });
 return {triangles: count(k), near: count(k.close), close: k.close, batches: k.batches, heights};
}

test('some fronts are written as sheets', () => assert.ok(fronts.length >= 2));

for (const [name, {sheet, place}] of fronts)
 test(name, async t => {
  // Drawing an impossible sheet could run forever, so stop at the first list.
  assert.deepEqual(problems(sheet), []);
  const found = manifest.buildings.filter(b => b.id.startsWith('ID_' + sheet.survey));
  assert.equal(found.length, 1, 'survey must name one building');
  await t.test('stands on the surveyed walls, facing out', () => {
   assert.deepEqual(astray(sheet, found[0]), []);
   const [, base, , , ridge] = found[0].bounds;
   for (const y of measure(place.draw).heights) assert.ok(y > base - 0.5 && y < ridge + 2, `a piece at ${y}`);
   if (!sheet.target) return;
   const [x, y, z] = sheet.target;
   const off = Math.min(...sheet.walls.map(({left, right}) => toSegment([x, z], left, right)));
   assert.ok(off < 3 && y > base && y < ridge, 'target must be the middle of the front');
  });
  await t.test('stays light, with its small parts near only', () => {
   const full = measure(place.draw),
    far = measure(place.far);
   assert.equal(far.close, undefined, 'extra must draw small pieces through near');
   assert.equal(far.triangles, full.triangles);
   const count = key => sheet.walls.reduce((sum, w) => sum + (w[key]?.list ?? w[key] ?? []).length, 0);
   const windows = sheet.walls.reduce((sum, {bays = [], rows = []}) => sum + bays.length * rows.length, 0);
   const most =
    sheet.walls.length * 90 + windows * 36 + count('shops') * 24 + count('dormers') * 50 + count('stacks') * 24;
   assert.ok(full.triangles <= most, `${full.triangles} triangles always drawn, ${most} allowed`);
   assert.ok(full.near > windows * 20, 'window details are missing from near');
  });
  await t.test('has a light version in the same place', () => {
   const full = measure(place.draw),
    light = measure(place.light);
   assert.equal(light.close, undefined);
   assert.ok(light.triangles < full.triangles * 0.55, `${light.triangles} of ${full.triangles} triangles`);
   for (const [finish, batch] of Object.entries(full.batches)) {
    const a = batch.build(),
     b = light.batches[finish].build();
    assert.equal(!a, !b, finish);
    if (!a) continue;
    a.computeBoundingBox();
    b.computeBoundingBox();
    for (const end of ['min', 'max'])
     assert.ok(a.boundingBox[end].distanceTo(b.boundingBox[end]) < 0.5, `${finish} ends elsewhere`);
   }
  });
 });

test('the checks notice the usual mistakes', () => {
 // The former Château 4 sheet stood against 9735B221.
 const chateau = manifest.buildings.find(b => b.id.startsWith('ID_2DE534BB'));
 const party = {left: [-40.99, -153.97], right: [-36.25, -149.54], wall: [12.5, 23.8]};
 assert.match(astray({walls: [party]}, chateau).join(), /faces another building/);
 const sheet = fronts.find(([name]) => name.startsWith('hochberg19'))[1].sheet,
  wall = sheet.walls[0],
  building = manifest.buildings.find(b => b.id.startsWith('ID_' + sheet.survey));
 const wrong = change => problems({walls: [{...wall, ...change}]});
 assert.match(wrong({bays: [3, 4.5, 9]}).join(), /overlaps/);
 assert.match(wrong({bays: undefined}).join(), /only drawn together/);
 assert.match(wrong({bands: [38.2]}).join(), /crosses row/);
 assert.match(wrong({corners: [{...wall.corners[0], step: 0}]}).join(), /step/);
 assert.match(wrong({shut: [[3, 0]]}).join(), /no window/);
 const {left, right} = wall;
 const raised = {...wall, dormers: {...wall.dormers, y: building.bounds[4] + 2}};
 assert.match(astray({walls: [raised]}, building).join(), /floats/);
 const buried = {...wall, dormers: {...wall.dormers, y: building.bounds[1]}};
 assert.match(astray({walls: [buried]}, building).join(), /buried/);
 const length = Math.hypot(right[0] - left[0], right[1] - left[1]);
 const inset = ([x, z]) => [x + (0.1 * (right[1] - left[1])) / length, z - (0.1 * (right[0] - left[0])) / length];
 assert.match(astray({walls: [{...wall, left: inset(left), right: inset(right)}]}, building).join(), /survey projects/);
 assert.match(astray({walls: [{...wall, left: right, right: left}]}, building).join(), /Swap/);
 assert.match(astray({walls: [{...wall, left: [left[0] - 1, left[1]], right}]}, building).join(), /off the survey/);
});

test('a front on an old town house hides the generic windows behind it', () => {
 const {houses} = JSON.parse(readFileSync('public/data/district.json', 'utf8'));
 for (const [name, {sheet}] of fronts) {
  if (!houses.some(house => house.id.startsWith('ID_' + sheet.survey))) continue;
  for (const {left, right} of sheet.walls)
   assert.ok(
    modelledWalls.some(([a, b, c, d]) => [left, right].every(end => toSegment(end, [a, b], [c, d]) < 0.1)),
    `${name}: add the wall ${left} to ${right} to modelledWalls in src/ground/district.ts`
   );
 }
});
