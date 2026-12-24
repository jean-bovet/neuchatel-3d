import {language} from './locale';

const local = (en: string, fr: string, de: string, it: string) => ({fr, de, it})[language] ?? en;
export const labels = {
 walks: local('Walks', 'Balades', 'Rundgänge', 'Passeggiate'),
 schools: local('Schools', 'Écoles', 'Schulen', 'Scuole'),
 explore: local('Explore', 'Explorer', 'Erkunden', 'Esplora'),
 resume: local('Resume', 'Reprendre', 'Fortsetzen', 'Riprendi'),
 exit: local('Exit', 'Quitter', 'Beenden', 'Esci'),
 previous: local('Previous', 'Précédent', 'Zurück', 'Indietro'),
 next: local('Next', 'Suivant', 'Weiter', 'Avanti'),
 source: local('Source', 'Source', 'Quelle', 'Fonte'),
 tip: local(
  'Tap a featured façade to read its story.',
  'Touchez une façade du parcours pour lire son histoire.',
  'Tippe auf eine Fassade des Rundgangs, um ihre Geschichte zu lesen.',
  'Tocca una facciata del percorso per leggerne la storia.'
 )
};
const city = 'https://www.neuchatelville.ch/';
const oldTown = city + 'sortir-et-decouvrir/centre-ville/la-vieille-ville';
const inventory = 'https://www.montmollin.ch/pub/histoire/INSA-Neuchatel.pdf#page=';
const schools = 'https://eoren.ch/centre-scolaire/centre-des-terreaux/';
export const stories = {
 puryest: {
  name: 'Place Pury',
  source: inventory + 123,
  text: local(
   'The Seyon once flowed into the lake here. Look along the shopfronts for the angled edge of the square.',
   'Ici, le Seyon se jetait dans le lac. Suivez les vitrines du regard pour repérer le côté oblique de la place.',
   'Hier mündete der Seyon in den See. Folge den Schaufenstern entlang der schrägen Platzkante.',
   'Qui il Seyon sfociava nel lago. Segui con lo sguardo le vetrine lungo il lato obliquo della piazza.'
  )
 },
 seyonbas: {
  name: 'Rue du Seyon',
  source: inventory + 48,
  text: local(
   'This shopping street follows the old riverbed of the Seyon. Trace its course between the rows of shops.',
   'Cette rue commerçante suit l’ancien lit du Seyon. Retrouvez son tracé entre les rangées de boutiques.',
   'Diese Einkaufsstrasse folgt dem alten Flussbett des Seyon. Verfolge seinen Lauf zwischen den Ladenzeilen.',
   'Questa via commerciale segue il vecchio letto del Seyon. Ritrovane il corso tra le due file di negozi.'
  )
 },
 hallesouest: {
  name: 'Place des Halles',
  source: oldTown,
  text: local(
   'The Maison des Halles dates from the 16th century. Look for the cafés spilling out onto the square today.',
   'La Maison des Halles date du XVIᵉ siècle. Repérez les terrasses des cafés qui s’étendent aujourd’hui sur la place.',
   'Die Maison des Halles stammt aus dem 16. Jahrhundert. Schau, wie sich die Caféterrassen heute über den Platz ausbreiten.',
   'La Maison des Halles risale al XVI secolo. Osserva come i tavolini dei caffè si estendono oggi sulla piazza.'
  )
 },
 ruechateau: {
  name: 'Rue du Château',
  source: oldTown,
  text: local(
   'The climb to the castle leads through Place du Banneret. Watch the doorsteps rise one by one along the street.',
   'La montée au château passe par la place du Banneret. Observez les seuils des portes qui s’échelonnent le long de la rue.',
   'Der Aufstieg zum Schloss führt über die Place du Banneret. Schau, wie die Türschwellen entlang der Gasse immer höher liegen.',
   'La salita al castello passa per Place du Banneret. Osserva le soglie delle porte che salgono una dopo l’altra.'
  )
 },
 latin: {
  name: 'Collège Latin',
  source:
   city +
   'fileadmin/sites/ne_ville/fichiers/votre_commune/CG_NEO/CG_NEO_rapports_objets/22-015_Rapport_concernant_une_demande_de_credit_d_etudes_pour_l_assainissement_et_la_reaffectation_du_College_Latin.pdf',
  text: local(
   'Built between 1826 and 1835, the college was designed to house the first Academy. Compare the two halves of its lakefront façade.',
   'Construit de 1826 à 1835, le collège devait accueillir la première Académie. Comparez les deux moitiés de la façade côté lac.',
   'Der Bau von 1826 bis 1835 war für die erste Akademie bestimmt. Vergleiche die beiden Hälften der Seefassade.',
   'Costruito tra il 1826 e il 1835, il collegio doveva ospitare la prima Accademia. Confronta le due metà della facciata sul lago.'
  )
 },
 promenade: {
  name: 'Collège de la Promenade',
  source: city + 'fileadmin/sites/ne_ville/fichiers/presse/Vivre_la_ville/imported/2013/VLV_20No_205.pdf#page=12',
  text: local(
   'In 1957 a new building south of the school added eight classrooms and two gyms. Count the rows of classroom windows.',
   'En 1957, un nouveau bâtiment au sud du collège ajoute huit classes et deux salles de gym. Comptez les rangées de fenêtres des classes.',
   '1957 kamen im Neubau südlich der Schule acht Klassenzimmer und zwei Turnhallen hinzu. Zähle die Fensterreihen der Klassenzimmer.',
   'Nel 1957 un nuovo edificio a sud della scuola aggiunse otto aule e due palestre. Conta le file di finestre delle aule.'
  )
 },
 terreaux: {
  name: 'Collège des Terreaux',
  source: schools,
  text: local(
   'This school gives its name to a network of seven schools. Look for the footbridge above the street.',
   'Ce collège donne son nom à un centre qui regroupe sept écoles. Repérez la passerelle au-dessus de la rue.',
   'Diese Schule gibt einem Verbund von sieben Schulen seinen Namen. Suche den Fussgängersteg über der Strasse.',
   'Questa scuola dà il nome a un centro che riunisce sette scuole. Cerca la passerella sopra la strada.'
  )
 },
 parcs: {
  name: 'Collège des Parcs',
  source: city + 'college-des-parcs',
  text: local(
   'The renovation integrated solar panels into the roof tiles. Trace the roofline above the windows.',
   'La rénovation a intégré des panneaux solaires aux tuiles. Suivez la ligne du toit au-dessus des fenêtres.',
   'Bei der Sanierung wurden Solarmodule in die Dachziegel integriert. Folge der Dachlinie über den Fenstern.',
   'La ristrutturazione ha integrato i pannelli solari nelle tegole. Segui la linea del tetto sopra le finestre.'
  )
 }
};
export type Stop = keyof typeof stories;
export function routes(registered: object): Stop[][] {
 const schools: Stop[] = ['latin', 'promenade', 'terreaux'];
 if (Object.hasOwn(registered, 'parcs')) schools.push('parcs');
 return [['puryest', 'seyonbas', 'hallesouest', 'ruechateau'], schools];
}
