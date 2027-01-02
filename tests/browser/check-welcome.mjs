// The welcome note: shown on the first visit, in the visitor's language, whole
// on a small phone, and never again once closed. A visitor who comes back
// after a new highlight is told once what is new.
import assert from 'node:assert/strict';
import {mkdirSync, readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {serve} from './server.mjs';

const news = JSON.parse(readFileSync('public/whats-new.json', 'utf8'));
const newest = news.findIndex(entry => entry.highlight);
const server = await serve();
const origin = server.resolvedUrls.local[0];
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
mkdirSync('test-results/welcome', {recursive: true});
const welcomes = [
 ['en', 'Welcome to Neuchâtel 3D', 'Explore the city'],
 ['fr', 'Bienvenue sur Neuchâtel 3D', 'Explorer la ville'],
 ['de', 'Willkommen bei Neuchâtel 3D', 'Stadt erkunden'],
 ['it', 'Benvenuti su Neuchâtel 3D', 'Esplora la città']
];
const welcomeTitles = Object.fromEntries(welcomes);
try {
 for (const [lang, title, explore] of welcomes) {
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
  assert.equal(await page.evaluate(() => localStorage.getItem('city-welcome')), String(news.length));
  assert.deepEqual(errors, []);
  await context.close();
 }
 // A visitor who comes back: '1' is the first welcome note, closed before
 // versions were stored, and 286 the length of the list at that time.
 for (const [lang, stored, seen, title, rest, everything] of [
  ['en', '1', 286, 'What’s new', 'And # more improvements', 'See everything'],
  ['fr', '1', 286, 'Nouveautés', 'Et # autres améliorations', 'Tout voir'],
  [
   'de',
   String(news.length - newest - 1),
   news.length - newest - 1,
   'Neuigkeiten',
   'Und # weitere Verbesserungen',
   'Alles ansehen'
  ],
  ['it', '1', 286, 'Novità', 'E altri # miglioramenti', 'Vedi tutto']
 ]) {
  const phone = lang !== 'en';
  const context = await browser.newContext({
   viewport: phone ? {width: 320, height: 568} : {width: 1280, height: 800},
   hasTouch: phone,
   locale: lang + '-CH'
  });
  await context.addInitScript(stored => {
   Object.defineProperty(navigator, 'webdriver', {value: false});
   // Once: a reload keeps what the page stored.
   if (!sessionStorage.getItem('returned')) localStorage.setItem('city-welcome', stored);
   sessionStorage.setItem('returned', 'yes');
  }, stored);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(origin, {waitUntil: 'domcontentloaded'});
  const dialog = page.locator('#welcome');
  await dialog.waitFor({timeout: 120000});
  const fresh = news.slice(0, news.length - seen);
  const highlights = fresh.filter(entry => entry.highlight).slice(0, 4);
  assert.ok(highlights.length, 'The list needs a highlight after version ' + seen);
  assert.equal(await dialog.locator('h2').innerText(), title);
  assert.deepEqual(
   await dialog.locator('li').allInnerTexts(),
   highlights.map(entry => entry[lang])
  );
  const more = fresh.length - highlights.length;
  assert.equal(await dialog.locator('p').count(), more ? 1 : 0, lang);
  if (more) assert.equal(await dialog.locator('p').innerText(), rest.replace('#', more));
  assert.equal(await dialog.locator('.more').innerText(), everything);
  const box = await dialog.boundingBox(),
   view = page.viewportSize();
  assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= view.width && box.y + box.height <= view.height, lang);
  assert.ok(
   await dialog.evaluate(d => d.scrollHeight <= d.clientHeight && d.scrollWidth <= d.clientWidth),
   lang + ' news is cut'
  );
  await page.screenshot({path: 'test-results/welcome/' + lang + '-back.png'});
  if (phone) {
   // A highlight opens its view behind the note.
   await dialog.locator('li a').first().click();
   assert.equal(await page.evaluate(() => decodeURIComponent(location.hash)), '#' + highlights[0].view);
  } else {
   await dialog.locator('.more').click();
   await page.locator('#news-dialog').waitFor();
  }
  await dialog.waitFor({state: 'detached'});
  assert.equal(await page.evaluate(() => localStorage.getItem('city-welcome')), String(news.length));
  await page.reload({waitUntil: 'domcontentloaded'});
  await page.waitForSelector('#startup', {state: 'detached', timeout: 120000});
  await page.waitForTimeout(1000);
  assert.equal(await dialog.count(), 0, lang + ' news came back');
  // The More menu opens both notes again, whole, and leaves what the
  // browser remembers alone.
  await page.evaluate(() => localStorage.setItem('city-welcome', '1'));
  const latestHighlights = news.filter(entry => entry.highlight).slice(0, 4);
  for (const [id, heading, items] of [
   ['#open-news', title, latestHighlights.map(entry => entry[lang])],
   ['#open-about', welcomeTitles[lang], null]
  ]) {
   await page.locator('#more').click();
   assert.ok(
    await page.locator('#more-menu').evaluate(menu => {
     const box = menu.getBoundingClientRect();
     return box.left >= 0 && box.right <= innerWidth && box.bottom <= innerHeight;
    }),
    lang + ' menu is cut'
   );
   if (id === '#open-news') await page.screenshot({path: 'test-results/welcome/' + lang + '-menu.png'});
   await page.locator(id).click();
   await dialog.waitFor();
   assert.ok(await page.locator('#more-menu').isHidden());
   assert.equal(await dialog.locator('h2').innerText(), heading);
   if (items) {
    assert.deepEqual(await dialog.locator('li').allInnerTexts(), items);
    assert.equal(await dialog.locator('p').count(), 0);
   } else assert.equal(await dialog.locator('li').count(), 4);
   assert.ok(
    await dialog.evaluate(d => d.scrollHeight <= d.clientHeight && d.scrollWidth <= d.clientWidth),
    lang + ' ' + id + ' is cut'
   );
   await page.screenshot({path: 'test-results/welcome/' + lang + '-menu-' + id.slice(6) + '.png'});
   await dialog.locator('button[autofocus]').click();
   await dialog.waitFor({state: 'detached'});
   assert.equal(await page.evaluate(() => localStorage.getItem('city-welcome')), '1');
  }
  assert.deepEqual(errors, []);
  await context.close();
 }
 console.log(
  'Welcome note: 4 languages, shown once; what’s new: 4 languages, shown once; both again from the More menu'
 );
} finally {
 await browser.close();
 await new Promise(resolve => server.httpServer.close(resolve));
}
