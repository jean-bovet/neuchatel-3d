import * as THREE from 'three';
import {bird, seasons} from './birdRoute';
import {t} from './locale';

// The bird's flight of the film, played live. It keeps the visitor's own date,
// hour and weather and gives them back at the end. The seasons change in front
// of the visitor's eyes. A pale veil covers only the jumps of the camera, and
// the moment before departure when the city draws the whole route once.
type Scene = {date: string; hour: number; weather: string};
type City = {
 camera: THREE.PerspectiveCamera;
 target: THREE.Vector3;
 scene(): Scene;
 show(scene: Scene): void;
 // The same change little by little.
 turn(scene: Scene, seconds: number): void;
 // The streets around part of the route, and whether they are all drawn.
 prepare(route: THREE.Vector3[] | undefined, hurry?: boolean): void;
 prepared(): boolean;
 // The visitor holds the camera again, or the flight takes it.
 release(free: boolean): void;
 // Holds the current picture on screen. The returned function lets it go.
 freeze(): () => void;
 wake(): void;
};
const names: Record<string, string> = {
 'Le port': t('The harbour'),
 'La Collégiale et le Château': t('Collégiale and Château')
};
const starts = bird.marks.filter(m => m.season).map(m => m.time);
const legs = Object.values(seasons).map(({date, weather}, i) => {
 const start = [0, ...starts][i],
  end = starts[i] ?? bird.seconds;
 return {date, weather, start, end};
});
const legAt = (time: number) => Math.max(0, legs.filter(l => l.start <= time).length - 1);
const poses = bird.flight.length - 1;
// Catmull-Rom through the samples, ten a second: no step shows between them.
function sample(time: number, key: 'eye' | 'target' | 'air') {
 const f = Math.min(poses - 1e-9, Math.max(0, (time / bird.seconds) * poses)),
  i = Math.floor(f),
  u = f - i;
 const p = (j: number) => bird.flight[Math.min(poses, Math.max(0, j))][key];
 const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
 return b.map(
  (_, k) =>
   b[k] + 0.5 * u * (c[k] - a[k] + u * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + u * (3 * (b[k] - c[k]) + d[k] - a[k])))
 );
}
// The film is wide. A tall screen opens the lens, or it shows a narrow strip.
export function lensFor(fov: number, aspect: number) {
 const open = THREE.MathUtils.clamp(Math.sqrt(1.5 / aspect), 1, 1.6);
 return THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) * open));
}
const wait = (ms: number) => new Promise<void>(done => setTimeout(done, ms));

export function cityFlight(city: City) {
 const {camera, target} = city;
 const add = <K extends keyof HTMLElementTagNameMap>(tag: K, id: string) => {
  const e = document.createElement(tag);
  e.id = id;
  document.body.append(e);
  return e;
 };
 const veil = add('div', 'flight-veil'),
  place = add('p', 'flight-place'),
  hint = add('p', 'flight-hint'),
  bar = add('div', 'flight-bar'),
  waiting = add('div', 'flight-waiting');
 // Above the other buttons.
 document.querySelector('.controls')!.prepend(bar, waiting);
 bar.hidden = waiting.hidden = true;
 waiting.setAttribute('role', 'status');
 waiting.textContent = t('Preparing the flight');
 let thaw: (() => void) | undefined;
 hint.textContent = matchMedia('(pointer: coarse)').matches
  ? t('Touch the city to look around')
  : t('Click the city to look around');
 const resume = document.createElement('button'),
  quit = document.createElement('button');
 resume.id = 'flight-resume';
 resume.textContent = t('Continue the flight');
 quit.textContent = t('End');
 bar.append(resume, quit);

 let phase: 'idle' | 'flying' | 'paused' = 'idle',
  time = 0,
  // The clock stands still behind the veil.
  held = false,
  leg = 0,
  shownHour = 0,
  // Every pause, start or end makes the steps still waiting behind a veil void.
  turn = 0,
  lean = 0,
  pausedAt = -Infinity,
  pace = 1,
  frames = 0,
  before: Scene | undefined,
  given: Scene | undefined,
  lock: WakeLockSentinel | undefined;
 // Without motion: the named places one after the other, each a still view.
 let still = false,
  stop = 0;
 const stops = [...bird.marks.filter(m => m.caption).map(m => m.time + 1.6), bird.seconds];

 const show = (scene: Scene) => {
  city.show(scene);
  given = city.scene();
 };
 // The leaves turn and the snow settles while the bird flies on.
 const change = 3.4;
 let changing = 0;
 function season(i: number, slowly = false) {
  leg = i;
  const {date, weather, start, end} = legs[i];
  // Moving shadows cost a redraw each: only the winter evening passes.
  shownHour = sample(i === 3 ? Math.max(start, time) + (slowly ? change : 0) : (start + end) / 2, 'air')[2];
  const scene = {date, weather, hour: shownHour};
  changing = slowly ? change + 0.5 : 0;
  if (slowly) {
   city.turn(scene, change);
   given = city.scene();
  } else show(scene);
 }
 // The next fourteen seconds of the route.
 let second = -1;
 function lookAhead(hurry = false) {
  second = Math.floor(time);
  city.prepare(
   Array.from({length: 16}, (_, s) =>
    new THREE.Vector3().fromArray(sample(Math.min(bird.seconds, time + s - 1), 'eye'))
   ),
   hurry
  );
 }
 // Every part drawn once out of sight, in its own season. What the graphics
 // chip has seen before does not hold up the flight.
 async function rehearse(mine: number) {
  const since = performance.now();
  for (let i = legs.length - 1; i >= 0; i--) {
   const {start, end} = legs[i];
   time = start;
   season(i);
   for (; time < end; time += 3) {
    const drawn = frames;
    city.wake();
    while (frames < drawn + 2 && !document.hidden) await wait(8);
    if (mine !== turn) return;
    if (performance.now() - since > 6000) break;
   }
  }
 }
 function name(text?: string) {
  if (text) place.textContent = names[text] ?? text;
  place.classList.toggle('on', !!text);
 }
 async function behindVeil(jump: (mine: number) => void | Promise<void>) {
  const mine = ++turn;
  veil.classList.add('on');
  name();
  await wait(470);
  if (mine !== turn) return;
  held = true;
  await jump(mine);
  if (mine !== turn) return;
  lookAhead(true);
  frames = 0;
  const since = performance.now();
  // New streets and first draws are slow frames. Lift the veil once they pass.
  while (performance.now() - since < 5000 && (frames < 4 || !city.prepared())) {
   city.wake();
   await wait(40);
   if (mine !== turn) return;
  }
  await wait(120);
  if (mine !== turn) return;
  held = false;
  veil.classList.remove('on');
  city.wake();
 }
 async function keepAwake(on: boolean) {
  try {
   if (!on) {
    await lock?.release();
    lock = undefined;
   } else if (!lock || lock.released) lock = await navigator.wakeLock?.request('screen');
  } catch {
   /* The screen may dim: the flight goes on. */
  }
 }
 function take(shown = true) {
  phase = 'flying';
  second = -1;
  pace = still ? 1 : 0;
  bar.hidden = true;
  if (shown) document.body.classList.add('flying');
  city.release(false);
  void keepAwake(true);
  city.wake();
 }
 function give() {
  document.body.classList.remove('flying');
  melt();
  hint.classList.remove('on');
  veil.classList.remove('on');
  name();
  held = false;
  camera.up.set(0, 1, 0);
  city.release(true);
  void keepAwake(false);
  city.wake();
 }
 function start() {
  if (phase !== 'idle') return goOn();
  before = city.scene();
  still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  stop = 0;
  // The city stays on screen as a still picture while the route is rehearsed
  // behind it. The veil then covers only the jump to the first view.
  const mine = ++turn;
  thaw = city.freeze();
  waiting.hidden = false;
  take(false);
  held = true;
  void (async () => {
   if (!still) await rehearse(mine);
   if (mine !== turn) return;
   await behindVeil(() => {
    document.body.classList.add('flying');
    melt();
    time = still ? stops[0] : 0;
    season(legAt(time));
   });
   if (!document.body.classList.contains('flying')) return;
   hint.classList.add('on');
   setTimeout(() => hint.classList.remove('on'), 5000);
  })();
 }
 function melt() {
  thaw?.();
  thaw = undefined;
  waiting.hidden = true;
 }
 function pause() {
  if (phase === 'flying' && !held) stopHere();
 }
 function stopHere() {
  turn++;
  phase = 'paused';
  pausedAt = performance.now();
  bar.hidden = false;
  city.prepare(undefined);
  give();
 }
 function end() {
  if (phase === 'idle') return;
  const now = city.scene();
  // A season or an hour the visitor chose during a pause stays.
  const untouched = given && now.date === given.date && now.weather === given.weather && now.hour === given.hour;
  phase = 'idle';
  bar.hidden = true;
  city.prepare(undefined);
  lean = 0;
  turn++;
  if (untouched && before) city.turn(before, change);
  give();
 }
 function goOn() {
  if (phase !== 'paused') return;
  const eye = sample(time, 'eye');
  const here = city.scene();
  if (camera.position.distanceTo(new THREE.Vector3().fromArray(eye)) < 1 && here.date === given?.date && !still) {
   take();
  } else
   void behindVeil(() => {
    season(legAt(time));
    take();
   });
 }
 resume.onclick = goOn;
 quit.onclick = end;
 // A touch, the wheel or a key takes the camera at once.
 document.addEventListener(
  'pointerdown',
  e => {
   if (phase === 'flying' && e.target instanceof HTMLCanvasElement) pause();
  },
  {capture: true}
 );
 document.addEventListener('wheel', pause, {capture: true, passive: true});
 window.addEventListener(
  'keydown',
  e => {
   if (phase !== 'flying' || ['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) return;
   if (e.key === 'Escape') end();
   else pause();
  },
  {capture: true}
 );
 document.addEventListener('visibilitychange', () => {
  if (!document.hidden && phase === 'flying') void keepAwake(true);
 });

 return {
  start,
  // Another view was asked for. The flight waits, or does not leave at all.
  yield() {
   if (phase === 'flying') stopHere();
   else {
    turn++;
    veil.classList.remove('on');
   }
  },
  get flying() {
   return phase === 'flying';
  },
  // The tap that stops the flight must not also open a story.
  get touched() {
   return performance.now() - pausedAt < 700;
  },
  // Places the camera for this frame. `dt` is in seconds.
  update(dt: number) {
   frames++;
   if (phase !== 'flying') return;
   if (!held && !still) {
    pace = Math.min(1, pace + dt / 0.9);
    time = Math.min(bird.seconds, time + dt * pace);
    changing -= dt;
    if (legs[leg + 1] && time >= legs[leg + 1].start) season(leg + 1, true);
    if (Math.floor(time) !== second) lookAhead();
    if (leg === 3 && changing <= 0) {
     const hour = sample(time, 'air')[2];
     if (hour - shownHour > 0.1) {
      shownHour = hour;
      show({...legs[3], hour});
     }
    }
    if (time >= bird.seconds) return end();
   } else if (!held && !veil.classList.contains('on')) {
    stop += dt;
    if (stop > 5) {
     stop = 0;
     const next = stops.find(s => s > time + 0.01);
     if (next === undefined) return end();
     void behindVeil(() => {
      time = next;
      if (legAt(time) !== leg) season(legAt(time));
     });
    }
   }
   const eye = sample(time, 'eye'),
    [tilt, fov] = sample(time, 'air');
   camera.position.fromArray(eye);
   target.fromArray(sample(time, 'target')).sub(camera.position);
   // A nearby pivot in the street and a distant one from above: the sun's
   // shadows cover what the bird sees, and a pause turns around it.
   target.setLength(THREE.MathUtils.clamp(eye[1] * 2.4, 30, 300)).add(camera.position);
   camera.fov = lensFor(fov, camera.aspect);
   camera.updateProjectionMatrix();
   camera.up.set(0, 1, 0);
   camera.lookAt(target);
   lean = still ? 0 : THREE.MathUtils.degToRad(tilt);
   camera.rotateZ(-lean);
   const named = bird.marks.filter(m => m.caption),
    mark = named.filter(m => m.time <= time).at(-1),
    next = named.find(m => m.time > time);
   // A name leaves before the next one comes.
   const shown =
    mark && time - mark.time < 4.5 && !(next && next.time - time < 0.6) && !veil.classList.contains('on') && !thaw;
   if (shown !== place.classList.contains('on') || (shown && !place.textContent))
    name(shown ? mark.caption : undefined);
  },
  // After a pause the horizon comes level over a moment instead of jumping.
  level(dt: number) {
   if (phase === 'flying' || !lean) return;
   lean *= Math.exp(-dt * 9);
   if (Math.abs(lean) < 0.001) lean = 0;
   camera.rotateZ(-lean);
   city.wake();
  }
 };
}
