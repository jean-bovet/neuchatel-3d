import {chromium} from 'playwright';
import {preview} from 'vite';
import {spawn} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {landscape, short, shots} from './film-shots.mjs';

// Record a fixed flight from the lake to the Château as an MP4, or one frame
// of it as a still. Run `npm run build` first. Frames are drawn one by one on
// a clock the script advances itself, so the result is smooth whatever the
// speed of the machine, and the same flight can be recorded again later.
//
//   node scripts/record-flight.mjs --out ~/Movies/neuchatel.mp4
//   node scripts/record-flight.mjs --out ~/Movies/neuchatel-tall.mp4 --size 1080x1920
//   node scripts/record-flight.mjs --still public/share.jpg --size 1200x630 --eye 300,188,442 --target -15,5,-75 --fov 40 --hour 15.5 --date 2026-06-21
//   node scripts/record-flight.mjs --still docs/chateau.jpg --size 960x600 --place chateau
//   node scripts/record-flight.mjs --still view.jpg --eye 437,50,-313 --target 402,8,-358 --fov 56
//   node scripts/record-flight.mjs --still public/places/large/chateau.webp --size 960x720 --place chateau --date 2026-06-21 --quality 0.78
//   node scripts/record-flight.mjs --sheet /tmp/flight --size 640x360
//   node scripts/record-flight.mjs --reel --out ~/Movies/neuchatel-reel.mp4
//   node scripts/record-flight.mjs --watch
//
// A still of a place is drawn at the hour the viewer gives that place, or at
// --hour when it is given.
//
// --watch opens a browser window and plays the flight over and over at its
// real speed, to judge the route before recording. Close the window to stop.
//
// --reel is the cut for phone feeds that lay their own buttons and caption over
// a tall video: 1080x1920, a shorter flight that opens closer to the quays, a
// title over the first seconds (--title) and no running credit line: the
// closing card carries the credits, larger and above the covered bottom of the
// picture. Name the sources in the caption as well, and beside a reel still.
//
// --steamer 120 lets the viewer's own activity run that many seconds before
// the first frame, so the paddle steamer, which casts off after 18 seconds,
// is under way when the flight reaches the harbour. With --sheet, --moments
// 7,10,14 draws the frames of those seconds of the video instead of sixteen
// spread over the route, to choose the head start before recording.
//
// --film bird-spring records one season of the film in film-shots.mjs as its
// own clip. Several can be recorded at once: each takes a free port, or the
// one given with --port, and stops if that one is busy.
// join-film.mjs then dissolves the clips into one video. --film lake records
// a shot of the earlier film of seven shots in the same file.
//
// Video needs ffmpeg on the PATH (or its path in FFMPEG). Write videos outside
// the project: they are large and do not belong in the repository.
const args = process.argv.slice(2);
const option = (name, fallback) => {
 const i = args.indexOf('--' + name);
 return i < 0 ? fallback : args[i + 1];
};
const home = path => path?.replace(/^~(?=\/)/, process.env.HOME);
const out = home(option('out')),
 still = home(option('still')),
 sheet = home(option('sheet')),
 watch = args.includes('--watch'),
 reel = args.includes('--reel');
if (!out && !still && !sheet && !watch) {
 console.error('Give --out video.mp4, --still image.jpg, --sheet folder or --watch');
 process.exit(1);
}
const [width, height] = option('size', reel ? '1080x1920' : watch ? '1280x720' : '1920x1080')
 .split('x')
 .map(Number);
const film = [...shots, ...short, ...landscape];
const shot = option('film') && film.find(s => s.id === option('film'));
if (option('film') && !shot) {
 console.error('Choose a shot: ' + film.map(s => s.id).join(', '));
 process.exit(1);
}
const fps = +option('fps', 30),
 seconds = +option('seconds', shot?.seconds ?? (reel ? 27 : 40)),
 at = +option('at', 0.3);
// Where a clip of a longer flight is on it after a share of its own length.
const along = u => (shot?.part ? (shot.part[0] + u * seconds) / shot.part[1] : u);
const weather = option('weather', shot?.weather ?? 'clear');
const date = option('date', shot?.date ?? '2026-09-24'),
 // 0 lets the system pick a free port.
 port = +option('port', 0);
// Twice the pixels in each direction, reduced on capture, for clean edges.
const oversample = watch ? 1 : +option('oversample', 2);
// A still may show one of the viewer's own places instead of the flight.
const place = option('place');
// Or its own camera, in the same metres as the flight below.
const numbers = name => option(name)?.split(',').map(Number);
const view = option('eye') && {eye: numbers('eye'), target: numbers('target'), fov: +option('fov', 40)};

// East, up and south of the viewer's origin, in metres. Each row is where the
// camera is and what it looks at. The flight passes through them in order.
const flight = [
 // Off the Esplanade du Mont-Blanc, then east along the quays.
 {eye: [-30, 13, 340], target: [-27, 8, 150]},
 {eye: [20, 18, 285], target: [40, 8, 140]},
 {eye: [160, 22, 255], target: [230, 8, 110]},
 {eye: [330, 28, 230], target: [390, 6, 40]},
 // Around the harbour, from the lake side to the town side.
 {eye: [500, 34, 190], target: [410, 6, -10]},
 {eye: [610, 38, 40], target: [410, 6, -25]},
 {eye: [545, 72, -125], target: [380, 8, -20]},
 // West over the old town and around the Château.
 {eye: [330, 72, -60], target: [150, 20, -30]},
 {eye: [150, 92, 10], target: [-40, 34, -110]},
 {eye: [25, 104, -45], target: [-122, 48, -198]},
 {eye: [-70, 112, -330], target: [-128, 50, -196]},
 {eye: [-250, 104, -330], target: [-110, 44, -150]}
];
// A tall picture shows little of a low shoreline seen from the water, so the
// reel opens higher and closer, over the Esplanade gardens, looking down on it.
if (reel)
 flight.splice(
  0,
  5,
  {eye: [-30, 40, 250], target: [-27, 22, 60]},
  {eye: [70, 38, 262], target: [95, 16, 70]},
  {eye: [200, 34, 258], target: [250, 10, 80]},
  {eye: [340, 32, 232], target: [390, 8, 40]},
  {eye: [485, 44, 165], target: [410, 10, -20]}
 );
if (shot) flight.splice(0, flight.length, ...shot.flight);
const headStart = +option('steamer', shot?.steamer ?? 0),
 moments = option('moments')?.split(',').map(Number);
// Swiss local time at the start and the end: late afternoon into dusk.
const hours = [+option('from', shot?.hours?.[0] ?? 17.4), +option('to', shot?.hours?.[1] ?? 19.55)];
// A still may pick its own hour instead of the one the flight has reached.
const stillHour = option('hour');
// Shown over the opening seconds of a video.
const title = option('title', shot?.title ?? (reel ? 'Neuchâtel en 3D' : ''));
// The names in the lower corner, each from its second in the clip.
const captions = shot?.captions ?? [{time: 1, text: shot?.label ?? ''}],
 lens = shot?.fov ?? 40;
// The name shown at a second of the clip and how visible it is. It stays for
// four seconds or the clip's own `stay`, or less when the next name or the closing card needs its place.
const caption = second => {
 const i = captions.findLastIndex(c => c.time <= second);
 if (i < 0) return {label: '', name: 0};
 const {time, text} = captions[i],
  leave = Math.min(
   time + (shot?.stay ?? 4.5),
   captions[i + 1]?.time ?? Infinity,
   shot?.card ? seconds - 0.4 : Infinity
  );
 return {label: text, name: Math.min(1, Math.max(0, Math.min(second - time, leave - second) / 0.6))};
};
// The share of the picture a feed covers at the bottom and on the right.
const covered = reel ? {bottom: 0.22, right: 0.14} : {bottom: 0, right: 0};
const credit = '© swisstopo · © OpenStreetMap contributors · Sky: Poly Haven';

const server = await preview({preview: {host: '127.0.0.1', port, strictPort: true}});
const browser = await chromium.launch({headless: !watch, args: ['--use-angle=metal', '--enable-gpu']});
let encoder;
try {
 const page = await browser.newPage({viewport: {width, height}, deviceScaleFactor: oversample, locale: 'en-GB'});
 page.on('pageerror', error => {
  throw error;
 });
 // The city opens moving, and then never comes to rest.
 await page.addInitScript(() => localStorage.setItem('city-live', 'off'));
 await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);
 const rest = () =>
  page.waitForFunction(
   () => window.neuchatel?.ready && document.querySelector('#status').textContent.includes('At rest'),
   null,
   {timeout: 180000}
  );
 await rest();
 await page.waitForLoadState('networkidle', {timeout: 120000});

 await page.evaluate(
  ({flight, hours, date, weather, credit, width, height, watch, seconds, title, covered, reel, lens}) => {
   const {camera, controls} = neuchatel;
   const set = (selector, change) => {
    const e = document.querySelector(selector);
    change(e);
    e.dispatchEvent(new Event('input', {bubbles: true}));
    e.dispatchEvent(new Event('change', {bubbles: true}));
   };
   document.body.classList.add('ui-hidden');
   // The page's own clock, advanced by the script one frame at a time.
   let clock = performance.now();
   const pending = new Map();
   let handle = 1e6;
   if (!watch) {
    performance.now = () => clock;
    window.requestAnimationFrame = callback => {
     pending.set(++handle, callback);
     return handle;
    };
    window.cancelAnimationFrame = id => pending.delete(id);
   }
   const draw = ms => {
    clock += ms;
    const due = [...pending.values()];
    pending.clear();
    if (!due.length) window.dispatchEvent(new Event('resize'));
    for (const callback of due) callback(clock);
   };
   set('#quality', e => (e.value = watch ? 'balanced' : 'high'));
   set('#live-activity', e => (e.checked = true));
   set('#weather', e => (e.value = weather));
   set('#date', e => (e.value = date));
   const time = document.querySelector('#time');
   time.step = 'any';

   // Centripetal Catmull-Rom through the poses, eased at both ends.
   const point = (key, u) => {
    const n = flight.length - 1,
     f = Math.min(n - 1e-9, Math.max(0, u) * n),
     i = Math.floor(f),
     t = f - i;
    const p = j => flight[Math.min(n, Math.max(0, j))][key];
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    return b.map(
     (_, k) =>
      0.5 *
      (2 * b[k] +
       (-a[k] + c[k]) * t +
       (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
       (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t * t * t)
    );
   };
   const ease = u => {
    const e = 0.12;
    return u < e
     ? (u * u) / (2 * e * (1 - e))
     : u > 1 - e
       ? 1 - ((1 - u) * (1 - u)) / (2 * e * (1 - e))
       : (u - e / 2) / (1 - e);
   };
   // A flight from birdFlight.ts has its own pace, lens, hour and lean.
   const timed = !!flight[0].air;
   // Its route clears every wall, as the live flight's does. The guard that
   // keeps a visitor's camera out of the houses would hold it and let it jump.
   if (timed) neuchatel.ground.constrain = () => 0;
   const pose = (progress, fixedHour, view) => {
    const u = timed ? progress : ease(progress),
     [lean, fov, hour] = timed && !view ? point('air', u) : [0];
    camera.position.fromArray(view?.eye ?? point('eye', u));
    controls.target.fromArray(view?.target ?? point('target', u));
    camera.fov = view?.fov ?? fov ?? lens;
    camera.updateProjectionMatrix();
    // Lean to the right by tilting the camera's up towards its right.
    camera.up.set(0, 1, 0);
    if (lean) {
     const angle = (lean * Math.PI) / 180,
      right = controls.target.clone().sub(camera.position).cross(camera.up).normalize();
     camera.up.multiplyScalar(Math.cos(angle)).addScaledVector(right, Math.sin(angle));
    }
    camera.lookAt(controls.target);
    time.value = String(fixedHour ?? hour ?? hours[0] + (hours[1] - hours[0]) * progress);
    time.dispatchEvent(new Event('input', {bubbles: true}));
   };

   const frame = document.createElement('canvas');
   frame.width = width;
   frame.height = height;
   const ctx = frame.getContext('2d');
   ctx.imageSmoothingQuality = 'high';
   const source = document.querySelector('canvas');
   const paint = (card, regional, intro = 0, name = 0, label = '') => {
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.drawImage(source, 0, 0, width, height);
    const unit = Math.min(width, height) / 1080;
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#000000';
    ctx.textBaseline = 'alphabetic';
    const wrap = (text, size, limit) => {
     ctx.font = `${size}px system-ui,sans-serif`;
     const lines = [];
     let line = '';
     for (const word of text.split(/\s+/)) {
      const next = line ? line + ' ' + word : word;
      if (line && ctx.measureText(next).width > limit) {
       lines.push(line);
       line = word;
      } else line = next;
     }
     lines.push(line);
     return lines;
    };
    const margin = Math.round(28 * unit),
     floor = height * (1 - covered.bottom),
     limit = width * (1 - covered.right) - 2 * margin;
    if (card > 0) {
     // Closing card: name, address and the full source statement.
     ctx.globalAlpha = card * 0.5;
     ctx.shadowBlur = 0;
     ctx.fillStyle = '#0c1c22';
     ctx.fillRect(0, 0, width, height);
     ctx.globalAlpha = card;
     ctx.fillStyle = '#f7f4e9';
     ctx.textAlign = 'center';
     ctx.shadowBlur = 12 * unit;
     ctx.font = `${Math.round(92 * unit)}px Georgia,serif`;
     ctx.fillText('Neuchâtel 3D', width / 2, height * 0.22);
     ctx.font = `${Math.round(38 * unit)}px system-ui,sans-serif`;
     ctx.fillStyle = '#edd7a0';
     ctx.fillText('neuchatel-3d.ch', width / 2, height * 0.22 + 70 * unit);
     ctx.fillStyle = '#ffffff';
     ctx.textAlign = 'left';
     ctx.shadowBlur = 5 * unit;
     const size = Math.round((reel ? 21 : 15) * unit),
      lines = [
       ...wrap(credit + ' (CC0) · Château frieze adapted from Gabd, Wikimedia Commons, CC BY-SA 3.0', size, limit),
       ...wrap(regional, size, limit)
      ];
     let y = floor - margin;
     for (const row of lines.reverse()) {
      ctx.fillText(row, margin, y);
      y -= size * 1.35;
     }
    }
    if (card < 1 && !reel) {
     ctx.globalAlpha = 1 - card;
     ctx.textAlign = 'left';
     ctx.shadowBlur = 5 * unit;
     ctx.fillStyle = '#ffffff';
     const size = Math.max(11, Math.round(17 * unit));
     let y = floor - margin * 0.8;
     for (const row of wrap(credit, size, limit).reverse()) {
      ctx.fillText(row, margin, y);
      y -= size * 1.3;
     }
    }
    if (name > 0 && label) {
     ctx.globalAlpha = name;
     ctx.textAlign = 'left';
     ctx.fillStyle = '#ffffff';
     ctx.shadowBlur = 12 * unit;
     ctx.font = `${Math.round(54 * unit)}px Georgia,serif`;
     // Drawn three times: one soft shadow is too faint over snow.
     for (let pass = 0; pass < 3; pass++) ctx.fillText(label, margin * 2, floor - 90 * unit);
    }
    if (intro > 0 && title) {
     ctx.globalAlpha = intro;
     ctx.textAlign = 'center';
     ctx.fillStyle = '#ffffff';
     ctx.shadowBlur = 14 * unit;
     ctx.font = `${Math.round(92 * unit)}px Georgia,serif`;
     ctx.fillText(title, width / 2, height * 0.2);
    }
    ctx.globalAlpha = 1;
   };
   window.flight = {pose, draw, paint, frame};
   if (watch) {
    // Play at real speed, hold the last view, then start again.
    const start = performance.now();
    const play = now => {
     pose(Math.min(1, (((now - start) / 1000) % (seconds + 3)) / seconds));
     requestAnimationFrame(play);
    };
    requestAnimationFrame(play);
   }
  },
  {flight, hours, date, weather, credit, width, height, watch, seconds, title, covered, reel, lens}
 );
 if (watch) {
  console.log('Playing the flight. Close the browser window to stop.');
  await page.waitForEvent('close', {timeout: 0});
 } else {
  const regional = await page.evaluate(async () => {
   const text = await (await fetch('/data/REGIONAL_CREDITS.txt')).text();
   return text.match(/Bundesamt[\s\S]*?(?=\n\nVertical|$)/)?.[0] || text;
  });
  // Draw a frame, give streamed detail a moment of real time, and read it.
  const capture = (
   progress,
   {card = 0, intro = 0, name = 0, label, type = 'image/jpeg', settle = 0, hour, quality = 0.96, place, view} = {}
  ) =>
   page.evaluate(
    async ({progress, card, intro, name, label, type, settle, regional, step, hour, quality, place, view}) => {
     const pause = ms => new Promise(done => setTimeout(done, ms));
     if (place) {
      // Open the place by its address, as a visitor does: the viewer sets the
      // place's own hour, flies to its view and comes to rest.
      // The views built into the viewer (src/app/views.ts) are not in its list and have no
      // hour of their own: give them one with --hour.
      const known = [...document.querySelector('#landmark').options].map(o => o.value).filter(Boolean);
      known.push(...['lake', 'roofs', 'port', 'panorama', 'alps', 'chaumont'].filter(id => !known.includes(id)));
      if (!known.includes(place)) throw new Error(`No place "${place}". Choose one of: ${known.join(', ')}`);
      location.hash = place;
      await pause(80);
      if (hour !== undefined) {
       const time = document.querySelector('#time');
       time.value = String(hour);
       time.dispatchEvent(new Event('input', {bubbles: true}));
      }
      for (let i = 0; i < 40; i++) {
       flight.draw(100);
       await pause(80);
      }
     } else {
      flight.pose(progress, hour, view);
      for (let i = 0; i < settle; i++) {
       flight.draw(0);
       await pause(120);
       flight.pose(progress, hour, view);
      }
     }
     flight.draw(step);
     flight.paint(card, regional, intro, name, label);
     return flight.frame.toDataURL(type, quality).split(',')[1];
    },
    {progress, card, intro, name, label, type, settle, regional, step: 1000 / fps, hour, quality, place, view}
   );

  // Let the viewer's activity run on, in steps short enough for it to count.
  const advance = time =>
   page.evaluate(async time => {
    for (let i = 0; i < Math.round(time * 20); i++) {
     flight.draw(50);
     if (i % 20 === 19) await new Promise(done => setTimeout(done, 0));
    }
   }, time);
  // Visit the route once so every place on it has its detail in memory.
  if (!place && !view) for (let i = 0; i <= 24; i++) await capture(along(i / 24), {settle: 3});

  if (still) {
   mkdirSync(dirname(resolve(still)), {recursive: true});
   if (place) {
    // A place's hour may need another sky. Open it once, wait for the download, then draw.
    await capture(at, {place, hour: stillHour ? +stillHour : undefined});
    await page.waitForLoadState('networkidle', {timeout: 120000});
   }
   const data = Buffer.from(
    await capture(at, {
     settle: view ? 14 : 8,
     intro: reel ? 1 : 0,
     quality: +option('quality', 0.86),
     place,
     view,
     hour: stillHour ? +stillHour : undefined,
     type: 'image/' + (still.match(/\.(png|webp)$/)?.[1] ?? 'jpeg')
    }),
    'base64'
   );
   writeFileSync(still, data);
   console.log('Still', still, (data.length / 1e3).toFixed(0), 'KB');
  }
  if (sheet) {
   mkdirSync(sheet, {recursive: true});
   if (moments) {
    await advance(headStart);
    let last = 0;
    for (const moment of moments) {
     await advance(moment - last);
     last = moment;
     writeFileSync(
      `${sheet}/second-${String(moment).padStart(2, '0')}.jpg`,
      Buffer.from(await capture(along(Math.min(1, moment / seconds)), {settle: 3, ...caption(moment)}), 'base64')
     );
    }
   } else {
    await capture(along(0), {settle: 3});
    await advance(headStart);
    for (let i = 0; i <= 15; i += shot ? 5 : 1) {
     if (shot && i) await advance(seconds / 3);
     const card = i === 15 && (!shot || shot.card) ? 1 : 0;
     writeFileSync(
      `${sheet}/flight-${String(i).padStart(2, '0')}.jpg`,
      Buffer.from(await capture(along(i / 15), {settle: 3, ...caption((i / 15) * seconds), card}), 'base64')
     );
    }
   }
   console.log('Sheet', sheet);
  }
  if (out) {
   mkdirSync(dirname(resolve(out)), {recursive: true});
   encoder = spawn(
    process.env.FFMPEG || 'ffmpeg',
    [
     '-y',
     '-loglevel',
     'error',
     '-f',
     'image2pipe',
     '-framerate',
     String(fps),
     '-c:v',
     'mjpeg',
     '-i',
     '-',
     '-c:v',
     'libx264',
     '-preset',
     'slow',
     '-crf',
     option('crf', '21'),
     '-pix_fmt',
     'yuv420p',
     '-movflags',
     '+faststart',
     '-an',
     out
    ],
    {stdio: ['pipe', 'inherit', 'inherit']}
   );
   const finished = new Promise((done, fail) => {
    encoder.on('error', fail);
    encoder.on('close', code => (code ? fail(Error('ffmpeg exited with ' + code)) : done()));
   });
   // Hold the last view under the closing card.
   const total = Math.round(seconds * fps),
    hold = shot && !shot.card ? 0 : Math.round((reel ? 3 : shot ? (shot.hold ?? 4) : 3.5) * fps),
    fade = Math.round(0.9 * fps);
   await capture(along(0), {settle: 6});
   await advance(headStart);
   for (let i = 0; i < total + hold; i++) {
    // Clips of one flight share its clock, so that they dissolve in register.
    const progress = Math.min(1, shot?.part ? along(i / total) : i / (total - 1));
    const card = hold ? Math.min(1, Math.max(0, (i - (total - fade * 0.4)) / fade)) : 0;
    // The title stays for two seconds, then fades.
    const intro = Math.min(1, Math.max(0, (2.7 * fps - i) / (0.7 * fps)));
    const data = Buffer.from(await capture(progress, {card, intro, ...caption(i / fps)}), 'base64');
    if (!encoder.stdin.write(data)) await new Promise(done => encoder.stdin.once('drain', done));
    if (i % fps === 0) process.stdout.write(`\r${Math.round((i / (total + hold)) * 100)}%`);
   }
   encoder.stdin.end();
   await finished;
   console.log('\rVideo', out);
  }
 }
} finally {
 await browser.close();
 await server.close();
}
