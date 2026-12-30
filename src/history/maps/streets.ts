// Atlas topographique de la Suisse, feuille 309 © swisstopo.
// Source pixels at 2 m/px in LV95. See docs/time-streets.md for crop origins.
const source =
 'https://wms.geo.admin.ch/?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=ch.swisstopo.hiks-siegfried&STYLES=&SRS=EPSG:2056&BBOX=2560000,1204100,2562400,1205700&WIDTH=1200&HEIGHT=800&FORMAT=image/png&TIME=';

export const maps = [
 {
  title: 'Atlas Siegfried · Neuchâtel',
  year: '1885',
  href: source + '1885',
  credit: '© swisstopo',
  image: '/history/streets/1885.webp',
  width: 1200,
  height: 800,
  paths: [
   'M32 585 L125 550 169 534 237 514 284 486 366 460 419 422 495 390 553 381',
   'M422 368 L465 382 495 390',
   'M422 368 L473 358 517 330 582 304 690 256 773 217 830 201 891 167',
   'M441 132 L438 185 444 213 456 227 475 234 533 235 554 228',
   'M554 228 L610 210 695 195',
   'M695 195 L734 186 817 174 900 164 943 159',
   'M122 632 L183 623 224 612 282 612 309 601 328 606',
   'M1035 365 L1060 330 1074 317 1127 301 1156 286 1198 251',
   'M1074 317 L1055 281 1054 258 1064 238 1100 213 1141 197 1155 182 1159 165',
   'M929 340 L978 318 1055 281',
   'M122 624 L142 594 166 571 190 553 228 532 344 481 439 447 540 407 593 388 650 355 771 289 872 241 973 192 1094 125 1199 73',
   'M0 609 L44 606 79 595 145 565 190 546 228 532'
  ],
  note: {
   en: 'The first sheet shows streets from Les Parcs to La Maladière and two western rail approaches. At this scale we follow corridors, not individual tracks.',
   fr: 'La première édition montre les rues des Parcs à la Maladière et deux accès ferroviaires à l’ouest. À cette échelle, on distingue les tracés mais pas chaque voie.',
   de: 'Die Erstausgabe zeigt Strassen von Les Parcs bis La Maladière und zwei Bahnzufahrten im Westen. Der Massstab erlaubt nur ungefähre Trassen.',
   it: 'La prima edizione mostra le strade dai Parcs alla Maladière e due accessi ferroviari da ovest. La scala permette di seguire i tracciati ma non i singoli binari.'
  }
 },
 {
  title: 'Atlas Siegfried · Les Parcs',
  year: '1901',
  href: source + '1901',
  credit: '© swisstopo',
  image: '/history/streets/1901.webp',
  width: 600,
  height: 400,
  paths: ['M215 224 L258 206 278 188 354 151 422 117'],
  note: {
   en: 'This revision shows the western stretch of Rue de la Côte. We use the map year as an estimate for when to show it.',
   fr: 'Cette révision montre la partie ouest de la rue de la Côte. Son apparition dans le modèle se fonde sur l’année de la carte.',
   de: 'Diese Ausgabe zeigt den westlichen Teil der Rue de la Côte. Im Modell erscheint er näherungsweise im Kartenjahr.',
   it: 'Questa revisione mostra il tratto occidentale di Rue de la Côte. Nel modello compare indicativamente nell’anno della carta.'
  }
 },
 {
  title: 'Atlas Siegfried · Le Rocher',
  year: '1918',
  href: source + '1918',
  credit: '© swisstopo',
  image: '/history/streets/1918.webp',
  width: 500,
  height: 300,
  paths: ['M30 186 L26 163 125 138 178 123 244 108 289 91 327 75 361 49'],
  note: {
   en: 'Above the station, the road now called Rue Georges-Auguste-Matile can be followed east. Parts were already visible in 1901.',
   fr: 'Au-dessus de la gare, on suit vers l’est l’actuelle rue Georges-Auguste-Matile. Certains tronçons étaient déjà visibles en 1901.',
   de: 'Oberhalb des Bahnhofs lässt sich die heutige Rue Georges-Auguste-Matile nach Osten verfolgen. Teile waren bereits 1901 sichtbar.',
   it: 'Sopra la stazione si segue verso est l’attuale Rue Georges-Auguste-Matile. Alcuni tratti erano già visibili nel 1901.'
  }
 }
];
