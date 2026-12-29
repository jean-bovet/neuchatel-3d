import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {preview} from 'vite';

// The movement test says why it ended: stopped by hand, the window went to
// the background, or something broke. Only the second one blames the window.
const server = await preview({preview: {host: '127.0.0.1', port: 4226}});
const origin = server.resolvedUrls.local[0];
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
const failed = 'The test failed. Reload the page and try again.',
 inFront = 'Test stopped. Keep this window in front and try again.';
try {
 const page = await browser.newPage({
  locale: 'en-GB',
  viewport: {width: 1280, height: 800},
  permissions: ['clipboard-read', 'clipboard-write']
 });
 const logged = [];
 page.on('console', m => {
  if (m.type() === 'error') logged.push(m.text());
 });
 await page.goto(origin);
 await page.waitForSelector('#startup', {state: 'detached'});
 await page.waitForFunction(() => neuchatel.ready);
 await page.click('#more');
 await page.click('#settings');
 await page.click('#tab-performance');
 const message = () => page.textContent('#performance [role=status]');
 const ended = text =>
  page.waitForFunction(text => document.querySelector('#performance [role=status]').textContent === text, text, {
   timeout: 300000
  });
 const start = async () => {
  await page.click('#movement-test');
  await page.waitForSelector('#test-pill');
 };
 // The window's state, as the page sees it.
 const show = hidden =>
  page.evaluate(hidden => {
   Object.defineProperty(document, 'hidden', {configurable: true, get: () => hidden});
   document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);

 // A tab older than the published site asks for a file that is gone.
 await page.route('**/assets/benchmark*.js', route => route.abort());
 await page.click('#movement-test');
 await ended(failed);
 assert.ok(
  logged.some(text => text.includes('Movement test')),
  'the cause is in the console'
 );
 await page.click('#copy-report');
 const report = await page.evaluate(() => {
  const manual = document.querySelector('#performance textarea');
  return manual.hidden ? navigator.clipboard.readText().catch(() => '') : manual.value;
 });
 assert.match(report, /Movement test {2}Failed\nCause {2}\S/, 'the cause is in the report');
 assert.doesNotMatch(await page.textContent('#performance'), /Cause/, 'the screen stays free of error text');
 await page.unroute('**/assets/benchmark*.js');

 // Stopped by hand.
 await start();
 await page.click('#test-pill button');
 await ended('Test stopped');

 // Sent to the background.
 await start();
 await show(true);
 await ended(inFront);
 await show(false);

 // Coming back to the front is not a reason to stop: the test completes.
 await start();
 await show(false);
 await page.waitForFunction(() => document.querySelector('#performance [role=status]').textContent !== '', null, {
  timeout: 300000
 });
 assert.equal(await message(), 'Test finished');
 console.log('Movement test: failed, stopped, background and finished each give their own message');
} finally {
 await browser.close();
 await server.close();
}
