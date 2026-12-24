// The camera stays out of buildings: pan, zoom and free flight stop at walls
// and rest on roofs, while named views keep their exact place.
import {chromium} from 'playwright';
import {preview} from 'vite';
import assert from 'node:assert/strict';

const server = await preview({preview: {host: '127.0.0.1', port: 4195, strictPort: true}});
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
try {
 for (const mobile of [false, true]) {
  const viewport = mobile ? {width: 390, height: 844} : {width: 1360, height: 880};
  const page = await browser.newPage({viewport, isMobile: mobile, hasTouch: mobile});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://127.0.0.1:4195/');
  await page.waitForSelector('#startup', {state: 'detached'});
  const rest = () => page.waitForFunction(() => document.querySelector('#status').textContent.includes('At rest'));
  await rest();
  // Where the camera is, the roof over it and the ground under it.
  const camera = () =>
   page.evaluate(() => {
    const {camera, ground} = neuchatel,
     {x, y, z} = camera.position;
    return {x, y, z, roof: ground.roofs.top(x, z), ground: ground.height(x, z)};
   });
  const outside = async what => {
   const at = await camera();
   assert.ok(at.y >= at.roof, `${what}: camera at ${at.y.toFixed(1)} m under a roof at ${at.roof.toFixed(1)} m`);
   return at;
  };
  const place = async (position, target) => {
   await page.evaluate(([position, target]) => neuchatel.goTo('', {position, target, fov: 48}), [position, target]);
   await page.waitForFunction(
    ([x, , z]) => Math.hypot(neuchatel.camera.position.x - x, neuchatel.camera.position.z - z) < 0.01,
    position
   );
   await rest();
  };
  // A tall house with open street west of it: walk east from open ground
  // until a wall at least 10 m high stands in the way.
  const wall = await page.evaluate(() => {
   const {ground} = neuchatel;
   for (let z = -300; z < 300; z += 7)
    for (let x = -600; x < 600; x++) {
     const street = ground.height(x - 12, z);
     let open = true;
     for (let d = 1; d <= 24; d++) open &&= ground.roofs.top(x - d, z) === -Infinity;
     let deep = true;
     for (let d = 0; d < 8; d++) for (const s of [-3, 0, 3]) deep &&= ground.roofs.top(x + d, z + s) > street + 10;
     if (open && deep && Math.abs(ground.height(x - 24, z) - street) < 1.5) return {x, z, street};
    }
  });
  assert.ok(wall, 'a wall to test against');
  const eye = wall.street + 2.5;

  // Pan straight at the wall.
  await place([wall.x - 20, eye, wall.z], [wall.x + 20, eye - 2, wall.z]);
  for (let i = 0; i < 12; i++) {
   await page.keyboard.press('ArrowUp');
   await rest();
   await outside('pan');
  }
  let at = await camera();
  assert.ok(at.x > wall.x - 12 && at.x < wall.x, `pan reached the wall and stopped, x = ${at.x - wall.x}`);

  // Zoom at the wall.
  await place([wall.x - 20, eye, wall.z], [wall.x + 20, eye, wall.z]);
  for (let i = 0; i < 12; i++) {
   await page.keyboard.press('+');
   await rest();
   await outside('zoom in');
  }
  at = await camera();
  assert.ok(at.x > wall.x - 6 && at.x < wall.x, `zoom came close to the wall and stopped, x = ${at.x - wall.x}`);

  // Zoom out with the wall behind: the camera rises along it.
  await place([wall.x - 3, eye, wall.z], [wall.x - 30, eye - 3, wall.z]);
  for (let i = 0; i < 12; i++) {
   await page.keyboard.press('-');
   await rest();
   await outside('zoom out');
  }
  assert.ok((await camera()).y > eye + 10, 'zoom out is not held at the foot of the wall');

  // Zoom down on the roof.
  await place([wall.x + 3, wall.street + 150, wall.z + 40], [wall.x + 3, wall.street + 10, wall.z]);
  for (let i = 0; i < 16; i++) {
   await page.keyboard.press('+');
   await rest();
   await outside('zoom from above');
  }
  at = await camera();
  assert.ok(at.y < wall.street + 80, 'zoom from above came down');

  if (!mobile) {
   // Free flight at the wall, fast.
   await place([wall.x - 20, eye, wall.z], [wall.x + 20, eye, wall.z]);
   // The menu sits in the closed settings panel.
   const navigate = mode =>
    page.evaluate(mode => {
     const menu = document.querySelector('#navigation');
     menu.value = mode;
     menu.dispatchEvent(new Event('change'));
    }, mode);
   await navigate('fly');
   await page.locator('canvas').first().focus();
   await page.keyboard.down('ShiftLeft');
   await page.keyboard.down('KeyW');
   for (let i = 0; i < 10; i++) {
    await page.waitForTimeout(100);
    await outside('flight');
   }
   await page.keyboard.up('KeyW');
   await page.keyboard.up('ShiftLeft');
   at = await outside('flight');
   assert.ok(at.x < wall.x, 'flight stopped at the wall');
   await navigate('orbit');
  }

  // A view that ends under a roof keeps its exact place, as the named views
  // in arcades do, and the camera can then walk out through the wall.
  await place([wall.x + 4, eye, wall.z], [wall.x - 30, eye, wall.z]);
  at = await camera();
  assert.ok(Math.abs(at.y - eye) < 0.01 && at.y < at.roof, 'the view is held under the roof');
  for (let i = 0; i < 8; i++) {
   await page.keyboard.press('ArrowUp');
   await rest();
  }
  at = await outside('leaving');
  assert.ok(at.x < wall.x - 5, 'the camera left the covered view');
  assert.deepEqual(errors, []);
  console.log(mobile ? 'phone' : 'desktop', 'buildings passed');
  await page.close();
 }
} finally {
 await browser.close();
 server.httpServer.close();
}
