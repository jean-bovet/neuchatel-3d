import {language} from './locale';
import {locator, port, chateau, type LocationState} from './location';
import {phone} from './phone';
import {direction, preciseEnough, pury, type Spot, type Aim} from './streetView';
import './location.css';

const labels = {
 look: ['Look around', 'Regarder autour de moi', 'Umsehen', 'Guardati intorno'],
 upright: [
  'Hold your phone upright',
  'Tenez le téléphone debout',
  'Handy aufrecht halten',
  'Tieni il telefono verticale'
 ],
 manual: [
  'Drag to look around',
  'Glissez pour regarder autour de vous',
  'Zum Umsehen ziehen',
  'Trascina per guardarti intorno'
 ],
 motion: [
  'Turn your phone to look around',
  'Tournez le téléphone pour regarder autour de vous',
  'Zum Umsehen Handy drehen',
  'Gira il telefono per guardarti intorno'
 ],
 empty: [
  'Centre the map on a street',
  'Centrez la carte sur une rue',
  'Karte auf eine Strasse zentrieren',
  'Centra la mappa su una strada'
 ],
 exit: ['Return to map', 'Retour à la carte', 'Zurück zur Karte', 'Torna alla mappa'],
 street: [
  'Turn your phone to look around · Tap ⊙ to exit',
  'Tournez le téléphone pour regarder autour de vous · Touchez ⊙ pour quitter',
  'Zum Umsehen Handy drehen · Zum Beenden auf ⊙ tippen',
  'Gira il telefono per guardarti intorno · Tocca ⊙ per uscire'
 ],
 raised: [
  'No street view here. Choose a place to look around.',
  'Pas de vue au sol ici. Choisissez un lieu à explorer.',
  'Hier gibt es keine Strassenansicht. Wählen Sie einen Ort zum Umsehen.',
  'Vista stradale non disponibile qui. Scegli un luogo da esplorare.'
 ],
 port: ['Port', 'Port', 'Hafen', 'Porto'],
 go: ['Go to my location', 'Aller à ma position', 'Zu meinem Standort', 'Vai alla mia posizione'],
 locating: ['Finding your location', 'Recherche de votre position', 'Standort wird gesucht', 'Ricerca della posizione'],
 found: [
  'Centred on your location',
  'Vue centrée sur votre position',
  'Ansicht auf Ihren Standort zentriert',
  'Vista centrata sulla tua posizione'
 ],
 denied: [
  'Location access refused. Allow it in your browser, then try again.',
  'Accès à la position refusé. Autorisez-le dans le navigateur, puis réessayez.',
  'Standortzugriff verweigert. Im Browser erlauben und erneut versuchen.',
  'Accesso alla posizione negato. Consentilo nel browser e riprova.'
 ],
 unavailable: [
  'Location unavailable. Try again later.',
  'Position indisponible. Réessayez plus tard.',
  'Standort nicht verfügbar. Später erneut versuchen.',
  'Posizione non disponibile. Riprova più tardi.'
 ],
 timeout: [
  'Finding your location took too long. Try again.',
  'La recherche de votre position a pris trop de temps. Réessayez.',
  'Die Standortsuche hat zu lange gedauert. Erneut versuchen.',
  'La ricerca della posizione ha richiesto troppo tempo. Riprova.'
 ],
 unsupported: [
  'Location is not available in this browser.',
  'La position n’est pas disponible dans ce navigateur.',
  'Der Standort ist in diesem Browser nicht verfügbar.',
  'La posizione non è disponibile in questo browser.'
 ],
 outside: [
  'Your location is outside the model. Choose a place to look around.',
  'Vous êtes hors de la maquette. Choisissez un lieu à explorer.',
  'Sie sind ausserhalb des Modells. Wählen Sie einen Ort zum Umsehen.',
  'Sei fuori dal modello. Scegli un luogo da esplorare.'
 ]
};
const text = (key: keyof typeof labels) => labels[key][['en', 'fr', 'de', 'it'].indexOf(language)] ?? labels[key][0];

// The button sits beside Places, within thumb reach on a phone. The browser
// is asked for a position only inside its click handler.
export function locationControl(
 go: (x: number, z: number, accuracy: number | undefined, aim?: Aim, initial?: Aim) => boolean,
 turn: (aim: Aim) => void,
 leave: () => void,
 centre: () => Spot
) {
 const button = document.createElement('button');
 button.id = 'locate';
 button.type = 'button';
 button.title = text('go');
 button.setAttribute('aria-label', button.title);
 button.innerHTML =
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/></svg>';
 document.querySelector('#browse-places')!.after(button);
 const look = document.createElement('button');
 look.id = 'look-around';
 look.innerHTML =
  '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"><circle cx="6" cy="16" r="4.5"/><circle cx="18" cy="16" r="4.5"/><path d="M1.7 14.5 5 5q2-3 5 0l.5 11h3L14 5q3-3 5 0l3.3 9.5M10 8h4"/></svg>';
 button.after(look);
 let selected: Spot | undefined, offered: Spot | undefined;
 const status = document.createElement('div');
 status.id = 'location-status';
 status.setAttribute('role', 'status');
 status.className = 'hidden';
 // First, so the hint row stays the last child that the phone layout hides.
 document.querySelector('.controls')!.prepend(status);
 const places = document.createElement('div');
 places.className = 'view-actions';
 for (const [name, spot] of [
  ['Place Pury', pury],
  [text('port'), port],
  ['Château', chateau]
 ] as const) {
  const choice = document.createElement('button');
  choice.type = 'button';
  choice.textContent = name;
  choice.onclick = () => {
   begin(spot);
   look.focus({preventScroll: true});
  };
  places.append(choice);
 }
 let timer = 0,
  deadline = 0;
 let sensor: AbortController | undefined, latest: Aim | undefined;
 let pending: (() => void) | undefined;
 let busy = false,
  active = false,
  close = false;
 function show(state?: LocationState | 'street' | 'raised' | 'upright' | 'manual' | 'motion' | 'empty') {
  clearTimeout(timer);
  busy = state === 'locating' || state === 'upright';
  button.setAttribute('aria-busy', String(busy && !selected));
  button.title = text(active && !selected ? 'exit' : 'go');
  button.setAttribute('aria-label', button.title);
  button.setAttribute('aria-pressed', String(active && !selected));
  look.title = text(active && selected ? 'exit' : 'look');
  look.setAttribute('aria-label', look.title);
  look.setAttribute('aria-busy', String(busy && !!selected));
  look.setAttribute('aria-pressed', String(active && !!selected));
  look.classList.toggle('suggested', !!offered && !state);
  look.hidden = !(close || offered || selected);
  status.classList.toggle('hidden', !state);
  if (state === 'outside' || state === 'raised') {
   const message = document.createElement('span');
   message.textContent = text(state);
   status.replaceChildren(message, places);
   return;
  }
  status.textContent = state ? text(state) : '';
  if (state && !busy && !active)
   timer = window.setTimeout(() => status.classList.add('hidden'), state === 'found' ? 3000 : 7000);
 }
 function stop() {
  sensor?.abort();
  sensor = latest = pending = undefined;
  clearTimeout(deadline);
 }
 function listen(ready?: () => void, initial?: Aim) {
  const api = window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {
   requestPermission?: () => Promise<string>;
  };
  if (!api) return ready?.();
  const {signal} = (sensor = new AbortController());
  let offset: number | undefined;
  function receive(e: Event) {
   const aim = direction(e as DeviceOrientationEvent);
   if (!aim) return;
   // Start facing the landmark, then follow turns relative to that bearing.
   if (initial) {
    offset ??= initial.heading - aim.heading;
    aim.heading += offset;
   }
   latest = aim;
   if (active) turn(aim);
   else pending?.();
  }
  function refused() {
   if (signal.aborted) return;
   sensor?.abort();
   pending?.();
   ready?.();
  }
  function start() {
   if (signal.aborted) return;
   window.addEventListener('deviceorientationabsolute', receive, {signal});
   window.addEventListener('deviceorientation', receive, {signal});
   ready?.();
  }
  try {
   if (api.requestPermission)
    api.requestPermission().then(result => (result === 'granted' ? start() : refused()), refused);
   else start();
  } catch {
   refused();
  }
 }
 const {locate, cancel} = locator(
  navigator.geolocation,
  state => {
   if (state === 'found') return;
   if (state === 'locating') {
    if (phone) listen();
   } else stop();
   show(state);
  },
  (x, z, accuracy = NaN) => {
   function finish() {
    clearTimeout(deadline);
    pending = undefined;
    active = go(x, z, accuracy, latest);
    if (!active) stop();
    show(active ? 'street' : phone ? 'raised' : 'found');
   }
   if (!sensor || sensor.signal.aborted || latest || !preciseEnough(accuracy)) finish();
   else {
    pending = finish;
    deadline = window.setTimeout(finish, 3000);
   }
  }
 );
 function reset() {
  cancel();
  stop();
  if (active) leave();
  active = false;
  selected = offered = undefined;
  show();
 }
 function begin(spot: Spot & {bearing?: number}) {
  if (selected) return reset();
  const initial = spot.bearing === undefined ? undefined : {heading: (spot.bearing * Math.PI) / 180, pitch: 0};
  reset();
  selected = spot;
  show('upright');
  function finish() {
   clearTimeout(deadline);
   pending = undefined;
   active = go(spot.x, spot.z, undefined, latest, initial);
   if (!active || !latest) stop();
   if (!active) selected = undefined;
   show(!active ? 'empty' : latest ? 'motion' : 'manual');
  }
  if (!phone) return finish();
  listen(() => {
   if (sensor?.signal.aborted || !sensor) return finish();
   pending = finish;
   deadline = window.setTimeout(finish, 5000);
  }, initial);
 }
 look.onclick = () => begin(offered ?? centre());
 button.onclick = () => {
  if (selected) reset();
  if (busy || active) reset();
  else locate();
 };
 show();
 window.addEventListener('pagehide', reset);
 return Object.assign(reset, {
  offer(spot: Spot) {
   offered = spot;
   show();
  },
  offered: () => offered,
  // Looking around needs a street in view: the button shows only close to the ground,
  // at a place that offers it, or while it is on.
  near(value: boolean) {
   if (close === value) return;
   close = value;
   look.hidden = !(close || offered || selected);
  }
 });
}
