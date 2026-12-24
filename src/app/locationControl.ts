import {language} from './locale';
import {locator} from './location';
import './location.css';

const labels = {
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
  'Your location is outside the model. The view stays as it is.',
  'Votre position est hors de la maquette. La vue reste inchangée.',
  'Ihr Standort liegt ausserhalb des Modells. Die Ansicht bleibt unverändert.',
  'La tua posizione è fuori dal modello. La vista resta invariata.'
 ]
};
const text = (key: keyof typeof labels) => labels[key][['en', 'fr', 'de', 'it'].indexOf(language)] ?? labels[key][0];

// The button sits beside Places, within thumb reach on a phone. The browser
// is asked for a position only inside its click handler.
export function locationControl(go: (x: number, z: number) => void) {
 const button = document.createElement('button');
 button.id = 'locate';
 button.type = 'button';
 button.title = text('go');
 button.setAttribute('aria-label', button.title);
 button.innerHTML =
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/></svg>';
 document.querySelector('#browse-places')!.after(button);
 const status = document.createElement('div');
 status.id = 'location-status';
 status.setAttribute('role', 'status');
 status.className = 'hidden';
 // First, so the hint row stays the last child that the phone layout hides.
 document.querySelector('.controls')!.prepend(status);
 let timer = 0;
 const {locate, cancel} = locator(
  navigator.geolocation,
  state => {
   clearTimeout(timer);
   button.setAttribute('aria-busy', String(state === 'locating'));
   status.classList.toggle('hidden', !state);
   status.textContent = state ? text(state) : '';
   if (state && state !== 'locating')
    timer = window.setTimeout(() => status.classList.add('hidden'), state === 'found' ? 3000 : 7000);
  },
  go
 );
 button.onclick = locate;
 return cancel;
}
