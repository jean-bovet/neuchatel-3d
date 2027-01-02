import type {BuildingRecord} from '../../buildings/buildingTypes';
import {firstYear} from '../era.ts';
import {roofs} from '../waterfront/trace.ts';
import {periods} from './periods.ts';
import {mapped1905} from './plan.ts';

export type Sample = (x: number, z: number) => number;
export type Span = [number, number, number]; // pivot, start, finish. Lost wings store pivot, removal, start.
// The survey's unnamed batch spans three disjoint buildings. Assign a
// complete triangle at a time so its vertices always rise together.
export function detailOwner(x: number) {
 return x > 0 ? '093E6F91' : x < -1150 ? 'E9E4A5C1' : '28218C26';
}
const ends = [1946, 1918, 1945, 1960, 1970, 1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015, 2023];

function groundDate(id: string, x: number, z: number, formed: Sample) {
 // Bains des Dames and a roof on posts straddle the water. Sample a
 // landward survey vertex instead of the open water inside their bounds.
 if (id === '5BAE9597') return formed(-637.422, 234.329);
 if (id === '5956C1F4') return formed(1516.549, -618.358);
 // The bare breakwater platform relies on today's custom offshore frame.
 if (id === 'AE690DB2') return 2100;
 return formed(x, z);
}

// Identified survey volumes, including conflicts with the register. See docs/time-blocks.md.
const landmarks: Record<string, number> = {
 '6394D8C1': 1771, // Hôtel DuPeyrou
 '1FE475E1': 1835, // Collège Latin
 '80CD4140': 1861, // Grand Hôtel Bellevue
 '6F677A00': 1853, // Terreaux nord
 '3157AE60': 1868, // Promenade
 '29CE5D1D': 1884, // Musée des Beaux-Arts
 A1974A12: 1886, // Académie, Premier-Mars 26
 '1C975425': 1893, // Terreaux sud
 '6AF6CE4B': 1896, // Hôtel des Postes
 C7349254: 1914, // Parcs
 CC85CE45: 1936 // Station
};

// Scene transitions, not exact construction dates. See docs/history-dates.md.
// Level 1 covers site and period evidence. A lower bound alone stays illustrative.
const sites: Record<string, [number, number, 0 | 1 | 2]> = {
 // Dated in the commentary on Berthoud's plan and in the city histories. See docs/history-1769.md.
 '97F2F73B': [1724, 1732, 2], // Maison de Charité, today's Hôtel communal
 '846285EB': [1730, 1731, 2], // Chaussée de la Boine 1
 CADFD295: [firstYear - 2, firstYear - 1, 1], // Place des Halles 13, drawn as it stands today
 '5553B41E': [1719, 1720, 1], // Upper granary, later altered
 '88F6E65A': [1855, 1856, 1], // Terreaux 7
 BC66B244: [1898, 1905, 1], // Hôpital 2
 F528C715: [1904, 1905, 1], // Faubourg de l’Hôpital 13
 '2CFCB142': [1900, 1905, 1], // Occupied frontage at the Terreaux corner
 DF068DD9: [1900, 1905, 1],
 '093E6F91': [1957, 1959, 1], // Promenade Sud
 '196428F6': [1859, 1871, 1], // Providence complex
 '9C41C291': [1930, 1931, 1], // After the Desor group retires
 '3330D657': [1971, 1976, 0] // After demolition of the Clinique du Crêt
};
// Permits to the 1905 plan, rue des Beaux-Arts.
for (const id of ['70890BBB', '3B747521']) sites[id] = [1892, 1905, 1];
for (const id of ['48ACCF85', '72E65E2A', 'ED34B382', '35BBB7B0']) sites[id] = [1894, 1905, 1];
sites['491B8AF8'] = [1893, 1905, 1];
sites.A33A6F6D = [1889, 1905, 1];
// Dated photographs, site evidence only. Both rises are estimates.
sites['700EBF3C'] = [1889, 1894, 1]; // Brewery on the Evole shore about 1894, its long range by 1919
sites['60927937'] = [1914, 1919, 1]; // Yard wall of the Parcs school, after the school and by the 1919 aerials
// Surveyed blocks on the footprint of lost works that dated photographs still show.
// Not before the last modelled year of what stood there. Site evidence, and each
// five-year rise is an estimate. See docs/history-dates.md.
for (const id of ['3DB4A421', 'DE872D76']) sites[id] = [1967, 1972, 1]; // Gasworks
sites['2BFA7989'] = [1947, 1952, 1]; // Brickworks sheds
sites['03C5CF25'] = [2010, 2015, 1]; // Former Maladière school

// Approximate occupied centre and the line of Faubourg de l'Hôpital.
function settled(x: number, z: number) {
 const core = ((x + 45) / 245) ** 2 + ((z + 125) / 157) ** 2 <= 1;
 return core || (x > 130 && x < 510 && Math.abs(z + 0.57 * x + 45) < 41);
}

// Optional output in the same order as spans, including supports.
// 0 illustrative, 1 period or site evidence, 2 documented year or construction.
export function timelines(records: BuildingRecord[], dates: number[], formed: Sample, confidence?: number[]) {
 const spans = new Map<string, {span: Span; level: number}>();
 let i = 0;
 for (const {
  id,
  bounds: [x, y, z, right, , bottom]
 } of records) {
  if (id.endsWith('-posts')) continue;
  const key = id.slice(3, 11);
  const registered = dates[i++];
  const range = registered === 0 ? periods.get(key) : undefined;
  const date = landmarks[key] ?? range?.[0] ?? registered;
  const east = (x + right) / 2,
   south = (z + bottom) / 2,
   land = groundDate(key, east, south, formed);
  let level = date > 13 ? 2 : date ? 1 : 0;
  let start = 1848,
   finish = 1849;
  const site = sites[key];
  if (id === 'ID_' && registered === 0) {
   // Conservative fallback if a supporting building is unavailable.
   start = 1959;
   finish = 1960;
  } else if (key === 'A668447E' && registered === 13) {
   // Convert's documented pavilion. Later refits do not date the original structure.
   start = 1911;
   finish = 1912;
   level = 2;
  } else if (site && registered <= 1) {
   [start, finish, level] = site;
  } else if (date === 0 && /^ID_(A6268BFB|8ADE609D)/.test(id)) {
   level = 2;
   start = 2004;
   finish = 2007;
  } else if (key === '35A37B06' && date === 2) {
   // Opening of the yard, not a date for the surviving shed.
   start = 1922;
   finish = 1923;
  } else if (key === '204BD7AD') {
   // Tour de Diesse predates the register match of 1902. Site evidence only.
   level = 1;
   start = firstYear - 2;
   finish = firstYear - 1;
  } else if (date > 13) {
   // Hôtel DuPeyrou was built from 1764 to 1771, so it is unfinished when the timeline begins.
   start =
    key === '6394D8C1'
     ? 1764
     : key === 'A0920B58'
       ? 1897
       : key === '80CD4140'
         ? 1859
         : key === '9F4BE420'
           ? 1784
           : date - 1;
   finish = date;
  } else if (date >= 2 || !settled(east, south)) {
   // Spread the starts inside the interval. This phase is illustrative, never a date.
   const mapped = date <= 1 && mapped1905(east, south);
   if (mapped) level = 1;
   const low = date === 1 ? 1850 : mapped ? 1880 : date < 3 ? 1918 : Math.max(1946, ends[date - 1]);
   const width = (mapped ? 1905 : ends[range?.[1] ?? date]) - low;
   const duration = date < 3 ? 5 : width * 0.4;
   const phase = (parseInt(id.slice(3, 7), 16) || 0) / 65535;
   start = low + (width - duration) * phase;
   finish = start + duration;
  } else if (
   /^(02354E57|477FA45B|FE97E6CD|92D1257E|D786B0F8|7DB14BD6|71DF81EE)$/.test(key) ||
   (date === 1 && east >= -250 && east <= 185 && south >= -230 && south <= -45)
  ) {
   // Carry the castle, lower town and Temple-Neuf neighbourhood back from
   // Moritz. Keep the outer streets at the later observation. These are
   // occupancy proxies, including the Halles returns south of the old cutoff.
   level = 1;
   finish = east < 35 || (east < 135 && south > -200) ? firstYear - 1 : 1829;
   start = finish - 1;
  }
  if (key === '098EA1CA' && start < 1947) {
   // The brickworks kiln stands here on 9 May 1946. The register period 1946–60 is kept.
   finish += 1947 - start;
   start = 1947;
  }
  if (land > 1700 && land >= finish) level = 0;
  start = Math.max(start, land);
  spans.set(id, {span: [y, start, Math.max(finish, start + 1)], level});
 }
 if (i !== dates.length) throw Error('Survey dates');
 if (confidence) confidence.length = records.length;
 return records.map(({id, bounds}, index) => {
  const parent = spans.get(id.replace(/-posts$/, ''));
  if (!parent) throw Error('Survey parent');
  if (confidence) confidence[index] = parent.level;
  const span = parent.span;
  span[0] = Math.min(span[0], bounds[1]);
  return span;
 });
}

const c = Math.cos((32.4 * Math.PI) / 180),
 s = Math.sin((32.4 * Math.PI) / 180);
export function local(u: number, v: number): [number, number] {
 return [120 + c * u + s * v, -15 - s * u + c * v];
}

// Trace indices screened against projected survey polygons. See docs/time-blocks.md.
export const wings = [4, 5, 6, 7, 8, 9, 11, 19, 20, 21, 22, 23, 24, 25].map(index => {
 const [u, v, w, d, eaves, rise] = roofs[index];
 return {index, u, v, w, d, eaves, rise};
});
