import {mount as aerial} from '../history/aerial/aerial';
import {mount as ages} from '../history/ages/ages';
import {mount as early} from '../history/early/early';
import {mount as gallery, years} from '../history/maps/gallery';
import {documents, studies} from './list';
import {shareSource} from './share';
import './sources.css';

// The historical sources as a page of their own: it opens without the 3D
// city, and each section and each map has a link that stays in the address
// bar. The viewer shows this same page in its History dialog.
const tongues = ['en', 'fr', 'de', 'it'] as const;
type Language = (typeof tongues)[number];
const known = (code?: string | null) => tongues.find(tongue => tongue === code?.split('-')[0].toLowerCase());
const asked = known(new URLSearchParams(location.search).get('lang'));
const frame = window.frameElement?.closest('dialog');
const lang: Language =
 asked ??
 (frame && known(frame.ownerDocument.documentElement.lang)) ??
 [...navigator.languages, navigator.language].map(known).find(Boolean) ??
 'en';
const column = tongues.indexOf(lang);

const copy = {
 title: ['Historical sources', 'Sources historiques', 'Historische Quellen', 'Fonti storiche'],
 lede: [
  'The maps, views and studies behind the historical reconstruction of Neuchâtel. Many dates are estimates.',
  'Les cartes, vues et études à la base de la reconstitution historique de Neuchâtel. De nombreuses dates sont estimées.',
  'Karten, Ansichten und Studien hinter der historischen Rekonstruktion von Neuenburg. Viele Jahreszahlen sind Schätzungen.',
  'Le mappe, le vedute e gli studi alla base della ricostruzione storica di Neuchâtel. Molte date sono stime.'
 ],
 share: ['Share a source', 'Partager une source', 'Quelle teilen', 'Condividi una fonte'],
 city: ['Open the 3D city', 'Ouvrir la ville en 3D', '3D-Stadt öffnen', 'Apri la città in 3D'],
 sources: ['Sources', 'Sources', 'Quellen', 'Fonti'],
 maps: ['Maps', 'Cartes', 'Karten', 'Mappe'],
 aerials: ['Aerials', 'Vues aériennes', 'Luftbilder', 'Foto aeree'],
 ages: ['Building ages', 'Âge du bâti', 'Baualter', 'Età degli edifici'],
 'before-1776': ['Before 1776', 'Avant 1776', 'Vor 1776', 'Prima del 1776'],
 documents: [
  'Maps, views and photographs',
  'Cartes, vues et photographies',
  'Karten, Ansichten und Fotografien',
  'Mappe, vedute e fotografie'
 ],
 studies: [
  'Books, studies and registers',
  'Livres, études et registres',
  'Bücher, Studien und Register',
  'Libri, studi e registri'
 ],
 heads: [
  ['Year', 'Document', 'Institution', 'Used for'],
  ['Année', 'Document', 'Institution', 'Utilisé pour'],
  ['Jahr', 'Dokument', 'Institution', 'Verwendet für'],
  ['Anno', 'Documento', 'Istituzione', 'Usato per']
 ],
 link: ['Copy link', 'Copier le lien', 'Link kopieren', 'Copia link'],
 copied: ['Link copied', 'Lien copié', 'Link kopiert', 'Link copiato'],
 failed: ['View unavailable', 'Vue indisponible', 'Ansicht nicht verfügbar', 'Vista non disponibile'],
 retry: ['Try again', 'Réessayer', 'Erneut versuchen', 'Riprova']
} as const;
const sections = ['sources', 'maps', 'aerials', 'ages', 'before-1776'] as const;
const word = (key: Exclude<keyof typeof copy, 'heads'>) => copy[key][column];

document.documentElement.lang = lang;
document.title = 'Neuchâtel 3D · ' + word('title');
if (frame) document.body.classList.add('embedded');

function table(caption: string, rows: typeof documents) {
 const [year, name, holder, use] = copy.heads[column];
 return `<table><caption>${caption}</caption>
 <thead><tr><th>${year}</th><th>${name}</th><th>${holder}</th><th>${use}</th></tr></thead><tbody>${rows
  .map(
   row => `<tr><td>${row[0]}</td>
  <th scope="row"><a href="${row[4]}" target="_blank" rel="noopener noreferrer">${row[1]}&nbsp;↗</a></th>
  <td>${row[2]}</td><td>${row[3][column]}</td></tr>`
  )
  .join('')}</tbody></table>`;
}

const main = document.createElement('main');
// On a wide screen the first block is a sidebar and each section is a page.
// On a phone it is the top of one long page.
main.innerHTML = `<div class="side"><header><h1>${word('title')}</h1><p>${word('lede')}</p></header>
<nav aria-label="${word('title')}">${sections.map(id => `<a href="#${id}">${word(id)}</a>`).join('')}</nav>
<p class="actions"><button type="button" class="share">${word('share')}</button><a class="city" href="/">${word('city')}</a></p></div>
<div class="pages">${sections
 .map(
  id => `<section id="${id}"><div class="section-head"><h2>${word(id)}</h2>
<button type="button" class="copy-link" data-section="${id}">${word('link')}</button></div>
${id === 'sources' ? table(word('documents'), documents) + table(word('studies'), studies) : '<div class="view"></div>'}</section>`
 )
 .join('')}</div>`;
document.body.append(main);
main.querySelector<HTMLButtonElement>('.share')!.onclick = () => shareSource(lang);
const paged = matchMedia('(min-width:900px)');

const view = (id: string) => main.querySelector<HTMLElement>('#' + CSS.escape(id) + ' .view')!;
const alive = new AbortController().signal;
let map = years[0];
// A link names a section, or one map: #maps-1885.
function target() {
 const [id, year] = decodeURIComponent(location.hash.slice(1)).split(/-(?=\d{4}$)/);
 const section = sections.find(name => name === (id === 'before' ? 'before-1776' : id));
 return {section, year: section === 'maps' && years.includes(year) ? year : undefined};
}
const first = target();
if (first.year) map = first.year;
const pick = gallery(view('maps'), lang, alive, map, year => {
 map = year;
 history.replaceState(null, '', '#maps-' + year);
});
early(view('before-1776'), lang, alive);
// The aerial photos and the register of building ages load when their section comes near.
const late = {aerials: aerial, ages};
async function load(host: HTMLElement) {
 try {
  await late[host.parentElement!.id as keyof typeof late](host, lang, alive);
 } catch {
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.textContent = word('failed') + ' ';
  const retry = document.createElement('button');
  retry.textContent = word('retry');
  retry.onclick = () => void load(host);
  status.append(retry);
  host.replaceChildren(status);
 }
}
const near = new IntersectionObserver(
 entries => {
  for (const entry of entries) {
   if (!entry.isIntersecting) continue;
   near.unobserve(entry.target);
   void load(entry.target as HTMLElement);
  }
 },
 {rootMargin: '400px'}
);
for (const id of Object.keys(late)) near.observe(view(id));

function go() {
 const {section, year} = target();
 if (year) {
  map = year;
  pick(year);
 }
 // The page shown on a wide screen. A phone shows them all and scrolls to the one asked for.
 const active = section ?? main.querySelector('section.active')?.id ?? 'sources';
 for (const id of sections) {
  main.querySelector('#' + CSS.escape(id))!.classList.toggle('active', id === active);
  const link = main.querySelector('nav a[href="#' + id + '"]')!;
  if (id === active) link.setAttribute('aria-current', 'page');
  else link.removeAttribute('aria-current');
 }
 if (paged.matches || section === 'sources') scrollTo(0, 0);
 else if (section) main.querySelector('#' + CSS.escape(section))!.scrollIntoView();
}
addEventListener('hashchange', go);
go();

for (const button of Array.from(main.querySelectorAll<HTMLButtonElement>('.copy-link'))) {
 button.onclick = async () => {
  const id = button.dataset.section!;
  const hash = '#' + (id === 'maps' ? 'maps-' + map : id);
  history.replaceState(null, '', hash);
  const address = location.origin + '/sources.html' + (asked ? '?lang=' + asked : '') + hash;
  try {
   await navigator.clipboard.writeText(address);
   button.textContent = word('copied');
   setTimeout(() => (button.textContent = word('link')), 2000);
  } catch {
   // Without clipboard access the address bar, just updated, holds the link.
  }
 };
}
// Inside the viewer's dialog Escape closes it, as it does from the dialog itself.
if (frame)
 addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  event.preventDefault();
  frame.close();
 });
