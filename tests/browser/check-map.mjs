import {chromium} from 'playwright';
import {serve} from './server.mjs';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';

const server = await serve();
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
mkdirSync('test-results', {recursive: true});
try {
 for (const mobile of [true, false]) {
  const viewport = mobile ? {width: 390, height: 844} : {width: 1360, height: 880};
  const page = await browser.newPage({viewport, isMobile: mobile, hasTouch: mobile});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const pose = () =>
   page.evaluate(() => {
    const {camera, controls} = neuchatel;
    return {
     heading: controls.getAzimuthalAngle(),
     tilt: controls.getPolarAngle(),
     range: camera.position.distanceTo(controls.target),
     target: controls.target.toArray()
    };
   });
  // A view that never rests is a failure of the viewer: say what it was doing.
  const rest = () =>
   page
    .waitForFunction(() => document.querySelector('#status').textContent.includes('At rest'))
    .catch(async error => {
     const {range} = await pose();
     const status = await page.textContent('#status');
     error.message += `\nThe view did not come to rest: status "${status}", ${range} m from its pivot.`;
     throw error;
    });
  await page.goto(server.origin + '/');
  await page.waitForSelector('#startup', {state: 'detached'});
  await rest();
  // The gestures below are measured over the open water of the waterfront view.
  await page.evaluate(() => neuchatel.goTo('lake'));
  await page.waitForFunction(() => Math.abs(neuchatel.camera.position.z - 400) < 0.01);
  await rest();
  const device = mobile ? 'phone' : 'desktop';
  for (const colorScheme of ['light', 'dark']) {
   await page.emulateMedia({colorScheme});
   await page.screenshot({path: `test-results/map-${device}-${colorScheme}.png`});
  }
  const tool = async name => {
   await page.getByRole('button', {name, exact: true}).click();
   await rest();
  };
  const initial = await pose();
  await tool('View from above');
  assert.ok((await pose()).tilt < 0.001);
  await tool('Face north');
  assert.ok(Math.abs((await pose()).heading) < 0.001);
  assert.ok((await pose()).target.every((v, i) => Math.abs(v - initial.target[i]) < 0.01));
  if (mobile) {
   const session = await page.context().newCDPSession(page);
   const touch = (type, points = []) =>
    session.send('Input.dispatchTouchEvent', {
     type,
     touchPoints: points.map(([x, y], id) => ({x, y, id}))
    });
   async function gesture(start, end) {
    await touch('touchStart', start);
    if (end) await touch('touchMove', end);
    await touch('touchEnd');
    await rest();
   }
   await gesture([[120, 450]], [[190, 450]]);
   const moved = await pose();
   assert.ok(moved.target[0] < initial.target[0] && Math.abs(moved.heading) < 0.001);
   await gesture(
    [
     [140, 400],
     [240, 400]
    ],
    [
     [90, 400],
     [290, 400]
    ]
   );
   const pinched = await pose();
   assert.ok(pinched.range < moved.range * 0.6 && Math.abs(pinched.heading) < 0.001);
   await gesture(
    [
     [140, 400],
     [240, 400]
    ],
    [
     [150, 370],
     [230, 430]
    ]
   );
   assert.ok(Math.abs((await pose()).heading) > 0.4);
   await gesture(
    [
     [140, 400],
     [240, 400]
    ],
    [
     [140, 280],
     [240, 280]
    ]
   );
   const tilted = await pose();
   assert.ok(tilted.tilt > 0.25);
   await gesture([
    [140, 400],
    [240, 400]
   ]);
   assert.ok((await pose()).range > tilted.range * 1.5);
   await page.touchscreen.tap(195, 422);
   await page.touchscreen.tap(195, 422);
   await rest();
   assert.ok(Math.abs((await pose()).range - tilted.range) < 5);
   // Use open water so the world point under the fingers is known in both
   // views. An orbit about the screen centre would displace it by ~100 px.
   for (const depth of [0.03, 240]) {
    const anchor = await page.evaluate(depth => {
     const {camera, controls} = neuchatel;
     camera.position.set(0, 300, 1200 + depth);
     controls.target.set(0, 0.05, 1200);
     controls.update();
     camera.updateMatrixWorld();
     const ray = camera.position
      .clone()
      .set((2 * 110) / innerWidth - 1, 1 - (2 * 540) / innerHeight, 0.5)
      .unproject(camera)
      .sub(camera.position);
     return camera.position
      .clone()
      .addScaledVector(ray, (0.05 - camera.position.y) / ray.y)
      .toArray();
    }, depth);
    await rest();
    await touch('touchStart', [
     [60, 540],
     [160, 540]
    ]);
    // The first move barely crosses the recognition angle. Only the excess
    // should rotate the map, then subsequent moves should track one-to-one.
    for (const [x, y] of [
     [49.44, 7.47],
     [40, 30],
     [30, 40],
     [0, 50]
    ]) {
     await touch('touchMove', [
      [110 - x, 540 - y],
      [110 + x, 540 + y]
     ]);
     // The phone renderer can skip frames. Wait for this turn to reach OrbitControls.
     await page.waitForFunction(
      angle => Math.abs(neuchatel.controls.getAzimuthalAngle() - angle) < 0.002,
      Math.atan2(y, x) - 0.14,
      {timeout: 5000}
     );
     const drift = await page.evaluate(anchor => {
      const {camera} = neuchatel;
      camera.updateMatrixWorld();
      const p = camera.position.clone().fromArray(anchor).project(camera);
      return Math.hypot(((p.x + 1) * innerWidth) / 2 - 110, ((1 - p.y) * innerHeight) / 2 - 540);
     }, anchor);
     assert.ok(drift < 1, `Two-finger pivot drifted ${drift} px`);
    }
    await touch('touchEnd');
    await rest();
    assert.ok(Math.abs((await pose()).heading - (Math.PI / 2 - 0.14)) < 0.01);
   }
   // Fine control (issue 69). Emulated touch, played one step per frame with
   // set timestamps, so every run sends the same input.
   const frame = () =>
    page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
   let clock = Date.now() / 1000;
   const send = async (type, points, ms = 16) => {
    clock += ms / 1000;
    await session.send('Input.dispatchTouchEvent', {
     type,
     timestamp: clock,
     touchPoints: points.map(([x, y, id], i) => ({x, y, id: id ?? i}))
    });
    await frame();
   };
   const between = (from, to, count) =>
    Array.from({length: count}, (_, i) => from.map((p, j) => p.map((v, k) => v + ((to[j][k] - v) * (i + 1)) / count)));
   const fingers = (x, y, span, angle = 0) => [
    [x - (Math.cos(angle) * span) / 2, y - (Math.sin(angle) * span) / 2],
    [x + (Math.cos(angle) * span) / 2, y + (Math.sin(angle) * span) / 2]
   ];
   // Play a gesture and return the pose after each step. Chromium may deliver
   // two steps in one frame, so the limits on a step allow for two.
   async function play(from, to, count, ms) {
    const trace = [await pose()];
    await send('touchStart', from);
    for (const points of between(from, to, count)) {
     await send('touchMove', points, ms);
     trace.push(await pose());
    }
    return trace;
   }
   // Hold still before lifting, so nothing glides.
   const lift = async () => {
    await send('touchEnd', [], 150);
    await rest();
    return pose();
   };
   const degrees = 180 / Math.PI;
   // Straight down over open water, then tilted over the same point.
   const water = async depth => {
    await page.evaluate(depth => {
     const {camera, controls} = neuchatel;
     camera.position.set(0, 300, 1200 + depth);
     controls.target.set(0, 0.05, 1200);
     controls.update();
    }, depth);
    await rest();
   };
   for (const depth of [0.03, 240]) {
    // A small pinch zooms a little, and never by a jump.
    await water(depth);
    let trace = await play(fingers(195, 560, 120), fingers(195, 560, 132), 12);
    let end = await lift();
    for (let i = 1; i < trace.length; i++)
     assert.ok(
      trace[i].range > trace[i - 1].range * 0.975,
      `A small pinch jumped by ${trace[i].range / trace[i - 1].range}`
     );
    assert.ok(
     end.range < trace[0].range * 0.995 && end.range > trace[0].range * 0.97,
     `A 12 px pinch zoomed by ${end.range / trace[0].range}`
    );
    // A long one still travels.
    await water(depth);
    trace = await play(fingers(195, 560, 100), fingers(195, 560, 300), 10);
    end = await lift();
    assert.ok(end.range < trace[0].range * 0.4, `A long pinch zoomed by ${end.range / trace[0].range}`);
    assert.ok(
     Math.abs(end.heading) < 0.001 && Math.abs(end.tilt - trace[0].tilt) < 0.001,
     'A straight pinch should neither turn nor tilt'
    );
    // A pinch that turns a little, as fingers do, does not rotate the map.
    await water(depth);
    trace = await play(fingers(195, 560, 120), fingers(195, 560, 170, 9 / degrees), 10);
    end = await lift();
    assert.ok(
     Math.abs(end.heading) < 0.001 && end.range < trace[0].range * 0.8,
     'A slightly turned pinch should zoom without rotating'
    );
    // A clear twist turns by what passes the recognition angle.
    await water(depth);
    trace = await play(fingers(195, 560, 140), fingers(195, 560, 140, 30 / degrees), 10);
    end = await lift();
    assert.ok(Math.abs(end.heading * degrees - 22) < 1, `A 30° twist turned ${end.heading * degrees}°`);
   }
   // A short two-finger slide tilts by a few degrees, a long one most of the way.
   await water(0.03);
   let trace = await play(fingers(195, 560, 100), fingers(195, 540, 100), 10);
   let end = await lift();
   let tilt = (end.tilt - trace[0].tilt) * degrees;
   assert.ok(tilt > 1 && tilt < 3.5, `A 20 px slide tilted ${tilt}°`);
   for (let i = 1; i < trace.length; i++)
    assert.ok(
     (trace[i].tilt - trace[i - 1].tilt) * degrees < 1.2,
     'A small tilt jumped: ' + trace.map(t => t.tilt * degrees)
    );
   await water(0.03);
   trace = await play(fingers(195, 700, 100), fingers(195, 400, 100), 15);
   end = await lift();
   tilt = (end.tilt - trace[0].tilt) * degrees;
   assert.ok(tilt > 50 && tilt < 65, `A 300 px slide tilted ${tilt}°`);
   // The point under one finger stays under it, and a slow release does not glide.
   const held = ([x, y]) =>
    page.evaluate(
     ([x, y]) => {
      const {camera, groundDistance} = neuchatel;
      camera.updateMatrixWorld();
      const ray = camera.position
       .clone()
       .set((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight, 0.5)
       .unproject(camera)
       .sub(camera.position)
       .normalize();
      return camera.position.clone().addScaledVector(ray, groundDistance(camera.position, ray)).toArray();
     },
     [x, y]
    );
   const drawn = at =>
    page.evaluate(at => {
     const {camera} = neuchatel;
     camera.updateMatrixWorld();
     const p = camera.position.clone().fromArray(at).project(camera);
     return [((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight];
    }, at);
   for (const depth of [0.03, 240]) {
    await water(depth);
    let anchor = await held([150, 560]);
    // 100 px/s, released while still moving.
    await play([[150, 560]], [[174, 560]], 8, 30);
    await send('touchEnd', [], 30);
    await rest();
    let [x, y] = await drawn(anchor);
    assert.ok(
     Math.hypot(x - 174, y - 560) < 1.5,
     `A slow drag ended ${Math.hypot(x - 174, y - 560)} px from the finger`
    );
    // A flick still glides on, in the same direction.
    await water(depth);
    anchor = await held([120, 560]);
    await play([[120, 560]], [[240, 560]], 6, 12);
    await send('touchEnd', [], 12);
    await rest();
    [x, y] = await drawn(anchor);
    assert.ok(
     x > 240 + 30 && x < 240 + 260 && Math.abs(y - 560) < 3,
     `A flick should glide on, and ended ${x - 240} px past the finger`
    );
   }
   // One finger, then two, then one again: nothing moves as a finger lands or
   // lifts, and the finger left on the glass drags on once it clearly moves.
   await water(240);
   const same = (a, b, what) =>
    assert.ok(
     a.target.every((v, i) => Math.abs(v - b.target[i]) < 1e-6) &&
      Math.abs(a.range - b.range) < 1e-6 &&
      Math.abs(a.heading - b.heading) < 1e-6 &&
      Math.abs(a.tilt - b.tilt) < 1e-6,
     what
    );
   trace = await play([[150, 560]], [[190, 560]], 4);
   await send('touchStart', [
    [190, 560, 0],
    [290, 560, 1]
   ]);
   same(trace.at(-1), await pose(), 'A second finger landing should not move the map');
   for (const points of between(
    [
     [190, 560],
     [290, 560]
    ],
    [
     [170, 560],
     [310, 560]
    ],
    5
   ))
    await send('touchMove', points);
   const pinchedTo = await pose();
   assert.ok(pinchedTo.range < trace.at(-1).range * 0.95, 'The pinch should zoom after a drag');
   await send('touchEnd', [[170, 560, 0]]);
   same(pinchedTo, await pose(), 'A finger lifting should not move the map');
   await send('touchMove', [[318, 560, 1]]);
   same(pinchedTo, await pose(), 'A slip of the finger left should not move the map');
   await send('touchMove', [[324, 560, 1]]);
   same(pinchedTo, await pose(), 'Picking the drag up again should not jump');
   const anchor = await held([324, 560]);
   for (const x of [334, 344, 354, 364]) await send('touchMove', [[x, 560, 1]], 12);
   await send('touchEnd', [], 12);
   await rest();
   const [x, y] = await drawn(anchor);
   assert.ok(Math.hypot(x - 364, y - 560) < 1.5, 'The finger left should drag the map, and not glide');
   // Double-tap and drag zooms gently enough to stop where wanted.
   await water(0.03);
   const wide = await pose();
   await page.touchscreen.tap(195, 560);
   clock = Date.now() / 1000;
   await send('touchStart', [[195, 560]], 60);
   for (const points of between([[195, 560]], [[195, 600]], 4)) await send('touchMove', points);
   await page.waitForTimeout(400);
   await send('touchEnd', []);
   await rest();
   const quick = (await pose()).range / wide.range;
   assert.ok(quick > 0.75 && quick < 0.85, `A 40 px double-tap drag zoomed by ${quick}`);
   // At eye level on Place des Halles, a finger on a façade points through it
   // at ground hundreds of metres away. Zooming there stays on the square.
   const clearance = () =>
    page.evaluate(() => {
     const {camera, groundDistance} = neuchatel;
     return groundDistance(camera.position, camera.position.clone().set(0, -1, 0));
    });
   const square = async () => {
    await page.evaluate(() => {
     const {camera, groundDistance, goTo} = neuchatel;
     const y = 3000 - groundDistance(camera.position.clone().set(66, 3000, 20), camera.position.clone().set(0, -1, 0));
     goTo('', {position: [66, y + 30 * Math.cos(1.5), 20 + 30 * Math.sin(1.5)], target: [66, y, 20], fov: 40});
    });
    await page.waitForTimeout(250);
    await rest();
    return page.evaluate(() => neuchatel.camera.position.toArray());
   };
   const walked = async from => {
    const to = await page.evaluate(() => neuchatel.camera.position.toArray());
    assert.ok((await clearance()) > 1.79, 'The camera should stay above the ground');
    return Math.hypot(...to.map((v, i) => v - from[i]));
   };
   let from = await square();
   await play(fingers(195, 300, 120), fingers(195, 300, 132), 6);
   await lift();
   let metres = await walked(from);
   assert.ok(metres > 0.05 && metres < 3, `A small pinch on a façade moved ${metres} m`);
   from = await square();
   await play(fingers(195, 300, 100), fingers(195, 300, 300), 10);
   await lift();
   metres = await walked(from);
   assert.ok(metres > 15 && metres < 60, `A long pinch on a façade moved ${metres} m`);
   from = await square();
   await page.touchscreen.tap(195, 300);
   await page.touchscreen.tap(195, 300);
   await rest();
   metres = await walked(from);
   assert.ok(metres > 5 && metres < 25, `A double tap on a façade moved ${metres} m`);
   // A long tilt and a drag there end standing on the square.
   from = await square();
   await play(fingers(195, 500, 100), fingers(195, 200, 100), 15);
   await lift();
   assert.ok((await walked(from)) < 3, 'Tilting at eye level should look up in place');
   from = await square();
   await play([[195, 440]], [[195, 420]], 4);
   await lift();
   metres = await walked(from);
   assert.ok(metres > 0.2 && metres < 2, `A 20 px drag at eye level moved ${metres} m`);
  } else {
   await page.mouse.move(600, 450);
   await page.mouse.down();
   await page.mouse.move(720, 450, {steps: 4});
   await page.mouse.up();
   await rest();
   const moved = await pose();
   assert.ok(moved.target[0] < initial.target[0] && Math.abs(moved.heading) < 0.001);
   await page.mouse.wheel(0, -120);
   await rest();
   assert.ok((await pose()).range < moved.range);
   const pivot = (await pose()).target;
   await page.keyboard.down('Alt');
   await page.mouse.down();
   await page.mouse.move(810, 450, {steps: 4});
   await page.mouse.up();
   await page.keyboard.up('Alt');
   await rest();
   const rotated = await pose();
   assert.ok(Math.abs(rotated.heading) > 0.4 && rotated.tilt < 0.001);
   assert.ok(
    rotated.target.every((v, i) => Math.abs(v - pivot[i]) < 0.01),
    'Option-drag should rotate in place'
   );
   await tool('Face north');
   await page.mouse.move(720, 450);
   await page.mouse.down({button: 'right'});
   await page.mouse.move(810, 350, {steps: 4});
   await page.mouse.up({button: 'right'});
   await rest();
   const turned = await pose();
   assert.ok(turned.tilt > 0.4 && Math.abs(turned.heading) > 0.4);
   await tool('Face north');
   assert.ok(Math.abs((await pose()).heading) < 0.001);
   await tool('View from above');
   await tool('Tilt the map');
   assert.ok(Math.abs((await pose()).tilt - turned.tilt) < 0.01);
   // Option with the arrows turns the map. A drag on the compass turns and
   // tilts it without facing north, and a click on it still faces north.
   const facing = await pose();
   await page.keyboard.press('Alt+ArrowRight');
   await rest();
   const keyed = await pose();
   assert.ok(
    keyed.heading > facing.heading + 0.1 && Math.abs(keyed.tilt - facing.tilt) < 0.001,
    'Option-Right should rotate'
   );
   await page.keyboard.press('Alt+ArrowLeft');
   await rest();
   assert.ok(Math.abs((await pose()).heading - facing.heading) < 0.001);
   await page.keyboard.press('Alt+ArrowUp');
   await rest();
   assert.deepEqual((await pose()).target, facing.target, 'Option-Up should do nothing');
   const compass = await page.getByRole('button', {name: 'Face north', exact: true}).boundingBox();
   const [nx, ny] = [compass.x + compass.width / 2, compass.y + compass.height / 2];
   await page.mouse.move(nx, ny);
   await page.mouse.down();
   await page.mouse.move(nx - 80, ny + 40, {steps: 6});
   await page.mouse.up();
   await rest();
   const dialled = await pose();
   assert.ok(
    Math.abs(dialled.heading - facing.heading) > 0.3 && dialled.tilt < facing.tilt - 0.1,
    'Dragging the compass should rotate and tilt'
   );
   await tool('Face north');
   assert.ok(Math.abs((await pose()).heading) < 0.001);
   // The ground under the pointer stays under it through a zoom.
   const height = () =>
    page.evaluate(() => {
     const {camera, groundDistance} = neuchatel;
     return groundDistance(camera.position, camera.position.clone().set(0, -1, 0));
    });
   const wheel = async (count, delta) => {
    for (let i = 0; i < count; i++) {
     await page.mouse.wheel(0, delta);
     await page.waitForTimeout(120);
    }
    await rest();
   };
   for (const [x, y] of [
    [680, 440],
    [300, 700],
    [1100, 300]
   ])
    for (const delta of [-240, 240]) {
     await page.mouse.move(x, y);
     await page.evaluate(
      ([x, y]) => {
       const {camera, groundDistance} = neuchatel;
       const ray = camera.position
        .clone()
        .set((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight, 0.5)
        .unproject(camera)
        .sub(camera.position)
        .normalize();
       window.held = camera.position.clone().addScaledVector(ray, groundDistance(camera.position, ray));
      },
      [x, y]
     );
     const before = await pose();
     await wheel(1, delta);
     assert.ok(delta < 0 ? (await pose()).range < before.range : (await pose()).range > before.range);
     const [sx, sy] = await page.evaluate(() => {
      const {camera} = neuchatel;
      camera.updateMatrixWorld();
      const p = held.clone().project(camera);
      return [((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight];
     });
     assert.ok(Math.hypot(sx - x, sy - y) < 2, `Zoom should hold the ground under the pointer at ${x},${y}`);
    }
   // Zooming out with the pointer off-centre must not leave the camera in the
   // air: zooming back in reaches eye height, and so does tilting there.
   await page.mouse.move(680, 780);
   await wheel(6, 400);
   assert.ok((await height()) > 1000);
   await page.mouse.move(680, 440);
   await wheel(40, -400);
   assert.ok((await height()) < 3, 'Zooming in should reach the street');
   for (let i = 0; i < 2; i++) {
    await page.keyboard.down('Alt');
    await page.mouse.move(680, 700);
    await page.mouse.down();
    await page.mouse.move(680, 100, {steps: 20});
    await page.mouse.up();
    await page.keyboard.up('Alt');
    await rest();
   }
   const street = await pose();
   assert.ok(
    street.tilt > 1.5 && street.range < 20 && (await height()) < 3,
    'Tilting at street level should look ahead in place'
   );
   await page.mouse.move(680, 200);
   await wheel(16, 400);
   assert.ok((await height()) > 15, 'Zooming out over the sky should rise');
   // From up there, a tilt alone comes back down to the ground.
   for (let i = 0; i < 2; i++) {
    await page.keyboard.down('Alt');
    await page.mouse.move(680, 700);
    await page.mouse.down();
    await page.mouse.move(680, 100, {steps: 20});
    await page.mouse.up();
    await page.keyboard.up('Alt');
    await rest();
   }
   assert.ok((await height()) < 3, 'Tilting should reach the ground');
   // A mouse wheel on macOS sends a few pixels per notch, like a swipe. The
   // values below were recorded from a real wheel in Safari. They must zoom.
   await page.keyboard.down('Alt');
   await page.mouse.move(680, 300);
   await page.mouse.down();
   await page.mouse.move(680, 500, {steps: 10});
   await page.mouse.up();
   await page.keyboard.up('Alt');
   // The gestures above end far out over the Alps, where a move over a
   // slope changes the range too. Come back above the city first.
   await page.evaluate(() => neuchatel.goTo('panorama'));
   await page.waitForTimeout(300);
   await rest();
   await page.mouse.move(680, 440);
   await wheel(8, 400);
   const beforeWheel = await pose();
   assert.ok(beforeWheel.range > 100);
   const send = steps =>
    page.evaluate(async steps => {
     for (const [deltaY, deltaX] of steps) {
      neuchatel.renderer.domElement.dispatchEvent(
       new WheelEvent('wheel', {deltaY, deltaX, clientX: 680, clientY: 440, bubbles: true, cancelable: true})
      );
      await new Promise(done => setTimeout(done, 70));
     }
    }, steps);
   await send([
    [-4.000244140625, 0],
    [-16.016845703125, 0],
    [-50.83740234375, 0]
   ]);
   await rest();
   const afterWheel = await pose();
   assert.ok(afterWheel.range < beforeWheel.range * 0.7, 'A mouse wheel should zoom');
   await page.waitForTimeout(250);
   await send([[-13.6199951171875, 0]]);
   await rest();
   const again = await pose();
   assert.ok(again.range < afterWheel.range * 0.9, 'A later, faster notch of the same wheel should still zoom');
   await page.waitForTimeout(250);
   await send([
    [-4, 1],
    [-12, 2],
    [-30, 1]
   ]);
   await rest();
   assert.ok(Math.abs((await pose()).range - again.range) < 1, 'A trackpad swipe should move, not zoom');
   // Start the flight from a near view, whatever the gestures above left.
   await page.evaluate(() => neuchatel.goTo('lake'));
   await page.waitForTimeout(300);
   await rest();
   assert.ok((await pose()).range < 1000);
   await page.evaluate(() => neuchatel.goTo('panorama'));
   await page.waitForTimeout(200);
   await page.keyboard.press('ArrowLeft');
   await rest();
   assert.ok((await pose()).range < 3000, 'gesture should interrupt a destination flight');
  }
  assert.deepEqual(errors, []);
  console.log(device, 'map gestures passed');
  await page.close();
 }
} finally {
 await browser.close();
 server.httpServer.close();
}
