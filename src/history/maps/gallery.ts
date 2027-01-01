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
 en: ['Maps', 'Traces', 'Original source', 'Map image unavailable', 'Fit map', 'Zoom out', 'Zoom in'],
 fr: ['Cartes', 'Tracés', 'Source originale', 'Carte indisponible', 'Vue entière', 'Zoom arrière', 'Zoom avant'],
 de: ['Karten', 'Konturen', 'Originalquelle', 'Karte nicht verfügbar', 'Ganze Karte', 'Verkleinern', 'Vergrössern'],
 it: ['Mappe', 'Tracciati', 'Fonte originale', 'Mappa non disponibile', 'Mappa intera', 'Riduci', 'Ingrandisci']
};
const sheets: Sheet[] = [...shore, ...streets, ...blocks].sort((a, b) => parseInt(a.year, 10) - parseInt(b.year, 10));

// The first year of each map names it in a link: sources.html#maps-1885.
export const years = sheets.map(sheet => String(parseInt(sheet.year, 10)));

// chosen() hears the year of each map the visitor picks, not the first one shown.
export function mount(
 host: HTMLElement,
 lang: Language,
 signal: AbortSignal,
 start?: string,
 chosen?: (year: string) => void
) {
 if (!sheets.length) throw Error('No maps');
 const [maps, traces, source, missing, fit, out, into] = copy[lang];
 host.innerHTML = `<div class="atlas">
 <div class="map-list" role="group" aria-label="${maps}"></div>
 <div class="map-plate">
 <div tabindex="0" class="map-paper"><div class="map-print"></div></div>
 <div class="map-tools">
 <button aria-label="${out}">−</button><button aria-label="${fit}">1×</button><button aria-label="${into}">+</button>
 <button class="trace" aria-pressed="true">${traces}</button>
 </div></div>
 <div class="map-notes" aria-live="polite"><h3></h3><p></p><small></small><a target="_blank" rel="noopener noreferrer">${source} ↗</a></div></div>`;
 const panel = host.querySelector<HTMLElement>('.map-paper')!;
 const paper = host.querySelector<HTMLElement>('.map-print')!;
 const list = host.querySelector<HTMLElement>('.map-list')!;
 const [minus, reset, plus, overlay] = Array.from(host.querySelectorAll('button'));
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
  const thumb = new Image();
  thumb.alt = '';
  thumb.loading = 'lazy';
  thumb.decoding = 'async';
  thumb.draggable = false;
  thumb.src = entry.image;
  const year = document.createElement('b');
  year.textContent = years[i];
  button.append(thumb, year);
  button.setAttribute('aria-label', entry.year + ' · ' + entry.title);
  button.title = entry.title;
  button.onclick = () => {
   show(i);
   chosen?.(years[i]);
  };
  list.append(button);
  return button;
 });
 function show(i: number) {
  index = i;
  const sheet = sheets[index];
  buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(j === index)));
  host.querySelector('h3')!.textContent = sheet.year + ' · ' + sheet.title;
  host.querySelector('p')!.textContent = sheet.note[lang];
  host.querySelector('small')!.textContent = sheet.credit;
  host.querySelector<HTMLAnchorElement>('.map-notes a')!.href = sheet.href;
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
 const resize = new ResizeObserver(() => layout(zoom));
 resize.observe(panel);
 signal.addEventListener('abort', () => resize.disconnect(), {once: true});
 show(Math.max(0, years.indexOf(start ?? '')));
 return (year: string) => {
  const i = years.indexOf(year);
  if (i >= 0 && i !== index) show(i);
 };
}
