import {east, locator} from './plates';
import {copy} from './text';
import './early.css';

const notice = 'https://imagesdupatrimoine.ch/notices/';
const book = 'https://books.ub.uni-heidelberg.de/propylaeum/catalog/view/';
const refs = [
 ['SHAN · Merian 1642 · MahN H 840', notice + 'premiere-vue-connue-de-neuchatel/'],
 [
  'Galeries · 8–11',
  'https://www.neuchatelville.ch/fileadmin/sites/ne_ville/images/archives/user_upload/Galeries_CarnetEnseignant.pdf#page=8'
 ],
 ['SHAN · Chavannes', notice + 'la-derniere-porte-de-neuchatel/'],
 ['SHAN · Seyon', notice + 'le-seyon-au-coeur-de-la-ville/'],
 ['J. Bujard · 74–76', book + '1281/2203/106912'],
 ['SHAN · Isère 1G11', notice + 'la-premiere-mention-ecrite-de-neuchatel/'],
 ['DHS · Neuchâtel', 'https://hls-dhs-dss.ch/fr/articles/002853/2021-09-08//'],
 ['SHAN · Archives de la Ville', notice + 'la-naissance-de-la-bourgeoisie-a-neuchatel/'],
 ['Propylaeum · 153–154', book + '940/1587/94885'],
 ['SHAN · Halles', 'https://imagesdupatrimoine.ch/questions_du_jour/qui-a-realise-le-batiment-des-halles-a-neuchatel/']
];
const sources = [[0, 1], [0, 2], [0], [3, 4], [3, 4], [9, 4], [5], [6, 8], [7], [8, 4], [4, 6]];
const symbols = ['1', '2', '3', 'A', 'B', 'C', '♛', 'Ⅱ', '§', '▰', '▱'];

function label(x: number, y: number, name: string) {
 return `<span class="early-label" style="left:${x}%;top:${y}%">${name}</span>`;
}

export function mount(host: HTMLElement, lang: keyof typeof copy, signal: AbortSignal) {
 if (signal.aborted) return;
 const t = copy[lang];
 const names = [...t.keys.slice(0, 3), 'Croix-du-Marché', 'Hôpital', 'Halles', ...t.keys.slice(3)];
 host.innerHTML = `<div class="early">
 <div class="early-nav"><button>${t.town}</button><button>${t.royal}</button></div>
 <div class="early-pages"></div></div>`;
 const pages = host.querySelector<HTMLElement>('.early-pages')!;
 const switches = host.querySelectorAll<HTMLButtonElement>('.early-nav button');

 function pin(x: number, y: number, k: number) {
  return `<button class="early-pin" data-key="${k}" style="left:${x}%;top:${y}%" aria-label="${symbols[k]} · ${names[k]}">${symbols[k]}</button>`;
 }
 function plate(i: number) {
  if (!i) return east + pin(47, 15, 0) + pin(74, 48, 1) + pin(80, 76, 2);
  const water = label(i === 1 ? 56 : 55, 11, 'Seyon') + label(49, 92, t.lake);
  if (i === 1) return locator(1650) + water + pin(32, 48, 3) + pin(65, 37, 4) + pin(27, 77, 5);
  return (
   locator(i === 2 ? 1011 : 1214) +
   water +
   label(15, 54, t.cut) +
   (i === 2 ? label(48, 69, 'Novum castellum') : label(46, 36, 'Chastel') + label(60, 74, 'Bourg'))
  );
 }

 function card(i: number) {
  const keys = [
   [0, 1, 2],
   [3, 4, 5],
   [6, 7],
   [8, 9, 10]
  ][i];
  return `<section>
   <h3>${t.titles[i]}</h3>
   <div class="early-art" role="group" aria-label="${t.descriptions[i]}">${plate(i)}</div>
   ${i === 3 ? `<div class="early-symbols">✝ ${t.work} · □ ${t.home}</div>` : ''}
   <p>${t.captions[i]}</p>
   <div class="early-keys">${keys
    .map(k => `<button data-key="${k}"><b aria-hidden="true">${symbols[k]}</b>${names[k]}</button>`)
    .join('')}</div>
   <div aria-live="polite" class="early-note"></div>
  </section>`;
 }

 function explain(button: HTMLButtonElement) {
  const k = Number(button.dataset.key);
  const panel = button.closest('section')!;
  panel
   .querySelectorAll('button')
   .forEach(b => b.setAttribute('aria-pressed', String(b.dataset.key === button.dataset.key)));
  panel.querySelector('.early-note')!.innerHTML = `<p>${t.notes[k]}</p>
   ${sources[k].map(j => `<a target="_blank" rel="noopener noreferrer" href="${refs[j][1]}">${refs[j][0]} ↗</a>`).join('')}`;
 }

 function show(i: number) {
  switches.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
  pages.classList.toggle('early-town', !i);
  pages.innerHTML = `<div class="early-scale">${t.scale}</div>${card(i * 2)}${card(i * 2 + 1)}`;
  pages.querySelectorAll<HTMLButtonElement>('.early-keys button:first-child').forEach(explain);
  pages.scrollTop = 0;
 }
 switches.forEach((button, i) => button.addEventListener('click', () => show(i), {signal}));
 pages.addEventListener(
  'click',
  event => {
   const button = (event.target as Element).closest<HTMLButtonElement>('button[data-key]');
   if (button) explain(button);
  },
  {signal}
 );
 show(0);
}
