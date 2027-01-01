import {labels} from './labels';
import {roofMap} from './roofMap';

type MapData = {lake: string; roofs: [number, string][]};

const periods = [
 '',
 '',
 '1919–1945',
 '1946–1960',
 '1961–1970',
 '1971–1980',
 '1981–1985',
 '1986–1990',
 '1991–1995',
 '1996–2000',
 '2001–2005',
 '2006–2010',
 '2011–2015',
 '2016+'
];
const group = [5, 0, 1, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4];

export async function mount(host: HTMLElement, lang: keyof typeof labels, signal: AbortSignal) {
 if (signal.aborted) return;
 let data: MapData;
 try {
  const response = await fetch('/data/history-ages.json', {signal});
  if (!response.ok) throw Error('Age map unavailable');
  data = await response.json();
 } catch (error) {
  if (signal.aborted) return;
  throw error;
 }
 if (signal.aborted) return;
 const words = labels[lang];
 roofMap(host, lang, signal, {
  lake: data.lake,
  roofs: data.roofs.map(roof => roof[1]),
  colors: data.roofs.map(roof => group[roof[0]]),
  key: [words.before, periods[2], '1946–1980', '1981–2000', '2001+', words.unknown],
  describe(index) {
   const period = data.roofs[index][0];
   return words.title + ' · ' + ([words.unknown, words.before][period] ?? periods[period]);
  },
  words,
  notes: `<p>${words.note}</p>
 <small><a href="https://www.housing-stat.ch/fr/data/supply/public.html" target="_blank" rel="noopener">${words.source}</a> · © swisstopo · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">©&nbsp;OpenStreetMap</a></small>`
 });
}
