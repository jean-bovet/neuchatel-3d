import {unpackArchitecture, type PreparedPlace} from './architecture';
import {phone} from '../../app/phone';
import {patientPack} from '../../app/switches';

async function loadGround(url: URL, compressed: boolean) {
 const controller = new AbortController();
 const timeout = setTimeout(() => controller.abort(), 12000);
 try {
  const response = await fetch(url, {
   signal: controller.signal,
   cache: import.meta.env.PROD ? 'force-cache' : 'default'
  });
  if (!response.ok || !response.body) throw Error('Ground data unavailable');
  const data = compressed ? new Response(response.body.pipeThrough(new DecompressionStream('gzip'))) : response;
  return unpackArchitecture(await data.arrayBuffer(), []);
 } catch {
  return undefined;
 } finally {
  clearTimeout(timeout);
 }
}

async function phoneGround() {
 if (typeof DecompressionStream === 'function') {
  const packed = await loadGround(new URL('../../../.generated/ground.pack', import.meta.url), true);
  if (packed) return packed;
 }
 // If both downloads fail, createPlaces generates ground locally.
 return loadGround(new URL('../../../.generated/ground.bin', import.meta.url), false);
}

// Run alongside map loading. If the archive would hold up the first view, use
// the same generators as the development build. A download close to its end
// finishes in the background for the next visit; a far one is cancelled.
export function prepareArchitecture() {
 if (phone) {
  const ground = phoneGround();
  return () => ground;
 }
 let worker: Worker | undefined,
  wanted = true;
 // Download progress, timed by the worker's clock.
 let progress = {received: 0, total: 0, time: 0};
 // A cancelled archive cannot be reused from the HTTP cache. On a slow
 // connection prefer local generation for an hour after losing the race.
 const archive = new URL('../../../.generated/architecture.pack', import.meta.url);
 const key = 'city-architecture-timeout';
 function recentlyTimedOut() {
  try {
   const entry = JSON.parse(localStorage.getItem(key) ?? 'null');
   return entry?.path === archive.pathname && Date.now() < entry.until;
  } catch {
   return false;
  }
 }
 const start = performance.now();
 type Result = {places: Record<string, PreparedPlace>; bytes: number};
 const task = new Promise<Result | null>(resolve => {
  const liveEditing = import.meta.env.DEV && new URLSearchParams(location.search).get('performance') !== '1';
  if (liveEditing || typeof DecompressionStream !== 'function' || (import.meta.env.PROD && recentlyTimedOut()))
   return resolve(null);
  try {
   worker = new Worker(new URL('./architectureWorker.ts', import.meta.url), {type: 'module'});
   worker.onmessage = ({data}) => {
    if (typeof data?.received === 'number') progress = data;
    else resolve(data);
   };
   worker.onmessageerror = () => resolve(null);
   worker.onerror = event => {
    event.preventDefault();
    resolve(null);
   };
  } catch {
   resolve(null);
  }
 }).then(result => {
  worker?.terminate();
  if (result && wanted)
   performance.measure('city-architecture', {
    start,
    detail: {bytes: result.bytes, count: Object.keys(result.places).length}
   });
  return result?.places;
 });
 return async () => {
  const timers: number[] = [];
  const late = (ms: number) =>
   new Promise<'late'>(resolve => {
    timers.push(window.setTimeout(() => resolve('late'), ms));
   });
  const asked = performance.now(),
   from = progress;
  // Allow a slower CPU more time, bounded even on a stalled connection.
  const budget = Math.min(1200, Math.max(250, (asked - start) * 0.15));
  let left = Infinity,
   keep = false;
  try {
   let places = await Promise.race([task, late(budget)]);
   if (places === 'late') {
    // Estimate the rest of the download from its pace during the wait. The
    // pack shares the connection with photos then, so this overestimates.
    const now = progress,
     pace = (now.received - from.received) / (now.time - from.time);
    if (now.total && now.received === now.total) left = 0;
    else if (now.total > now.received && pace > 0) left = (now.total - now.received) / pace;
    // Mostly here: worth a little more waiting than building it locally.
    if (patientPack && now.total && now.received <= now.total && now.received >= (now.total * 2) / 3)
     places = await Promise.race([task, late(asked + budget + 500 - performance.now())]);
   }
   if (places === 'late') {
    places = undefined;
    wanted = false;
    // Not far off: let the download finish so the next visit has it.
    keep = patientPack && left < 15000;
    if (keep) {
     worker?.postMessage('later');
     // A stalled connection should not hold the worker for the whole visit.
     const stalled = worker;
     window.setTimeout(() => stalled?.terminate(), 60000);
    } else if (import.meta.env.PROD) {
     try {
      localStorage.setItem(key, JSON.stringify({path: archive.pathname, until: Date.now() + 3600000}));
     } catch {
      /* Storage is optional. */
     }
    }
   }
   performance.measure('city-architecture-wait', {
    start: asked,
    detail: {budget, used: !!places, left: Math.round(left), keep}
   });
   return places;
  } finally {
   for (const timer of timers) clearTimeout(timer);
   if (!keep) worker?.terminate();
  }
 };
}
