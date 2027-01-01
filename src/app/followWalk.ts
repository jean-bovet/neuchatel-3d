// "Follow me as I walk": the street view moves with a visitor who walks
// through the real city. Loaded once a position fix has opened a street view,
// and it reads nothing until the visitor chooses to be followed. Nothing here
// stores, logs or sends a position: each reading goes to the tracker and on
// to the street camera.
import {language} from './locale';
import {toLocal} from './location';
import type {Spot} from './streetView';
import type {Walker} from './walking';
import {lead, tracker, type Ground, type Roads} from './walkTracker';

const labels = {
 once: ['Position read once.', 'Position lue une fois.', 'Standort einmal abgefragt.', 'Posizione letta una volta.'],
 ended: [
  'Position no longer read.',
  'La position n’est plus lue.',
  'Standort wird nicht mehr abgefragt.',
  'La posizione non viene più letta.'
 ],
 follow: ['Follow me as I walk', 'Me suivre à pied', 'Mir zu Fuss folgen', 'Seguimi a piedi'],
 following: [
  'Following · position read continuously',
  'Suivi en cours · position lue en continu',
  'Folgt Ihnen · Standort laufend abgefragt',
  'Ti segue · posizione letta di continuo'
 ],
 weak: [
  'Signal too weak. The view waits.',
  'Signal trop faible. La vue attend.',
  'Signal zu schwach. Die Ansicht wartet.',
  'Segnale troppo debole. La vista attende.'
 ],
 away: [
  'No street view here. The view waits.',
  'Pas de vue au sol ici. La vue attend.',
  'Hier gibt es keine Strassenansicht. Die Ansicht wartet.',
  'Vista stradale non disponibile qui. La vista attende.'
 ],
 stop: ['Stop', 'Arrêter', 'Stopp', 'Ferma']
};
const text = (key: keyof typeof labels) => labels[key][['en', 'fr', 'de', 'it'].indexOf(language)] ?? labels[key][0];

type Reading = {coords: {latitude: number; longitude: number; accuracy: number}};
type Watcher = {
 watchPosition(
  found: (position: Reading) => void,
  failed: (error: {code: number}) => void,
  options: {enableHighAccuracy: boolean; timeout: number; maximumAge: number}
 ): number;
 clearWatch(id: number): void;
};
export type Site = {walker: Walker; roads: Roads; ground: Ground; wake(): void};
// One reading moved the view once. Following reads the position until it is
// stopped, and only after this second, explicit choice. The returned function
// ends it, with the street view.
export function offer(
 status: HTMLElement,
 // The location control's own messages; none clears the line.
 show: (state?: 'outside' | 'denied' | 'unavailable') => void,
 site: () => Site | undefined,
 // Fly the street view to a place too far, or too walled in, to walk to.
 jump: (point: Spot, accuracy: number) => boolean,
 source: Watcher | undefined = navigator.geolocation
) {
 let unfollow: (() => void) | undefined;
 // The one status line, with its one button.
 function say(message: string, label: string, act: () => void) {
  show();
  const line = document.createElement('span'),
   choice = document.createElement('button');
  line.textContent = message;
  choice.type = 'button';
  choice.textContent = label;
  choice.onclick = act;
  status.replaceChildren(line, choice);
  status.classList.remove('hidden');
 }
 function end(state: 'ended' | 'outside' | 'denied' | 'unavailable') {
  unfollow?.();
  unfollow = undefined;
  if (state === 'ended') propose(state);
  else show(state);
 }
 function propose(state: 'once' | 'ended') {
  say(text(state), text('follow'), () => {
   if (!source) return end('unavailable');
   unfollow = following(source, site, {
    say: key => say(text(key), text('stop'), () => end('ended')),
    jump,
    end
   });
  });
 }
 propose('once');
 return () => unfollow?.();
}

// Readings arrive only while the page is visible and until the returned
// function is called.
function following(
 source: Watcher,
 site: () => Site | undefined,
 ui: {
  say(key: 'following' | 'weak' | 'away'): void;
  jump(point: Spot, accuracy: number): boolean;
  end(state: 'outside' | 'denied' | 'ended'): void;
 }
) {
 let watch: number | undefined,
  silence = 0,
  shown = '';
 let track: ReturnType<typeof tracker> | undefined;
 // The walk camera is led along the route frame by frame, at the walker's pace.
 let route: Spot[] = [],
  pace = 0,
  frame = 0,
  then = 0,
  progress = {x: 0, z: 0, time: 0};
 function drive(now: number) {
  frame = 0;
  const place = site();
  if (!place) return;
  const {point} = place.walker;
  if (Math.hypot(point.x - progress.x, point.z - progress.z) > 0.05) progress = {...point, time: now};
  // Held by a wall for two seconds: rest, and let the next readings decide.
  if (now - progress.time > 2000 || !lead(place.walker, route, pace, Math.min(0.05, (now - then) / 1000))) {
   route = [];
   return;
  }
  then = now;
  place.wake();
  frame = requestAnimationFrame(drive);
 }
 function show(key: 'following' | 'weak' | 'away') {
  if (shown !== key) ui.say((shown = key));
 }
 function quiet() {
  clearTimeout(silence);
  silence = window.setTimeout(() => show('weak'), 12000);
 }
 function pause() {
  clearTimeout(silence);
  cancelAnimationFrame(frame);
  if (watch !== undefined) source.clearWatch(watch);
  watch = track = undefined;
  frame = 0;
  route = [];
 }
 function resume() {
  if (watch !== undefined || document.hidden) return;
  quiet();
  watch = source.watchPosition(
   ({coords}) => {
    const place = site();
    if (watch === undefined || !place) return;
    quiet();
    const {x, z} = toLocal(coords.latitude, coords.longitude);
    track ??= tracker(place.roads, place.ground);
    const step = track(x, z, coords.accuracy, performance.now() / 1000, place.walker.point);
    if (step.state === 'outside') return ui.end('outside');
    if (step.state === 'weak' || step.state === 'away') return show(step.state);
    show('following');
    if (step.state === 'jump') {
     route = [];
     if (!ui.jump(step.point, coords.accuracy)) ui.end('ended');
    } else if (step.state === 'walk') {
     route = step.path;
     pace = step.pace;
     then = performance.now();
     progress = {...place.walker.point, time: then};
     frame ||= requestAnimationFrame(drive);
    }
   },
   error => (error.code === 1 ? ui.end('denied') : show('weak')),
   {enableHighAccuracy: true, timeout: 15000, maximumAge: 1000}
  );
 }
 const visibility = () => (document.hidden ? pause() : resume());
 document.addEventListener('visibilitychange', visibility);
 show('following');
 resume();
 return () => {
  document.removeEventListener('visibilitychange', visibility);
  pause();
 };
}
