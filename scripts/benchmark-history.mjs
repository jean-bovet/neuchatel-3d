// Compare the frame time of the historical city between two builds on this
// machine: node scripts/benchmark-history.mjs BASELINE_DIST [CANDIDATE_DIST]
// Both builds stay open in one browser and take turns in short bursts, so a
// busy machine slows them alike. The ratio of each pair of bursts is what
// counts. Touch emulation shows the phone renderer, not the speed of a phone.
import {chromium} from 'playwright';
import {serve} from '../tests/browser/server.mjs';

const [baseline, candidate = 'dist'] = process.argv.slice(2);
if (!baseline) {
 console.error('Usage: node scripts/benchmark-history.mjs BASELINE_DIST [CANDIDATE_DIST]');
 process.exit(1);
}
const devices = {
 desktop: {viewport: {width: 1440, height: 900}, deviceScaleFactor: 1},
 phone: {hasTouch: true, isMobile: true, viewport: {width: 375, height: 812}, deviceScaleFactor: 2}
};
// Year, then east, up, south of the camera and its target at Place Pury.
const views = {
 '1902 waiting room': [1902, '39,6.5,71,27,3,57'],
 '1912 pavilion': [1912, '74,13.5,44,55,8,26'],
 '1912 square': [1912, '92,26,96,38,5,40'],
 '1912 old town': [1912, '210,95,230,20,8,-20'],
 // Surveyed buildings only: a street view and the roofs of Croix-du-Marché.
 '1912 Croix-du-Marché': [1912, '0,11,-139,-14,12,-133.5'],
 '1912 old town roofs': [1912, '40,70,-70,-20,15,-140']
};
// HISTORY_VIEWS=Croix,roofs keeps the views whose name contains one of the words.
const only = process.env.HISTORY_VIEWS?.split(',');
if (only) for (const name of Object.keys(views)) if (!only.some(word => name.includes(word))) delete views[name];
const rounds = 14,
 frames = 50;
const servers = [await serve({build: {outDir: baseline}}), await serve({build: {outDir: candidate}})];
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
const middle = values => [...values].sort((a, b) => a - b)[values.length >> 1];
try {
 for (const [device, options] of Object.entries(devices))
  for (const [view, [year, pose]] of Object.entries(views)) {
   const pages = [];
   for (const server of servers) {
    const page = await browser.newPage(options);
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.goto(server.origin + '/#year/' + year + '/v1/' + pose + ',46,14,2026-06-21,clear');
    await page.waitForSelector('#startup', {state: 'detached'});
    await page.waitForFunction(() => document.body.classList.contains('in-past'));
    const frame = () => page.evaluate(() => neuchatel.renderer.info.render.frame);
    for (let quiet = 0; quiet < 2; ) {
     await page.waitForLoadState('networkidle');
     const before = await frame();
     await page.waitForTimeout(400);
     quiet = (await frame()) === before ? quiet + 1 : 0;
    }
    pages.push(page);
   }
   // Whole frames, waiting for the graphics chip after each one.
   const burst = page =>
    page.evaluate(count => {
     const {renderer, pipeline} = neuchatel;
     const gl = renderer.getContext(),
      pixel = new Uint8Array(4),
      times = [];
     for (let i = 0; i < count + 5; i++) {
      const start = performance.now();
      pipeline.render();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      if (i >= 5) times.push(performance.now() - start);
     }
     // The browser's clock steps by 0.1 ms. The mean of a burst resolves less.
     const mean = times.reduce((sum, time) => sum + time, 0) / times.length;
     times.sort((a, b) => a - b);
     return [
      times[times.length >> 1],
      times[Math.floor(times.length * 0.95)],
      times[Math.floor(times.length * 0.1)],
      mean
     ];
    }, frames);
   const medians = [[], []],
    slow = [[], []],
    quiet = [[], []],
    ratios = [];
   for (let round = 0; round < rounds; round++) {
    const pair = [];
    // Alternate which build goes first.
    for (const side of round % 2 ? [1, 0] : [0, 1]) {
     await pages[side].bringToFront();
     const [median, late, early, mean] = await burst(pages[side]);
     quiet[side].push(early);
     pair[side] = mean;
     medians[side].push(median);
     slow[side].push(late);
    }
    ratios.push(pair[1] / pair[0]);
   }
   const change = (middle(ratios) - 1) * 100;
   // The fastest tenth of the frames of the calmest bursts: what a frame
   // costs when nothing else is using the machine.
   const calm = quiet.map(values => [...values].sort((a, b) => a - b)[2]);
   console.log(
    [
     device,
     view,
     'median ' + middle(medians[0]).toFixed(2) + ' → ' + middle(medians[1]).toFixed(2) + ' ms',
     'slow ' + middle(slow[0]).toFixed(2) + ' → ' + middle(slow[1]).toFixed(2) + ' ms',
     'calm ' + calm[0].toFixed(2) + ' → ' + calm[1].toFixed(2) + ' ms',
     'paired change ' + (change < 0 ? '' : '+') + change.toFixed(1) + '%',
     'spread ' +
      ((Math.min(...ratios) - 1) * 100).toFixed(0) +
      '% to ' +
      ((Math.max(...ratios) - 1) * 100).toFixed(0) +
      '%'
    ].join(' · ')
   );
   for (const page of pages) await page.close();
  }
} finally {
 await browser.close();
 for (const server of servers) server.httpServer.close();
}
