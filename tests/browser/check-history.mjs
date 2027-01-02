import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from './server.mjs';
import sharp from 'sharp';

const server = await serve();
const origin = server.resolvedUrls.local[0];
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
try {
 const tile = await sharp({create: {width: 256, height: 256, channels: 3, background: '#555'}})
  .jpeg()
  .toBuffer();
 for (const small of [true, false]) {
  const page = await browser.newPage({
   locale: small ? 'de-CH' : 'fr-CH',
   hasTouch: small,
   isMobile: small,
   viewport: small ? {width: 320, height: 640} : {width: 1180, height: 760}
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  let count = 0,
   offline = true;
  await page.route('https://wmts.geo.admin.ch/**', route => {
   count++;
   return offline
    ? route.abort()
    : route.fulfill({body: tile, contentType: 'image/jpeg', headers: {'Access-Control-Allow-Origin': '*'}});
  });
  await page.goto(origin + '#v1/1150,630,880,730,0,-200,46,14,2026-06-21,clear');
  await page.waitForSelector('#startup', {state: 'detached'});
  assert.equal(count, 0);
  assert.equal(
   await page.evaluate(() =>
    performance.getEntriesByType('resource').some(r => /history-ages|time-blocks/.test(r.name))
   ),
   false
  );
  const pose = () =>
   page.evaluate(() => [...neuchatel.camera.position.toArray(), ...neuchatel.controls.target.toArray()]);
  const frame = () => page.evaluate(() => neuchatel.renderer.info.render.frame);
  // Let the opening flight reach the shared camera before testing the clock.
  await page.waitForFunction(() => neuchatel.camera.position.x === 1150 && neuchatel.controls.target.y === 0);
  const initial = await pose();
  const year = page.locator('#year');
  await page.emulateMedia({reducedMotion: small ? 'reduce' : 'no-preference'});
  await page.click('#sun-toggle');
  assert.ok(await page.locator('#time').isVisible());
  assert.ok(await year.isHidden());
  await page.click('#history-toggle');
  await page.waitForSelector('#history-intro[open]');
  assert.equal(await page.locator('#history-intro a').count(), 2);
  const more = page.locator('#history-more');
  const options = page.locator('#history-options');
  // A phone keeps the options in a menu behind the strip's button. A desktop
  // shows them all in one panel.
  const menu = async () => {
   if (small && (await options.isHidden())) await more.click();
  };
  assert.equal(await options.isHidden(), small);
  const preparing = page.locator('#timeline #history-preparing');
  assert.ok(await preparing.isHidden());
  // Hold the lazy import to check feedback and cancellation on the compact strip.
  let resume;
  const wait = new Promise(resolve => {
   resume = resolve;
  });
  await page.route('**/pastCity-*.js', async route => {
   await wait;
   await route.continue();
  });
  await page.click('#history-intro button');
  await preparing.waitFor();
  const panel = page.locator('#timeline');
  const loadingBox = await panel.boundingBox();
  // While the past city loads, the panel is only the loading line.
  assert.equal(loadingBox.height, 46);
  assert.ok(await page.locator('.years').isHidden());
  assert.ok(await year.isHidden());
  assert.ok(await more.isHidden());
  assert.equal(await year.inputValue(), '2023');
  assert.ok(await options.isHidden());
  assert.equal(await page.locator('body.in-past').count(), 0);
  assert.equal(await preparing.innerText(), small ? 'Stadt wird vorbereitet' : 'Préparation de la ville');
  await page.click('#history-toggle');
  await preparing.waitFor({state: 'hidden'});
  await page.click('#history-toggle');
  await preparing.waitFor();
  assert.ok(await year.isHidden());
  resume();
  await preparing.waitFor({state: 'hidden'});
  if (small) assert.deepEqual(await panel.boundingBox(), loadingBox);
  else assert.ok((await panel.boundingBox()).height > loadingBox.height);
  assert.ok(await year.isVisible());
  assert.ok(await year.isEnabled());
  assert.ok(await page.locator('.years button').first().isEnabled());
  assert.equal(await year.inputValue(), '2023');
  assert.deepEqual(await pose(), initial);
  assert.equal(await more.isVisible(), small);
  assert.equal(await page.locator('#today').isVisible(), !small);
  await menu();
  assert.ok(await options.isVisible());
  const evidence = page.locator('#evidence');
  const key = page.locator('#evidence-key');
  assert.ok(await evidence.isDisabled());
  assert.ok(await key.isHidden());
  const shortcuts = ['1769', '1776', '1830', '1850', '1905', '1946', '1960', '1970'];
  assert.deepEqual(await options.locator('.years button').allTextContents(), shortcuts);
  assert.equal(await page.locator('.years').isVisible(), !small);
  if (small) {
   await more.click();
   assert.ok(await options.isHidden());
  }
  assert.ok(await page.locator('#time').isHidden());
  await page.click('#history-toggle');
  assert.ok(await year.isHidden());
  await page.click('#history-toggle');
  assert.equal(await page.locator('#history-intro[open]').count(), 0);
  assert.ok(await preparing.isHidden());
  assert.ok(await year.isEnabled());
  await menu();
  await page.click('#history-info');
  await page.waitForSelector('#history-intro[open]');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#history-intro', {state: 'detached'});
  // The first button is 1769. A phone has no year buttons: step from the slider's end.
  if (small) {
   await year.press('Home');
   for (let i = 0; i < 7; i++) await year.press('ArrowRight');
  } else await page.click('.years button:nth-child(2)');
  if (!small)
   await page.waitForFunction(
    () => +document.querySelector('#year').value < 2010 && +document.querySelector('#year').value > 1970
   );
  await page.waitForSelector('body.in-past #live-activity:disabled', {state: 'attached'});
  await preparing.waitFor({state: 'hidden'});
  await page.waitForFunction(() => document.querySelector('#year').value === '1776');
  assert.equal(await page.locator('#timeline output').innerText(), '1776?');
  assert.ok((await year.getAttribute('aria-valuetext')).includes(small ? 'Sehr unsicher' : 'Très incertain'));
  assert.equal(await evidence.getAttribute('aria-pressed'), 'false');
  await menu();
  await evidence.press('Space');
  assert.equal(await evidence.getAttribute('aria-pressed'), 'true');
  assert.ok(await key.isVisible());
  assert.equal(await key.locator('span').count(), 3);
  assert.ok(await options.evaluate(el => el.scrollWidth === el.clientWidth));
  await evidence.click();
  assert.ok(await key.isHidden());
  await evidence.click();
  assert.equal(await year.inputValue(), '1776');
  await page.waitForTimeout(500);
  const idle = await frame();
  await page.waitForTimeout(250);
  assert.equal(await frame(), idle);
  assert.deepEqual(await pose(), initial);
  await page.emulateMedia({reducedMotion: 'reduce'});
  for (const y of [1850, 1905, 1946, 1970, 1830, 1960]) {
   if (small) await year.fill(String(y));
   else
    await page
     .locator('.years')
     .getByRole('button', {name: String(y), exact: true})
     .click();
   assert.equal(await year.inputValue(), String(y));
   assert.equal(await evidence.getAttribute('aria-pressed'), 'true');
  }
  await year.press('ArrowRight');
  await page.click('#sun-toggle');
  assert.ok(await year.isHidden());
  assert.ok(await page.locator('#time').isVisible());
  await page.locator('#time').press('ArrowLeft');
  assert.equal(await year.inputValue(), '1961');
  await page.click('#history-toggle');
  assert.equal(await options.isHidden(), small);
  await year.press('ArrowRight');
  assert.equal(await year.inputValue(), '1962');
  if (small) await more.press('Enter');
  await page.click(small ? '#timeline .today' : '#today');
  assert.equal(await year.inputValue(), '2023');
  assert.equal(await evidence.getAttribute('aria-pressed'), 'false');
  assert.ok(await key.isHidden());
  assert.equal(await page.locator('#live-activity').isEnabled(), true);
  await year.press('Home');
  assert.equal(await year.inputValue(), '1769');
  await year.press('End');
  assert.deepEqual(await pose(), initial);
  assert.equal(count, 0);
  assert.equal(await page.locator('#settings-panel #browse-history').count(), 0);
  // The More menu opens the map of finished buildings in the same window.
  await page.click('#more');
  await page.click('#open-buildings');
  const map = page.frameLocator('#city-history iframe');
  await map.locator('.coverage canvas').waitFor();
  assert.ok(await page.isHidden('#more-menu'));
  assert.equal(await map.locator('h1').isVisible(), false);
  await map.locator('canvas').press('Escape');
  await page.waitForSelector('#city-history', {state: 'hidden'});
  // A click outside the history panel closes it. Open it again for its Sources link.
  assert.ok(await page.locator('#timeline').isHidden());
  await page.click('#history-toggle');
  await page.waitForSelector('#timeline', {state: 'visible'});
  // Today closed the phone's menu.
  await menu();
  await page.click('#timeline #browse-history');
  const modal = page.locator('#city-history');
  // The dialog shows the sources page. Its list comes first, and the aerial
  // photos wait until their section is near.
  const sources = modal.frameLocator('iframe');
  const fits = () => sources.locator('html').evaluate(root => root.scrollWidth <= root.clientWidth);
  await sources.locator('#sources table').first().waitFor();
  assert.equal(await sources.locator('h1').isVisible(), false);
  assert.equal(await sources.locator('.city').isVisible(), false);
  assert.equal(count, 0);
  for (const name of ['Novum castellum', 'Merian', 'Berthoud', 'Bujard']) {
   const link = sources.locator('#sources a').filter({hasText: name});
   assert.match(await link.getAttribute('href'), /^https:\/\//);
  }
  for (const id of ['CH-NB-Neuenburg', 'Media_published_by_Archives', 'Mittelholzer', '123456789/29542']) {
   const link = sources.locator(`#sources a[href*="${id}"]`);
   await link.scrollIntoViewIfNeeded();
   assert.ok(await link.isVisible());
  }
  assert.ok(await fits());
  assert.equal(await sources.locator('nav a').count(), 5);
  await sources.locator('nav a[href="#aerials"]').click();
  await sources.locator('.notice button').waitFor();
  offline = false;
  await sources.locator('.notice button').click();
  const slider = sources.locator('input[type=range]');
  await slider.waitFor();
  await slider.press('Home');
  assert.equal(await slider.inputValue(), '0');
  assert.ok(count > 24 && count <= 28);
  await sources.locator('nav a[href="#ages"]').click();
  await sources.locator('.neu-ages canvas').waitFor();
  assert.equal(await sources.locator('.age-key span').count(), 6);
  await sources.locator('nav a[href="#maps"]').click();
  const atlas = sources.locator('.atlas');
  await atlas.waitFor();
  const entries = atlas.locator('.map-list button');
  assert.equal(await entries.count(), 6);
  for (let i = 0; i < 6; i++) {
   // Every map has a small picture to pick it by, on a phone too, and its own link.
   await entries.nth(i).click();
   assert.equal(await entries.nth(i).getAttribute('aria-pressed'), 'true');
   const year = await entries.nth(i).locator('b').innerText();
   assert.equal(await sources.locator('html').evaluate(() => location.hash), '#maps-' + year);
   const photo = atlas.locator('.map-print img');
   await photo.evaluate(image => image.decode());
   assert.match(await atlas.locator('.map-notes a').getAttribute('href'), /^https:\/\//);
   assert.ok(await atlas.locator('small').innerText());
   assert.ok(await atlas.locator('p').innerText());
   const trace = atlas.locator('.trace');
   if (await trace.isVisible()) {
    assert.ok(await atlas.locator('svg path').count());
    await trace.click();
    assert.equal(await atlas.locator('svg').isVisible(), false);
    await trace.click();
   }
   const width = (await photo.boundingBox()).width;
   await atlas.locator('.map-tools button').nth(2).click();
   assert.ok((await photo.boundingBox()).width > width * 1.9);
  }
  assert.ok(await fits());
  // Escape reaches the page inside the dialog and closes it.
  await page.keyboard.press('Escape');
  await modal.waitFor({state: 'hidden'});
  await page.waitForSelector('.history-host', {state: 'detached'});
  assert.equal(await page.locator('dialog[open]').count(), 0);
  assert.equal(await page.locator('#history-toggle').getAttribute('aria-expanded'), 'true');
  await page.keyboard.press('Escape');
  await page.goto(origin + '#history-waterfront');
  await modal.locator('.port1946 canvas').waitFor();
  assert.equal(await modal.locator('iframe').count(), 0);
  await modal.locator('.port1946 canvas').press('ArrowRight');
  await modal.locator('.history-head > button').click();
  // The older links still open their section.
  await page.goto(origin + '#history-maps');
  await sources.locator('.map-print img').waitFor();
  await modal.locator('.history-head > button').click();
  await page.goto(origin + '#history-ages');
  await sources.locator('.neu-ages canvas').waitFor();
  await modal.locator('.history-head > button').click();
  // The page also opens on its own, without the city, in the language asked for.
  const alone = await browser.newPage({viewport: small ? {width: 320, height: 640} : {width: 1180, height: 760}});
  await alone.goto(origin + 'sources.html?lang=it#maps-1905');
  await alone.locator('.map-list button[aria-pressed=true] b').filter({hasText: '1905'}).waitFor();
  assert.equal(await alone.locator('html').getAttribute('lang'), 'it');
  assert.equal(await alone.locator('h1').innerText(), 'Fonti storiche');
  assert.ok(await alone.locator('.city').isVisible());
  assert.ok(await alone.locator('#maps').evaluate(section => section.getBoundingClientRect().top < innerHeight));
  // A wide screen shows one section at a time, picked in the sidebar. A phone shows them all.
  assert.equal(await alone.locator('#sources').isVisible(), small);
  await alone.locator('nav a[href="#ages"]').click();
  await alone.locator('#ages.active').waitFor();
  assert.equal(await alone.locator('#maps').isVisible(), small);
  await alone.locator('#ages .copy-link').click();
  assert.equal(await alone.evaluate(() => location.hash), '#ages');
  assert.ok(await alone.locator('html').evaluate(root => root.scrollWidth <= root.clientWidth));
  assert.ok(
   await alone
    .locator('nav a, .actions a, .actions button, .copy-link')
    .evaluateAll(list => list.every(item => item.scrollWidth <= item.clientWidth))
  );
  // Share a source sends a message through the feedback relay: no view, no picture.
  const sent = [];
  await alone.route('https://feedback-1006428293128.europe-west6.run.app/**', route => {
   sent.push(route.request().postDataJSON());
   return route.fulfill({status: 200, body: '{}', headers: {'Access-Control-Allow-Origin': '*'}});
  });
  await alone.locator('.share').click();
  const form = alone.locator('#share-source');
  assert.ok(await form.locator('.send').isDisabled());
  await form.locator('textarea').fill('Plan du port, 1850');
  await form.locator('.contact').fill('Une historienne');
  assert.ok(await form.evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth));
  await form.locator('.send').click();
  await form.locator('p[role=status]').waitFor();
  assert.deepEqual(sent, [
   {
    message: 'Historical source\n\nPlan du port, 1850\n\nContact: Une historienne',
    language: 'it',
    device: 'desktop',
    filled: false
   }
  ]);
  await form.locator('.send').click();
  await form.waitFor({state: 'detached'});
  await alone.close();
  await page.click('#browse-places');
  await page.keyboard.press('Escape');
  await page.reload();
  await page.waitForSelector('#startup', {state: 'detached'});
  await page.click('#history-toggle');
  assert.equal(await page.locator('#history-intro[open]').count(), 0);
  await year.waitFor();
  await page.goto(origin + '#history-1776');
  await page.waitForFunction(
   () => document.querySelector('#year').value === '1776' && document.body.classList.contains('in-past')
  );
  await preparing.waitFor({state: 'hidden'});
  assert.deepEqual(errors, []);
  await page.close();
 }
} finally {
 await browser.close();
 server.httpServer.close();
}
