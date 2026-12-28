import assert from 'node:assert/strict';
import test, {after} from 'node:test';
import {createServer} from 'vite';

const server = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
after(() => server.close());
const {croixLevel, croixStreet, croixPath, wallEnd, wallLine} =
 await server.ssrLoadModule('/src/places/croixLevels.ts');

test('Rue du Château stands above the square and meets it at the end of the wall', () => {
 const drop = x => croixLevel(x, wallLine(x), true) - croixLevel(x, wallLine(x), false);
 assert.ok(drop(-19.5) > 2, 'two metres or more at the hotel');
 assert.ok(drop(-8) < 0.6, 'a low step at the lower end');
 for (let x = wallEnd + 0.01; x < 8; x += 0.5) assert.equal(drop(x), 0);
});
test('Levels follow swissALTI3D', () => {
 for (const [x, z, y] of [
  [-20.75, -137.75, 10.5],
  [-14.75, -139.75, 9.4],
  [-8.75, -139.75, 8.5],
  [-14.75, -131.75, 7.8],
  [-8.75, -132.75, 7.9],
  [0.25, -134.75, 7.2],
  [5.25, -132.75, 7]
 ])
  assert.ok(Math.abs(croixLevel(x, z, z < wallLine(x)) - y) < 0.25, `${x}, ${z}`);
});
test('Only the street behind the wall lifts walkers and the camera', () => {
 assert.ok(croixStreet(-14, -139) > 9);
 assert.equal(croixStreet(-14, -133), undefined);
 assert.equal(croixStreet(0, -140), undefined);
});
test('The mapped streets keep their paving outside the square', () => {
 assert.ok(croixPath(26480453, 1) && !croixPath(26480453, 2));
 assert.ok(croixPath(30692325, 7) && !croixPath(30692325, 6));
});
