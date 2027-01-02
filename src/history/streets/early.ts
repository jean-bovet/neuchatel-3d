import {firstYear} from '../era.ts';

// Approximate corridors on today's OSM network. See docs/time-streets.md.
// One path per approach, with separate selections inside the station.
const main = new Set([
 32030607, 1104398010, 1104398011, 32030604, 1104427590, 507897170, 1104427583, 1104427581, 32115122, 43805003,
 43805002, 184485811, 580054988, 26253736, 26253735, 49689310, 49689313, 1071302088, 35545993, 1271585757, 32113632,
 49695772, 1219093732, 1219093728, 230328438, 184331530, 579953620, 35567629, 1222936426, 1052201880, 37300269,
 1222936421, 1150956390, 1150954583, 1150954582, 37300268, 1150954567, 1150954568, 37136794
]);
const jura = new Set([35536176, 24515111, 1218245297, 150133740, 507891443, 1218245296, 507891442]);
const berne = new Set([
 // South side of the station, branching at Sablons and joining the eastern approach.
 35567923, 1071302089, 1271585758, 35567918, 32113640, 1219093736, 1219093726, 507898316, 57690879, 579953609, 35567625,
 32479117, 1222936422, 32479116, 37300263, 37300262, 49771174, 49771175, 1043513366, 33900010, 27821782
]);

// Multiple lines are legible in the station throat. Use connected strands,
// not individual turnout dates or an inferred number of platforms.
const yard = new Set([
 35545992, 32113634, 1219093731, 579953623, 27838825, 1219093730, 32539143, 49689316, 1219093733, 33828813, 35567579,
 32113630, 1219093734, 32113628, 230328441
]);
const laterYard = new Set([
 32113624,
 1052497422, // western fan to the Bern approach, HIST 1946
 35567917,
 1219093735,
 1219093727,
 1219093723,
 380141987,
 184331533,
 1219093722,
 34784938,
 35567684,
 35567632,
 35567577,
 1219093729,
 35567576,
 579953613,
 57690878
]);

const oldTown = new Set([
 'Grand Rue',
 'Rue du Château',
 'Rue de la Collégiale',
 'Escalier du Château',
 'Rue du Pommier',
 // The only way down to the Coq-d'Inde before the ramp of 1776. See docs/history-1769.md.
 'Ruelle Bellevaux',
 'Rue des Moulins',
 'Rue du Trésor',
 'Rue du Neubourg',
 'Rue des Chavannes',
 'Rue du Temple-Neuf',
 'Rue du Concert',
 'Rue de l’Hôpital',
 "Rue de l'Hôpital",
 "Rue de l'Hôtel-de-Ville",
 'Rue de la Promenade-Noire',
 "Rue du Coq-d'Inde",
 'Rue Fleury',
 "Rue de l'Ancien-Hôtel-de-Ville",
 'Rue des Poteaux',
 'Rue de Flandres',
 'Rue de la Treille',
 'Rue Saint-Maurice',
 'Rue Saint-Honoré',
 'Ruelle des Chaudronniers',
 'Faubourg du Lac',
 "Faubourg de l'Hôpital"
]);
const core = new Set([
 'Place des Halles',
 'Rue du Seyon',
 'Rue du Râteau',
 'Rue de la Raffinerie',
 'Rue de la Balance',
 'Rue des Epancheurs',
 'Rue du Bassin',
 'Rue Pury',
 'Rue du Môle',
 "Rue de la Place-d'Armes",
 'Rue du Tertre',
 'Rue Louis-Favre',
 "Rue de l'Orangerie",
 'Rue des Terreaux',
 'Rue des Bercles',
 'Rue des Fausses-Brayes',
 "Rue de l'Ecluse",
 "Rue de l'Evole",
 'Rue de Prébarreau',
 'Chaussée de la Boine',
 'Rue des Sablons',
 'Rue des Fahys',
 'Vy-d’Etra',
 "Vy-d'Etra"
]);
const station = new Set(['Avenue de la Gare', 'Faubourg de la Gare', 'Place de la Gare']);
const gardens = new Set(['Avenue DuPeyrou', 'Rue de la Serre', 'Avenue Jean-Jacques-Rousseau']);
const eastern = new Set(['Rue des Beaux-Arts', 'Rue Jean-Jacques-Lallemand', 'Rue du Musée', 'Quai Léopold-Robert']);

// Sheet 309 © swisstopo. Selected OSM segments in trace order (see maps/streets).
// The atlas establishes coverage by an edition, not the date a street was built.
const first = new Set([
 170086731,
 1528439088,
 1314736879,
 1528439087,
 170086740,
 24960084, // Parcs
 27158014, // Comba-Borel
 27157858,
 49508397, // Côte
 32115356,
 1239579693, // Plan
 149115308, // Cassarde
 53179419,
 334749229,
 153869147,
 151411832,
 31799297, // Rocher
 1348954281,
 31775653, // Saint-Nicolas
 26198069, // Maladière
 32765027,
 160034761,
 35479274, // Clos-Brochet
 32765025,
 1144936884 // Vieux-Châtel
]);
const revised = new Set([174539307, 1314965753, 32904657, 32904659, 35683187, 1067613129]); // Matile
// The ways each edition's gallery trace follows, whatever year a way now opens:
// an earlier plan can show a street before the atlas does.
export const sheet309: Record<string, Set<number>> = {1885: first, 1901: new Set([37884642]), 1918: revised};

// 1901 atlas, with the central grid cross-checked on the Baedeker plate.
const atlas = new Set([
 'Rue de Neuchâtel',
 'Rue des Draizes',
 'Rue des Charmettes',
 'Rue du Châtelard',
 'Avenue des Cadolles',
 'Route de Chaumont',
 'Rue de la Chapelle',
 'Rue des Deurres',
 'Rue des Usines',
 'Rue de Tivoli',
 'Rue de Port-Roulant',
 'Rue du Clos-de-Serrières',
 'Rue des Poudrières',
 'Chemin de Trois-Portes',
 'Rue de la Main',
 'Rue Jehanne-de-Hochberg',
 'Chemin de Maujobia',
 'Chemin des Pavés',
 'Chemin de la Boine',
 'Chemin du Pertuis-du-Sault',
 'Ruelle Vaucher',
 'Ruelle du Port',
 'Rue Jacques-Louis-de-Pourtalès',
 'Quai Philippe-Godet',
 'Rue des Saars',
 'Rue de Monruz',
 'Avenue des Portes-Rouges',
 "Rue de l'Observatoire",
 'Avenue du Mail'
]);
const atlasLinks = new Set([
 // Plan to Pierre-à-Bot and the gorge, choosing one side at split approaches.
 35780312,
 1341062783,
 1379253526,
 743135843,
 373754459,
 1141513305,
 694341693,
 1314965756,
 743135844,
 1314965760,
 558054002,
 1318436542,
 1314965766,
 1318436541,
 37300809,
 1250283209,
 1244035790,
 33163758,
 375524289,
 1528264910, // continuation beyond the Parcs gallery window
 1288889760,
 1315001050,
 1314529700,
 462387173,
 1291294362,
 36136301,
 462388804,
 39267344,
 1312964410,
 1312964411,
 48049123,
 26094515,
 866753938,
 113470166,
 1315025727,
 1314736926,
 835810338,
 706206933,
 625279389,
 1315025726,
 1315025725,
 321474664,
 649292539,
 1315025724,
 1315025723,
 471108666,
 36337155,
 240451942,
 35479275,
 35683186,
 151411829,
 151411835,
 35683185,
 34374795,
 37549717,
 865754562,
 865754557,
 48050660,
 39753035,
 865754559,
 44032713,
 46734948,
 53179418,
 866753941,
 886346845,
 1314965775
]);

// Additional corridors recognizable on SWISSIMAGE HIST 1946.
const aerial = new Set([
 'Rue des Brévards',
 'Rue Auguste-Bachelin',
 'Rue Arnold-Guyot',
 'Rue Charles-Knapp',
 'Rue de la Rosière',
 'Rue des Acacias',
 'Rue du Verger-Rond',
 'Rue du Crêt Taconnet',
 'Rue Edmond-de-Reynier',
 'Rue de Gibraltar',
 'Avenue de Bellevaux',
 'Rue Jaquet-Droz',
 'Rue de Maillefer',
 'Rue de Beauregard',
 'Rue de Grise-Pierre',
 'Rue des Amandiers',
 'Rue des Battieux',
 'Rue de la Perrière',
 'Rue du Tombet',
 'Rue de Bourgogne',
 'Rue des Troncs',
 'Rue des Noyers',
 'Rue du Suchiez'
]);

// Shown on two town plans, as first observations: the street may be older.
// L. Mayor-Déglon, April 1861, and R. Offenhäuser, from the land-register survey
// of 1869–72. Read on photographs of the printed plans, each way checked along
// its length. See docs/history-plans-1826-1872.md.
const plan1861 = new Set([
 244346896,
 39361755, // Musée
 44032713,
 46734948,
 53179418,
 866753941, // Place du Port, today Numa-Droz
 26094515,
 866753938,
 113470166,
 1315025727,
 1314736926, // north quay of the port, today the west of Premier-Mars
 27158014, // Comba-Borel
 24959458,
 37884640, // Chemin de la Boine
 34374797, // Petit-Catéchisme
 160034761,
 32765027,
 35479274, // Clos-Brochet
 32765025,
 1144936884, // Vieux-Châtel
 26198069,
 240451942, // Maladière
 35479275 // Gibraltar, lower part
]);
const plan1872 = new Set([
 27157858,
 49508397, // Côte, absent in 1861
 149115308, // Cassarde
 32115356,
 1239579693, // Plan
 34373845, // Pavés
 53179419,
 334749229,
 153869147,
 151411832,
 31799297, // Rocher
 24959919,
 1149633895,
 34374798,
 476397010,
 27157861,
 31739211,
 76761680, // Pertuis-du-Sault, below the forest
 44680663, // Maujobia
 170086731,
 1528439088,
 1314736879,
 1528439087,
 170086740,
 24960084,
 1288889760,
 1528264910,
 1315001050,
 1314529700,
 462387173,
 1291294362,
 865754562, // Parcs, to Vauseyon
 1348954281,
 31775653, // Saint-Nicolas
 39267343,
 462388807,
 43094160,
 1583599725, // Poudrières
 1315428528,
 31775587, // Trois-Portes
 35833463, // Main
 27654157, // Port-Roulant
 30573024 // Tivoli, east part
]);

// Whole-way observation bounds, not dates for other parts of a named street.
// LUBIS 9 May 1946, © swisstopo. See the three windows in docs/time-streets.md.
const may1946 = new Set([
 43922516, 865754595, 111648395, 111648398, 373750006, 272460662, 45898875, 363766837, 33282302, 1036979080, 1036979081,
 1036979082, 1036979084, 1036979085, 1036979086, 1036979087, 948727032,
 // Third pass: Cité-de-l'Ouest, Clos-des-Auges, Sorcière, the southern
 // Immobilière flight and Max-Meuron.
 464080265, 221351397, 214802701, 111648397, 32018573
]);
// Sheet 309, first edition of 1885, outside the gallery traces: the street
// between the two Vieux-Châtel rows. Petit-Pontarlier (32148543) is on the
// same sheet and Fornel (26699603) on the 1946 frame. Both wait for a strip
// that follows their walled banks. See docs/time-streets.md.
const sheet1885 = new Set([39350388]);

export function opening({kind, name = '', id = 0}: {kind: string; name?: string; id?: number}) {
 if (kind === 'rail') {
  if (main.has(id)) return 1859;
  if (jura.has(id)) return 1860;
  // Several parallel tracks and sheds on the cadastral plan of 1869–72.
  if (yard.has(id)) return 1872;
  if (berne.has(id)) return 1901;
  if (laterYard.has(id)) return 1946;
  return undefined;
 }
 if (kind === 'archive') return 1900;
 if (name === 'Passerelle du Millénaire') return 2013;
 if (name === "Passerelle de l'Utopie") return 1991;
 if ([948721160, 995331939, 32539309].includes(id)) return 2007;
 if (kind === 'service' || kind === 'cycleway' || kind.endsWith('_link')) return undefined;
 // Homonyms at Peseux, today's station plaza polygons and duplicate pavements.
 if ([35473261, 35474156, 235894232, 823582228, 1149092672].includes(id)) return undefined;
 if (id === 1051836612) return 1901;
 if (plan1861.has(id)) return 1861;
 if (plan1872.has(id)) return 1872;
 // Quay walk on Ostervald, then Coulon and Petit-Catéchisme in Baedeker.
 if (id === 39750461) return 1850;
 if ([27350417, 1007358191, 34374797, 35431604, 1125608208].includes(id)) return 1905;
 // LUBIS 16 August 1935: two cross streets, works access, quay and the Môle walk.
 if ([32538643, 32538647, 43860911, 56129663, 1188025252].includes(id)) return 1935;
 // Short connection across Parcs between the two hillside passages.
 if (id === 980650100 || may1946.has(id)) return 1946;
 if (sheet1885.has(id)) return 1885;
 // HIST 1946: Breguet and the west side of the old Maladière pitch.
 if ([190903466, 132076362, 132076363, 56129645].includes(id)) return 1946;
 if ([26203789, 31976950, 1535184436, 57691587, 1349270853, 266377644].includes(id)) return 1850;
 if ([240451385, 1166227671, 39265654].includes(id)) return 1909;
 if (name === 'Place de la Gare' && kind === 'pedestrian') return undefined;
 // Selected approaches, not the whole modern square or its turning lanes.
 // See docs/history-1776-streets.md for the limits of the Colin details.
 if ([1349177644, 996075366, 35681662, 866043146, 46734944].includes(id)) return firstYear;
 if (oldTown.has(name)) {
  if (name === "Rue de l'Hôtel-de-Ville") return 1790;
  if (id === 1007350546) return 1830;
  // The lower ramp of the Pommier was built in 1776. Before it, the street ended at the
  // Bellevaux house and the lane of that name led down. See docs/history-1769.md.
  if (id === 1195121292) return 1776;
  return firstYear;
 }
 if (core.has(name)) return 1850;
 if (station.has(name)) return 1859;
 if (gardens.has(name)) return 1865;
 if (eastern.has(name)) return name === 'Rue Jean-Jacques-Lallemand' ? 1880 : 1895;
 if (name === 'Avenue des Alpes') return 1923;
 if (first.has(id)) return 1885;
 if (id === 37884642) return 1901; // Côte west
 if (revised.has(id)) return 1918;
 if (atlasLinks.has(id)) return 1901;
 if (kind === 'footway' || kind === 'steps') return undefined;
 if (atlas.has(name)) return 1901;
 if (aerial.has(name)) return 1946;
 return undefined;
}
