import {language, t, viewName} from './locale';
import './destinations.css';

import {addresses, indexStreets, neighbourhoods, normalize, type Streets} from './addressSearch';
import {findText} from './findLocale';
import stages from '../stages.json';
// The views that are not in the landmark menu.
const overviews = [
 ['lake', 'Waterfront'],
 ['roofs', 'Old town'],
 ['port', 'Port']
];
// The pictures Places opens on: a view and the short name under its picture, public/places/<view>.webp.
// The first two are wide tiles, with pictures twice as wide.
const landmarks = [
 ['lake', 'Waterfront'],
 ['roofs', 'Old town'],
 ['chateau', 'Château'],
 ['collegiale', 'Collégiale'],
 ['halles', 'Place des Halles'],
 ['ville', 'Hôtel de Ville'],
 ['pury', 'Place Pury'],
 ['port', 'Port'],
 ['galets', 'Jeunes-Rives'],
 ['mah', 'Musée d’art et d’histoire'],
 ['dupeyrou', 'Hôtel DuPeyrou'],
 ['gare', 'Gare'],
 ['stade', 'Stade de la Maladière'],
 ['tourchaumont', 'Tour de Chaumont']
];
// An area: its name, its `area` key in src/stages.json, and its views that are not rows there.
// Search finds a view by its area and shows it. tests/unit/areas.test.mjs reads this list.
const groups = [
 [
  'Castle hill',
  'castle',
  'collegiale chateau portal courtyard farel hochberg parviseglise ascent escalier cour landing bend terrace garden houses dusk night'
 ],
 ['Old town', 'old', 'roofs'],
 ['Waterfront', 'water', 'lake port'],
 ['Across town', 'town', 'station prisons'],
 ['Panoramas & seasons', 'wide', 'panorama alps chaumont']
] as const;

export function destinations(
 menu: HTMLSelectElement,
 locate: (x: number, z: number, wide: boolean, id?: string) => void,
 overview: (id: string) => void,
 shown: () => string,
 walk: (id: string) => boolean
) {
 const names = new Map<string, string>(overviews.map(([id, name]) => [id, t(name)]));
 const originals = new Map<string, string>();
 for (const opt of Array.from(menu.options))
  if (opt.value) {
   originals.set(opt.value, opt.text);
   opt.text = viewName(opt.text);
   names.set(opt.value, opt.text);
  }
 function choose(id: string) {
  if (landmarks.some(([key]) => key === id) && walk(id)) return;
  if (Array.from(menu.options).some(o => o.value === id)) {
   menu.value = id;
   menu.dispatchEvent(new Event('change'));
  } else overview(id);
 }
 const open = document.createElement('button');
 open.id = 'browse-places';
 open.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg><span>${t('All places')}</span><b>${t('Places')}</b>`;
 open.setAttribute('aria-haspopup', 'dialog');
 open.title = t('Find a place (/)');
 document.querySelector('.view-actions')!.prepend(open);
 const dialog = document.createElement('dialog');
 dialog.id = 'destinations';
 dialog.setAttribute('aria-labelledby', 'places-title');
 dialog.innerHTML = `<div class="picker-head">
  <h2 id="places-title" tabindex="-1">${t('Places')}</h2>
  <input type="search" autocomplete="off" spellcheck="false" maxlength="120" placeholder="${findText('search')}" aria-label="${t('Search places')}">
  <button id="places-close" aria-label="${t('Close places')}">×</button></div>
  <div id="options"></div>`;
 document.body.append(dialog);
 const search = dialog.querySelector('input')!;
 const list = dialog.querySelector<HTMLElement>('#options')!;
 const title = dialog.querySelector('h2')!;
 const areas = groups.map(([name, key, ids]) => ({
  name: t(name),
  ids: [...ids.split(' '), ...stages.filter(row => row.area === key).map(row => row.id)]
 }));
 const places = Array.from(names, ([id, name]) => {
  const area = areas.find(a => a.ids.includes(id))?.name;
  return {id, name, area, terms: normalize([name, originals.get(id), id, area].join(' '))};
 }).sort((a, b) => a.name.localeCompare(b.name, language));
 type Place = (typeof places)[number];

 function element<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, text = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
 }
 function action(label: string, run: () => void, style = 'place-row') {
  const button = element(list, 'button');
  button.className = style;
  element(button, 'span', label);
  button.onclick = run;
  return button;
 }
 // A row that leaves the dialog for a place.
 function row(label: string, run: () => void, style?: string) {
  const button = action(
   label,
   () => {
    dialog.close();
    run();
   },
   style
  );
  element(button, 'i', '↗').setAttribute('aria-hidden', 'true');
  return button;
 }
 function mark(button: HTMLElement, id: string) {
  button.dataset.place = id;
  const view = shown();
  if (id === (overviews.some(o => o[0] === view) ? view : menu.value)) button.setAttribute('aria-current', 'location');
 }
 function visit(p: Place, label = p.name, detail?: string) {
  const button = row(label, () => choose(p.id));
  if (detail) element(button.querySelector('span')!, 'small', detail);
  mark(button, p.id);
 }
 function pictures() {
  for (const [id, name] of landmarks) {
   const tile = action(
    viewName(name),
    () => {
     dialog.close();
     choose(id);
    },
    'place-tile'
   );
   const img = document.createElement('img');
   img.alt = '';
   img.src = '/places/' + id + '.webp';
   tile.prepend(img);
   if (id === 'lake' || id === 'roofs') tile.classList.add('wide');
   mark(tile, id);
  }
 }
 let streets: Streets | undefined;
 let loading = false,
  failed = false;
 async function loadAddresses() {
  loading = true;
  failed = false;
  try {
   const response = await fetch('/data/addresses.json');
   if (!response.ok) throw Error();
   streets = indexStreets(await response.json());
  } catch {
   failed = true;
  }
  loading = false;
  const pending = list.querySelector('[data-loading-addresses]');
  if (dialog.open && pending) {
   pending.remove();
   streetRows(normalize(search.value), list.childElementCount);
  }
 }
 function districts(words: string[], shown: Set<string>) {
  const matches = neighbourhoods.filter(
   d => !shown.has(d.id) && words.every(w => normalize(d.name).includes(w) || d.id === w)
  );
  if (matches.length) element(list, 'h3', findText('districts'));
  for (const d of matches) {
   const place = places.find(p => p.id === d.id);
   if (place) visit(place, d.name);
   else if (d.x !== undefined && d.z !== undefined) row(d.name, () => locate(d.x!, d.z!, true, d.id));
  }
  return matches.length;
 }
 function streetRows(query: string, otherMatches: number) {
  if (!streets) {
   if (failed)
    action(findText('failed'), () => {
     void loadAddresses();
     render();
    });
   else {
    if (!loading) void loadAddresses();
    const pending = element(list, 'h3', findText('loading'));
    pending.role = 'status';
    pending.dataset.loadingAddresses = '';
   }
   return;
  }
  const rows = addresses(streets, query);
  if (!rows.length) {
   if (!otherMatches) element(list, 'h3', findText('missing')).role = 'status';
   return;
  }
  element(list, 'h3', findText('addresses')).role = 'status';
  function batch(start: number) {
   for (const {name, x, z, wide} of rows.slice(start, start + 40))
    row(name, () => locate(x, z, wide), 'place-row address');
   if (rows.length > start + 40) {
    const more = action(findText('more'), () => {
     more.remove();
     batch(start + 40);
    });
   }
  }
  batch(0);
 }
 // The pictures, or what the search finds.
 function render() {
  const query = normalize(search.value);
  list.replaceChildren();
  list.scrollTop = 0;
  list.dataset.page = query ? 'search' : 'home';
  if (!query) return pictures();
  const words = query.split(/\s+/);
  const rank = (p: Place) => (p.id === query ? 0 : normalize(p.name).startsWith(query) ? 1 : 2);
  const results = places
   .filter(p => words.every(w => (/^\d+[a-z]?$/.test(w) ? p.terms.split(' ').includes(w) : p.terms.includes(w))))
   .sort((a, b) => rank(a) - rank(b));
  if (results.length)
   element(list, 'h3', t(results.length === 1 ? '# view' : '# views').replace('#', String(results.length))).role =
    'status';
  for (const p of results) visit(p, p.name, p.area);
  const count = districts(words, new Set(results.map(p => p.id)));
  streetRows(query, results.length + count);
 }
 // Places always opens on the pictures.
 open.onclick = () => {
  document.querySelector('#settings-panel')!.classList.add('hidden');
  document.querySelector('#settings')!.setAttribute('aria-expanded', 'false');
  search.value = '';
  dialog.showModal();
  render();
  title.focus({preventScroll: true});
 };
 dialog.querySelector<HTMLButtonElement>('#places-close')!.onclick = () => dialog.close();
 search.oninput = render;
 dialog.onclick = e => {
  const r = dialog.getBoundingClientRect();
  if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom))
   dialog.close();
 };
 dialog.onkeydown = e => {
  e.stopPropagation();
  if (e.key === '/' && e.target !== search) {
   e.preventDefault();
   search.focus();
  }
  if (e.key === 'Enter' && e.target === search && normalize(search.value)) {
   e.preventDefault();
   list.querySelector('button')?.click();
  }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
   e.preventDefault();
   const opts = Array.from(list.querySelectorAll('button'));
   const next = opts.indexOf(document.activeElement as HTMLButtonElement) + (e.key === 'ArrowDown' ? 1 : -1);
   (opts[next] ?? search).focus();
  }
 };
 window.addEventListener('keydown', e => {
  if (
   e.key === '/' &&
   !e.metaKey &&
   !e.ctrlKey &&
   !dialog.open &&
   !(e.target as HTMLElement).matches('input,select,textarea')
  ) {
   e.preventDefault();
   document.body.classList.remove('ui-hidden');
   open.click();
   search.focus();
  }
 });
}
