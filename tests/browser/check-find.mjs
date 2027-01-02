import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
import {serve} from './server.mjs';

const server = await serve();
const origin = server.resolvedUrls.local[0];
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
const output = 'test-results/find';
mkdirSync(output, {recursive: true});
const phone = {width: 320, height: 690},
 desktop = {width: 1280, height: 800};
const errors = [];
async function open(lang, mobile, url = origin) {
 const page = await browser.newPage({
  locale: lang + '-CH',
  viewport: mobile ? phone : desktop,
  hasTouch: mobile,
  isMobile: mobile
 });
 page.on('pageerror', e => errors.push(e.message));
 page.on('response', r => {
  if (r.status() >= 400) errors.push(r.url());
 });
 page.on('request', r => {
  const url = new URL(r.url());
  // The picture of Place Pury always loads with Places. Nothing typed may leave the page.
  if (url.pathname === '/places/pury.webp' && !url.search) return;
  if (/parcs|pury|valangines|serrieres/i.test(url.search) || /parcs|pury|valangines/i.test(url.pathname))
   errors.push(r.url());
 });
 await page.addInitScript(() => {
  Object.defineProperty(navigator, 'share', {value: async ({url}) => (window.shared = url)});
  Object.defineProperty(navigator, 'clipboard', {value: {writeText: async url => (window.copied = url)}});
 });
 await page.goto(url);
 await page.waitForSelector('#startup', {state: 'detached'});
 assert.equal(await page.locator('#walks button:visible').count(), 0);
 assert.equal(await page.getAttribute('html', 'lang'), lang);
 assert.equal(
  await page.evaluate(() => performance.getEntriesByType('resource').some(r => r.name.endsWith('/addresses.json'))),
  false
 );
 return page;
}
const pose = page =>
 page.evaluate(() => {
  const {camera, controls} = neuchatel;
  return [
   ...camera.position.toArray(),
   ...controls.target.toArray(),
   camera.fov,
   ...['date', 'time', 'weather'].map(id => document.getElementById(id).value)
  ];
 });
async function arrived(page, x) {
 await page.waitForFunction(x => Math.abs(neuchatel.controls.target.x - x) < 0.00001, x);
 await page.waitForTimeout(350);
}
async function gallery(page, lang) {
 for (const [name, size] of Object.entries({phone, desktop})) {
  await page.setViewportSize(size);
  for (const colorScheme of ['light', 'dark']) {
   await page.emulateMedia({colorScheme});
   await page.screenshot({path: output + '/' + lang + '-' + name + '-' + colorScheme + '.png'});
   assert.deepEqual(
    await page
     .locator('#destinations,#options,#destinations button,#destinations span')
     .evaluateAll(nodes =>
      nodes.filter(n => n.clientWidth && n.scrollWidth > n.clientWidth + 1).map(n => n.textContent)
     ),
    []
   );
  }
 }
}
try {
 for (const mobile of [true, false]) {
  const [from, to] = mobile ? ['fr', 'en'] : ['de', 'it'];
  const page = await open(from, mobile);
  await page.click('#more');
  const rows = page.locator('#more-menu button');
  // Save photo, Share view, Copy link, then Historical sources and
  // Building progress, then Send feedback and Settings, then What's new
  // and About.
  assert.equal(await rows.count(), 9);
  for (const button of await rows.all()) {
   assert.ok(await button.textContent());
   assert.equal(await button.locator('svg').count(), 1);
   assert.ok(await button.evaluate(b => b.scrollWidth <= b.clientWidth));
  }
  await page.screenshot({path: output + '/menu-' + from + '.png'});
  await page.keyboard.press('Escape');
  await page.click('#browse-places');
  await gallery(page, from + '-pictures');
  await page.setViewportSize(mobile ? phone : desktop);
  const search = page.getByRole('searchbox');
  if (mobile) {
   await page.route('**/data/addresses.json', route => route.abort(), {times: 1});
   await search.fill('pury 1');
   await page.locator('#options button').filter({hasText: 'Réessayer'}).click();
  } else {
   let release;
   const wait = new Promise(resolve => {
    release = resolve;
   });
   await page.route(
    '**/data/addresses.json',
    async route => {
     await wait;
     await route.continue();
    },
    {times: 1}
   );
   await search.fill('parcs');
   const result = page.locator('#options [data-place]').first();
   await result.focus();
   release();
   await page.locator('.address').first().waitFor();
   assert.ok(await result.evaluate(el => document.activeElement === el));
  }
  await search.fill('pury 1');
  await page.locator('.address').first().waitFor();
  assert.equal(await page.locator('[data-place="pury13"]').count(), 0);
  assert.deepEqual(await page.locator('.address span').allTextContents(), ['Place Pury 1', 'Rue Pury 1']);
  await search.fill('serrieres');
  await page.getByText('Rue du Clos-de-Serrières', {exact: true}).waitFor();
  for (const query of ['parcs 999', 'Zurich Bahnhofstrasse 7']) {
   await search.fill(query);
   assert.equal(await page.locator('#options button').count(), 0);
   assert.ok(await page.locator('#options [role=status]').isVisible());
  }
  await search.fill('Rue des Parcs');
  await gallery(page, from);
  await page.setViewportSize(mobile ? phone : desktop);
  await search.fill('les parcs');
  await page.click('[data-place="lesparcs"]');
  assert.ok(page.url().endsWith('#lesparcs'));
  await page.waitForFunction(() => neuchatel.controls.target.x < -300);
  await page.click('#browse-places');
  await search.fill(mobile ? '49 parcs' : 'parcs 6');
  await page.locator('.address').click();
  const x = mobile ? -423 : -290;
  await arrived(page, x);
  assert.ok(await page.evaluate(() => neuchatel.camera.position.y > neuchatel.controls.target.y + 50));
  if (!mobile) {
   await page.mouse.move(640, 400);
   await page.mouse.wheel(0, 65);
   await page.keyboard.press('Shift+ArrowRight');
   await page.waitForFunction(() => Math.abs(neuchatel.camera.position.x - neuchatel.controls.target.x) > 1);
  }
  await page.evaluate(mobile => {
   for (const [id, value] of Object.entries({
    date: mobile ? '2026-10-18' : '2026-04-04',
    time: mobile ? '15.5' : '11.25',
    weather: mobile ? 'haze' : 'clear'
   })) {
    const el = document.getElementById(id);
    el.value = value;
    el.dispatchEvent(new Event(id === 'time' ? 'input' : 'change'));
   }
  }, mobile);
  await page.waitForTimeout(500);
  await page.screenshot({path: output + '/view-' + from + '.png'});
  await page.click('#more');
  const expected = await pose(page);
  await page.click('#share-view');
  await page.waitForSelector('#more-menu', {state: 'hidden'});
  await page.click('#more');
  await page.click('#copy-link');
  const [url, copy] = await page.evaluate(() => [window.shared, window.copied]);
  assert.equal(copy, url);
  await page.evaluate(() => {
   window.copied = null;
   navigator.share = async () => {
    throw Error();
   };
  });
  await page.click('#share-view');
  assert.equal(await page.evaluate(() => window.copied), null);
  assert.ok(url.startsWith(origin + '#v1/'));
  assert.doesNotMatch(url, /parcs|search|\?/i);
  await page.close();
  const fresh = await open(to, !mobile, url);
  await arrived(fresh, expected[3]);
  const actual = await pose(fresh);
  expected.forEach((v, i) =>
   typeof v === 'number'
    ? assert.ok(Math.abs(actual[i] - v) < 0.0001, JSON.stringify({expected, actual}))
    : assert.equal(actual[i], v)
  );
  await fresh.screenshot({path: output + '/view-' + to + '.png'});
  for (const hash of [
   '#v1/NaN',
   '#v1/1,2,3,4,5,60,45,11,2026-02-31,haze',
   url.slice(url.indexOf('#')).replace(/^#v1\/[^,]+/, '#v1/999999')
  ]) {
   await fresh.evaluate(hash => (location.hash = hash), hash);
   await fresh.waitForTimeout(150);
   assert.deepEqual(await pose(fresh), actual);
  }
  await fresh.click('#browse-places');
  await fresh.getByRole('searchbox').fill('pury 1');
  await fresh.locator('.address').first().waitFor();
  await gallery(fresh, to);
  await fresh.evaluate(
   () =>
    (navigator.clipboard.writeText = async () => {
     throw Error();
    })
  );
  await fresh.click('#places-close');
  await fresh.click('#more');
  await fresh.click('#copy-link');
  assert.match(await fresh.inputValue('#more-menu textarea'), /#v1\//);
  await fresh.close();
  console.log(from, 'to', to, 'verified', actual);
 }
 assert.deepEqual(errors, []);
} finally {
 await browser.close();
 await server.close();
}
