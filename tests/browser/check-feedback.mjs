// The feedback form: a picture of the view to draw on, a message, and one
// request to the relay. The relay is replaced here; nothing leaves the test.
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
import {preview} from 'vite';

const relay = 'https://feedback-1006428293128.europe-west6.run.app/';
const server = await preview({preview: {host: '127.0.0.1', port: 0}});
const origin = new URL(server.resolvedUrls.local[0]).origin;
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
mkdirSync('test-results/feedback', {recursive: true});
try {
 for (const [lang, title, thanks, located] of [
  ['en', 'Send feedback', 'Thank you'],
  ['fr', 'Donner votre avis', 'Merci', 'street'],
  ['de', 'Feedback senden', 'Danke', 'raised'],
  ['it', 'Invia un commento', 'Grazie'],
  // Once more on a desktop, after "Go to my location".
  ['en', 'Send feedback', 'Thank you', 'raised']
 ]) {
  const phone = lang !== 'en';
  const page = await browser.newPage({
   viewport: phone ? {width: 320, height: 568} : {width: 1280, height: 800},
   hasTouch: phone,
   locale: lang + '-CH',
   // Place des Halles for Look around, otherwise the Collégiale.
   geolocation:
    located === 'street'
     ? {latitude: 46.99043, longitude: 6.92834, accuracy: 15}
     : {latitude: 46.9919855, longitude: 6.9262566},
   permissions: ['geolocation']
  });
  const shot = name => 'test-results/feedback/' + lang + (located && !phone ? '-located-' : '-') + name + '.png';
  const errors = [],
   sent = [];
  let status = 500;
  page.on('pageerror', e => errors.push(e.message));
  await page.route(relay, route => {
   sent.push(route.request());
   return route.fulfill({
    status,
    headers: {'access-control-allow-origin': origin, 'access-control-allow-headers': 'content-type'},
    contentType: 'application/json',
    body: '{}'
   });
  });
  await page.goto(origin, {waitUntil: 'domcontentloaded'});
  await page.waitForSelector('#startup', {state: 'detached', timeout: 120000});
  assert.equal(await page.locator('#feedback').textContent(), title);
  // The three top buttons and the name stay side by side.
  const name = await page.locator('header.panel').boundingBox(),
   button = await page.locator('#season-toggle').boundingBox();
  assert.ok(name.x + name.width <= button.x, lang + ' name under the buttons');
  // After "Go to my location" the address bar stays bare, and the feedback
  // still carries the link to the view.
  let streetView;
  if (located) {
   if (located === 'street') {
    // Simulate an upright phone facing north when the location request starts.
    await page.evaluate(() => {
     DeviceOrientationEvent.requestPermission = undefined;
     document.querySelector('#locate').click();
     const event = new Event('deviceorientationabsolute');
     window.dispatchEvent(Object.assign(event, {absolute: true, alpha: 0, beta: 90, gamma: 0}));
    });
    await page.waitForFunction(() => {
     const {camera, ground} = neuchatel;
     const {x, y, z} = camera.position;
     return camera.near === 0.1 && Math.abs(y - ground.height(x, z) - 1.6) < 0.001;
    });
    // The view eases in for a moment after reaching eye height: compare once it rests.
    await page.waitForFunction(
     () => {
      const pose = [...neuchatel.camera.position.toArray(), ...neuchatel.controls.target.toArray()];
      const last = window.lastPose;
      window.lastPose = pose;
      return !!last && pose.every((n, i) => Math.abs(n - last[i]) < 1e-6);
     },
     null,
     {polling: 200}
    );
    streetView = await page.evaluate(() => [
     ...neuchatel.camera.position.toArray(),
     ...neuchatel.controls.target.toArray()
    ]);
   } else {
    await page.click('#locate');
    await page.waitForFunction(() => Math.abs(neuchatel.controls.target.x + 175.07) < 0.5, null, {timeout: 20000});
   }
   assert.equal(await page.evaluate(() => location.hash), '');
  }
  await page.click('#more');
  await page.click('#feedback');
  assert.ok(await page.isHidden('#more-menu'));
  const dialog = page.locator('#feedback-dialog');
  await dialog.waitFor();
  assert.equal(await dialog.locator('h2').innerText(), title);
  const whole = async label => {
   const box = await dialog.boundingBox(),
    view = page.viewportSize();
   assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= view.width && box.y + box.height <= view.height, label);
   assert.ok(
    await dialog.evaluate(d => d.scrollHeight <= d.clientHeight && d.scrollWidth <= d.clientWidth),
    label + ' is cut'
   );
  };
  await whole(lang + ' form');
  // The picture shows the city, not an empty frame.
  const colours = () =>
   dialog.locator('canvas').evaluate(c => {
    const {data} = c.getContext('2d').getImageData(0, 0, c.width, c.height);
    const seen = new Set();
    for (let i = 0; i < data.length; i += 4 * 997) seen.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
    return seen.size;
   });
  assert.ok((await colours()) > 50, lang + ' empty picture');
  const red = () =>
   dialog.locator('canvas').evaluate(c => {
    const {data} = c.getContext('2d').getImageData(0, 0, c.width, c.height);
    let n = 0;
    for (let i = 0; i < data.length; i += 4) n += data[i] === 229 && data[i + 1] === 40 && data[i + 2] === 30;
    return n;
   });
  assert.equal(await red(), 0);
  assert.ok(await dialog.locator('.undo').isHidden());
  const box = await dialog.locator('canvas').boundingBox();
  const at = (x, y) => [box.x + box.width * x, box.y + box.height * y];
  await page.mouse.move(...at(0.3, 0.3));
  await page.mouse.down();
  for (const [x, y] of [
   [0.6, 0.3],
   [0.6, 0.7],
   [0.3, 0.7],
   [0.3, 0.3]
  ])
   await page.mouse.move(...at(x, y), {steps: 4});
  await page.mouse.up();
  const drawn = await red();
  assert.ok(drawn > 200, lang + ' no line drawn');
  await dialog.locator('.undo').click();
  assert.equal(await red(), 0);
  await page.mouse.move(...at(0.3, 0.3));
  await page.mouse.down();
  await page.mouse.move(...at(0.7, 0.6), {steps: 6});
  await page.mouse.up();
  // A phone draws on a large picture first, then writes under a small copy.
  assert.equal(await dialog.locator('.next').isVisible(), phone);
  if (phone) {
   assert.ok(box.width >= 170, lang + ' picture too small to draw on: ' + box.width);
   assert.ok(await dialog.locator('textarea').isHidden());
   await page.screenshot({path: shot('draw')});
   await dialog.locator('.next').click();
   await whole(lang + ' message');
   await dialog.locator('canvas').click();
   assert.ok(await dialog.locator('textarea').isHidden(), lang + ' no way back to the picture');
   await dialog.locator('.next').click();
  }

  // Where the message goes: one whole line, and the rest when asked.
  const note = dialog.locator('summary');
  assert.ok(
   await note.evaluate(s => s.scrollWidth <= s.clientWidth && s.getBoundingClientRect().height < 24),
   lang + ' note is cut or wraps'
  );
  assert.ok(await dialog.locator('details div').isHidden());
  await note.click();
  const details = await dialog.locator('details div').innerText();
  assert.ok(details.includes('Google Cloud'));
  // After "Go to my location", the details add what the link may show.
  assert.equal(/ (position|Standort)\b/.test(details), !!located, lang + ' position note');
  await whole(lang + ' details');
  await page.screenshot({path: shot('details')});
  await note.click();
  assert.ok(await dialog.locator('details div').isHidden());

  assert.ok(await dialog.locator('.send').isDisabled());
  await dialog.locator('textarea').fill('The steps are missing here');
  await page.screenshot({path: shot('form')});
  // A failure keeps the message and says so.
  await dialog.locator('.send').click();
  await page.waitForFunction(() => !document.querySelector('#feedback-dialog .send').disabled);
  assert.ok((await dialog.locator('[role=status]').innerText()).length > 20);
  assert.equal(await dialog.locator('textarea').inputValue(), 'The steps are missing here');
  await whole(lang + ' failure');
  await page.screenshot({path: shot('failed')});
  status = 200;
  await dialog.locator('.send').click();
  await dialog.locator('h2', {hasText: thanks}).waitFor();
  await whole(lang + ' thanks');
  await page.screenshot({path: shot('sent')});
  await dialog.locator('button').click();
  await dialog.waitFor({state: 'detached'});

  const posts = sent.filter(request => request.method() === 'POST');
  assert.equal(posts.length, 2);
  const data = posts[1].postDataJSON();
  assert.deepEqual(Object.keys(data).sort(), ['device', 'filled', 'language', 'message', 'picture', 'view']);
  assert.equal(data.message, 'The steps are missing here');
  assert.equal(data.language, lang);
  assert.equal(data.filled, false);
  // The shape the relay accepts (feedback-server/server.mjs).
  assert.match(data.view, /^#v1\/(-?\d{1,6}(\.\d{1,10})?,){8}\d{4}-\d\d-\d\d,(clear|haze|overcast)$/);
  if (located) {
   assert.equal(page.url(), origin + '/');
   const pose = data.view.slice(4).split(',').slice(0, 6).map(Number);
   if (streetView)
    assert.ok(
     pose.every((n, i) => Math.abs(n - streetView[i]) < 0.001),
     'not the street view'
    );
   else assert.ok(Math.abs(pose[3] + 175.07) < 0.5 && Math.abs(pose[5] + 175.02) < 0.5, 'not the located view');
  }
  assert.equal(data.device, phone ? 'phone' : 'desktop');
  // The relay itself accepts what the form sends.
  const {createHandler} = await import('../../feedback-server/server.mjs');
  const stored = [];
  const reply = await createHandler({origins: [origin], store: async name => stored.push(name), log: () => {}})({
   method: 'POST',
   headers: {origin, 'content-type': posts[1].headers()['content-type']},
   address: '192.0.2.1',
   body: Buffer.from(posts[1].postData())
  });
  assert.equal(reply.status, 200, lang + ' relay refused the form: ' + reply.body);
  assert.equal(stored.length, 2);
  const picture = Buffer.from(data.picture, 'base64');
  assert.ok(picture.length > 10000 && picture.length <= 900000, lang + ' picture ' + picture.length);
  assert.deepEqual([...picture.subarray(0, 3)], [0xff, 0xd8, 0xff]);
  assert.ok(posts[1].postData().length < 1500000);
  assert.deepEqual(errors, []);
  await page.close();
 }
 console.log('Feedback form: 4 languages, drawing, failure and sending');
} finally {
 await browser.close();
 await new Promise(resolve => server.httpServer.close(resolve));
}
