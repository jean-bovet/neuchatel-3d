// The feedback form: a picture of the view to draw on, a message, and one
// request to the relay. The relay is replaced here; nothing leaves the test.
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
import {preview} from 'vite';

const origin = 'http://127.0.0.1:4188';
const relay = 'https://feedback-1006428293128.europe-west6.run.app/';
const server = await preview({preview: {host: '127.0.0.1', port: 4188, strictPort: true}});
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
mkdirSync('test-results/feedback', {recursive: true});
try {
 for (const [lang, title, thanks] of [
  ['en', 'Send feedback', 'Thank you'],
  ['fr', 'Donner votre avis', 'Merci'],
  ['de', 'Feedback senden', 'Danke'],
  ['it', 'Invia un commento', 'Grazie']
 ]) {
  const phone = lang !== 'en';
  const page = await browser.newPage({
   viewport: phone ? {width: 320, height: 568} : {width: 1280, height: 800},
   hasTouch: phone,
   locale: lang + '-CH'
  });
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
  assert.equal(await page.getAttribute('#feedback', 'title'), title);
  // The three top buttons and the name stay side by side.
  const name = await page.locator('header.panel').boundingBox(),
   button = await page.locator('#feedback').boundingBox();
  assert.ok(name.x + name.width <= button.x, lang + ' name under the buttons');
  await page.click('#feedback');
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
   await page.screenshot({path: 'test-results/feedback/' + lang + '-draw.png'});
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
  assert.ok((await dialog.locator('details div').innerText()).includes('Google Cloud'));
  await page.screenshot({path: 'test-results/feedback/' + lang + '-details.png'});
  await note.click();
  assert.ok(await dialog.locator('details div').isHidden());

  assert.ok(await dialog.locator('.send').isDisabled());
  await dialog.locator('textarea').fill('The steps are missing here');
  await page.screenshot({path: 'test-results/feedback/' + lang + '-form.png'});
  // A failure keeps the message and says so.
  await dialog.locator('.send').click();
  await page.waitForFunction(() => !document.querySelector('#feedback-dialog .send').disabled);
  assert.ok((await dialog.locator('[role=status]').innerText()).length > 20);
  assert.equal(await dialog.locator('textarea').inputValue(), 'The steps are missing here');
  await whole(lang + ' failure');
  await page.screenshot({path: 'test-results/feedback/' + lang + '-failed.png'});
  status = 200;
  await dialog.locator('.send').click();
  await dialog.locator('h2', {hasText: thanks}).waitFor();
  await whole(lang + ' thanks');
  await page.screenshot({path: 'test-results/feedback/' + lang + '-sent.png'});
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
