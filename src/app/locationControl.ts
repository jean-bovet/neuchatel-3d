import {language} from './locale';
import {locator, port, chateau, type LocationState} from './location';
import {phone} from './phone';
import {direction, pury, type Spot, type Aim} from './streetView';
import type {Site} from './followWalk';
import './location.css';

const labels = {
 manual: [
  'Click the ground to walk · Drag to look · Scroll out to leave',
  'Cliquez au sol pour marcher · Glissez pour regarder · Dézoomez pour sortir',
  'Zum Gehen auf den Boden klicken · Zum Umsehen ziehen · Zum Verlassen herauszoomen',
  'Fai clic a terra per camminare · Trascina per guardarti intorno · Riduci lo zoom per uscire'
 ],
 motion: [
  'Tap the ground to walk · Drag to look · Pinch to leave',
  'Touchez le sol pour marcher · Glissez pour regarder · Pincez pour sortir',
  'Zum Gehen auf den Boden tippen · Zum Umsehen ziehen · Zum Verlassen zusammenziehen',
  'Tocca terra per camminare · Trascina per guardarti intorno · Pizzica per uscire'
 ],
 empty: [
  'Centre the map on a street',
  'Centrez la carte sur une rue',
  'Karte auf eine Strasse zentrieren',
  'Centra la mappa su una strada'
 ],
 exit: ['Return to map', 'Retour à la carte', 'Zurück zur Karte', 'Torna alla mappa'],
 raised: [
  'No street view here. Choose a place to look around.',
  'Pas de vue au sol ici. Choisissez un lieu à explorer.',
  'Hier gibt es keine Strassenansicht. Wählen Sie einen Ort zum Umsehen.',
  'Vista stradale non disponibile qui. Scegli un luogo da esplorare.'
 ],
 port: ['Port', 'Port', 'Hafen', 'Porto'],
 go: ['Go to my location', 'Aller à ma position', 'Zu meinem Standort', 'Vai alla mia posizione'],
 locating: ['Finding your location', 'Recherche de votre position', 'Standort wird gesucht', 'Ricerca della posizione'],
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
 go: (x: number, z: number, accuracy: number | undefined, aim?: Aim, initial?: Aim, exact?: boolean) => boolean,
 turn: (aim: Aim) => void,
 leave: () => void,
 site: () => Site | undefined
) {
 const button = document.createElement('button');
 button.id = 'locate';
 button.type = 'button';
 button.title = text('go');
 button.setAttribute('aria-label', button.title);
 button.innerHTML =
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/></svg>';
 document.querySelector('#fly-city')!.after(button);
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
   button.focus({preventScroll: true});
  };
  places.append(choice);
 }
 let timer = 0;
 let sensor: AbortController | undefined, latest: Aim | undefined;
 let busy = false,
  active = false;
 // Set once the visitor may ask to be followed as they walk (followWalk.ts).
 let unfollow: (() => void) | undefined,
  entry = 0;
 function show(state?: Exclude<LocationState, 'found'> | 'raised' | 'manual' | 'motion' | 'empty') {
  clearTimeout(timer);
  busy = state === 'locating';
  button.setAttribute('aria-busy', String(busy));
  button.title = text(active ? 'exit' : 'go');
  button.setAttribute('aria-label', button.title);
  button.setAttribute('aria-pressed', String(active));
  status.classList.toggle('hidden', !state);
  // A failure stays, with places to go instead. A hint fades.
  if (state && !busy && state !== 'manual' && state !== 'motion') {
   const message = document.createElement('span');
   message.textContent = text(state);
   status.replaceChildren(message, places);
   return;
  }
  status.textContent = state ? text(state) : '';
  if (state && !busy) timer = window.setTimeout(() => status.classList.add('hidden'), 6500);
 }
 function stop() {
  sensor?.abort();
  sensor = latest = undefined;
 }
 function listen(initial?: Aim, prompt = true) {
  const api = window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {
   requestPermission?: () => Promise<string>;
  };
  if (!phone || !api) return;
  const {signal} = (sensor = new AbortController());
  let offset: number | undefined;
  const north = {};
  function receive(e: Event) {
   const aim = direction(e as DeviceOrientationEvent, north);
   if (!aim) return;
   if (initial) {
    offset ??= initial.heading - aim.heading;
    aim.heading += offset;
   }
   latest = aim;
   if (active) turn(aim);
  }
  function start() {
   if (signal.aborted) return;
   window.addEventListener('deviceorientationabsolute', receive, {signal});
   window.addEventListener('deviceorientation', receive, {signal});
  }
  // Shared links and zoom can start without a permission gesture.
  if (!api.requestPermission) start();
  else if (prompt && navigator.userActivation.isActive)
   void api
    .requestPermission()
    .then(result => {
     if (result === 'granted') start();
    })
    .catch(() => {});
 }
 const {locate, cancel} = locator(
  navigator.geolocation,
  state => {
   if (state === 'found') return;
   if (state === 'locating') listen();
   else stop();
   show(state);
  },
  (x, z, accuracy = NaN) => {
   active = go(x, z, accuracy, latest);
   if (!active) stop();
   show(active ? (phone ? 'motion' : 'manual') : 'raised');
   const id = ++entry;
   if (active)
    void import('./followWalk').then(
     ({offer}) => {
      if (id === entry)
       unfollow = offer(
        status,
        show,
        site,
        (p, accuracy) => (active = go(p.x, p.z, accuracy, latest, undefined, true))
       );
     },
     () => {}
    );
  }
 );
 function reset() {
  cancel();
  entry++;
  unfollow?.();
  unfollow = undefined;
  stop();
  if (active) leave();
  active = false;
  show();
 }
 function begin(spot: Spot & {bearing?: number}, {quiet = false, exact = false, prompt = true} = {}) {
  const initial = {heading: ((spot.bearing ?? 0) * Math.PI) / 180, pitch: 0};
  reset();
  active = go(spot.x, spot.z, undefined, undefined, initial, exact);
  if (active) listen(initial, prompt);
  show(active ? (phone ? 'motion' : 'manual') : quiet ? undefined : 'empty');
  return active;
 }
 button.onclick = () => {
  if (busy || active) reset();
  else locate();
 };
 show();
 window.addEventListener('pagehide', reset);
 return Object.assign(reset, {begin});
}
