// The welcome note: shown on the first visit, in the visitor's language, whole
// on a small phone, and never again once closed.
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
import {preview} from 'vite';

const origin = 'http://127.0.0.1:4187';
const server = await preview({preview: {host: '127.0.0.1', port: 4187, strictPort: true}});
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
mkdirSync('test-results/welcome', {recursive: true});
try {
 for (const [lang, title, explore] of [
  ['en', 'Welcome to Neuchâtel 3D', 'Explore the city'],
  ['fr', 'Bienvenue sur Neuchâtel 3D', 'Explorer la ville'],
  ['de', 'Willkommen bei Neuchâtel 3D', 'Stadt erkunden'],
  ['it', 'Benvenuti su Neuchâtel 3D', 'Esplora la città']
 ]) {
  const phone = lang !== 'en';
  const context = await browser.newContext({
   viewport: phone ? {width: 320, height: 568} : {width: 1280, height: 800},
   hasTouch: phone,
   locale: lang + '-CH'
  });
  // A visitor's browser, not an automated one.
  await context.addInitScript(() => Object.defineProperty(navigator, 'webdriver', {value: false}));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(origin, {waitUntil: 'domcontentloaded'});
  await page.waitForSelector('#startup', {state: 'detached', timeout: 120000});
  const dialog = page.locator('#welcome');
  await dialog.waitFor();
  assert.equal(await dialog.locator('h2').innerText(), title);
  assert.equal(await dialog.locator('button').innerText(), explore);
  const box = await dialog.boundingBox(),
   view = page.viewportSize();
  assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= view.width && box.y + box.height <= view.height, lang);
  assert.ok(
   await dialog.evaluate(d => d.scrollHeight <= d.clientHeight && d.scrollWidth <= d.clientWidth),
   lang + ' welcome is cut'
  );
  await page.screenshot({path: 'test-results/welcome/' + lang + '.png'});
  await dialog.locator('button').click();
  await dialog.waitFor({state: 'detached'});
  await page.reload({waitUntil: 'domcontentloaded'});
  await page.waitForSelector('#startup', {state: 'detached', timeout: 120000});
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await dialog.count(), 0, lang + ' welcome came back');
  assert.deepEqual(errors, []);
  await context.close();
 }
 console.log('Welcome note: 4 languages, shown once');
} finally {
 await browser.close();
 await new Promise(resolve => server.httpServer.close(resolve));
}
