import {language, t, viewName} from './locale';
import './destinations.css';

import {addresses, indexStreets, neighbourhoods, normalize, type Streets} from './addressSearch';
import {findText} from './findLocale';
const favourites = ['collegiale', 'chateau', 'halles', 'pury'];
const groups = [
 [
  'Castle hill',
  'collegiale chateau portal courtyard farel hochberg parviseglise ascent escalier cour landing bend terrace garden houses dusk night cloister prison transept rosace ouest galerie repere porche courroyale oculi jardinsud vitrail rempart canons'
 ],
 [
  'Old town',
  'roofs halles pury bcn banneret ville temple seyon marche treille hotelrue facades chavannes diesse cadran maison oriel transports vitrages bordures marches arcades fronton enseignes concert hopital faubourglac ombres courses jets drapeaux tuiles culte cercle tourelle passage justice puryest puryseyon seyonbas hallesouest ruechateau pury13 mole concert2 tresor croix balance griffon moulins coq fresque'
 ],
 [
  'Waterfront',
  'lake port harbour osterwald mah museeface numa latin bibliotheque poste posteface hotel portplace pavillon utopie esplanade rivage uni reflets rive pontons nuit horizon pietons velos voiliers canopee debarcadere portquay portwater portterrace musee flaneurs pedalier regate borel littorail godet rame digue musoir passerelles restaurant perre galets baignade marthe cafebain feuillage vaguelettes universite beaulac'
 ],
 [
  'Across town',
  'station prisons dupeyrou gare gareouest quais garevoie rouge eglise ofs stade maladierecentre maladieresport jardin giratoires avenue balcons rochette evole parvis trafic roulant serrieres vauseyon bellevaux coteaux parterre demeure jardinevole evolejardin lucarnes perron bassin horloge montee ferronnerie regional virages clos vignes coteau treilles autobus arret baigneuse gerbe degre sphinx orangerie voitures virageauto tribunes filets coude jonction ecluse chaussee embrasures soubassements tabatieres salon stationfront vitrage xamax casino duerrenmatt observatoire lesparcs parcs valangines terreaux passerelle nature caves dames promenade ethno denis piaget pourtales botanique conservatoire patinoires funiculaire suchard vallon minaret viaduc funichaumont tourchaumont palafitte piscines portnid pierrebot coudre lemail lemailentree boine'
 ],
 ['Panoramas & seasons', 'panorama alps chaumont twilight toits arbres automne ensemble couchant soir']
] as const;

export function destinations(
 menu: HTMLSelectElement,
 locate: (x: number, z: number, wide: boolean, id?: string) => void
) {
 const bar = document.querySelector<HTMLElement>('.views')!;
 const names = new Map<string, string>();
 const originals = new Map<string, string>();
 bar.querySelectorAll<HTMLButtonElement>('button').forEach(b => names.set(b.dataset.view!, b.textContent!));
 for (const opt of Array.from(menu.options))
  if (opt.value) {
   originals.set(opt.value, opt.text);
   opt.text = viewName(opt.text);
   names.set(opt.value, opt.text);
  }
 function choose(id: string) {
  if (Array.from(menu.options).some(o => o.value === id)) {
   menu.value = id;
   menu.dispatchEvent(new Event('change'));
  } else bar.querySelector<HTMLButtonElement>('[data-view="' + id + '"]')?.click();
 }
 for (const id of favourites) {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.view = id;
  b.textContent = names.get(id)!;
  b.onclick = () => choose(id);
  bar.append(b);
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
  <button id="places-back" aria-label="${t('Back')}" hidden>‹</button>
  <div><h2 id="places-title" tabindex="-1"></h2><small></small></div>
  <button id="places-close" aria-label="${t('Close places')}">×</button></div>
  <input type="search" autocomplete="off" spellcheck="false" maxlength="120" placeholder="${findText('search')}" aria-label="${t('Search places')}">
  <div id="options"></div>
  <footer>© swisstopo · ${t('© OpenStreetMap contributors')} · ${t('Sky: Poly Haven')}</footer>`;
 document.body.append(dialog);
 const search = dialog.querySelector('input')!;
 const list = dialog.querySelector<HTMLElement>('#options')!;
 const title = dialog.querySelector('h2')!;
 const subtitle = dialog.querySelector('small')!;
 const back = dialog.querySelector<HTMLButtonElement>('#places-back')!;
 const covers = ['chateau', 'roofs', 'port', 'gare', 'panorama'];
 const highlights = ['chateau', 'collegiale', 'roofs', 'port', 'lake', 'panorama'];
 const pictures = new Set([...covers, ...highlights, 'courtyard', 'garden', 'portal', 'halles', 'chaumont']);
 const areas = groups.map(([name, ids], i) => ({name: t(name), ids: ids.split(' '), cover: covers[i]}));
 const places = Array.from(names, ([id, name]) => {
  const area = areas.find(a => a.ids.includes(id));
  // The gardens are labeled without the separator used by the other Château views.
  const landmark = id === 'garden' ? 'Château' : name.split(' · ')[0];
  return {id, name, area, landmark, terms: normalize([name, originals.get(id), id, area?.name].join(' '))};
 }).sort((a, b) => a.name.localeCompare(b.name, language));
 type Place = (typeof places)[number];
 type Area = (typeof areas)[number];
 const sections = areas.map(area => {
  const members = places.filter(p => p.area === area);
  const landmarks = new Map<string, Place[]>();
  for (const p of members) {
   if (!landmarks.has(p.landmark)) landmarks.set(p.landmark, []);
   landmarks.get(p.landmark)!.push(p);
  }
  return {area, members, landmarks};
 });
 type Page =
  | {kind: 'home' | 'all' | 'districts'}
  | {kind: 'area'; area: Area}
  | {kind: 'landmark'; area: Area; name: string; views: Place[]};
 const history: {page: Page; scroll: number}[] = [{page: {kind: 'home'}, scroll: 0}];
 let recent: Place[] = [];

 function element<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, text = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
 }
 function action(
  parent: HTMLElement,
  label: string,
  run: () => void,
  options: {image?: string; count?: string; detail?: string; style?: string; direct?: boolean} = {}
 ) {
  const button = element(parent, 'button');
  button.className = options.style ?? 'place-row';
  if (options.image && pictures.has(options.image)) {
   const img = element(button, 'img');
   img.alt = '';
   img.src = '/places/' + options.image + '.webp';
  }
  const name = element(button, 'span', label);
  if (options.detail) element(name, 'small', options.detail);
  if (options.count) element(button, 'small', options.count);
  element(button, 'i', options.direct ? '↗' : '›').setAttribute('aria-hidden', 'true');
  button.onclick = run;
  return button;
 }
 function visit(parent: HTMLElement, p: Place, label = p.name, style = 'place-row', detail?: string) {
  const b = action(
   parent,
   label,
   () => {
    recent = [p, ...recent.filter(r => r !== p)].slice(0, 3);
    dismiss();
    choose(p.id);
   },
   {image: style === 'recent-place' ? undefined : p.id, style, detail, direct: true}
  );
  b.dataset.place = p.id;
  if (p.id === (bar.querySelector<HTMLButtonElement>('.active')?.dataset.view || menu.value))
   b.setAttribute('aria-current', 'location');
 }
 function navigate(page: Page) {
  history.at(-1)!.scroll = list.scrollTop;
  history.push({page, scroll: 0});
  render();
  title.focus({preventScroll: true});
 }
 function goBack() {
  if (search.value) search.value = '';
  else if (history.length > 1) history.pop();
  render();
  title.focus({preventScroll: true});
 }
 function home() {
  title.textContent = t('Explore Neuchâtel');
  if (recent.length) {
   const strip = element(list, 'div');
   strip.className = 'recent';
   element(strip, 'h3', t('Recent'));
   for (const p of recent) visit(strip, p, p.name, 'recent-place');
  }
  const featured = element(list, 'div');
  element(featured, 'h3', t('Highlights'));
  const tiles = element(featured, 'div');
  tiles.className = 'place-tiles';
  for (const id of highlights) {
   const p = places.find(p => p.id === id);
   if (!p) continue;
   const area = areas.find(a => a.name === p.name);
   const views = sections.find(s => s.area === p.area)?.landmarks.get(p.landmark);
   const page: Page | undefined = area
    ? {kind: 'area', area}
    : p.area && views && views.length > 1
      ? {kind: 'landmark', area: p.area, name: p.landmark, views}
      : undefined;
   if (page) action(tiles, p.name, () => navigate(page), {style: 'place-tile', image: id});
   else visit(tiles, p, p.name, 'place-tile');
  }
  const directory = element(list, 'div');
  element(directory, 'h3', t('Explore by area'));
  action(directory, findText('districts'), () => navigate({kind: 'districts'}), {detail: 'Les Parcs · Les Valangines'});
  for (const {area, members} of sections)
   action(directory, area.name, () => navigate({kind: 'area', area}), {
    image: area.cover,
    count: String(members.length)
   });
  action(directory, t('All views'), () => navigate({kind: 'all'}), {count: String(places.length)});
 }
 function viewCount(count: number) {
  return t(count === 1 ? '# view' : '# views').replace('#', String(count));
 }
 function areaPage(area: Area) {
  title.textContent = area.name;
  const {landmarks} = sections.find(s => s.area === area)!;
  for (const multiple of [true, false]) {
   const rows = [...landmarks].filter(([, views]) => views.length > 1 === multiple);
   if (!rows.length) continue;
   element(list, 'h3', multiple ? t('Places with several views') : t('Individual views'));
   for (const [name, views] of rows) {
    if (multiple)
     action(list, name, () => navigate({kind: 'landmark', area, name, views}), {
      count: viewCount(views.length),
      image: views[0].id
     });
    else visit(list, views[0]);
   }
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
  if (words.length && matches.length) element(list, 'h3', findText('districts'));
  for (const d of matches) {
   const place = places.find(p => p.id === d.id);
   if (place) visit(list, place, d.name);
   else if (d.x !== undefined && d.z !== undefined)
    action(
     list,
     d.name,
     () => {
      dismiss();
      locate(d.x!, d.z!, true, d.id);
     },
     {direct: true}
    );
  }
  return matches.length;
 }
 function streetRows(query: string, otherMatches: number) {
  if (!streets) {
   if (failed)
    action(list, findText('failed'), () => {
     void loadAddresses();
     render(false);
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
    action(
     list,
     name,
     () => {
      dismiss();
      locate(x, z, wide);
     },
     {style: 'place-row address', direct: true}
    );
   if (rows.length > start + 40) {
    const more = action(list, findText('more'), () => {
     more.remove();
     batch(start + 40);
    });
   }
  }
  batch(0);
 }
 function render(restore = true) {
  const {page, scroll} = history.at(-1)!;
  const query = normalize(search.value);
  list.replaceChildren();
  list.dataset.page = query ? 'search' : page.kind;
  back.hidden = history.length === 1 && !search.value;
  subtitle.textContent = '';
  if (query || page.kind === 'all') {
   title.textContent = query ? t('Search') : t('All # views').replace('#', String(places.length));
   const words = query.split(/\s+/);
   const results = query
    ? places.filter(p =>
       words.every(w => (/^\d+[a-z]?$/.test(w) ? p.terms.split(' ').includes(w) : p.terms.includes(w)))
      )
    : places;
   if (query) {
    const rank = (p: Place) => (p.id === query ? 0 : normalize(p.name).startsWith(query) ? 1 : 2);
    results.sort((a, b) => rank(a) - rank(b));
    if (results.length) element(list, 'h3', viewCount(results.length)).role = 'status';
   }
   for (const p of results) visit(list, p, p.name, 'place-row', p.area?.name);
   if (query) {
    const count = districts(words, new Set(results.map(p => p.id)));
    streetRows(query, results.length + count);
   }
  } else if (page.kind === 'districts') {
   title.textContent = findText('districts');
   districts([], new Set());
  } else if (page.kind === 'area') areaPage(page.area);
  else if (page.kind === 'landmark') {
   title.textContent = page.name;
   subtitle.textContent = page.area.name + ' · ' + viewCount(page.views.length);
   const hero = page.views.find(p => p.name === page.name && pictures.has(p.id));
   if (hero) visit(list, hero, t('Overview'), 'place-hero');
   const rows = hero ? element(list, 'div') : list;
   for (const p of page.views) {
    if (p === hero) continue;
    const label =
     p.name === page.name ? t('Overview') : p.id === 'garden' ? t('Gardens') : p.name.replace(page.name + ' · ', '');
    visit(rows, p, label);
   }
  } else home();
  list.scrollTop = query ? (restore ? searchScroll : 0) : scroll;
 }
 let searchScroll = 0;
 function dismiss() {
  if (normalize(search.value)) searchScroll = list.scrollTop;
  else history.at(-1)!.scroll = list.scrollTop;
  dialog.close();
 }
 open.onclick = () => {
  document.querySelector('#settings-panel')!.classList.add('hidden');
  document.querySelector('#settings')!.setAttribute('aria-expanded', 'false');
  dialog.showModal();
  render();
  if (!document.querySelector('#sun-toggle')!.getClientRects().length) search.focus();
  else title.focus({preventScroll: true});
 };
 back.onclick = goBack;
 dialog.querySelector<HTMLButtonElement>('#places-close')!.onclick = dismiss;
 dialog.oncancel = e => {
  e.preventDefault();
  dismiss();
 };
 search.oninput = () => {
  if (list.dataset.page !== 'search') history.at(-1)!.scroll = list.scrollTop;
  render(false);
 };
 dialog.onclick = e => {
  const r = dialog.getBoundingClientRect();
  if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom))
   dismiss();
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
