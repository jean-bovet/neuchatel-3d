import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test, {after} from 'node:test';
import {createServer} from 'vite';

// The football pitch of the Terrains des Charmettes (#271): the turf is on
// the surveyed plane, the plan is the one measured on SWISSIMAGE.
const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
const {place, spot, strip, pitch, areas, outline, small, court, goals, masts, fence} = await server.ssrLoadModule(
 '/src/places/charmettes-place.ts'
);
const {corner, turf, plane, lift, charmettesDeck, passage} = await server.ssrLoadModule('/src/roads/charmettesPass.ts');

// A model ground that follows the plane, except for a sag under the east
// end and a rise at the west end, as the real model has.
const sag = (x, z) => {
 const u = (x - corner[0]) * 0.9737 + (z - corner[1]) * 0.2277;
 return plane(u) + (u > 60 ? -(u - 60) / 20 : u < 5 ? 0.2 : -0.02);
};
const build = ground => {
 const kit = new Kit({});
 kit.height = ground;
 place.draw(kit);
 const read = batch => {
  const geometry = batch.build(),
   p = geometry.getAttribute('position');
  return {
   triangles: geometry.index.count / 3,
   points: Array.from({length: p.count}, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)])
  };
 };
 return {kit, solid: read(kit.batches.solid), lamp: read(kit.batches.lamp), near: read(kit.close.batches.solid)};
};
const {kit, solid, lamp, near} = build(sag);
// A point of the model back in the pitch's own metres.
const local = ([x, , z]) => [
 (x - corner[0]) * 0.9737 + (z - corner[1]) * 0.2277,
 -(x - corner[0]) * 0.2277 + (z - corner[1]) * 0.9737
];
const size = ([u0, v0, u1, v1]) => [u1 - u0, v1 - v0];
const close = (a, b, slack = 0.01) => Math.abs(a - b) < slack;

test('the plan is the one measured on the aerial image', () => {
 // 13.2° clockwise from east, and centred on the mapped pitch (OpenStreetMap way 32018398).
 assert.ok(close(Math.hypot(0.9737, 0.2277), 1, 0.0001));
 const [x, z] = spot((turf[0] + turf[2]) / 2, (turf[1] + turf[3]) / 2);
 assert.ok(Math.hypot(x + 2046, z - 258) < 3, `centre ${x}, ${z}`);
 assert.deepEqual(size(turf).map(Math.round), [96, 49]);
 assert.deepEqual(
  size(pitch).map(n => +n.toFixed(1)),
  [57.1, 41]
 );
 for (const area of areas) assert.deepEqual(size(area).map(Math.round), [12, 29]);
 assert.deepEqual(
  size(outline).map(n => +n.toFixed(1)),
  [90.3, 44.2]
 );
 assert.deepEqual(size(small).map(Math.round), [25, 41]);
 // Every painted rectangle and the strip on the bank keep to their side of the fence.
 for (const [u0, v0, u1, v1] of [pitch, outline, small, court, ...areas])
  assert.ok(u0 > turf[0] && v0 > turf[1] && u1 < turf[2] && v1 < turf[3]);
 assert.ok(strip[3] < turf[1]);
 // Goals stand on a line, in the middle of it.
 assert.equal(goals.length, 4);
 for (const [u, v, du] of goals)
  if (du) assert.ok((u === pitch[0] || u === pitch[2]) && v === (pitch[1] + pitch[3]) / 2);
  else assert.ok((v === small[1] || v === small[3]) && close(u, (small[0] + small[2]) / 2));
 assert.equal(masts.length, 4);
 for (const [u, v] of masts) assert.ok(u > 0 && u < 90 && (v < turf[1] - 1 || v > turf[3] + 1));
});

test('the turf lies on the surveyed plane and never under the ground', () => {
 // 105.25 m above the lake at the west end, 1 m lower 88 m further east.
 assert.ok(close(plane(0), 105.25) && close(plane(0) - plane(88), 1, 0.01));
 const inside = solid.points.filter(q => {
  const [u, v] = local(q);
  return u > turf[0] - 0.01 && u < turf[2] + 0.01 && v > turf[1] - 0.01 && v < turf[3] + 0.01;
 });
 // 33 by 17 ground points, each on the plane or on the higher ground.
 const surface = inside.filter(q => close(q[1], Math.max(plane(local(q)[0]), sag(q[0], q[2])) + lift, 0.001));
 assert.ok(surface.length >= 32 * 2 * 17);
 for (const q of inside) assert.ok(q[1] > sag(q[0], q[2]) - 0.41, `under the ground at ${local(q)}`);
 // Where the ground sags, the edge goes down into it.
 const foot = Math.min(...inside.map(q => q[1] - sag(q[0], q[2])));
 assert.ok(close(foot, -0.4, 0.001));
 // The paint is 4 cm above the turf: the highest flat point of each line.
 const [x, z] = spot(pitch[0], pitch[1]);
 const cornerFlag = solid.points.filter(q => Math.hypot(q[0] - x, q[2] - z) < 0.2).map(q => q[1]);
 assert.ok(cornerFlag.some(y => close(y, Math.max(plane(pitch[0]), sag(x, z)) + lift + 0.04, 0.02)));
});

test('goals, masts and fence have their estimated sizes', () => {
 // With the ground below it everywhere, the turf is the plane itself.
 const flat = build(() => 100);
 const [x, z] = spot(pitch[2], 23.5);
 // The east goal: two posts 5 m apart and a bar 2 m above the turf.
 const posts = flat.solid.points.filter(q => {
  const [u, v] = local(q);
  return Math.abs(u - pitch[2]) < 0.2 && Math.abs(v - 23.5) < 2.7 && q[1] > plane(pitch[2]) + lift + 0.2;
 });
 const across = posts.map(q => local(q)[1]);
 assert.ok(close(Math.max(...across) - Math.min(...across), 5.1, 0.11));
 assert.ok(close(Math.max(...posts.map(q => q[1])) - (plane(pitch[2]) + lift), 2.05, 0.02));
 // Its middle as read on the image, straight from the pixels.
 assert.ok(Math.hypot(x + 2034.8, z - 262.2) < 0.5, `east goal at ${x}, ${z}`);
 // Masts 15 m high stand on the ground, with three lamps each.
 assert.ok(close(Math.max(...flat.solid.points.map(q => q[1])), 100 + 15.06, 0.01));
 assert.equal(flat.lamp.triangles, 4 * 3 * 12);
 // The fence: 4 m behind the goals, 2 m along the sides.
 assert.deepEqual(fence, [4, 2]);
 const tops = flat.near.points.map(q => [local(q), q[1] - plane(local(q)[0]) - lift]);
 const end = tops.filter(([[u]]) => Math.abs(u - turf[0]) < 0.1).map(([, h]) => h);
 const side = tops.filter(([[u, v]]) => Math.abs(v - turf[3]) < 0.1 && u > 10 && u < 80).map(([, h]) => h);
 assert.ok(close(Math.max(...end), 4.025, 0.03) && close(Math.max(...side), 2.025, 0.03));
});

test('it stays light and stops nobody', () => {
 assert.ok(solid.triangles + lamp.triangles < 2400, `always drawn ${solid.triangles + lamp.triangles}`);
 assert.ok(near.triangles < 3000, `near-only ${near.triangles}`);
 // No paving sheet, no lamp pool, no seat and nothing for walkers to avoid.
 assert.equal(kit.ground, undefined);
 assert.deepEqual([kit.lamps, kit.seats, kit.trees, kit.close.lamps, kit.close.seats], [[], [], [], [], []]);
 assert.equal(kit.g.furniture, undefined);
 assert.deepEqual(Object.keys(place), ['draw']);
});

test('a walker stands on the turf and comes off it down a slope', () => {
 assert.equal(passage.minimum[1], charmettesDeck);
 // Open ground: no floor, deck or keep that would treat it as a covered way.
 assert.deepEqual(Object.keys(passage), ['minimum']);
 for (const [u, v] of [
  [0, 0],
  [45, 22],
  [93, 46],
  [turf[0], turf[3]]
 ])
  assert.ok(close(charmettesDeck(...spot(u, v)), plane(u) + lift, 0.001), `on the turf at ${u}, ${v}`);
 // One metre down for each metre out, and nothing 4 m from the fence.
 assert.ok(close(charmettesDeck(...spot(45, turf[3] + 1.5)), plane(45) + lift - 1.5, 0.01));
 assert.ok(close(charmettesDeck(...spot(turf[2] + 3, 20)), plane(turf[2] + 3) + lift - 3, 0.01));
 assert.equal(charmettesDeck(...spot(45, turf[3] + 4.1)), undefined);
 assert.equal(charmettesDeck(...spot(turf[0] - 4.1, 20)), undefined);
 // Walking in from any side, the standing height changes by at most the step.
 for (let v = turf[3] + 4; v > turf[1] - 4; v -= 0.25) {
  const [here, next] = [v, v - 0.25].map(w => charmettesDeck(...spot(80, w)) ?? -Infinity);
  if (Number.isFinite(here) && Number.isFinite(next)) assert.ok(Math.abs(here - next) < 0.251);
 }
});

test('it loads on approach and has a view, named in four languages', () => {
 const near = JSON.parse(readFileSync('src/places/near.json', 'utf8'));
 assert.ok(near.includes('charmettes'));
 assert.deepEqual(near, [...near].sort());
 const view = JSON.parse(readFileSync('src/stages.json', 'utf8')).find(row => row.id === 'charmettes');
 assert.equal(view.name, 'Charmettes football pitch');
 assert.equal(view.area, 'town');
 const [x, z] = spot((turf[0] + turf[2]) / 2, (turf[1] + turf[3]) / 2);
 assert.ok(Math.hypot(view.target[0] - x, view.target[2] - z) < 3);
 // Near enough for the lines and the fence to show on arrival.
 assert.ok(Math.hypot(...view.eye.map((n, i) => n - view.target[i])) < 180);
 const named = /'Charmettes football pitch': \[\s*'[^']+',\s*'[^']+',\s*'[^']+'\s*\]/;
 assert.ok(named.test(readFileSync('src/app/locale.ts', 'utf8')), 'French, German and Italian names');
});
