import {t} from './locale';

export const touch = matchMedia('(pointer: coarse)').matches;
export const busCredit = t('Bus timetable processed by Neuchâtel 3D');
export const timetableSource = 'https://opentransportdata.swiss';
export const feedbackIcon =
 '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 4.5h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H12l-5 4v-4H4.5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z"/><path d="M7.5 9.5h9m-9 3.5h5.5"/></svg>';
// The controls around the city. Everything else finds them by id.
// The hidden #landmark list holds the named views and the current one; Places shows them.
export function buildPage() {
 document.querySelector('#app')!.innerHTML =
  `<header class="panel"><p>${t('Switzerland · 46.99° N / 6.93° E')}</p><h1>Neuchâtel</h1></header>
<div class="top-actions">
 <button id="season-toggle" aria-label="${t('Season')}" title="${t('Season')}">☀️</button>
 <label id="live-toggle" title="${t('Live activity')}"><input type="checkbox" role="switch" id="live-activity" aria-label="${t('Live activity')}" autocomplete="off" disabled>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5.5v13m6-13v13"/><path d="m8.5 5 10 7-10 7Z"/></svg>
 </label>
 <button id="more" aria-label="${t('More')}" title="${t('More')}" aria-controls="more-menu" aria-expanded="false">
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.01m6.99 0h.01m6.99 0h.01"/><path d="m6 6 12 12M18 6 6 18"/></svg>
 </button>
 <div id="more-menu" hidden><button id="capture"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-4.5-4.5L12 15l4.5-4.5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg><span>${t('Save photo')}</span></button><hr>
  <button id="open-sources" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2v14"/></svg><span>${t('Historical sources')}</span></button>
  <button id="open-buildings" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21V9l6-5 6 5v12H3Zm12-9h6v9h-6M7 21v-5h4v5"/></svg><span>${t('Building progress')}</span></button><hr>
  <button id="feedback" aria-haspopup="dialog">${feedbackIcon}<span>${t('Send feedback')}</span></button>
  <button id="settings" aria-controls="settings-panel" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 2-.5 2.4-2 .85-2.1-1.3-2.45 2.6L4.2 8.6l-.8 1.85-1.9.4v3.3l2.2.5.85 1.9-1.1 1.85 2.5 2.3 2-1.15 1.85.7.45 2h3.5l.45-2 1.85-.7 2 1.15 2.5-2.3-1.1-1.85.85-1.9 2.2-.5v-3.3l-1.9-.4-.8-1.85 1.25-2.05-2.45-2.6-2.1 1.3-2-.85L14 2Z"/><circle cx="12" cy="12.2" r="3.6"/></svg><span>${t('Settings')}</span></button><hr>
  <button id="open-news" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2Z"/><path d="M19 3v4m-2-2h4"/></svg><span>${t('What’s new')}</span></button>
  <button id="open-about" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-9.5v.01"/></svg><span>${t('About')}</span></button>
 </div>
</div>
<div id="restore-hint" role="status" hidden></div>
<select id="landmark" hidden><option value=""></option><option value="collegiale">Collégiale</option><option value="chateau">Château</option><option value="station">${t('Railway station')}</option></select>
<aside class="settings panel hidden" id="settings-panel"><div role="tablist" aria-label="${t('Settings')}">${['Scene', 'Graphics', 'Performance'].map((name, i) => `<button type="button" role="tab" id="tab-${name.toLowerCase()}" aria-controls="${i < 2 ? 'pane-' : ''}${name.toLowerCase()}" aria-selected="${!i}">${t(name)}</button>`).join('')}</div>
<section id="pane-scene" role="tabpanel" aria-labelledby="tab-scene"><label>${t('Season')}<select id="season"><option value="spring">${t('Spring')}</option><option value="summer" selected>${t('Summer')}</option><option value="autumn">${t('Autumn')}</option><option value="winter">${t('Winter')}</option></select></label>
<label>${t('Date')}<input id="date" type="date" value="2026-06-21" aria-label="${t('Swiss date')}"></label>
<label>${t('Navigation')}<select id="navigation"><option value="orbit">${t('Map')}</option><option value="fly">${t('Free flight')}</option></select></label>
<label>${t('Atmosphere')}<select id="weather"><option value="clear">${t('Clear')}</option><option value="haze">${t('Lake haze')}</option><option value="overcast">${t('Overcast')}</option></select></label>
<label><span>${t('Fullscreen')}</span><input type="checkbox" id="fullscreen"></label><p></p></section>
<section id="pane-graphics" role="tabpanel" aria-labelledby="tab-graphics" hidden><label>${t('Quality')}<select id="quality"><option value="high">Ultra</option><option value="balanced" selected>${t('Balanced')}</option><option value="low">${t('Battery Saver')}</option></select></label>
<span class="tag">${t('Layers')}</span>${['Terrain', 'Buildings', 'Roads', 'Water', 'Vegetation', 'Activity'].map(n => `<label><span>${t(n)}</span><input type="checkbox" data-layer="${n.toLowerCase()}" checked></label>`).join('')}
<span class="tag">${t('Effects')}</span>${[
   ['Sun shadows', 'layer="shadows'],
   ['Contact shadows', 'effect="occlusion'],
   ['Bloom', 'effect="bloom'],
   ['Distance haze', 'effect="haze']
  ]
   .map(([n, data]) => `<label><span>${t(n)}</span><input type="checkbox" data-${data}" checked></label>`)
   .join('')}</section>
<section id="performance" role="tabpanel" aria-labelledby="tab-performance" hidden></section></aside><section class="controls"><div class="row"><div class="view-actions"><button id="fly-city" aria-label="${t('Fly over the city')}" title="${t('Fly over the city')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 9c4-3 8-2 10 4 2-6 6-7 10-4-4 0-6 2-7 5-1 2-2 3-3 3s-2-1-3-3c-1-3-3-5-7-5Z" fill="currentColor"/></svg></button><div class="time"><label for="time">${t('Sun')}</label>
<input type="range" id="time" min="6" max="20.5" step=".05" value="17"><output id="clock">17:00</output></div></div></div><div class="divider"></div><div class="row"><span class="hint">${t('Drag to move · Scroll to zoom · Option-drag to rotate or tilt · H to hide')}</span></div></section><div class="status" id="status">${t('Loading geographic data')}</div>`;
 document
  .querySelector('#app')!
  .insertAdjacentHTML(
   'beforeend',
   `<div class="credits">© swisstopo · FOEN/BAFU · <span class="register-credit"><a href="https://www.housing-stat.ch/fr/data/supply/public.html" target="_blank" rel="noopener">${t('FSO · Buildings register')}</a> · </span><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">${t('© OpenStreetMap contributors')}</a> · ${t('Sky: Poly Haven')}</div>`
  );
 document
  .querySelector('.credits')!
  .insertAdjacentHTML(
   'beforeend',
   `<span class="bus-credit">${busCredit} <a href="${timetableSource}" target="_blank" rel="noopener">opentransportdata.swiss</a></span><span class="project-links"><a href="/credits.html" aria-haspopup="dialog">${t('Data credits')}</a> · <a href="/whats-new.html" aria-haspopup="dialog">${t('What’s new')}</a> · <a href="https://github.com/jean-bovet/neuchatel-3d" target="_blank" rel="noopener">${t('Source code')}</a></span>`
  );
 pageDialog('credits', '/credits.html', t('Data & credits'), t('Close credits'), t('City data, sources and licenses'));
 pageDialog('news', '/whats-new.html', t('What’s new'), t('Close'), t('Improvements to the city by date'));
 showNavigationHelp(false);
 document.querySelector<HTMLSelectElement>('#landmark')!.add(new Option('Tour des Prisons', 'prisons'), 3);
}
// Each project page opens over the city and loads on first use.
function pageDialog(id: string, href: string, title: string, close: string, frameTitle: string) {
 const link = document.querySelector<HTMLAnchorElement>('.credits a[href="' + href + '"]')!;
 const dialog = document.createElement('dialog');
 dialog.id = id + '-dialog';
 dialog.className = 'page-dialog';
 dialog.setAttribute('aria-labelledby', id + '-title');
 dialog.innerHTML = `<form method="dialog">
 <h2 id="${id}-title">${title}</h2>
 <button autofocus aria-label="${close}" title="${close}">×</button>
</form><iframe title="${frameTitle}"></iframe>`;
 document.body.append(dialog);
 link.onclick = e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const frame = dialog.querySelector('iframe')!;
  if (!frame.hasAttribute('src')) frame.src = link.href;
  dialog.showModal();
 };
 dialog.addEventListener('keydown', e => e.stopPropagation());
 dialog.onclick = e => {
  if (e.target === dialog) dialog.close();
 };
}
export function showNavigationHelp(flying: boolean) {
 document.querySelector('#pane-scene p')!.textContent = flying
  ? touch
   ? t(
      'Drag to look around. Spread two fingers to fly forward or pinch to go back. Drag with two fingers to move sideways or change altitude.'
     )
   : t('Drag to look around. Use W/A/S/D to move, Q to descend and E to rise. Hold Shift to travel faster.')
  : touch
    ? t(
       'Drag to move. Pinch to zoom, twist to rotate or slide two fingers up or down to tilt. Double-tap and drag to zoom with one hand.'
      )
    : t(
       'Drag to move. Scroll or pinch to zoom. Option-drag (Alt), right-drag or drag the compass to rotate or tilt. Use the arrow keys to move. Hold Shift with the arrows to rotate and tilt, or Option to rotate.'
      );
}
