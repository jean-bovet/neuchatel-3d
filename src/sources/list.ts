// One line per source of the historical reconstruction: date, document,
// the institution that holds or publishes it, what the model takes from it
// (en, fr, de, it) and a link to the holder's own record, empty for a
// document known only from a printed book. No scan is served from these lines. docs/sources.md records the terms read for each.
type Row = [
 year: string,
 name: string,
 holder: string,
 use: [en: string, fr: string, de: string, it: string],
 href: string
];
const notice = 'https://imagesdupatrimoine.ch/notices/';
const commons = 'https://commons.wikimedia.org/wiki/';
const city = 'Archives de la Ville de Neuchâtel';
const book = 'P. Allanfranchini';

export const documents: Row[] = [
 [
  '1011',
  'Novum castellum · acte de Rodolphe III',
  'Archives départementales de l’Isère · 1G11',
  [
   'First written mention of the town',
   'Première mention écrite de la ville',
   'Erste schriftliche Erwähnung der Stadt',
   'Prima menzione scritta della città'
  ],
  notice + 'la-premiere-mention-ecrite-de-neuchatel/'
 ],
 [
  '1642',
  'Matthäus Merian · vue de Neuchâtel',
  'MahN · H 840',
  ['The town around 1650', 'La ville vers 1650', 'Die Stadt um 1650', 'La città intorno al 1650'],
  notice + 'premiere-vue-connue-de-neuchatel/'
 ],
 [
  '1769',
  'Jean-Jacques Berthoud · plan à vol d’oiseau',
  'MahN · H 1151',
  [
   'Gates, towers and roofs in 1769',
   'Portes, tours et toits en 1769',
   'Tore, Türme und Dächer 1769',
   'Porte, torri e tetti nel 1769'
  ],
  'https://collections.mahn.ch/fr/notice/h-1151-plan-de-la-ville-et-faubourg-de-neuchatel-pris-a-vol-d-oiseau-dans-la-hauteur-du-cote-de-serrieres-75969903-6ffd-4c0c-80bb-dcc599d40a77'
 ],
 [
  '1776',
  'David Colin · plan géométrique · J. Bujard, fig. 1',
  city,
  ['Streets and shore in 1776', 'Rues et rive en 1776', 'Strassen und Ufer 1776', 'Strade e riva nel 1776'],
  'https://books.ub.uni-heidelberg.de/propylaeum/catalog/view/1281/2203/106912'
 ],
 [
  '1776',
  'David Colin · Place des Halles (PDF)',
  city + ' · Ph. de Reynier',
  ['Place des Halles in 1776', 'La place des Halles en 1776', 'Place des Halles 1776', 'Place des Halles nel 1776'],
  'https://www.montmollin.ch/pub/genealogie/Reynier.pdf#page=32'
 ],
 [
  '1776',
  'David Colin · Promenade DuPeyrou (PDF)',
  city + ' · C. Piguet, INSA',
  [
   'Promenade DuPeyrou in 1776',
   'La promenade DuPeyrou en 1776',
   'Promenade DuPeyrou 1776',
   'Promenade DuPeyrou nel 1776'
  ],
  'https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf#page=42'
 ],
 [
  '1820–1861',
  'Estampes de Neuchâtel',
  'Bibliothèque nationale suisse',
  [
   'Views of the port and the town',
   'Vues du port et de la ville',
   'Ansichten von Hafen und Stadt',
   'Vedute del porto e della città'
  ],
  commons + 'Category:CH-NB-Neuenburg_(Kanton)'
 ],
 [
  '1826',
  'Ch. Renard, J. Colin · plan de la ville',
  'MahN · ' + book + ', p. 8',
  [
   'Bathing pier east of the port',
   'Jetée des bains à l’est du port',
   'Badesteg östlich des Hafens',
   'Pontile dei bagni a est del porto'
  ],
  ''
 ],
 [
  '1838–1845',
  'Carte de la principauté · J. F. Ostervald',
  'SITN',
  ['Shore and port around 1850', 'Rive et port vers 1850', 'Ufer und Hafen um 1850', 'Riva e porto intorno al 1850'],
  'https://sitn.ne.ch/geoshop2_api/metadata/carte_ostervald/html/'
 ],
 [
  '1860',
  'Carte Dufour · feuille XII',
  'swisstopo',
  [
   'Shape of the port after the quay works',
   'Forme du port après les travaux des quais',
   'Hafenform nach dem Kaibau',
   'Forma del porto dopo i lavori alle banchine'
  ],
  'https://map.geo.admin.ch/#/map?lang=fr&center=2561808,1204712&z=15&layers=ch.swisstopo.hiks-dufour'
 ],
 [
  '1861',
  'L. Mayor-Déglon · plan topographique',
  'Collection privée · ' + book + ', p. 8',
  ['Streets open by 1861', 'Rues ouvertes en 1861', 'Strassen, die 1861 bestehen', 'Strade aperte nel 1861'],
  ''
 ],
 [
  '1867–1930',
  'Photographies du port',
  'Archives de l’État de Neuchâtel',
  ['Views of the port', 'Vues du port', 'Ansichten des Hafens', 'Vedute del porto'],
  commons + 'Category:Media_published_by_Archives_de_l%27Etat_de_Neuch%C3%A2tel'
 ],
 [
  '1869–1872',
  'R. Offenhäuser · plan d’après le cadastre',
  book + ', p. 10–11',
  [
   'Hillside streets and sidings by 1872',
   'Rues du coteau et voies de gare en 1872',
   'Hangstrassen und Bahngleise 1872',
   'Vie della collina e binari nel 1872'
  ],
  ''
 ],
 [
  '1885–1918',
  'Atlas Siegfried · feuille 309',
  'swisstopo',
  [
   'When streets and railways appear',
   'Apparition des rues et des voies ferrées',
   'Entstehung von Strassen und Bahnlinien',
   'Comparsa di strade e ferrovie'
  ],
  'https://www.swisstopo.admin.ch/fr/carte-historique'
 ],
 [
  '1905',
  'Plan de Neuchâtel · Baedeker',
  'Emory University · Internet Archive',
  ['Built-up blocks in 1905', 'Îlots bâtis en 1905', 'Bebaute Blöcke 1905', 'Isolati edificati nel 1905'],
  'https://archive.org/stream/02491087.5441.emory.edu/02491087_5441#page/n370/mode/1up'
 ],
 [
  '1919 / 1925',
  'Walter Mittelholzer · vues aériennes',
  'ETH-Bibliothek Zürich, Bildarchiv',
  [
   'Gasworks, brickworks and cove at La Maladière',
   'Usine à gaz, tuilerie et anse de la Maladière',
   'Gaswerk, Ziegelei und Bucht an der Maladière',
   'Gasometro, fornace e insenatura della Maladière'
  ],
  commons + 'Category:ETH-BIB_Mittelholzer-Inland_flights_-_NE'
 ],
 [
  '1946',
  'SWISSIMAGE HIST 1946',
  'swisstopo',
  [
   'Port, shore and lost buildings in 1946',
   'Port, rive et bâtiments disparus en 1946',
   'Hafen, Ufer und verschwundene Gebäude 1946',
   'Porto, riva ed edifici scomparsi nel 1946'
  ],
  'https://www.swisstopo.admin.ch/en/orthoimage-swissimage-hist-1946'
 ]
];

export const studies: Row[] = [
 [
  '2010',
  'Jean-Pierre Jelmini · Neuchâtel 1011–2011 (PDF)',
  'Ville de Neuchâtel',
  [
   'Dates and history of buildings',
   'Dates et histoire des bâtiments',
   'Daten und Geschichte der Gebäude',
   'Date e storia degli edifici'
  ],
  'https://www.neuchatelville.ch/fileadmin/sites/ne_ville/fichiers/Sortir_et_decouvrir/Livre_millenaire_jelmini_-_Complet.pdf'
 ],
 [
  '',
  'Claire Piguet · INSA Neuchâtel (PDF)',
  'Inventaire suisse d’architecture 1850–1920',
  [
   'Streets and buildings, 1850–1920',
   'Rues et bâtiments, 1850–1920',
   'Strassen und Gebäude, 1850–1920',
   'Strade ed edifici, 1850–1920'
  ],
  'https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf'
 ],
 [
  '',
  'Patrice Allanfranchini · Neuchâtel 1642–1942',
  'Trois siècles d’iconographie · livre imprimé',
  [
   'Gates, houses and three town plans',
   'Portes, maisons et trois plans de ville',
   'Tore, Häuser und drei Stadtpläne',
   'Porte, case e tre piante della città'
  ],
  ''
 ],
 [
  '2014',
  'J. Amossé, J.-P. Jelmini et al. · Mille ans d’extension urbaine',
  'Université de Neuchâtel',
  [
   'A thousand years of urban growth',
   'Mille ans d’extension urbaine',
   'Tausend Jahre Stadtentwicklung',
   'Mille anni di espansione urbana'
  ],
  'https://libra.unine.ch/handle/123456789/29542'
 ],
 [
  '',
  'Images du patrimoine · Le port',
  'Société d’histoire et d’archéologie du canton de Neuchâtel',
  [
   'The port before the Jura water correction',
   'Le port avant la correction des eaux du Jura',
   'Der Hafen vor der Juragewässerkorrektion',
   'Il porto prima della correzione delle acque del Giura'
  ],
  notice + 'le-port-de-neuchatel-avant-la-correction-des-eaux-du-jura/'
 ],
 [
  '',
  'Registre fédéral des bâtiments et des logements',
  'Office fédéral de la statistique',
  [
   'Construction period of each building',
   'Période de construction de chaque bâtiment',
   'Bauperiode jedes Gebäudes',
   'Periodo di costruzione di ogni edificio'
  ],
  'https://www.housing-stat.ch/fr/data/supply/public.html'
 ]
];
