// "Follow me as I walk" in a built preview. Every position is a stub fed by
// this test along public streets: never the machine's real location.
// CAPTURE_DIR=/some/folder also saves a picture of each state.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {serve} from './server.mjs';

const loader = await createServer({
 configFile: false,
 appType: 'custom',
 server: {middlewareMode: true, hmr: false, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
const {toLocal} = await loader.ssrLoadModule('/src/app/location.ts');
const {walkable} = await loader.ssrLoadModule('/src/app/walkTracker.ts').finally(() => loader.close());
// Local metres to the latitude and longitude the browser would report.
function toWorld(x, z) {
 let latitude = 46.99,
  longitude = 6.93;
 for (let i = 0; i < 6; i++) {
  const here = toLocal(latitude, longitude),
   north = toLocal(latitude + 1e-4, longitude),
   east = toLocal(latitude, longitude + 1e-4);
  const a = (east.x - here.x) * 1e4,
   b = (north.x - here.x) * 1e4,
   c = (east.z - here.z) * 1e4,
   d = (north.z - here.z) * 1e4,
   det = a * d - b * c;
  longitude += (d * (x - here.x) - b * (z - here.z)) / det;
  latitude += (a * (z - here.z) - c * (x - here.x)) / det;
 }
 return {latitude, longitude};
}
const fix = (x, z, accuracy = 8) => ({...toWorld(x, z), accuracy});

const server = await serve();
const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
const phone = {viewport: {width: 320, height: 690}, hasTouch: true, isMobile: true},
 desktop = {viewport: {width: 1280, height: 800}};
// A public point on Place des Halles, and the ways around it.
const square = toLocal(46.99043, 6.92834);
const {roads} = JSON.parse(readFileSync(new URL('../../public/data/geography.json', import.meta.url)));
const ways = roads
 .filter(r => walkable(r) && r.points.some(([x, z]) => Math.hypot(x - square.x, z - square.z) < 120))
 .map(r => r.points);
const texts = {
 en: {
  once: 'Position read once.',
  follow: 'Follow me as I walk',
  following: 'Following · position read continuously',
  stop: 'Stop',
  weak: 'Signal too weak. The view waits.',
  away: 'No street view here. The view waits.',
  ended: 'Position no longer read.',
  outside: 'Your location is outside the model. Choose a place to look around.',
  denied: 'Location access refused. Allow it in your browser, then try again.'
 },
 fr: {
  once: 'Position lue une fois.',
  follow: 'Me suivre à pied',
  following: 'Suivi en cours · position lue en continu',
  stop: 'Arrêter',
  weak: 'Signal trop faible. La vue attend.',
  away: 'Pas de vue au sol ici. La vue attend.',
  ended: 'La position n’est plus lue.',
  outside: 'Vous êtes hors de la maquette. Choisissez un lieu à explorer.',
  denied: 'Accès à la position refusé. Autorisez-le dans le navigateur, puis réessayez.'
 },
 de: {
  once: 'Standort einmal abgefragt.',
  follow: 'Mir zu Fuss folgen',
  following: 'Folgt Ihnen · Standort laufend abgefragt',
  stop: 'Stopp',
  weak: 'Signal zu schwach. Die Ansicht wartet.',
  away: 'Hier gibt es keine Strassenansicht. Die Ansicht wartet.',
  ended: 'Standort wird nicht mehr abgefragt.',
  outside: 'Sie sind ausserhalb des Modells. Wählen Sie einen Ort zum Umsehen.',
  denied: 'Standortzugriff verweigert. Im Browser erlauben und erneut versuchen.'
 },
 it: {
  once: 'Posizione letta una volta.',
  follow: 'Seguimi a piedi',
  following: 'Ti segue · posizione letta di continuo',
  stop: 'Ferma',
  weak: 'Segnale troppo debole. La vista attende.',
  away: 'Vista stradale non disponibile qui. La vista attende.',
  ended: 'La posizione non viene più letta.',
  outside: 'Sei fuori dal modello. Scegli un luogo da esplorare.',
  denied: 'Accesso alla posizione negato. Consentilo nel browser e riprova.'
 }
};
const leaks = [],
 scripts = [];
async function open(lang, device) {
 const context = await browser.newContext({...device, locale: lang + '-CH'});
 const page = await context.newPage();
 page.on('pageerror', e => leaks.push(e.message));
 page.on('console', m => {
  if (/46\.9|6\.92|locat|position/i.test(m.text())) leaks.push('console: ' + m.text());
 });
 page.on('request', r => {
  if (/46\.9|6\.92|geoloc|look\//i.test(r.url() + (r.postData() ?? ''))) leaks.push(r.url());
  if (/followWalk/.test(r.url())) scripts.push(page);
 });
 await page.addInitScript(() => {
  window.watching = 0;
  window.watches = 0;
  Object.defineProperty(navigator, 'clipboard', {value: {writeText: async url => (window.copied = url)}});
  Object.defineProperty(navigator, 'geolocation', {
   value: {
    getCurrentPosition(found) {
     window.answer = coords => found({coords});
    },
    watchPosition(found, failed) {
     window.watches++;
     window.watching++;
     window.walk = coords => found({coords});
     window.fail = code => failed({code});
     return window.watches;
    },
    clearWatch(id) {
     if (id === window.watches) window.watching--;
    }
   }
  });
 });
 await page.goto(origin);
 await page.waitForSelector('#startup', {state: 'detached'});
 return page;
}
const status = page => page.locator('#location-status');
const watching = page => page.evaluate(() => watching);
const eye = page =>
 page.evaluate(() => {
  const {camera, ground, controls} = neuchatel,
   {x, y, z} = camera.position;
  return {
   x,
   z,
   height: y - ground.height(x, z),
   open: ground.roofs.floor(x, z) === -Infinity,
   near: camera.near,
   heading: Math.atan2(controls.target.x - x, z - controls.target.z)
  };
 });
let shots = 0;
// One line and one button, in one piece above the bar, in light and dark.
async function shows(page, lang, message, action, name) {
 await status(page).getByText(message, {exact: true}).waitFor();
 const buttons = status(page).getByRole('button');
 if (action) assert.deepEqual(await buttons.allTextContents(), [action]);
 for (const colorScheme of ['light', 'dark']) {
  await page.emulateMedia({colorScheme});
  const box = await status(page).boundingBox(),
   bar = await page.locator('#locate').boundingBox(),
   {width} = page.viewportSize();
  assert.ok(
   box.x >= 0 && box.x + box.width <= width && box.y + box.height <= bar.y,
   message + ' is clipped or overlaps the buttons'
  );
  for (const part of [status(page), ...(await status(page).locator('span,button').all())]) {
   assert.ok(
    await part.evaluate(n => n.scrollWidth <= n.clientWidth + 1 && n.scrollHeight <= n.clientHeight + 1),
    message + ' is cut'
   );
   const inner = await part.boundingBox();
   assert.ok(inner.x >= box.x - 0.5 && inner.x + inner.width <= box.x + box.width + 0.5, message + ' overflows');
  }
  if (action) assert.ok((await buttons.first().boundingBox()).height >= 44, action + ' is too small to tap');
  if (process.env.CAPTURE_DIR && name) {
   const path = `${process.env.CAPTURE_DIR}/${page.viewportSize().width}-${lang}-${name}-${colorScheme}.png`;
   await page.screenshot({path});
   shots++;
  }
 }
}
async function enter(page, coords) {
 await page.click('#locate');
 await page.evaluate(coords => answer(coords), coords);
 await page.waitForFunction(() => {
  const {camera, ground} = neuchatel,
   {x, y, z} = camera.position;
  return camera.near === 0.1 && Math.abs(y - ground.height(x, z) - 1.6) < 0.001;
 });
}
const stored = page => page.evaluate(() => JSON.stringify([{...localStorage}, {...sessionStorage}, document.cookie]));
const hide = (page, hidden) =>
 page.evaluate(hidden => {
  Object.defineProperty(document, 'hidden', {get: () => hidden, configurable: true});
  document.dispatchEvent(new Event('visibilitychange'));
 }, hidden);

try {
 for (const lang of Object.keys(texts)) {
  const t = texts[lang],
   page = await open(lang, phone),
   storage = await stored(page),
   button = page.locator('#locate');
  const place = fix(square.x, square.z, 15);
  // The single reading stays a single reading: nothing watches, and the
  // follow code arrives only with the street view.
  assert.ok(!scripts.includes(page), 'the follow code loaded at startup');
  await enter(page, place);
  await shows(page, lang, t.once, t.follow, 'offer');
  assert.equal(await watching(page), 0);
  assert.equal(await page.evaluate(() => watches), 0);
  const follow = status(page).getByRole('button');
  await follow.click();
  await shows(page, lang, t.following, t.stop, 'following');
  assert.equal(await watching(page), 1);
  assert.equal(await button.getAttribute('aria-pressed'), 'true');
  // Standing still: readings that drift a few metres leave the view at rest.
  await page.evaluate(coords => walk(coords), place);
  await page.waitForTimeout(500);
  const rest = await eye(page);
  for (const [dx, dz] of [
   [3, 0],
   [-2, 2],
   [0, -3],
   [2, 2]
  ]) {
   await page.evaluate(coords => walk(coords), fix(square.x + dx, square.z + dz, 15));
   await page.waitForTimeout(150);
  }
  let now = await eye(page);
  assert.ok(Math.hypot(now.x - rest.x, now.z - rest.z) < 0.05, 'drift moved the view');
  assert.ok(Math.abs(now.height - 1.6) < 0.001 && now.open && now.near === 0.1);
  // No signal: said at once, and the view waits where it is.
  await page.evaluate(() => fail(2));
  await shows(page, lang, t.weak, t.stop, 'weak');
  await page.evaluate(coords => walk(coords), place);
  await shows(page, lang, t.following, t.stop);
  // In the lake there is no street: once three readings agree on it, and
  // eight seconds have passed, the line says so.
  for (let i = 0; i < 14; i++) {
   await page.evaluate(coords => walk(coords), fix(square.x, 700));
   await page.waitForTimeout(900);
  }
  await shows(page, lang, t.away, t.stop, 'away');
  now = await eye(page);
  assert.ok(Math.hypot(now.x - rest.x, now.z - rest.z) < 0.05, 'the view left for the lake');
  // A hidden page reads nothing; it resumes when shown again.
  await hide(page, true);
  assert.equal(await watching(page), 0);
  await hide(page, false);
  assert.equal(await watching(page), 1);
  assert.equal(await page.evaluate(() => watches), 2);
  // Stop is immediate and leaves the street view open.
  await status(page).getByRole('button').click();
  assert.equal(await watching(page), 0);
  await shows(page, lang, t.ended, t.follow, 'ended');
  assert.equal(await button.getAttribute('aria-pressed'), 'true');
  // Leaving the model ends it, with places to go instead.
  await status(page).getByRole('button').click();
  await shows(page, lang, t.following, t.stop);
  for (let i = 0; i < 2; i++)
   await page.evaluate(coords => walk(coords), {latitude: 46.948, longitude: 7.4474, accuracy: 10});
  await shows(page, lang, t.outside, undefined, 'outside');
  assert.equal(await watching(page), 0);
  assert.equal(await status(page).getByRole('button').count(), 3);
  // Permission taken back while following.
  await button.click();
  assert.equal(await button.getAttribute('aria-pressed'), 'false');
  await enter(page, place);
  await status(page).getByRole('button').click();
  await shows(page, lang, t.following, t.stop);
  await page.evaluate(() => fail(1));
  await shows(page, lang, t.denied, undefined, 'denied');
  assert.equal(await watching(page), 0);
  // Leaving the street view ends it too, and a late reading moves nothing.
  await button.click();
  await enter(page, place);
  await status(page).getByRole('button').click();
  await shows(page, lang, t.following, t.stop);
  const count = await page.evaluate(() => watches);
  // Sharing is the visitor's own act: the link then holds the spot.
  await page.click('#more');
  await page.click('#copy-link');
  assert.match(await page.evaluate(() => copied), /#look\/-?\d/);
  await page.keyboard.press('Escape');
  await button.click();
  assert.equal(await watching(page), 0);
  assert.ok(await status(page).isHidden());
  await page.waitForTimeout(2600);
  const left = await page.evaluate(() => neuchatel.camera.position.toArray().join());
  await page.evaluate(coords => walk(coords), fix(square.x + 30, square.z));
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => neuchatel.camera.position.toArray().join()), left);
  await hide(page, true);
  await hide(page, false);
  assert.equal(await page.evaluate(() => watches), count, 'a left view started reading again');
  assert.equal(await stored(page), storage);
  assert.equal(await page.evaluate(() => location.hash), '');
  await page.context().close();
 }
 // A simulated walk at 1.4 m/s along an open street, then round to where it
 // started: the view keeps up at eye height, under open sky, without a jump.
 for (const device of [phone, desktop]) {
  const page = await open('en', device);
  const line = await page.evaluate(
   ([ways, square]) => {
    const {ground} = neuchatel;
    const open = (x, z) => ground.height(x, z) > 0.1 && ground.roofs.floor(x, z) === -Infinity;
    let best = [];
    for (const points of ways) {
     // One metre apart along the way; keep its longest open stretch.
     let run = [];
     for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
       [c, d] = points[i],
       steps = Math.ceil(Math.hypot(c - a, d - b));
      for (let s = 0; s < steps; s++) {
       const x = a + ((c - a) * s) / steps,
        z = b + ((d - b) * s) / steps;
       if (open(x, z) && Math.hypot(x - square.x, z - square.z) < 110) run.push([x, z]);
       else run = [];
       if (run.length > best.length) best = run.slice();
      }
     }
    }
    return best.slice(0, 36);
   },
   [ways, square]
  );
  assert.ok(line.length >= 30, 'no open street of 30 m near Place des Halles');
  const at = seconds => {
   const i = Math.min(line.length - 2, Math.floor(seconds * 1.4)),
    f = Math.min(1, seconds * 1.4 - i);
   return {x: line[i][0] + (line[i + 1][0] - line[i][0]) * f, z: line[i][1] + (line[i + 1][1] - line[i][1]) * f};
  };
  await enter(page, fix(line[0][0], line[0][1]));
  await status(page).getByRole('button').click();
  await status(page).getByText(texts.en.following, {exact: true}).waitFor();
  const start = await eye(page);
  let last = start,
   lag = 0;
  const seconds = (line.length - 1) / 1.4 + 8;
  for (let tick = 0; tick < seconds * 10; tick++) {
   if (tick % 10 === 0) {
    const t = tick / 10,
     real = at(t);
    // Repeatable noise of up to two metres.
    await page.evaluate(coords => walk(coords), fix(real.x + 2 * Math.sin(t * 12.9), real.z + 2 * Math.cos(t * 7.3)));
   }
   await page.waitForTimeout(100);
   const now = await eye(page),
    real = at(tick / 10);
   assert.ok(now.open, 'the view went under a roof');
   assert.ok(Math.abs(now.height - 1.6) < 0.02, 'the view left eye height: ' + now.height);
   assert.ok(Math.hypot(now.x - last.x, now.z - last.z) < 1.5, 'the view jumped');
   assert.equal(now.near, 0.1);
   lag = Math.max(lag, Math.hypot(now.x - real.x, now.z - real.z));
   last = now;
  }
  const end = at(seconds);
  assert.ok(Math.hypot(last.x - start.x, last.z - start.z) > 20, 'the view did not follow');
  assert.ok(Math.hypot(last.x - end.x, last.z - end.z) < 6, 'the view did not arrive');
  assert.ok(lag < 12, 'the view fell ' + lag.toFixed(1) + ' m behind');
  console.log(
   device === phone ? 'Phone' : 'Desktop',
   'walk of',
   line.length - 1,
   'm · furthest behind',
   lag.toFixed(1),
   'm'
  );
  // A position 150 m away, three times: too far to walk, so the view flies
  // there and lands at eye height on a street.
  const far = fix(square.x, square.z);
  for (let i = 0; i < 3; i++) {
   await page.evaluate(coords => walk(coords), far);
   await page.waitForTimeout(300);
  }
  if (Math.hypot(last.x - square.x, last.z - square.z) > 40) {
   await page.waitForFunction(
    ([x, z]) => {
     const {camera, ground} = neuchatel,
      p = camera.position;
     return Math.hypot(p.x - x, p.z - z) < 25 && Math.abs(p.y - ground.height(p.x, p.z) - 1.6) < 0.001;
    },
    [square.x, square.z]
   );
   assert.ok((await eye(page)).open);
  }
  await page.locator('#locate').click();
  assert.equal(await watching(page), 0);
  await page.context().close();
 }
 assert.deepEqual(leaks, []);
 console.log(
  'PASS: follow as I walk, four languages, light and dark, simulated walk on phone and desktop, no leak' +
   (shots ? ' · ' + shots + ' pictures' : '')
 );
} finally {
 await browser.close();
 await new Promise(resolve => server.httpServer.close(resolve));
}
