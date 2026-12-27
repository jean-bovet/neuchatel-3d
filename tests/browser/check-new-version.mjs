// A page left open across a publish: the trains' own file is gone. The page
// says that a new version is available, only when the published page has
// changed. The feedback form needs no second file at all.
import assert from 'node:assert/strict';
import {mkdirSync, readdirSync} from 'node:fs';
import {chromium} from 'playwright';
import {preview} from 'vite';

assert.ok(!readdirSync('dist/assets').some(name => name.startsWith('feedback')), 'the form has its own file');
const origin = 'http://127.0.0.1:4191';
const server = await preview({preview: {host: '127.0.0.1', port: 4191, strictPort: true}});
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
mkdirSync('test-results/new-version', {recursive: true});
try {
 for (const [lang, text, scheme] of [
  ['en', 'New version\nReload', 'light'],
  ['fr', 'Nouvelle version\nRecharger', 'dark'],
  ['de', 'Neue Version\nNeu laden', 'light'],
  ['it', 'Nuova versione\nRicarica', 'dark']
 ]) {
  const phone = lang !== 'en';
  const page = await browser.newPage({
   viewport: phone ? {width: 320, height: 568} : {width: 1280, height: 800},
   hasTouch: phone,
   colorScheme: scheme,
   locale: lang + '-CH'
  });
  let published = false,
   asked = 0;
  await page.route('**/assets/trains-*.js', route => route.fulfill({status: 404, body: ''}));
  // The page as it is read again after a failure, not the first visit.
  await page.route(origin + '/', route => {
   if (route.request().resourceType() !== 'fetch') return route.continue();
   asked++;
   return published
    ? route.fulfill({contentType: 'text/html', body: '<script type="module" src="/assets/index-next.js"></script>'})
    : route.continue();
  });
  await page.goto(origin, {waitUntil: 'domcontentloaded'});
  await page.waitForSelector('#startup', {state: 'detached', timeout: 120000});
  const live = async on => {
   await page.evaluate(on => {
    const box = document.querySelector('#live-activity');
    box.checked = on;
    box.dispatchEvent(new Event('change'));
   }, on);
  };
  // The same site, a file that failed for another reason: nothing is said.
  await live(false);
  await live(true);
  for (let i = 0; i < 50 && !asked; i++) await page.waitForTimeout(100);
  await page.waitForTimeout(500);
  assert.ok(asked, lang + ' never read the published page');
  assert.equal(await page.locator('#new-version').count(), 0, lang + ' said so on an unchanged site');
  published = true;
  await live(false);
  await live(true);
  const note = page.locator('#new-version');
  await note.waitFor();
  assert.equal(await note.innerText(), text);
  await page.screenshot({path: 'test-results/new-version/' + lang + '.png'});
  const box = await note.boundingBox(),
   button = await note.locator('button').boundingBox(),
   words = await note.locator('span').boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= page.viewportSize().width, lang + ' note is cut');
  // One row, one line.
  assert.ok(
   words.height < 24 && Math.abs(words.y + words.height / 2 - button.y - button.height / 2) < 2,
   lang + ' wraps'
  );
  for (const other of ['.top-actions', 'header.panel', '#map-tools', '#walks', '.controls']) {
   const b = await page.locator(other).boundingBox();
   assert.ok(
    !b || box.y >= b.y + b.height || box.y + box.height <= b.y || box.x >= b.x + b.width || box.x + box.width <= b.x,
    lang + ' note covers ' + other
   );
  }
  await live(false);
  await live(true);
  assert.equal(await page.locator('#new-version').count(), 1);
  published = false;
  await Promise.all([page.waitForEvent('load'), note.locator('button').click()]);
  await page.close();
  console.log(lang + ' ok');
 }
} finally {
 await browser.close();
 await new Promise(resolve => server.httpServer.close(resolve));
}
