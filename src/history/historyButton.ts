import {language, t} from '../app/locale';

const messages = {
 en: [
  'Neuchâtel through time',
  'This experimental feature is still in progress. Some buildings are missing, and many dates are estimates.',
  'Help us improve the reconstruction by contributing code or sharing historical maps, surveys, photographs or other sources.',
  'Contribute code',
  'Share a source',
  'Explore history'
 ],
 fr: [
  'Neuchâtel au fil du temps',
  'Cette fonction expérimentale est en cours de développement. Certains bâtiments manquent et de nombreuses dates sont estimées.',
  'Aidez-nous à améliorer la reconstitution en proposant du code ou en partageant des cartes anciennes, des relevés, des photos ou d’autres sources.',
  'Proposer du code',
  'Partager une source',
  'Explorer l’histoire'
 ],
 de: [
  'Neuenburg im Wandel',
  'Diese experimentelle Funktion ist noch in Arbeit. Einige Gebäude fehlen und viele Jahreszahlen sind Schätzungen.',
  'Helfen Sie uns, die Rekonstruktion zu verbessern. Wir freuen uns über Code, historische Karten, Vermessungspläne, Fotos und andere Quellen.',
  'Code beitragen',
  'Quelle teilen',
  'Geschichte erkunden'
 ],
 it: [
  'Neuchâtel nel tempo',
  'Questa funzione sperimentale è ancora in fase di sviluppo. Mancano alcuni edifici e molte date sono stime.',
  'Aiutaci a migliorare la ricostruzione contribuendo con codice o condividendo mappe storiche, rilievi, fotografie o altre fonti.',
  'Contribuisci con codice',
  'Condividi una fonte',
  'Esplora la storia'
 ]
};
const icon = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 4v5h5M3.5 9a9 9 0 1 1 .5 7M12 7v5l3.5 2"/></svg>';
const key = 'history-intro-seen';
const repo = 'https://github.com/jean-bovet/neuchatel-3d';

export function historyButton(panel: HTMLElement, opened: () => void, closed: () => void) {
 const [heading, description, invite, code, source, explore] =
  messages[language === 'fr' || language === 'de' || language === 'it' ? language : 'en'];
 const button = document.createElement('button');
 button.id = 'history-toggle';
 button.title = t('History');
 button.innerHTML = icon;
 button.setAttribute('aria-controls', panel.id);
 const expanded = () => button.getAttribute('aria-expanded') === 'true';
 const close = () => {
  button.setAttribute('aria-expanded', 'false');
  closed();
 };
 button.setAttribute('aria-expanded', 'false');
 document.querySelector('#time-panel')!.after(button, panel);
 const info = document.createElement('button');
 info.id = 'history-info';
 info.textContent = 'i';
 info.setAttribute('aria-label', heading);
 info.setAttribute('aria-haspopup', 'dialog');
 panel.querySelector('.era')!.append(info);
 let seen = false;
 try {
  seen = localStorage.getItem(key) === 'yes';
 } catch {
  /* Storage is optional. */
 }
 function introduce() {
  const dialog = document.createElement('dialog');
  dialog.id = 'history-intro';
  dialog.setAttribute('aria-labelledby', 'intro-heading');
  dialog.setAttribute('aria-describedby', 'intro-description intro-invite');
  dialog.innerHTML = `${icon}<h2 id="intro-heading">${heading}</h2>
  <p id="intro-description">${description}</p><p id="intro-invite">${invite}</p>
  <div><a target="_blank" rel="noopener noreferrer" href="${repo}/blob/main/CONTRIBUTING.md">${code} ↗</a>
  <a target="_blank" rel="noopener noreferrer" href="${repo}/issues/4">${source} ↗</a></div>
  <form method="dialog"><button autofocus>${explore}</button></form>`;
  dialog.onkeydown = e => e.stopPropagation();
  const first = !seen;
  dialog.onclose = () => {
   dialog.remove();
   if (first && expanded()) opened();
  };
  document.body.append(dialog);
  dialog.showModal();
  seen = true;
  try {
   localStorage.setItem(key, 'yes');
  } catch {
   /* Remember for this page only. */
  }
 }
 info.onclick = introduce;
 button.onclick = () => {
  if (expanded()) return close();
  document.querySelector('#sun-toggle')!.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-expanded', 'true');
  if (!seen) introduce();
  else opened();
 };
 document.addEventListener('pointerdown', e => {
  // Let the clock close history on click. Restoring the year on pointerdown
  // would move the clock out from under the pointer on narrow screens.
  if (
   expanded() &&
   !(e.target as Element).closest('#sun-toggle,#history-toggle,#timeline,#history-intro,#city-history')
  )
   close();
 });
 document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && expanded()) {
   close();
   button.focus();
  }
 });
 return button;
}
