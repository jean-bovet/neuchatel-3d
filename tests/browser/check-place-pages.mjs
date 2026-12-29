import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
import {preview} from 'vite';
import {address, languages, places, ui} from '../../scripts/place-pages.mjs';

// The built place pages at 320 px: nothing wider than the screen, every picture loaded, nothing
// fetched from another site, readable without scripts. Then "Open in 3D" opens the viewer on the place.
const origin = 'http://127.0.0.1:4199';
const server = await preview({preview: {host: '127.0.0.1', port: 4199, strictPort: true}});
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
mkdirSync('test-results/place-pages', {recursive: true});
try {
 const context = await browser.newContext({viewport: {width: 320, height: 690}, javaScriptEnabled: false});
 const page = await context.newPage();
 const problems = [];
 page.on('response', r => {
  if (r.status() >= 400) problems.push(r.status() + ' ' + r.url());
 });
 page.on('request', r => {
  if (!r.url().startsWith(origin)) problems.push('outside request ' + r.url());
 });
 for (const lang of languages)
  for (const place of [undefined, ...places]) {
   const path = address(lang, place);
   await page.goto(origin + path, {waitUntil: 'load'});
   assert.equal(await page.getAttribute('html', 'lang'), lang, path);
   await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
   await page.waitForFunction(() => [...document.images].every(image => image.complete));
   const found = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    pictures: [...document.images].filter(image => !image.naturalWidth).length,
    // Anything that leaves the 24 px margins, or text clipped inside its box.
    outside: [...document.body.querySelectorAll('*')]
     .filter(node => {
      const box = node.getBoundingClientRect();
      return box.width && (box.left < 23.5 || box.right > 296.5 || node.scrollWidth > node.clientWidth + 1);
     })
     .map(node => node.tagName + ' ' + node.textContent.slice(0, 30)),
    button: document.querySelector('.b').getBoundingClientRect().height
   }));
   assert.equal(found.width, 320, path + ' scrolls sideways');
   assert.equal(found.pictures, 0, path + ' has a missing picture');
   assert.deepEqual(found.outside, [], path);
   // One line of text in the button, tall enough for a finger.
   assert.ok(found.button >= 44 && found.button < 56, `${path}: the button is ${found.button} px high`);
   if (place?.id === 'mah' || !place)
    await page.screenshot({path: `test-results/place-pages/${lang}-${place?.slug ?? 'list'}.png`, fullPage: true});
  }
 assert.deepEqual(problems, []);
 await context.close();

 for (const [lang, id] of [
  ['de', 'chateau'],
  ['it', 'dupeyrou']
 ]) {
  const viewer = await browser.newPage({viewport: {width: 1280, height: 800}});
  await viewer.goto(
   origin +
    address(
     lang,
     places.find(place => place.id === id)
    ),
   {waitUntil: 'load'}
  );
  await viewer.getByRole('link', {name: ui[lang].open, exact: true}).click();
  await viewer.waitForSelector('#startup', {state: 'detached', timeout: 120000});
  assert.equal(new URL(viewer.url()).pathname + new URL(viewer.url()).hash, '/#' + id);
  assert.equal(await viewer.inputValue('#landmark'), id);
  await viewer.close();
 }
 console.log('check-place-pages ok ·', languages.length * (places.length + 1), 'pages at 320 px');
} finally {
 await browser.close();
 await server.close();
}
