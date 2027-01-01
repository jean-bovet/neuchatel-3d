/** The states in the order of scripts/building-status.mjs, then buildings without an address. */
export const words = {
 en: {
  title: 'Buildings of the city',
  intro: 'Which buildings already have their real front in the 3D model, and which are still plain blocks.',
  states: ['To do', 'Done', 'In progress', 'Partly done', 'Waiting for photographs', 'No address'],
  street: 'Street',
  all: 'Whole city',
  issue: 'Issue',
  count: '{done} of {all} done',
  hint: 'Select a roof to see its address',
  keys: 'Arrow keys to pan, +/− to zoom, Enter to inspect the centre, Home to reset',
  controls: ['Zoom in', 'Zoom out', 'Show all'],
  source: 'Addresses',
  city: 'Open the 3D city',
  failed: 'The map did not load.',
  retry: 'Try again'
 },
 fr: {
  title: 'Bâtiments de la ville',
  intro:
   'Les bâtiments qui ont déjà leur vraie façade dans la maquette 3D, et ceux qui sont encore de simples volumes.',
  states: ['À faire', 'Fait', 'En cours', 'Fait en partie', 'En attente de photos', 'Sans adresse'],
  street: 'Rue',
  all: 'Toute la ville',
  issue: 'Ticket',
  count: '{done} sur {all} faits',
  hint: 'Touchez un toit pour voir son adresse',
  keys: 'Flèches pour déplacer, +/− pour zoomer, Entrée pour examiner le centre, Début pour réinitialiser',
  controls: ['Agrandir', 'Réduire', 'Tout afficher'],
  source: 'Adresses',
  city: 'Ouvrir la ville en 3D',
  failed: 'La carte ne s’est pas chargée.',
  retry: 'Réessayer'
 },
 de: {
  title: 'Gebäude der Stadt',
  intro: 'Welche Gebäude im 3D-Modell schon ihre echte Fassade haben und welche noch einfache Blöcke sind.',
  states: ['Offen', 'Fertig', 'In Arbeit', 'Teilweise fertig', 'Fotos fehlen', 'Ohne Adresse'],
  street: 'Strasse',
  all: 'Ganze Stadt',
  issue: 'Ticket',
  count: '{done} von {all} fertig',
  hint: 'Dach auswählen, um die Adresse zu sehen',
  keys: 'Pfeiltasten zum Verschieben, +/− zum Zoomen, Eingabetaste für die Mitte, Pos1 für die Gesamtansicht',
  controls: ['Vergrössern', 'Verkleinern', 'Alle anzeigen'],
  source: 'Adressen',
  city: '3D-Stadt öffnen',
  failed: 'Die Karte wurde nicht geladen.',
  retry: 'Erneut versuchen'
 },
 it: {
  title: 'Edifici della città',
  intro: 'Gli edifici che hanno già la loro vera facciata nel modello 3D e quelli che sono ancora semplici volumi.',
  states: ['Da fare', 'Fatto', 'In corso', 'Fatto in parte', 'In attesa di foto', 'Senza indirizzo'],
  street: 'Via',
  all: 'Tutta la città',
  issue: 'Ticket',
  count: '{done} su {all} fatti',
  hint: 'Seleziona un tetto per vedere l’indirizzo',
  keys: 'Frecce per spostarti, +/− per lo zoom, Invio per esaminare il centro, Home per la vista completa',
  controls: ['Ingrandisci', 'Riduci', 'Mostra tutto'],
  source: 'Indirizzi',
  city: 'Apri la città in 3D',
  failed: 'La mappa non si è caricata.',
  retry: 'Riprova'
 }
};
