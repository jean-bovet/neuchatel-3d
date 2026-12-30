import {blocks1905} from '../blocks/plan.ts';

export const maps = [
 {
  title: 'Neuchâtel · Baedeker',
  year: '1905',
  href:
   'https://commons.wikimedia.org/wiki/File:Switzerland-_and_the_adjacent_portions_of_Italy,_Savoy,_and_Tyrol_-_handbook_for_travellers_(1905)_(14740475256).jpg',
  credit: 'Wagner & Debes · K. Baedeker · Emory University / Internet Archive Book Images',
  image: '/history/blocks/neuchatel-1905.webp',
  width: 1280,
  height: 853,
  paths: blocks1905.map(
   points => 'M' + points.map((p, i) => Math.round(p * (i % 2 ? 853 / 1364 : 1280 / 2048))).join(' ') + 'Z'
  ),
  note: {
   en: 'Orange blocks help place buildings by 1905, including along the Quai des Alpes. This guidebook plan groups houses together. Individual roofs follow the modern survey.',
   fr: 'Les îlots orange indiquent les secteurs bâtis en 1905, notamment le long du quai des Alpes. Ce plan de guide regroupe les maisons. Les toits suivent le relevé actuel.',
   de: 'Die orangefarbenen Blöcke zeigen die Bebauung um 1905, etwa am Quai des Alpes. Der Reiseführer fasst Häuser zusammen. Die einzelnen Dächer folgen der heutigen Vermessung.',
   it: 'Gli isolati arancioni indicano le zone edificate nel 1905, anche lungo il Quai des Alpes. La guida raggruppa le case. I singoli tetti seguono il rilievo moderno.'
  }
 }
];
