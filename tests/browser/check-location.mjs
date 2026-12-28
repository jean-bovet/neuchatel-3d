// "Go to my location" in a built preview. Every position is mocked: Playwright's
// emulated fix or a stub, never the machine's real location.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {preview} from 'vite';

const server = await preview({preview: {host: '127.0.0.1', port: 0}});
const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
// OpenStreetMap way 31430244 (Collégiale) centroid: local x -175.07, z -175.02.
const inside = {latitude: 46.9919855, longitude: 6.9262566},
 bern = {latitude: 46.948, longitude: 7.4474};
const phone = {viewport: {width: 320, height: 690}, hasTouch: true, isMobile: true},
 desktop = {viewport: {width: 1280, height: 800}};
const raised = {
 en: 'Street view unavailable · Map centred',
 fr: 'Vue au sol indisponible · Carte centrée',
 de: 'Strassenansicht nicht verfügbar · Karte zentriert',
 it: 'Vista stradale non disponibile · Mappa centrata'
};
const texts = {
 en: [
  'Go to my location',
  'Finding your location',
  'Centred on your location',
  'Location access refused. Allow it in your browser, then try again.',
  'Location unavailable. Try again later.',
  'Finding your location took too long. Try again.',
  'Location is not available in this browser.',
  'Your location is outside the model. The view stays as it is.'
 ],
 fr: [
  'Aller à ma position',
  'Recherche de votre position',
  'Vue centrée sur votre position',
  'Accès à la position refusé. Autorisez-le dans le navigateur, puis réessayez.',
  'Position indisponible. Réessayez plus tard.',
  'La recherche de votre position a pris trop de temps. Réessayez.',
  'La position n’est pas disponible dans ce navigateur.',
  'Votre position est hors de la maquette. La vue reste inchangée.'
 ],
 de: [
  'Zu meinem Standort',
  'Standort wird gesucht',
  'Ansicht auf Ihren Standort zentriert',
  'Standortzugriff verweigert. Im Browser erlauben und erneut versuchen.',
  'Standort nicht verfügbar. Später erneut versuchen.',
  'Die Standortsuche hat zu lange gedauert. Erneut versuchen.',
  'Der Standort ist in diesem Browser nicht verfügbar.',
  'Ihr Standort liegt ausserhalb des Modells. Die Ansicht bleibt unverändert.'
 ],
 it: [
  'Vai alla mia posizione',
  'Ricerca della posizione',
  'Vista centrata sulla tua posizione',
  'Accesso alla posizione negato. Consentilo nel browser e riprova.',
  'Posizione non disponibile. Riprova più tardi.',
  'La ricerca della posizione ha richiesto troppo tempo. Riprova.',
  'La posizione non è disponibile in questo browser.',
  'La tua posizione è fuori dal modello. La vista resta invariata.'
 ]
};
const leaks = [];
async function open(lang, device, {stub, geolocation, permissions = []} = {}) {
 const context = await browser.newContext({...device, locale: lang + '-CH', geolocation, permissions});
 const page = await context.newPage();
 page.on('pageerror', e => leaks.push(e.message));
 // Startup prints library notices; none may carry a position.
 page.on('console', m => {
  if (/46\.9|6\.92|47\.0|175\.0|locat|position/i.test(m.text())) leaks.push('console: ' + m.text());
 });
 page.on('request', r => {
  if (/46\.9|6\.92|175\.0|geoloc/i.test(r.url() + (r.postData() ?? ''))) leaks.push(r.url());
 });
 await page.addInitScript(stub => {
  window.asked = 0;
  Object.defineProperty(navigator, 'clipboard', {value: {writeText: async url => (window.copied = url)}});
  if (stub === 'none') Object.defineProperty(navigator, 'geolocation', {value: undefined});
  else if (stub)
   Object.defineProperty(navigator, 'geolocation', {
    value: {
     getCurrentPosition(found, failed) {
      window.asked++;
      window.answer = (kind, coords) =>
       kind === 'fix' ? found({coords}) : failed({code: {denied: 1, unavailable: 2, timeout: 3}[kind]});
     },
     watchPosition() {
      window.watched = true;
     }
    }
   });
 }, stub);
 await page.goto(origin);
 await page.waitForSelector('#startup', {state: 'detached'});
 return page;
}
// To a micrometre: the orbit solver may change the last bits of a pose at rest.
const pose = page =>
 page.evaluate(() => {
  const round = v => v.toArray().map(n => +n.toFixed(6));
  return JSON.stringify([round(neuchatel.camera.position), round(neuchatel.controls.target), location.href]);
 });
const status = page => page.locator('#location-status');
const stored = page => page.evaluate(() => JSON.stringify([{...localStorage}, {...sessionStorage}, document.cookie]));
// The message fits the screen, above the buttons, in one piece.
async function fits(page, text) {
 await status(page).getByText(text, {exact: true}).waitFor();
 const box = await status(page).boundingBox(),
  bar = await page.locator('#locate').boundingBox(),
  {width} = page.viewportSize();
 assert.ok(
  box.x >= 0 && box.x + box.width <= width && box.y + box.height <= bar.y,
  text + ' is clipped or overlaps the buttons'
 );
 assert.ok(await status(page).evaluate(n => n.scrollWidth <= n.clientWidth && n.scrollHeight <= n.clientHeight), text);
}
async function arrive(page, x, z) {
 await page.waitForFunction(
  ([x, z]) => Math.hypot(neuchatel.controls.target.x - x, neuchatel.controls.target.z - z) < 1.5,
  [x, z]
 );
}
try {
 for (const lang of Object.keys(texts))
  for (const device of [phone, desktop]) {
   const [go, locating, found, denied, unavailable, timeout, unsupported, outside] = texts[lang];
   const page = await open(lang, device, {stub: true});
   const button = page.locator('#locate');
   assert.equal(await button.getAttribute('aria-label'), go);
   assert.equal(await button.getAttribute('title'), go);
   const box = await button.boundingBox(),
    {width, height} = page.viewportSize();
   assert.ok(
    box.width >= 44 && box.height >= 44 && box.x >= 0 && box.x + box.width <= width,
    'button too small or off screen'
   );
   if (device === phone) assert.ok(box.y > height * 0.6, 'button is out of thumb reach');
   assert.ok(await status(page).isHidden());
   assert.ok(await page.locator('.hint').isHidden(), 'the control bar gained a line');
   // Nothing is asked before the click.
   assert.equal(await page.evaluate(() => asked), 0);
   const start = await pose(page),
    storage = await stored(page);
   for (const [kind, coords, text] of [
    ['denied', , denied],
    ['unavailable', , unavailable],
    ['timeout', , timeout],
    ['fix', bern, outside],
    ['fix', {latitude: 47.0117, longitude: 6.9727}, outside]
   ]) {
    await button.click();
    await fits(page, locating);
    assert.equal(await button.getAttribute('aria-busy'), 'true');
    for (const colorScheme of ['light', 'dark']) {
     await page.emulateMedia({colorScheme});
     await fits(page, locating);
    }
    await page.evaluate(([kind, coords]) => answer(kind, coords), [kind, coords]);
    await fits(page, text);
    assert.equal(await button.getAttribute('aria-busy'), 'false');
    await page.waitForTimeout(300);
    assert.equal(await pose(page), start, text + ' moved the view');
   }
   // A late answer after another choice, or after a drag, changes nothing.
   await button.click();
   await page.evaluate(() => neuchatel.goTo('port'));
   assert.ok(await status(page).isHidden());
   await page.evaluate(coords => answer('fix', coords), inside);
   await page.waitForTimeout(2600);
   const port = await pose(page);
   assert.notEqual(port, start);
   await page.waitForTimeout(300);
   assert.equal(await pose(page), port);
   await button.click();
   await page.mouse.move(width / 2, height * 0.3);
   await page.mouse.down();
   await page.mouse.up();
   assert.ok(await status(page).isHidden());
   await page.evaluate(coords => answer('fix', coords), inside);
   await page.waitForTimeout(300);
   assert.equal(await pose(page), port);
   // Inside: a neighbourhood view centred on the position, above the ground.
   await button.click();
   await page.evaluate(coords => answer('fix', coords), inside);
   await fits(page, device === phone ? raised[lang] : found);
   await arrive(page, -175.07, -175.02);
   await page.waitForTimeout(400);
   const view = await page.evaluate(() => ({
    eye: neuchatel.camera.position.toArray(),
    target: neuchatel.controls.target.toArray(),
    href: location.href
   }));
   const distance = Math.hypot(...view.eye.map((v, i) => v - view.target[i]));
   assert.ok(distance > 300 && distance < 600, 'not a neighbourhood view: ' + distance);
   assert.ok(
    view.target[1] > 30 && view.target[1] < 80 && view.eye[1] > view.target[1] + 200,
    'the view ignores the terrain'
   );
   assert.equal(view.href, origin + '/', 'the position reached the address bar');
   assert.equal(await page.evaluate(() => asked), 8);
   assert.equal(await page.evaluate(() => window.watched), undefined);
   assert.equal(await stored(page), storage);
   await status(page).waitFor({state: 'hidden'});
   // Sharing stays the visitor's choice, and still works.
   await page.click('#photo');
   await page.click('#copy-link');
   const link = await page.evaluate(() => copied);
   assert.match(link, /#v1\//);
   assert.equal(await page.evaluate(() => location.hash), '');
   if (device === phone) {
    await page.keyboard.press('Escape');
    // A public point on Place des Halles. No location or sensor data from the host.
    const square = {latitude: 46.99043, longitude: 6.92834, accuracy: 15};
    const ios = lang === 'fr' || lang === 'it';
    await page.evaluate(ios => {
     if (ios)
      DeviceOrientationEvent.requestPermission = async () => {
       window.prompted = navigator.userActivation.isActive;
       return 'granted';
      };
     else DeviceOrientationEvent.requestPermission = undefined;
     window.point = (heading, beta) => {
      const event = new Event(ios ? 'deviceorientation' : 'deviceorientationabsolute');
      window.dispatchEvent(
       Object.assign(event, {
        beta,
        gamma: 0,
        absolute: !ios,
        alpha: 360 - heading,
        webkitCompassHeading: ios ? heading : undefined
       })
      );
     };
    }, ios);
    await button.click();
    if (ios) assert.equal(await page.evaluate(() => prompted), true);
    await page.evaluate(coords => {
     answer('fix', coords);
     point(0, 90);
    }, square);
    await page.waitForFunction(() => {
     const {camera, ground} = neuchatel,
      {x, y, z} = camera.position;
     return camera.near === 0.1 && Math.abs(y - ground.height(x, z) - 1.6) < 0.001;
    });
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    for (const colorScheme of ['light', 'dark']) {
     await page.emulateMedia({colorScheme});
     await fits(page, await status(page).textContent());
    }
    await page.evaluate(() => point(90, 120));
    await page.waitForFunction(() => {
     const {camera, controls} = neuchatel;
     const aim = controls.target.clone().sub(camera.position).normalize();
     return Math.abs(aim.y - 0.5) < 0.01 && aim.x > 0.85;
    });
    assert.equal(await stored(page), storage);
    assert.equal(await page.evaluate(() => location.hash), '');
    if (ios) await button.click();
    else await page.touchscreen.tap(150, 300);
    assert.equal(await button.getAttribute('aria-pressed'), 'false');
    assert.equal(await page.evaluate(() => neuchatel.camera.near), 1);
    assert.equal(await page.evaluate(() => asked), 9);
    if (lang === 'en') {
     // No usable sensor event, then a late event after the fallback.
     await button.click();
     await page.evaluate(coords => answer('fix', coords), square);
     await fits(page, raised.en);
     await page.evaluate(() => point(90, 90));
     assert.equal(await button.getAttribute('aria-pressed'), 'false');
     await button.click();
     await page.evaluate(coords => {
      point(0, 90);
      answer('fix', {...coords, accuracy: 80});
     }, square);
     await fits(page, raised.en);
     await button.click();
     await page.evaluate(coords => {
      point(0, 90);
      answer('fix', coords);
      neuchatel.goTo('port');
      point(90, 120);
     }, square);
     assert.equal(await button.getAttribute('aria-pressed'), 'false');
     assert.equal(await page.evaluate(() => neuchatel.camera.near), 1);
    }
    await page.evaluate(() => {
     DeviceOrientationEvent.requestPermission = async () => 'denied';
    });
    await button.click();
    await page.evaluate(coords => answer('fix', coords), square);
    await fits(page, raised[lang]);
    assert.equal(await page.evaluate(() => neuchatel.camera.near), 1);
   }
   await page.context().close();
   const bare = await open(lang, device, {stub: 'none'});
   const before = await pose(bare);
   await bare.click('#locate');
   await fits(bare, unsupported);
   assert.equal(await pose(bare), before);
   await bare.context().close();
  }
 // The browser's own API with Playwright's emulated position and permission.
 let page = await open('fr', phone, {geolocation: inside, permissions: ['geolocation']});
 await page.click('#locate');
 await arrive(page, -175.07, -175.02);
 await page.context().close();
 page = await open('fr', phone, {geolocation: bern, permissions: ['geolocation']});
 let before = await pose(page);
 await page.click('#locate');
 await fits(page, texts.fr[7]);
 assert.equal(await pose(page), before);
 await page.context().close();
 page = await open('fr', phone, {geolocation: inside});
 before = await pose(page);
 await page.click('#locate');
 await fits(page, texts.fr[3]);
 assert.equal(await pose(page), before);
 await page.context().close();
 assert.deepEqual(leaks, []);
 console.log('PASS: location control, four languages, phone and desktop, every outcome, no leak');
} finally {
 await browser.close();
 await new Promise(resolve => server.httpServer.close(resolve));
}
