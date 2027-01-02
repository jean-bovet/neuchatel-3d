import {roofMap} from '../history/ages/roofMap';
import {words} from './words';
import './coverage.css';

// Which buildings have their real front: one colour per state, from the list
// kept in docs/notes/buildings.json. A page of its own, so the viewer's
// startup carries none of it. See docs/buildings.md.
type Row = [state: number, issue: number, ...where: (number | string)[]];
type Gone = [name: string, built: string, demolished: string, moved: number, source: string, path: string];
type Status = {
 streets: string[];
 rows: Row[];
 built: (number | string)[];
 sources: Record<string, string>;
 demolished: Gone[];
};
type Outlines = {lake: string; roofs: [number, string][]};

const noAddress = 5;
// The register's periods from the second on. The first is before 1919, the last still open.
const periods =
 '1919–1945 1946–1960 1961–1970 1971–1980 1981–1985 1986–1990 1991–1995 1996–2000 2001–2005 2006–2010 2011–2015';
const tongues = Object.keys(words) as (keyof typeof words)[];
const known = (code?: string | null) => tongues.find(tongue => tongue === code?.split('-')[0].toLowerCase());
const asked = new URLSearchParams(location.search).get('lang');
// The viewer shows this same page in a window over the city.
const frame = window.frameElement?.closest('dialog');
const lang =
 known(asked) ??
 (frame && known(frame.ownerDocument.documentElement.lang)) ??
 navigator.languages.map(known).find(Boolean) ??
 'en';
const text = words[lang];
document.documentElement.lang = lang;
document.title = 'Neuchâtel 3D · ' + text.title;

if (frame) {
 document.body.classList.add('embedded');
 addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  event.preventDefault();
  frame.close();
 });
}

const main = document.createElement('main');
main.innerHTML = `<header><div><h1>${text.title}</h1><p>${text.intro}</p></div><a href="/">${text.city}</a></header>
<div class="tools"><label>${text.street} <select disabled><option value="">${text.all}</option></select></label>
<label><input type="checkbox" disabled> ${text.gone}</label>
<strong role="status"></strong></div><div class="map"></div>`;
document.body.append(main);
const host = main.querySelector<HTMLElement>('.map')!;
const select = main.querySelector('select')!;
const gone = main.querySelector('input')!;
const total = main.querySelector('strong')!;

const number = (n: number) => n.toLocaleString('de-CH');

async function json<T>(name: string): Promise<T> {
 const response = await fetch('/data/' + name + '.json');
 if (!response.ok) throw Error(name + ' unavailable');
 return response.json();
}

async function load() {
 const [{lake, roofs}, {streets, rows, built, sources, demolished}] = await Promise.all([
  json<Outlines>('history-ages'),
  json<Status>('building-status')
 ]);
 const colors = rows.map(row => (row.length > 2 ? row[0] : noAddress));
 const onStreet = streets.map((): number[] => []);
 rows.forEach((row, i) => {
  for (let j = 2; j < row.length; j += 2) {
   const street = row[j];
   if (typeof street === 'number' && onStreet[street].at(-1) !== i) onStreet[street].push(i);
  }
 });
 const count = (indices: number[]) =>
  text.count
   .replace('{done}', number(indices.filter(i => colors[i] === 1).length))
   .replace('{all}', number(indices.length));

 /** "Rue du Seyon 5, Rue du Trésor 7", or the name of a building without an address. */
 function where([, , ...parts]: Row) {
  if (typeof parts[0] === 'string') return parts[0];
  const names: string[] = [];
  for (let i = 0; i < parts.length; i += 2) {
   const street = streets[parts[i] as number];
   if (i && parts[i] === parts[i - 2]) names[names.length - 1] += ', ' + parts[i + 1];
   else names.push(street + ' ' + parts[i + 1]);
  }
  return names.join(' · ');
 }
 /** "before 1919", "1784–1790", "by 1769": a register period or year, or a documented date. */
 function when(date: number | string) {
  if (typeof date === 'number')
   return date > 13 ? String(date) : date === 1 ? text.first : date === 13 ? text.last : periods.split(' ')[date - 2];
  if (date[0] === '≤') return text.by.replace('{year}', date.slice(1));
  if (date[0] === '>') return text.after.replace('{year}', date.slice(1));
  return date;
 }
 const builtLine = (date: number | string) => (date ? text.built.replace('{date}', when(date)) : text.undated);
 function link(line: HTMLElement, href: string, label: string) {
  const a = document.createElement('a');
  a.href = 'https://github.com/jean-bovet/neuchatel-3d/' + href;
  a.target = '_blank';
  a.rel = 'noopener';
  a.textContent = label;
  const part = document.createElement('span');
  part.className = 'issue';
  part.append('(', a, ')');
  line.append(' ', part);
 }
 /** The name, then what is known about it. A phone gives each its own line. */
 function entry(name: string) {
  const line = document.createElement('span');
  const facts = document.createElement('span');
  facts.className = 'facts';
  if (!name) facts.className += ' alone';
  line.append(name, facts);
  return {line, facts};
 }
 function describeGone(index: number) {
  const [name, start, end, moved, source] = demolished[index];
  const {line, facts} = entry(name);
  const last = end ? (moved ? text.moved : text.demolished).replace('{date}', when(end)) : text.unknownEnd;
  facts.append(builtLine(start) + ' · ' + last);
  link(facts, 'blob/main/' + source, text.reference);
  return line;
 }
 function describe(index: number) {
  const row = rows[index];
  const {line, facts} = entry(where(row));
  facts.append(builtLine(built[index]));
  if (sources[index]) link(facts, 'blob/main/' + sources[index], text.reference);
  facts.append(' · ' + text.states[colors[index]]);
  if (row[1]) link(facts, 'issues/' + row[1], text.issue + '\u00a0' + row[1]);
  return line;
 }
 const tally = (state: number) => number(colors.filter(c => c === state).length);
 const map = roofMap(host, lang, new AbortController().signal, {
  lake,
  roofs: roofs.map(roof => roof[1]),
  colors,
  key: text.states.map((name, state) => name + ' · ' + tally(state)),
  describe,
  words: text,
  notes: `<small>${text.source} · © swisstopo · <a href="https://www.housing-stat.ch/fr/data/supply/public.html" target="_blank" rel="noopener">${text.register}</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">©&nbsp;OpenStreetMap</a></small>`,
  className: 'coverage',
  gone: {paths: demolished.map(d => d[5]), describe: describeGone}
 });
 gone.disabled = false;
 gone.onchange = () => map.showGone(gone.checked);
 const addressed = colors.flatMap((c, i) => (c === noAddress ? [] : [i]));
 streets.forEach((name, i) => select.add(new Option(name, String(i))));
 select.disabled = false;
 // The address bar keeps the chosen street, so an issue can link to it.
 function choose() {
  const street = streets.indexOf(decodeURIComponent(location.hash.slice(1)));
  select.value = street < 0 ? '' : String(street);
  total.textContent = count(street < 0 ? addressed : onStreet[street]);
  if (street < 0) map.reset();
  else map.show(onStreet[street], text.hint);
 }
 select.onchange = () => {
  history.replaceState(null, '', '#' + (select.value && encodeURIComponent(streets[+select.value])));
  choose();
 };
 addEventListener('hashchange', choose);
 choose();
}

function start() {
 host.replaceChildren();
 load().catch(() => {
  const status = document.createElement('p');
  status.setAttribute('role', 'alert');
  status.textContent = text.failed + ' ';
  const retry = document.createElement('button');
  retry.textContent = text.retry;
  retry.onclick = start;
  status.append(retry);
  host.replaceChildren(status);
 });
}
start();
