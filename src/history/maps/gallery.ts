import {t} from '../../app/locale';
import {maps as blocks} from './blocks';
import {maps as streets} from './streets';
import {maps as shore} from './shore';
import './gallery.css';

type Language = 'en' | 'fr' | 'de' | 'it';
type Sheet = {
 title: string;
 year: string;
 href: string;
 credit: string;
 image: string;
 width: number;
 height: number;
 paths: string[];
 note: Record<Language, string>;
};
const copy = {
 en: ['Previous map', 'Next map', 'Traces', 'Original source', 'Map image unavailable', 'Fit map'],
 fr: ['Carte précédente', 'Carte suivante', 'Tracés', 'Source originale', 'Carte indisponible', 'Vue entière'],
 de: ['Vorige Karte', 'Nächste Karte', 'Konturen', 'Originalquelle', 'Karte nicht verfügbar', 'Ganze Karte'],
 it: ['Mappa precedente', 'Mappa successiva', 'Tracciati', 'Fonte originale', 'Mappa non disponibile', 'Mappa intera']
};
const sheets: Sheet[] = [...shore, ...streets, ...blocks].sort((a, b) => parseInt(a.year, 10) - parseInt(b.year, 10));

const sources = [
 ['https://imagesdupatrimoine.ch/notices/la-premiere-mention-ecrite-de-neuchatel/', '1011 · Novum castellum'],
 ['https://imagesdupatrimoine.ch/notices/premiere-vue-connue-de-neuchatel/', '1642 · Matthäus Merian'],
 [
  'https://collections.mahn.ch/fr/notice/h-1151-plan-de-la-ville-et-faubourg-de-neuchatel-pris-a-vol-d-oiseau-dans-la-hauteur-du-cote-de-serrieres-75969903-6ffd-4c0c-80bb-dcc599d40a77',
  '1769 · Jean-Jacques Berthoud'
 ],
 [
  'https://books.ub.uni-heidelberg.de/propylaeum/catalog/view/1281/2203/106912',
  '1776 · Colin / 1922 · Bujard, fig. 1'
 ],
 ['https://www.montmollin.ch/pub/genealogie/Reynier.pdf#page=32', 'David Colin · 1776 · Place des Halles (PDF)'],
 ['https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf#page=42', 'David Colin · 1776 · Promenade DuPeyrou (PDF)'],
 ['https://www.swisstopo.admin.ch/fr/carte-historique', 'swisstopo · Cartes historiques'],
 ['https://www.housing-stat.ch/fr/data/supply/public.html', 'OFS · RegBL'],
 [
  'https://imagesdupatrimoine.ch/notices/le-port-de-neuchatel-avant-la-correction-des-eaux-du-jura/',
  'Images du patrimoine · Le port'
 ],
 [
  'https://www.neuchatelville.ch/fileadmin/sites/ne_ville/fichiers/Sortir_et_decouvrir/Livre_millenaire_jelmini_-_Complet.pdf',
  'Jean-Pierre Jelmini · Neuchâtel (PDF)'
 ],
 ['https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf', 'Claire Piguet · INSA (PDF)'],
 ['https://commons.wikimedia.org/wiki/Category:CH-NB-Neuenburg_(Kanton)', '1820–1861 · Estampes (BN)'],
 [
  'https://commons.wikimedia.org/wiki/Category:Media_published_by_Archives_de_l%27Etat_de_Neuch%C3%A2tel',
  '1867–1930 · Photos (AEN)'
 ],
 [
  'https://commons.wikimedia.org/wiki/Category:ETH-BIB_Mittelholzer-Inland_flights_-_NE',
  '1919 / 1925 · W. Mittelholzer'
 ],
 ['https://libra.unine.ch/handle/123456789/29542', '2014 · Extension urbaine']
];

export function mount(host: HTMLElement, lang: Language, signal: AbortSignal) {
 if (!sheets.length) throw Error('No maps');
 const [back, next, traces, source, missing, fit] = copy[lang];
 const references = {en: 'Further sources', fr: 'Autres sources', de: 'Weitere Quellen', it: 'Altre fonti'}[lang];
 host.innerHTML = `<div class="atlas">
 <div class="map-plate">
 <div tabindex="0" class="map-paper"><div class="map-print"></div></div>
 <div class="map-tools">
 <button aria-label="${t('Zoom out')}">−</button><button aria-label="${fit}">1×</button><button aria-label="${t('Zoom in')}">+</button>
 <button class="trace" aria-pressed="true">${traces}</button>
 </div></div>
 <div class="map-notes">
 <div class="map-nav"><button aria-label="${back}">‹</button><strong></strong><button aria-label="${next}">›</button></div>
 <div aria-live="polite"><h3></h3><p></p><small></small><a target="_blank" rel="noopener noreferrer">${source} ↗</a></div>
 <div class="map-list"></div>
 <details><summary>${references}</summary>
 ${sources.map(([url, label]) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`).join('')}
 </details></div></div>`;
 const panel = host.querySelector<HTMLElement>('.map-paper')!;
 const paper = host.querySelector<HTMLElement>('.map-print')!;
 const list = host.querySelector<HTMLElement>('.map-list')!;
 const [minus, reset, plus, overlay, prev, forward] = Array.from(host.querySelectorAll('button'));
 let index = 0,
  zoom = 1;
 function layout(scale: number, center = false) {
  const {width, height} = sheets[index];
  const w = panel.clientWidth,
   h = panel.clientHeight;
  const x = center ? 0.5 : (panel.scrollLeft + w / 2) / Math.max(w, paper.offsetWidth, 1);
  const y = center ? 0.5 : (panel.scrollTop + h / 2) / Math.max(h, paper.offsetHeight, 1);
  zoom = scale;
  const ratio = scale * Math.min(w / width, h / height);
  paper.style.width = width * ratio + 'px';
  paper.style.height = height * ratio + 'px';
  panel.scrollLeft = paper.offsetWidth * x - w / 2;
  panel.scrollTop = paper.offsetHeight * y - h / 2;
  minus.disabled = reset.disabled = scale === 1;
  plus.disabled = scale === 8;
 }
 minus.onclick = () => layout(zoom / 2);
 reset.onclick = () => layout(1);
 plus.onclick = () => layout(zoom * 2);
 overlay.onclick = () => overlay.setAttribute('aria-pressed', String(overlay.getAttribute('aria-pressed') !== 'true'));
 panel.onpointerdown = e => {
  if (e.pointerType !== 'mouse' || e.button !== 0 || zoom === 1) return;
  panel.setPointerCapture(e.pointerId);
  const x = e.clientX + panel.scrollLeft,
   y = e.clientY + panel.scrollTop;
  panel.onpointermove = move => {
   panel.scrollLeft = x - move.clientX;
   panel.scrollTop = y - move.clientY;
  };
 };
 panel.onlostpointercapture = () => (panel.onpointermove = null);
 const buttons = sheets.map((entry, i) => {
  const button = document.createElement('button');
  const year = document.createElement('b');
  year.textContent = entry.year;
  button.append(year, entry.title);
  button.onclick = () => show(i);
  list.append(button);
  return button;
 });
 function show(i: number) {
  index = (i + sheets.length) % sheets.length;
  const sheet = sheets[index];
  buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(j === index)));
  host.querySelector('strong')!.textContent = sheet.year + ' · ' + (index + 1) + ' / ' + sheets.length;
  host.querySelector('h3')!.textContent = sheet.title;
  host.querySelector('p')!.textContent = sheet.note[lang];
  host.querySelector('small')!.textContent = sheet.credit;
  host.querySelector('a')!.href = sheet.href;
  const img = new Image();
  img.draggable = false;
  img.alt = sheet.title + ' · ' + sheet.year;
  panel.setAttribute('aria-label', img.alt);
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${sheet.width} ${sheet.height}`);
  svg.setAttribute('aria-hidden', 'true');
  for (const d of sheet.paths) {
   const path = document.createElementNS(ns, 'path');
   path.setAttribute('d', d);
   svg.append(path);
  }
  overlay.hidden = !sheet.paths.length;
  overlay.disabled = false;
  paper.replaceChildren(img, svg);
  img.onerror = () => {
   if (signal.aborted || img.parentElement !== paper) return;
   paper.textContent = missing;
   overlay.disabled = true;
  };
  img.referrerPolicy = 'no-referrer';
  img.src = sheet.image;
  layout(1, true);
 }
 prev.onclick = () => show(index - 1);
 forward.onclick = () => show(index + 1);
 const resize = new ResizeObserver(() => layout(zoom));
 resize.observe(panel);
 signal.addEventListener('abort', () => resize.disconnect(), {once: true});
 show(0);
}
