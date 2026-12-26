import {language} from './locale';

export const labels = {
 search: ['Place, street or number', 'Lieu, rue ou numéro', 'Ort, Strasse oder Nummer', 'Luogo, via o numero'],
 districts: ['Neighbourhoods', 'Quartiers', 'Quartiere', 'Quartieri'],
 addresses: ['Streets and addresses', 'Rues et adresses', 'Strassen und Adressen', 'Vie e indirizzi'],
 loading: ['Loading addresses', 'Chargement des adresses', 'Adressen werden geladen', 'Caricamento indirizzi'],
 failed: [
  'Addresses unavailable. Try again.',
  'Adresses indisponibles. Réessayer.',
  'Adressen nicht verfügbar. Erneut versuchen.',
  'Indirizzi non disponibili. Riprova.'
 ],
 missing: [
  'No match in the model. Try just the street name.',
  'Aucun résultat dans la maquette. Essayez le nom de rue seul.',
  'Kein Treffer im Modell. Nur den Strassennamen versuchen.',
  'Nessun risultato nel modello. Prova solo il nome della via.'
 ],
 more: ['Show more', 'Voir plus', 'Mehr anzeigen', 'Mostra altri'],
 share: ['Share view', 'Partager la vue', 'Ansicht teilen', 'Condividi vista'],
 copy: ['Copy link', 'Copier le lien', 'Link kopieren', 'Copia link'],
 copied: ['Link copied', 'Lien copié', 'Link kopiert', 'Link copiato']
};
export const findText = (key: keyof typeof labels) =>
 labels[key][['en', 'fr', 'de', 'it'].indexOf(language)] ?? labels[key][0];
