import {t} from './locale';
import type {WebGLRenderer} from 'three';
import {graphicsLost, lessMemory, patientPack, setSwitch} from './switches';
import {firstDrawRows, freshShaders} from './firstDraw';

const phases: Record<string, string> = {
 viewer: 'Viewer startup',
 graphics: 'Graphics setup',
 data: 'City data',
 terrain: 'Terrain and lake',
 streets: 'Streets',
 buildings: 'Buildings',
 trees: 'Vegetation',
 lights: 'Lights and details',
 draw: 'First draw',
 'first-frame': 'Next frame wait'
};
let current = 'viewer',
 start = 0;
const timings = new Map<string, number>();
export function checkpoint(next: string) {
 const end = performance.mark('city-' + next).startTime;
 performance.measure('city-' + current + '-time', {start, end});
 timings.set(phases[current], end - start);
 current = next;
 start = end;
}

const duration = (ms: number) => (ms >= 1000 ? (ms / 1000).toFixed(2) + ' s' : Math.round(ms) + ' ms');
function buildingBreakdown() {
 const time = (key: string) => performance.getEntriesByName('city-' + key, 'measure')[0]?.duration ?? 0;
 const places = performance.getEntriesByType('measure').filter(e => e.name.startsWith('city-place-'));
 const slowest = places.sort((a, b) => b.duration - a.duration)[0];
 const measured =
  time('shells') + time('landmarks') + time('joinery') + time('chimneys') + time('places') + time('finishing');
 const archive = performance.getEntriesByName('city-architecture', 'measure')[0] as PerformanceMeasure | undefined;
 const rows = [
  ['Walls and roofs', duration(Math.max(0, time('shells') - time('facades')))],
  ['Façade layout', duration(time('facades'))],
  ['Landmarks', duration(time('landmarks'))],
  ['Old town joinery', duration(time('joinery'))],
  ['Chimneys', duration(time('chimneys'))],
  ['Local details', duration(time('places'))],
  ['Prebuilt areas', String(archive?.detail.count ?? 0)],
  ['Finishing', duration(time('finishing'))],
  ['Other and waiting', duration(Math.max(0, (timings.get('Buildings') ?? 0) - measured))]
 ];
 if (archive) rows.push(['Background prep', duration(archive.duration)]);
 if (slowest)
  rows.push(['Slowest local detail', slowest.name.slice('city-place-'.length) + ' · ' + duration(slowest.duration)]);
 return rows;
}
function downloads(end: number) {
 // Merge concurrent requests. This includes cache reads and waiting for a server.
 const requests = (performance.getEntriesByType('resource') as PerformanceResourceTiming[])
  .filter(r => r.responseEnd <= end && r.responseEnd > 0 && new URL(r.name, location.href).origin === location.origin)
  .sort((a, b) => a.startTime - b.startTime);
 const archive = performance.getEntriesByName('city-architecture', 'measure')[0] as PerformanceMeasure | undefined;
 let last = 0,
  active = 0,
  bytes = archive?.detail.bytes ?? 0;
 for (const r of requests) {
  active += Math.max(0, r.responseEnd - Math.max(last, r.startTime));
  last = Math.max(last, r.responseEnd);
  bytes += r.transferSize || 0;
 }
 const slowest = requests.sort((a, b) => b.duration - a.duration)[0];
 const result = [
  ['Resource loading', duration(active)],
  ['Transferred', bytes ? (bytes / 1e6).toFixed(2) + ' MB' : 'Cached or unknown']
 ];
 const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
 if (navigation) result.push(['Page response', duration(navigation.responseEnd)]);
 if (slowest) {
  const path = new URL(slowest.name, location.href).pathname;
  const kind =
   path.endsWith('.hdr') || (import.meta.env.VITE_PHONE_SKIES === '1' && path.endsWith('_puresky_2k.webp'))
    ? 'sky'
    : path.endsWith('.js')
      ? 'script'
      : path.includes('/data/')
        ? 'map'
        : 'asset';
  result.push(['Slowest ' + kind, duration(slowest.duration)]);
 }
 return result;
}

/** Fill the Performance tab of the settings: three key figures, the two
 * actions, then every figure folded by topic. */
export function performancePanel(
 panel: HTMLElement,
 renderer: WebGLRenderer,
 quality: HTMLSelectElement,
 movementTest: (say: (text: string) => void, stop: AbortSignal) => Promise<string[][]>
) {
 const settings = panel.parentElement!,
  tab = document.querySelector<HTMLElement>('#tab-performance')!;
 panel.innerHTML = `<div class="tiles">${['Startup', 'FPS', 'Triangles'].map(name => `<div><b></b><span>${t(name)}</span></div>`).join('')}</div>
  <div class="actions"><button type="button" id="movement-test">${t('Run test')}</button><button type="button" id="copy-report">${t('Copy report')}</button></div>
  <div role="status"></div><textarea hidden readonly aria-label="${t('Performance report')}"></textarea>
  ${['Startup', 'First draw', 'Buildings', 'Downloads', 'Rendering', 'Movement test', 'Experiments'].map(name => `<details><summary><span>${t(name)}</span><b></b></summary><dl></dl></details>`).join('')}
  <p>${t('Building details, resource and decoding times overlap the startup steps. Rendering figures are the latest samples.')}</p>`;
 const groups = Array.from(panel.querySelectorAll('details')),
  tiles = panel.querySelectorAll('.tiles b');
 const testGroup = groups[5],
  experiments = groups[6],
  note = panel.querySelector(':scope>p')!;
 experiments.insertAdjacentHTML(
  'beforeend',
  `<label><span>${t('Use less memory')}</span><input type="checkbox" data-switch="city-less-memory"${lessMemory ? ' checked' : ''}></label>
  <label><span>${t('Wait for the building pack')}</span><input type="checkbox" data-switch="city-patient-pack"${patientPack ? ' checked' : ''}></label>
  <p>${t('Changing one reloads the page.')}</p>`
 );
 const message = panel.querySelector<HTMLElement>('[role=status]')!,
  manual = panel.querySelector('textarea')!;
 const startup: string[][] = [];
 let fps = 0,
  tested: string[][] = [],
  failure = '';
 // A switch applies from the next load: reload, and come back to this panel.
 panel.querySelectorAll<HTMLInputElement>('[data-switch]').forEach(
  input =>
   (input.onchange = () => {
    setSwitch(input.dataset.switch as Parameters<typeof setSwitch>[0], input.checked);
    try {
     sessionStorage.setItem('city-show-performance', '1');
    } catch {
     /* Storage is optional. */
    }
    location.reload();
   })
 );
 // What became of the prepared building pack at start-up (not used on phones).
 function pack() {
  const wait = performance.getEntriesByName('city-architecture-wait', 'measure')[0] as PerformanceMeasure | undefined;
  if (!wait) return [];
  const {used, keep} = wait.detail as {used: boolean; keep: boolean};
  return [
   ['Building pack', t(used ? 'Used' : keep ? 'Ready for the next visit' : 'Skipped') + ' · ' + duration(wait.duration)]
  ];
 }
 function refresh() {
  const lost = graphicsLost();
  const {calls, triangles} = renderer.info.render;
  const canvas = renderer.domElement;
  const lang = document.documentElement.lang;
  // The startup figures arrive as one list: steps, the parts of the first
  // draw, building details, downloads.
  const from = (key: string) => {
   const at = startup.findIndex(row => row[0] === key);
   return at < 0 ? startup.length : at;
  };
  const details = from('Walls and roofs'),
   loading = from('Resource loading'),
   draw = Math.min(from('Before the frame'), details);
  const rendering = [
   ['Quality', quality.selectedOptions[0].text],
   ['Render size', canvas.width + ' × ' + canvas.height],
   ['Last active FPS', fps ? String(fps) : 'Move to sample'],
   ['Draw calls', calls.toLocaleString()],
   ['Triangles', triangles.toLocaleString()],
   [
    'Graphics lost',
    lost.count
     ? lost.count + ' · ' + new Date(lost.last).toLocaleString(lang, {dateStyle: 'short', timeStyle: 'short'})
     : '0'
   ]
  ];
  const switches = [
   ['Use less memory', lessMemory ? 'On' : 'Off'],
   ['Wait for the building pack', patientPack ? 'On' : 'Off']
  ];
  const value = (rows: string[][], key: string) => rows.find(row => row[0] === key)?.[1] ?? '';
  // Each topic: its rows, and the one figure shown beside its name. That
  // figure's own row is left out of the list below it.
  const topics: [rows: string[][], summary: string, lifted?: string][] = [
   [startup.slice(0, draw), value(startup, 'First frame'), 'First frame'],
   [startup.slice(draw, details), value(startup, 'First draw')],
   [startup.slice(details, loading), value(startup, 'Buildings')],
   [startup.slice(loading), value(startup, 'Transferred'), 'Transferred'],
   [rendering, rendering[0][1], 'Quality'],
   [tested, tested[0]?.[1] ?? 'Not run', 'Movement test'],
   [pack(), `${+lessMemory + +patientPack} / 2`]
  ];
  topics.forEach(([rows, summary, lifted], i) => {
   const list = groups[i].querySelector('dl')!;
   groups[i].querySelector('summary b')!.textContent = t(summary);
   list.replaceChildren();
   for (const [key, text] of rows) {
    if (key === lifted) continue;
    const label = document.createElement('dt'),
     number = document.createElement('dd');
    label.textContent = t(key);
    number.textContent = t(text);
    list.append(label, number);
   }
  });
  [
   value(startup, 'First frame') || '–',
   fps ? String(fps) : '–',
   triangles.toLocaleString(lang, {notation: 'compact', maximumFractionDigits: 1})
  ].forEach((text, i) => {
   tiles[i].textContent = text;
  });
  // In the copied text the parts of the first draw carry its name.
  const named = startup.map(([key, text], i) => [
   i >= draw && i < details ? t('First draw') + ' · ' + t(key) : key,
   text
  ]);
  const rows = [...named, ...rendering, ...switches, ...pack(), ...tested, ...(failure ? [['Cause', failure]] : [])];
  return [
   'Neuchâtel 3D · ' + t('Performance'),
   t(window.isSecureContext ? 'Secure context' : 'Insecure context'),
   ...rows.map(([key, text]) => t(key) + '  ' + t(text)),
   note.textContent
  ].join('\n');
 }
 const visible = () => !!panel.offsetParent;
 // Opening the tab starts from fresh figures and no old message.
 tab.addEventListener('click', () => {
  message.textContent = '';
  manual.hidden = true;
  refresh();
 });
 const run = panel.querySelector<HTMLButtonElement>('#movement-test')!;
 run.onclick = async () => {
  run.disabled = true;
  manual.hidden = true;
  message.textContent = '';
  let finished = false;
  failure = '';
  // The test takes over the screen: the city alone, a pill with its
  // progress, and no control, pointer or key that could move the view.
  const app = document.querySelector<HTMLElement>('#app')!,
   stop = new AbortController();
  const pill = document.createElement('div');
  pill.id = 'test-pill';
  pill.innerHTML = `<span role="status"><b>${t('Movement test')}</b><i></i></span><button type="button">${t('Stop')}</button>`;
  const progress = pill.querySelector('i')!,
   button = pill.querySelector('button')!;
  const say = (text: string) => {
   progress.textContent = text;
  };
  const key = (e: KeyboardEvent) => {
   e.stopImmediatePropagation();
   if (e.key === 'Escape') stop.abort();
   else if (!pill.contains(e.target as Node) && !e.metaKey && !e.ctrlKey) e.preventDefault();
  };
  say('');
  button.onclick = () => stop.abort();
  addEventListener('keydown', key, true);
  addEventListener('keyup', key, true);
  app.inert = true;
  document.body.classList.add('testing');
  document.body.append(pill);
  button.focus();
  // A phone that locks its screen would end the test.
  const awake = await navigator.wakeLock?.request('screen').catch(() => undefined);
  try {
   tested = await movementTest(say, stop.signal);
   message.textContent = t('Test finished');
   finished = true;
  } catch (error) {
   const background = error instanceof Error && error.message === 'background';
   if (stop.signal.aborted) message.textContent = t('Test stopped');
   else if (background) message.textContent = t('Test stopped. Keep this window in front and try again.');
   else {
    // Anything else: the test's code did not load (a tab older than the
    // published site asks for a file that is gone) or the test broke.
    message.textContent = t('The test failed. Reload the page and try again.');
    console.error('Movement test', error);
    // The cause is for whoever reads the copied report, not for the screen.
    tested = [['Movement test', 'Failed']];
    failure = String(error);
   }
  }
  awake?.release().catch(() => {});
  removeEventListener('keydown', key, true);
  removeEventListener('keyup', key, true);
  pill.remove();
  document.body.classList.remove('testing');
  app.inert = false;
  run.disabled = false;
  run.focus();
  refresh();
  if (finished) {
   testGroup.open = true;
   testGroup.scrollIntoView({block: 'start'});
  }
 };
 panel.querySelector<HTMLElement>('#copy-report')!.onclick = async () => {
  const report = refresh();
  try {
   await navigator.clipboard.writeText(report);
   manual.hidden = true;
   message.textContent = t('Report copied');
  } catch {
   // Clipboard access can be unavailable on a local network over HTTP.
   manual.value = report;
   manual.hidden = false;
   manual.focus();
   manual.select();
   manual.scrollTop = 0;
   message.textContent = t('Select and copy the report below.');
  }
 };
 return {
  complete() {
   checkpoint('visible');
   const decode = performance.getEntriesByName('city-json-decode').reduce((sum, e) => sum + e.duration, 0);
   startup.push(
    ['First frame', duration(start)],
    ...Array.from(timings, ([key, ms]) => [key, duration(ms)]),
    ...firstDrawRows(duration),
    ...buildingBreakdown(),
    ...downloads(start),
    ['JSON decoding', duration(decode)]
   );
   let returning = false;
   try {
    returning = sessionStorage.getItem('city-show-performance') === '1';
    sessionStorage.removeItem('city-show-performance');
   } catch {
    /* Storage is optional. */
   }
   if (returning || freshShaders || new URLSearchParams(location.search).get('performance') === '1') {
    if (settings.classList.contains('hidden')) document.querySelector<HTMLElement>('#settings')!.click();
    tab.click();
    // Back from a reload that one of the two switches asked for.
    if (returning) {
     experiments.open = true;
     experiments.scrollIntoView({block: 'nearest'});
    }
   } else if (visible()) refresh();
  },
  sample(value: number) {
   fps = value;
   if (visible()) refresh();
  }
 };
}
