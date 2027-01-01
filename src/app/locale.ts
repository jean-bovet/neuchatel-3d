import {parcsMessages} from './parcsMessages';

// English keys double as the fallback. Unlisted names (including official
// place names) pass through unchanged. Startup chooses the document language.
export const messages: Record<string, readonly [fr: string, de: string, it: string]> = {
 ...parcsMessages,
 'West façade': ['Façade ouest', 'Westfassade', 'Facciata ovest'],
 'Escalier du Château 2 · Blue shutters': [
  'Escalier du Château 2 · Volets bleus',
  'Escalier du Château 2 · Blaue Fensterläden',
  'Escalier du Château 2 · Persiane blu'
 ],
 'Au Cristal': ['Au Cristal', 'Au Cristal', 'Au Cristal'],
 'Escalier du Château 4 · Stair foot': [
  'Escalier du Château 4 · Pied des marches',
  'Escalier du Château 4 · Treppenfuss',
  'Escalier du Château 4 · Ai piedi della scala'
 ],
 'Rue Pury waterfront': ['Quai au bas de la rue Pury', 'Seeufer an der Rue Pury', 'Lungolago di Rue Pury'],
 'Grand-Rue 2 · Shopfront': ['Grand-Rue 2 · Devanture', 'Grand-Rue 2 · Ladenfront', 'Grand-Rue 2 · Vetrine'],
 'Garden front': ['Façade sur jardin', 'Gartenfassade', 'Facciata sul giardino'],
 'Rue des Sablons 30 and 32': ['Rue des Sablons 30 et 32', 'Rue des Sablons 30 und 32', 'Rue des Sablons 30 e 32'],
 'Twin entrances': ['Entrées jumelles', 'Zwillingsportale', 'Ingressi gemelli'],
 'Blue shutters': ['Volets bleus', 'Blaue Fensterläden', 'Persiane blu'],
 'Stone portal': ['Portail en pierre', 'Steinportal', 'Portale in pietra'],
 Bakery: ['Boulangerie', 'Bäckerei', 'Panetteria'],
 'Faubourg du Lac 7 and 9': ['Faubourg du Lac 7 et 9', 'Faubourg du Lac 7 und 9', 'Faubourg du Lac 7 e 9'],
 'Faubourg de l’Hôpital 4 and 6': [
  'Faubourg de l’Hôpital 4 et 6',
  'Faubourg de l’Hôpital 4 und 6',
  'Faubourg de l’Hôpital 4 e 6'
 ],
 'Rue du Château 7 and 9': ['Rue du Château 7 et 9', 'Rue du Château 7 und 9', 'Rue du Château 7 e 9'],
 'Former Hôtel Bellevue': ['Ancien Hôtel Bellevue', 'Ehemaliges Hotel Bellevue', 'Ex Hôtel Bellevue'],
 'Charmettes football pitch': [
  'Terrain de football des Charmettes',
  'Fussballplatz Charmettes',
  'Campo di calcio delle Charmettes'
 ],
 Forecourt: ['Parvis', 'Vorplatz', 'Piazzale'],
 'Bourbaki memorial': ['Mémorial Bourbaki', 'Bourbaki-Denkmal', 'Monumento Bourbaki'],
 'Pierre-à-Bot boulder': [
  'Bloc erratique de Pierre-à-Bot',
  'Findling von Pierre-à-Bot',
  'Masso erratico di Pierre-à-Bot'
 ],
 'Évole chimney': ['Cheminée de l’Évole', 'Hochkamin an der Évole', 'Ciminiera dell’Évole'],
 'Roman baths of Serrières': [
  'Thermes romains de Serrières',
  'Römische Thermen von Serrières',
  'Terme romane di Serrières'
 ],
 'Main entrance': ['Entrée principale', 'Haupteingang', 'Ingresso principale'],
 'Starting graphics': ['Initialisation graphique', 'Grafik wird gestartet', 'Avvio della grafica'],
 'Loading and decoding city data': [
  'Chargement des données de la ville',
  'Stadtdaten werden geladen',
  'Caricamento dei dati della città'
 ],
 'Shaping the terrain and lake': [
  'Création du relief et du lac',
  'Gelände und See werden modelliert',
  'Creazione del terreno e del lago'
 ],
 'Laying out streets and squares': [
  'Tracé des rues et des places',
  'Strassen und Plätze werden angelegt',
  'Creazione di strade e piazze'
 ],
 'Preparing buildings and landmarks': [
  'Préparation des bâtiments et monuments',
  'Gebäude und Sehenswürdigkeiten werden vorbereitet',
  'Preparazione di edifici e monumenti'
 ],
 'Planting trees and vineyards': [
  'Plantation des arbres et des vignes',
  'Bäume und Reben werden gepflanzt',
  'Piantumazione di alberi e vigneti'
 ],
 'Adding lights and street details': [
  'Ajout de l’éclairage et du mobilier urbain',
  'Beleuchtung und Strassendetails werden ergänzt',
  'Aggiunta di luci e arredo urbano'
 ],
 'Compiling shaders and drawing the city': ['Rendu de la ville', 'Stadt wird gezeichnet', 'Rendering della città'],
 'Switzerland · 46.99° N / 6.93° E': [
  'Suisse · 46,99° N / 6,93° E',
  'Schweiz · 46,99° N / 6,93° O',
  'Svizzera · 46,99° N / 6,93° E'
 ],
 More: ['Plus', 'Mehr', 'Altro'],
 'Save photo': ['Enregistrer la photo', 'Foto speichern', 'Salva foto'],
 Settings: ['Réglages', 'Einstellungen', 'Impostazioni'],
 Scene: ['Scène', 'Szene', 'Scena'],
 Graphics: ['Graphismes', 'Grafik', 'Grafica'],
 Layers: ['Couches', 'Ebenen', 'Livelli'],
 Effects: ['Effets', 'Effekte', 'Effetti'],
 Navigation: ['Navigation', 'Navigation', 'Navigazione'],
 Map: ['Carte', 'Karte', 'Mappa'],
 'Free flight': ['Vol libre', 'Freier Flug', 'Volo libero'],
 Quality: ['Qualité', 'Qualität', 'Qualità'],
 Balanced: ['Équilibrée', 'Ausgewogen', 'Bilanciata'],
 'Battery Saver': ['Économie d’énergie', 'Stromsparmodus', 'Risparmio energetico'],
 Atmosphere: ['Atmosphère', 'Atmosphäre', 'Atmosfera'],
 Clear: ['Dégagé', 'Klar', 'Sereno'],
 'Lake haze': ['Brume sur le lac', 'Seedunst', 'Foschia sul lago'],
 Overcast: ['Couvert', 'Bedeckt', 'Coperto'],
 Fullscreen: ['Plein écran', 'Vollbild', 'Schermo intero'],
 Terrain: ['Relief', 'Gelände', 'Terreno'],
 Buildings: ['Bâtiments', 'Gebäude', 'Edifici'],
 Roads: ['Routes', 'Strassen', 'Strade'],
 Water: ['Eau', 'Wasser', 'Acqua'],
 Vegetation: ['Végétation', 'Vegetation', 'Vegetazione'],
 Waterfront: ['Rives', 'Seeufer', 'Lungolago'],
 'Old town': ['Vieille ville', 'Altstadt', 'Città vecchia'],
 Port: ['Port', 'Hafen', 'Porto'],
 'Fly over the city': ['Survoler la ville', 'Über die Stadt fliegen', 'Sorvola la città'],
 'Preparing the flight': ['Préparation du vol', 'Flug wird vorbereitet', 'Preparazione del volo'],
 'Continue the flight': ['Reprendre le vol', 'Weiterfliegen', 'Continua il volo'],
 End: ['Terminer', 'Beenden', 'Termina'],
 'Touch the city to look around': [
  'Touchez la ville pour regarder autour de vous',
  'Stadt berühren, um sich umzusehen',
  'Tocca la città per guardarti intorno'
 ],
 'Click the city to look around': [
  'Cliquez sur la ville pour regarder autour de vous',
  'In die Stadt klicken, um sich umzusehen',
  'Fai clic sulla città per guardarti intorno'
 ],
 'The harbour': ['Le port', 'Der Hafen', 'Il porto'],
 'Collégiale and Château': ['La Collégiale et le Château', 'Stiftskirche und Schloss', 'Collegiata e Castello'],
 Boarding: ['Embarquement', 'Einstieg', 'Imbarco'],
 'Paddle steamer': ['Bateau à vapeur', 'Raddampfer', 'Battello a vapore'],
 'Quayside tables': ['Terrasses du quai', 'Terrassen am Kai', 'Terrazze sul molo'],
 Sun: ['Soleil', 'Sonne', 'Sole'],
 'Loading geographic data': [
  'Chargement des données géographiques',
  'Geodaten werden geladen',
  'Caricamento dei dati geografici'
 ],
 Season: ['Saison', 'Jahreszeit', 'Stagione'],
 Spring: ['Printemps', 'Frühling', 'Primavera'],
 Summer: ['Été', 'Sommer', 'Estate'],
 Autumn: ['Automne', 'Herbst', 'Autunno'],
 Winter: ['Hiver', 'Winter', 'Inverno'],
 Date: ['Date', 'Datum', 'Data'],
 'Swiss date': ['Date en Suisse', 'Datum in der Schweiz', 'Data in Svizzera'],
 'Railway station': ['Gare', 'Bahnhof', 'Stazione'],
 '© OpenStreetMap contributors': [
  '© contributeurs d’OpenStreetMap',
  '© OpenStreetMap-Mitwirkende',
  '© collaboratori di OpenStreetMap'
 ],
 'Sky: Poly Haven': ['Ciel : Poly Haven', 'Himmel: Poly Haven', 'Cielo: Poly Haven'],
 Guide: ['Guide', 'Stadtführer', 'Guida'],
 'Data credits': ['Crédits', 'Quellen', 'Crediti'],
 'Source code': ['Code source', 'Quellcode', 'Codice sorgente'],
 'Data & credits': ['Données et crédits', 'Daten und Quellen', 'Dati e crediti'],
 'Close credits': ['Fermer les crédits', 'Quellen schliessen', 'Chiudi i crediti'],
 'City data, sources and licenses': [
  'Données, sources et licences',
  'Stadtdaten, Quellen und Lizenzen',
  'Dati, fonti e licenze'
 ],
 'What’s new': ['Nouveautés', 'Neuigkeiten', 'Novità'],
 Close: ['Fermer', 'Schliessen', 'Chiudi'],
 'Historical sources': ['Sources historiques', 'Historische Quellen', 'Fonti storiche'],
 History: ['Histoire', 'Geschichte', 'Storia'],
 'History options': ['Options historiques', 'Optionen zur Geschichte', 'Opzioni cronologia'],
 Year: ['Année', 'Jahr', 'Anno'],
 'FSO · Buildings register': ['OFS · RegBL', 'BFS · GWR', 'UST · REA'],
 Today: ['Aujourd’hui', 'Heute', 'Oggi'],
 Estimated: ['Estimation', 'Geschätzt', 'Stima'],
 'Very uncertain': ['Très incertain', 'Sehr unsicher', 'Molto incerto'],
 'Before 1850 · Very uncertain': [
  'Avant 1850 · Très incertain',
  'Vor 1850 · Sehr unsicher',
  'Prima del 1850 · Molto incerto'
 ],
 'Dating evidence for buildings, roads and rail': [
  'Datation des bâtiments, rues et voies ferrées',
  'Datierung von Gebäuden, Strassen und Gleisen',
  'Datazione di edifici, strade e binari'
 ],
 'Documented start': ['Début attesté', 'Belegter Beginn', 'Inizio attestato'],
 'Period or map': ['Période ou carte', 'Zeitraum oder Karte', 'Periodo o mappa'],
 'Estimated or undated': ['Estimé ou non daté', 'Geschätzt oder undatiert', 'Stimato o senza data'],
 'Preparing history': ['Préparation de la ville', 'Stadt wird vorbereitet', 'Preparazione della città'],
 'Aerial surveys · 1946 and 2023': [
  'Vues aériennes · 1946 et 2023',
  'Luftbilder · 1946 und 2023',
  'Foto aeree · 1946 e 2023'
 ],
 'Estimated · Before the 1946 aerial': [
  'Estimation · Avant la vue aérienne de 1946',
  'Schätzung · Vor dem Luftbild von 1946',
  'Stima · Prima della foto aerea del 1946'
 ],
 'Estimated · Jeunes-Rives landfill': [
  'Estimation · Remblai des Jeunes-Rives',
  'Schätzung · Aufschüttung der Jeunes-Rives',
  'Stima · Riempimento delle Jeunes-Rives'
 ],
 'Estimated reconstruction': ['Reconstitution approximative', 'Geschätzte Rekonstruktion', 'Ricostruzione indicativa'],
 'History unavailable. Try again.': [
  'Modèle indisponible. Réessayez.',
  'Modell nicht verfügbar. Erneut versuchen.',
  'Modello non disponibile. Riprova.'
 ],
 'Port 1946': ['Port 1946', 'Hafen 1946', 'Porto 1946'],
 'Loading view': ['Chargement de la vue', 'Ansicht wird geladen', 'Caricamento della vista'],
 'View unavailable': ['Vue indisponible', 'Ansicht nicht verfügbar', 'Vista non disponibile'],
 'Try again': ['Réessayer', 'Erneut versuchen', 'Riprova'],
 'Improvements to the city by date': [
  'Améliorations de la ville par date',
  'Verbesserungen der Stadt nach Datum',
  'Miglioramenti della città per data'
 ],
 Activity: ['Activité', 'Aktivität', 'Attività'],
 'Live activity': ['Activité en direct', 'Live-Aktivität', 'Attività in tempo reale'],
 'Sun shadows': ['Ombres du soleil', 'Sonnenschatten', 'Ombre del sole'],
 'Contact shadows': ['Ombres de contact', 'Kontaktschatten', 'Ombre di contatto'],
 Bloom: ['Halo lumineux', 'Leuchteffekt', 'Alone luminoso'],
 'Distance haze': ['Brume au loin', 'Dunst in der Ferne', 'Foschia in lontananza'],
 'At rest': ['Au repos', 'Ruhezustand', 'In pausa'],
 'Hide controls': ['Masquer les commandes', 'Bedienelemente ausblenden', 'Nascondi comandi'],
 'Tap anywhere to show controls': [
  'Touchez l’écran pour afficher les commandes',
  'Tippen, um die Bedienelemente einzublenden',
  'Tocca lo schermo per mostrare i comandi'
 ],
 'Click anywhere or press H to show controls': [
  'Cliquez ou appuyez sur H pour afficher les commandes',
  'Klicken oder H drücken, um die Bedienelemente einzublenden',
  'Fai clic o premi H per mostrare i comandi'
 ],
 'Map navigation': ['Navigation sur la carte', 'Kartennavigation', 'Navigazione sulla mappa'],
 'Face north': ['Orienter au nord', 'Nach Norden ausrichten', 'Orienta a nord'],
 'North entrance': ['Entrée nord', 'Nordportal', 'Ingresso nord'],
 'View from above': ['Vue de dessus', 'Von oben ansehen', 'Vista dall’alto'],
 'Tilt the map': ['Incliner la carte', 'Karte neigen', 'Inclina la mappa'],
 'Castle hill': ['Colline du Château', 'Schlosshügel', 'Collina del castello'],
 'Across town': ['Autres quartiers', 'Weitere Quartiere', 'Altri quartieri'],
 'Panoramas & seasons': ['Panoramas et saisons', 'Panoramen und Jahreszeiten', 'Panorami e stagioni'],
 'All places': ['Tous les lieux', 'Alle Orte', 'Tutti i luoghi'],
 Places: ['Lieux', 'Orte', 'Luoghi'],
 'Find a place (/)': ['Trouver un lieu (/)', 'Ort finden (/)', 'Trova un luogo (/)'],
 'Close places': ['Fermer les lieux', 'Ortsliste schliessen', 'Chiudi i luoghi'],
 'Search places': ['Rechercher un lieu', 'Orte suchen', 'Cerca luoghi'],
 '# views': ['# vues', '# Ansichten', '# viste'],
 '# view': ['# vue', '# Ansicht', '# vista'],
 'No matches. Try a shorter name.': [
  'Aucun résultat. Essayez un nom plus court.',
  'Keine Treffer. Versuchen Sie einen kürzeren Namen.',
  'Nessun risultato. Prova un nome più breve.'
 ],
 Overview: ['Vue d’ensemble', 'Übersicht', 'Panoramica'],
 'West portal': ['Portail ouest', 'Westportal', 'Portale ovest'],
 Courtyard: ['Cour', 'Innenhof', 'Cortile'],
 Armoiries: ['Armoiries', 'Wappen', 'Stemmi'],
 Paving: ['Pavage', 'Pflaster', 'Pavimentazione'],
 Steps: ['Marches', 'Stufen', 'Gradini'],
 Approach: ['Accès', 'Zugang', 'Accesso'],
 'Church terrace': ['Terrasse de la Collégiale', 'Kirchterrasse', 'Terrazza della Collegiata'],
 'Château gardens': ['Jardins du Château', 'Schlossgärten', 'Giardini del castello'],
 'Old town façades': ['Façades de la vieille ville', 'Altstadtfassaden', 'Facciate della città vecchia'],
 'Hill at dusk': ['Colline au crépuscule', 'Hügel in der Dämmerung', 'Collina al crepuscolo'],
 'Parvis at night': ['Parvis de nuit', 'Kirchplatz bei Nacht', 'Sagrato di notte'],
 'Alpine panorama': ['Panorama des Alpes', 'Alpenpanorama', 'Panorama alpino'],
 'Above Chaumont': ['Au-dessus de Chaumont', 'Über Chaumont', 'Sopra Chaumont'],
 Cloister: ['Cloître', 'Kreuzgang', 'Chiostro'],
 'Blue hour': ['Heure bleue', 'Blaue Stunde', 'Ora blu'],
 Performance: ['Performances', 'Leistung', 'Prestazioni'],
 'Copy report': ['Copier le rapport', 'Bericht kopieren', 'Copia rapporto'],
 'Run test': ['Lancer le test', 'Test starten', 'Avvia il test'],
 Startup: ['Démarrage', 'Start', 'Avvio'],
 Downloads: ['Téléchargements', 'Downloads', 'Download'],
 Rendering: ['Rendu', 'Darstellung', 'Rendering'],
 'Not run': ['Pas encore lancé', 'Noch nicht gelaufen', 'Non ancora eseguito'],
 'Building pack': ['Paquet de bâtiments', 'Gebäudepaket', 'Pacchetto edifici'],
 Used: ['Utilisé', 'Verwendet', 'Usato'],
 Skipped: ['Ignoré', 'Übersprungen', 'Saltato'],
 'Ready for the next visit': [
  'Prêt pour la prochaine visite',
  'Bereit für den nächsten Besuch',
  'Pronto per la prossima visita'
 ],
 'Graphics lost': ['Pertes du contexte graphique', 'Grafikverluste', 'Perdite della grafica'],
 On: ['Activé', 'Ein', 'Attivo'],
 'Movement test': ['Test de mouvement', 'Bewegungstest', 'Test di movimento'],
 Stop: ['Arrêter', 'Stopp', 'Interrompi'],
 'Test stopped': ['Test interrompu', 'Test abgebrochen', 'Test interrotto'],
 'Test finished': ['Test terminé', 'Test abgeschlossen', 'Test completato'],
 'Test stopped. Keep this window in front and try again.': [
  'Test interrompu. Gardez cette fenêtre au premier plan et réessayez.',
  'Test abgebrochen. Lassen Sie dieses Fenster im Vordergrund und versuchen Sie es erneut.',
  'Test interrotto. Tieni questa finestra in primo piano e riprova.'
 ],
 'The test failed. Reload the page and try again.': [
  'Le test a échoué. Rechargez la page et réessayez.',
  'Der Test ist fehlgeschlagen. Laden Sie die Seite neu und versuchen Sie es erneut.',
  'Il test non è riuscito. Ricarica la pagina e riprova.'
 ],
 Failed: ['Échec', 'Fehlgeschlagen', 'Non riuscito'],
 Cause: ['Cause', 'Ursache', 'Causa'],
 late: ['en retard', 'verspätet', 'in ritardo'],
 'Late frames': ['Images en retard', 'Verspätete Bilder', 'Fotogrammi in ritardo'],
 'Frame, moving · still': ['Image, mouvement · arrêt', 'Bild, bewegt · ruhend', 'Fotogramma, movimento · fermo'],
 'Sharpness while moving': ['Netteté en mouvement', 'Schärfe in Bewegung', 'Nitidezza in movimento'],
 Display: ['Écran', 'Bildschirm', 'Schermo'],
 'Graphics chip': ['Carte graphique', 'Grafikchip', 'Chip grafico'],
 'Script memory': ['Mémoire des scripts', 'Skriptspeicher', 'Memoria degli script'],
 'Performance report': ['Rapport de performances', 'Leistungsbericht', 'Rapporto sulle prestazioni'],
 'Building details, resource and decoding times overlap the startup steps. Rendering figures are the latest samples.': [
  'Les temps des détails des bâtiments, du chargement et du décodage se chevauchent avec les étapes du démarrage. Le rendu indique les dernières mesures.',
  'Gebäudedetails, Laden und Dekodieren überschneiden sich mit den Startphasen. Die Grafikwerte zeigen die letzten Messungen.',
  'I tempi dei dettagli degli edifici, del caricamento e della decodifica si sovrappongono alle fasi di avvio. I valori grafici sono gli ultimi rilevati.'
 ],
 'Report copied': ['Rapport copié', 'Bericht kopiert', 'Rapporto copiato'],
 'Select and copy the report below.': [
  'Sélectionnez et copiez le rapport ci-dessous.',
  'Bericht unten auswählen und kopieren.',
  'Seleziona e copia il rapporto qui sotto.'
 ],
 'Secure context': ['Contexte sécurisé', 'Sicherer Kontext', 'Contesto sicuro'],
 'Insecure context': ['Contexte non sécurisé', 'Unsicherer Kontext', 'Contesto non sicuro'],
 'Viewer startup': ['Lancement de la page', 'Start des Betrachters', 'Avvio della pagina'],
 'Graphics setup': ['Initialisation graphique', 'Grafikeinrichtung', 'Configurazione grafica'],
 'City data': ['Données urbaines', 'Stadtdaten', 'Dati della città'],
 'Terrain and lake': ['Relief et lac', 'Gelände und See', 'Terreno e lago'],
 Streets: ['Rues', 'Strassen', 'Strade'],
 'Lights and details': ['Éclairage et détails', 'Licht und Details', 'Luci e dettagli'],
 'First draw': ['Premier rendu', 'Erster Renderdurchgang', 'Primo rendering'],
 'Before the frame': ['Avant l’image', 'Vor dem Bild', 'Prima del fotogramma'],
 Shaders: ['Shaders', 'Shader', 'Shader'],
 Textures: ['Textures', 'Texturen', 'Texture'],
 Geometry: ['Géométrie', 'Geometrie', 'Geometria'],
 Drawing: ['Dessin', 'Zeichnen', 'Disegno'],
 'Other calls': ['Autres appels', 'Andere Aufrufe', 'Altre chiamate'],
 'Scene work': ['Préparation de la scène', 'Szenenaufbau', 'Preparazione della scena'],
 'Shaders from scratch': ['Shaders recréés', 'Shader neu erstellt', 'Shader ricreati'],
 'Longest call': ['Appel le plus long', 'Längster Aufruf', 'Chiamata più lunga'],
 'Next frame wait': [
  'Attente de l’image suivante',
  'Wartezeit bis zum nächsten Bild',
  'Attesa del fotogramma successivo'
 ],
 'Walls and roofs': ['Murs et toits', 'Wände und Dächer', 'Muri e tetti'],
 'Façade layout': ['Disposition des façades', 'Fassadenaufteilung', 'Disposizione delle facciate'],
 Landmarks: ['Monuments', 'Sehenswürdigkeiten', 'Monumenti'],
 'Old town joinery': ['Menuiseries de la vieille ville', 'Holzarbeiten der Altstadt', 'Infissi della città vecchia'],
 Chimneys: ['Cheminées', 'Kamine', 'Camini'],
 'Local details': ['Détails locaux', 'Lokale Details', 'Dettagli locali'],
 'Prebuilt areas': ['Zones précalculées', 'Vorberechnete Bereiche', 'Zone precalcolate'],
 Finishing: ['Finitions', 'Abschluss', 'Finiture'],
 'Other and waiting': ['Divers et attente', 'Sonstiges und Wartezeit', 'Altro e attesa'],
 'Background prep': ['Préparation en arrière-plan', 'Vorbereitung im Hintergrund', 'Preparazione in background'],
 'Slowest local detail': ['Détail le plus lent', 'Langsamstes Detail', 'Dettaglio più lento'],
 'Resource loading': ['Chargement des ressources', 'Ressourcen laden', 'Caricamento risorse'],
 Transferred: ['Transfert', 'Übertragen', 'Trasferiti'],
 'Cached or unknown': ['En cache ou inconnu', 'Im Cache oder unbekannt', 'In cache o ignoto'],
 'Page response': ['Réponse de la page', 'Antwortzeit der Seite', 'Risposta della pagina'],
 'Slowest sky': ['Ciel le plus lent', 'Langsamster Himmel', 'Cielo più lento'],
 'Slowest map': ['Carte la plus lente', 'Langsamste Karte', 'Mappa più lenta'],
 'Slowest script': ['Script le plus lent', 'Langsamstes Skript', 'Script più lento'],
 'Slowest asset': ['Ressource la plus lente', 'Langsamste Ressource', 'Risorsa più lenta'],
 'Render size': ['Taille du rendu', 'Bildgrösse', 'Dimensioni del rendering'],
 'Last active FPS': ['Dernières images/s', 'Letzte Bildrate', 'Ultimi FPS'],
 'Move to sample': ['Bougez pour mesurer', 'Zum Messen bewegen', 'Muoviti per misurare'],
 'Draw calls': ['Appels de dessin', 'Zeichenaufrufe', 'Chiamate di disegno'],
 Triangles: ['Triangles', 'Dreiecke', 'Triangoli'],
 'First frame': ['Première image', 'Erstes Bild', 'Primo fotogramma'],
 'JSON decoding': ['Décodage JSON', 'JSON-Dekodierung', 'Decodifica JSON'],
 'Zoom in': ['Zoom avant', 'Vergrössern', 'Ingrandisci'],
 'Zoom out': ['Zoom arrière', 'Verkleinern', 'Riduci'],
 'Drag to look around. Spread two fingers to fly forward or pinch to go back. Drag with two fingers to move sideways or change altitude.':
  [
   'Faites glisser le doigt pour regarder autour de vous. Écartez deux doigts pour avancer ou pincez pour reculer. Faites glisser deux doigts pour vous décaler ou changer d’altitude.',
   'Zum Umschauen ziehen. Zwei Finger spreizen, um vorwärts zu fliegen, oder zusammenziehen, um zurückzufliegen. Mit zwei Fingern seitlich oder nach oben und unten ziehen, um die Position oder Höhe zu ändern.',
   'Trascina per guardarti intorno. Allarga due dita per avanzare o avvicinale per arretrare. Trascina con due dita per spostarti di lato o cambiare quota.'
  ],
 'Drag to look around. Use W/A/S/D to move, Q to descend and E to rise. Hold Shift to travel faster.': [
  'Faites glisser pour regarder autour de vous. Déplacez-vous avec W/A/S/D, descendez avec Q et montez avec E. Maintenez Maj pour accélérer.',
  'Zum Umschauen ziehen. Mit W/A/S/D fliegen, mit Q sinken und mit E steigen. Zum Beschleunigen die Umschalttaste halten.',
  'Trascina per guardarti intorno. Usa W/A/S/D per muoverti, Q per scendere ed E per salire. Tieni premuto Maiusc per accelerare.'
 ],
 'Drag to move. Pinch to zoom, twist to rotate or slide two fingers up or down to tilt. Double-tap and drag to zoom with one hand.':
  [
   'Faites glisser pour vous déplacer. Pincez pour zoomer, tournez deux doigts pour pivoter ou faites-les glisser verticalement pour incliner la carte. Pour zoomer d’une main, touchez deux fois puis faites glisser.',
   'Zum Verschieben ziehen. Zwei Finger spreizen oder zusammenziehen zum Zoomen, drehen zum Rotieren oder senkrecht verschieben zum Neigen. Für einhändiges Zoomen doppelt tippen und ziehen.',
   'Trascina per spostarti. Avvicina o allarga due dita per lo zoom, ruotale per girare la mappa o trascinale in verticale per inclinarla. Per lo zoom con una mano, tocca due volte e trascina.'
  ],
 'Drag to move. Scroll or pinch to zoom. Option-drag (Alt), right-drag or drag the compass to rotate or tilt. Use the arrow keys to move. Hold Shift with the arrows to rotate and tilt, or Option to rotate.':
  [
   'Faites glisser pour vous déplacer. Faites défiler ou pincez pour zoomer. Faites glisser avec Option (Alt), avec le bouton droit ou sur la boussole pour pivoter ou incliner la carte. Les flèches déplacent la carte. Avec Maj, elles la font pivoter ou l’inclinent. Avec Option, elles la font pivoter.',
   'Zum Verschieben ziehen, zum Zoomen scrollen oder zwei Finger zusammenziehen. Zum Drehen oder Neigen mit gedrückter Wahltaste (Alt) oder rechter Maustaste ziehen, oder den Kompass ziehen. Die Pfeiltasten verschieben die Karte. Mit der Umschalttaste drehen und neigen sie sie, mit der Wahltaste drehen sie sie.',
   'Trascina per spostarti. Scorri o pizzica per lo zoom. Trascina con Opzione (Alt), col tasto destro o sulla bussola per ruotare o inclinare. Usa le frecce per spostarti. Con Maiusc le frecce ruotano e inclinano la mappa, con Opzione la ruotano.'
  ],
 'Drag to look · W/A/S/D to fly · Q/E to descend or rise · H to hide': [
  'Glisser pour regarder · W/A/S/D pour voler · Q/E pour descendre ou monter · H pour masquer',
  'Ziehen zum Umschauen · W/A/S/D zum Fliegen · Q/E für die Höhe · H zum Ausblenden',
  'Trascina per guardare · W/A/S/D per volare · Q/E per scendere o salire · H per nascondere'
 ],
 'Drag to move · Scroll to zoom · Option-drag to rotate or tilt · H to hide': [
  'Glisser pour déplacer · Défiler pour zoomer · Option + glisser pour pivoter ou incliner · H pour masquer',
  'Ziehen zum Verschieben · Scrollen zum Zoomen · Alt + Ziehen zum Drehen oder Neigen · H zum Ausblenden',
  'Trascina per spostarti · Scorri per lo zoom · Opzione + trascinamento per ruotare o inclinare · H per nascondere'
 ],
 'Gare inférieure': ['Gare inférieure', 'Talstation', 'Stazione a valle'],
 Môle: ['Môle', 'Mole', 'Molo'],
 Fresque: ['Fresque', 'Wandbild', 'Affresco'],
 Vitrines: ['Vitrines', 'Schaufenster', 'Vetrine'],
 Boutiques: ['Boutiques', 'Geschäfte', 'Negozi'],
 Cafés: ['Cafés', 'Cafés', 'Caffè'],
 Passerelle: ['Passerelle', 'Fussgängerbrücke', 'Passerella'],
 Entrée: ['Entrée', 'Eingang', 'Ingresso'],
 Façade: ['Façade', 'Fassade', 'Facciata'],
 'Façade sud': ['Façade sud', 'Südfassade', 'Facciata sud'],
 Terrasse: ['Terrasse', 'Terrasse', 'Terrazza'],
 Portail: ['Portail', 'Portal', 'Portale'],
 Créneaux: ['Créneaux', 'Zinnen', 'Merli'],
 Oriel: ['Oriel', 'Erker', 'Bovindo'],
 Lac: ['Lac', 'See', 'Lago'],
 Bibliothèque: ['Bibliothèque', 'Bibliothek', 'Biblioteca'],
 Cadran: ['Cadran', 'Zifferblatt', 'Quadrante'],
 Rosace: ['Rosace', 'Rosette', 'Rosone'],
 Pavillon: ['Pavillon', 'Pavillon', 'Padiglione'],
 Gare: ['Gare', 'Bahnhof', 'Stazione'],
 'Covered platform': ['Quai couvert', 'Überdachter Perron', 'Banchina coperta'],
 'Public lift': ['Ascenseur public', 'Öffentlicher Lift', 'Ascensore pubblico'],
 'Upper lift entrance': ['Entrée haute de l’ascenseur', 'Oberer Lifteingang', 'Ingresso alto dell’ascensore'],
 'Covered passage': ['Passage couvert', 'Gedeckter Durchgang', 'Passaggio coperto'],
 Gatehouse: ['Porche', 'Torhaus', 'Porta d’ingresso'],
 'Trail link': ['Liaison du sentier', 'Wegverbindung', 'Raccordo del sentiero'],
 'From the wood': ['Depuis le bois', 'Vom Wald her', 'Dal bosco'],
 Quais: ['Quais', 'Perrons', 'Binari'],
 'Toits de la vieille ville': ['Toits de la vieille ville', 'Dächer der Altstadt', 'Tetti della città vecchia'],
 Giratoires: ['Giratoires', 'Kreisel', 'Rotatorie'],
 'Façades du Premier-Mars': ['Façades du Premier-Mars', 'Fassaden am Premier-Mars', 'Facciate del Premier-Mars'],
 'Balcons des Beaux-Arts': ['Balcons des Beaux-Arts', 'Balkone der Beaux-Arts', 'Balconi delle Beaux-Arts'],
 'Arbres du quai Osterwald': ['Arbres du quai Osterwald', 'Bäume am Quai Osterwald', 'Alberi sul Quai Osterwald'],
 Octobre: ['Octobre', 'Oktober', 'Ottobre'],
 'Reflets du lac': ['Reflets du lac', 'Spiegelungen im See', 'Riflessi sul lago'],
 'Enrochements du quai': ['Enrochements du quai', 'Ufersteine', 'Scogliera del lungolago'],
 Viaduc: ['Viaduc', 'Viadukt', 'Viadotto'],
 Pontons: ['Pontons', 'Stege', 'Pontili'],
 Nuit: ['Nuit', 'Nacht', 'Notte'],
 Crépuscule: ['Crépuscule', 'Dämmerung', 'Crepuscolo'],
 'Parvis éclairé': ['Parvis éclairé', 'Beleuchteter Vorplatz', 'Piazzale illuminato'],
 Promenade: ['Promenade', 'Promenade', 'Passeggiata'],
 Vélos: ['Vélos', 'Velos', 'Biciclette'],
 Circulation: ['Circulation', 'Verkehr', 'Traffico'],
 Est: ['Est', 'Osten', 'Est'],
 Ouest: ['Ouest', 'Westen', 'Ovest'],
 Coteaux: ['Coteaux', 'Hänge', 'Pendii'],
 'Du lac au Château': ['Du lac au Château', 'Vom See zum Château', 'Dal lago al castello'],
 'Transept sud': ['Transept sud', 'Südquerhaus', 'Transetto sud'],
 'Rosace sud': ['Rosace sud', 'Südrosette', 'Rosone sud'],
 'Façade ouest': ['Façade ouest', 'Westfassade', 'Facciata ovest'],
 'Galerie sud': ['Galerie sud', 'Südgalerie', 'Galleria sud'],
 Colline: ['Colline', 'Hügel', 'Collina'],
 'Vue de référence': ['Vue de référence', 'Referenzansicht', 'Vista di riferimento'],
 'Porche sud': ['Porche sud', 'Südportal', 'Portico sud'],
 'Cour intérieure': ['Cour intérieure', 'Innenhof', 'Cortile interno'],
 'Vieille Ville': ['Vieille Ville', 'Altstadt', 'Città vecchia'],
 'Au Banneret': ['Au Banneret', 'Beim Banneret', 'Al Banneret'],
 Transports: ['Transports', 'Verkehr', 'Trasporti'],
 'Voiliers au repos': ['Voiliers au repos', 'Vertäute Segelboote', 'Barche a vela ormeggiate'],
 Parterre: ['Parterre', 'Blumenbeet', 'Aiuola'],
 Cour: ['Cour', 'Hof', 'Cortile'],
 'Reflets du soir': ['Reflets du soir', 'Abendliche Spiegelungen', 'Riflessi serali'],
 'Quai des bus': ['Quai des bus', 'Bussteig', 'Fermata degli autobus'],
 Marches: ['Marches', 'Stufen', 'Gradini'],
 'Jardins en pente': ['Jardins en pente', 'Hanggärten', 'Giardini in pendenza'],
 Canopée: ['Canopée', 'Baumkronen', 'Chiome degli alberi'],
 Terrasses: ['Terrasses', 'Terrassen', 'Terrazze'],
 Débarcadère: ['Débarcadère', 'Schiffstation', 'Imbarcadero'],
 'Jardin du cloître': ['Jardin du cloître', 'Kreuzganggarten', 'Giardino del chiostro'],
 'Jardin sud': ['Jardin sud', 'Südgarten', 'Giardino sud'],
 'Toitures et façades': ['Toitures et façades', 'Dächer und Fassaden', 'Tetti e facciate'],
 Fronton: ['Fronton', 'Giebel', 'Frontone'],
 Enseignes: ['Enseignes', 'Ladenschilder', 'Insegne'],
 Musée: ['Musée', 'Museum', 'Museo'],
 Université: ['Université', 'Universität', 'Università'],
 Perron: ['Perron', 'Freitreppe', 'Scalinata'],
 Bassin: ['Bassin', 'Becken', 'Vasca'],
 Marquise: ['Marquise', 'Vordach', 'Pensilina'],
 Montée: ['Montée', 'Anstieg', 'Salita'],
 Ferronneries: ['Ferronneries', 'Schmiedearbeiten', 'Ferri battuti'],
 Jardins: ['Jardins', 'Gärten', 'Giardini'],
 'Sentiers du coteau': ['Sentiers du coteau', 'Hangwege', 'Sentieri sul pendio'],
 Vignes: ['Vignes', 'Reben', 'Vigneti'],
 'Maisons du coteau': ['Maisons du coteau', 'Häuser am Hang', 'Case sul pendio'],
 Treilles: ['Treilles', 'Weinlauben', 'Pergolati'],
 'Vitrail du transept': ['Vitrail du transept', 'Glasfenster im Querhaus', 'Vetrata del transetto'],
 'Ombres de la rue': ['Ombres de la rue', 'Schatten in der Strasse', 'Ombre sulla strada'],
 Baie: ['Baie', 'Bucht', 'Baia'],
 'Soleil couchant': ['Soleil couchant', 'Sonnenuntergang', 'Tramonto'],
 Flâneurs: ['Flâneurs', 'Spaziergänger', 'Passanti'],
 Autobus: ['Autobus', 'Busse', 'Autobus'],
 Arrêt: ['Arrêt', 'Haltestelle', 'Fermata'],
 Cyclistes: ['Cyclistes', 'Velofahrer', 'Ciclisti'],
 'Entre les étals': ['Entre les étals', 'Zwischen den Marktständen', 'Tra le bancarelle'],
 'Sous voile': ['Sous voile', 'Unter Segeln', 'A vela'],
 'En mouvement': ['En mouvement', 'In Bewegung', 'In movimento'],
 'Jeux d’eau': ['Jeux d’eau', 'Wasserspiele', 'Giochi d’acqua'],
 Drapeaux: ['Drapeaux', 'Fahnen', 'Bandiere'],
 'Jets d’eau': ['Jets d’eau', 'Wasserfontänen', 'Getti d’acqua'],
 'Escalier ouest': ['Escalier ouest', 'Westtreppe', 'Scala ovest'],
 'Les sphinx': ['Les sphinx', 'Sphingen', 'Le sfingi'],
 Voitures: ['Voitures', 'Autos', 'Automobili'],
 Giratoire: ['Giratoire', 'Kreisel', 'Rotatoria'],
 'Shopping centre': ['Centre commercial', 'Einkaufszentrum', 'Centro commerciale'],
 'Sports halls': ['Salles de sport', 'Sporthallen', 'Palestre'],
 Tribunes: ['Tribunes', 'Tribünen', 'Tribune'],
 'Surface de but': ['Surface de but', 'Torraum', 'Area di porta'],
 'Digue sud': ['Digue sud', 'Südmole', 'Diga sud'],
 'Feu vert': ['Feu vert', 'Grünes Licht', 'Luce verde'],
 Passerelles: ['Passerelles', 'Stege', 'Passerelle'],
 Restaurant: ['Restaurant', 'Restaurant', 'Ristorante'],
 'Au bord du lac': ['Au bord du lac', 'Am See', 'In riva al lago'],
 Plage: ['Plage', 'Strand', 'Spiaggia'],
 Baignade: ['Baignade', 'Badeplatz', 'Zona balneare'],
 'Café-bain': ['Café-bain', 'Badcafé', 'Caffè balneare'],
 Virage: ['Virage', 'Kurve', 'Curva'],
 Jonction: ['Jonction', 'Abzweigung', 'Bivio'],
 Chaussée: ['Chaussée', 'Fahrbahn', 'Carreggiata'],
 Embrasures: ['Embrasures', 'Laibungen', 'Strombature'],
 Soubassements: ['Soubassements', 'Sockel', 'Basamenti'],
 Tuiles: ['Tuiles', 'Dachziegel', 'Tegole'],
 Tabatières: ['Tabatières', 'Dachfenster', 'Lucernari'],
 Feuillage: ['Feuillage', 'Blattwerk', 'Fogliame'],
 Vaguelettes: ['Vaguelettes', 'Kleine Wellen', 'Increspature'],
 'Heure dorée': ['Heure dorée', 'Goldene Stunde', 'Ora dorata'],
 'Château frieze adapted from Gabd': [
  'Frise du Château adaptée d’après Gabd',
  'Schlossfries nach einer Vorlage von Gabd',
  'Fregio del castello adattato da Gabd'
 ],
 'Work in progress': ['En construction', 'Im Aufbau', 'In costruzione'],
 'Welcome to Neuchâtel 3D': ['Bienvenue sur Neuchâtel 3D', 'Willkommen bei Neuchâtel 3D', 'Benvenuti su Neuchâtel 3D'],
 'This city is being rebuilt street by street from Swiss survey data. Some places are detailed, others are still rough.':
  [
   'Cette ville est reconstruite rue après rue à partir des données de la mensuration suisse. Certains lieux sont détaillés, d’autres encore sommaires.',
   'Diese Stadt wird Strasse um Strasse aus Schweizer Vermessungsdaten nachgebaut. Manche Orte sind detailliert, andere noch grob.',
   'Questa città viene ricostruita strada dopo strada a partire dai dati della misurazione svizzera. Alcuni luoghi sono dettagliati, altri ancora approssimativi.'
  ],
 'Have you spotted a mistake, or do you have an idea? Press ⋯ at the top, then # Send feedback, and draw on the picture. No account needed.':
  [
   'Vous avez repéré une erreur ou vous avez une idée ? Appuyez sur ⋯ en haut, puis sur # Donner votre avis, et dessinez sur l’image. Sans compte.',
   'Haben Sie einen Fehler entdeckt oder eine Idee? Drücken Sie oben auf ⋯, dann auf # Feedback senden, und zeichnen Sie auf das Bild. Ohne Konto.',
   'Hai notato un errore o hai un’idea? Premi ⋯ in alto, poi # Invia un commento, e disegna sull’immagine. Senza account.'
  ],
 'Explore the city': ['Explorer la ville', 'Stadt erkunden', 'Esplora la città'],
 'Send feedback': ['Donner votre avis', 'Feedback senden', 'Invia un commento'],
 'Draw on the picture to show the place, then describe what should be better.': [
  'Dessinez sur l’image pour montrer l’endroit, puis décrivez ce qui pourrait être mieux.',
  'Zeichnen Sie auf das Bild, um die Stelle zu zeigen, und beschreiben Sie, was besser sein sollte.',
  'Disegna sull’immagine per indicare il punto, poi descrivi cosa si può migliorare.'
 ],
 Undo: ['Annuler le trait', 'Rückgängig', 'Annulla'],
 'Your message': ['Votre message', 'Ihre Nachricht', 'Il tuo messaggio'],
 'For example: the steps are missing here': [
  'Par exemple : il manque l’escalier ici',
  'Zum Beispiel: Hier fehlt die Treppe',
  'Per esempio: qui manca la scalinata'
 ],
 'The link to this view may show your position.': [
  'Le lien vers cette vue peut indiquer votre position.',
  'Der Link zu dieser Ansicht kann Ihren Standort zeigen.',
  'Il link a questa vista può indicare la tua posizione.'
 ],
 'Sent to the author · No account': [
  'Envoyé à l’auteur · Sans compte',
  'Geht an den Autor · Ohne Konto',
  'Inviato all’autore · Senza account'
 ],
 Details: ['Détails', 'Details', 'Dettagli'],
 'Your message, this picture and the link to this view go to the project’s author. They are stored on Google Cloud in Zurich and deleted after six months. Your network address is not saved with them.':
  [
   'Votre message, cette image et le lien vers cette vue sont envoyés à l’auteur du projet. Ils sont conservés sur Google Cloud à Zurich et supprimés après six mois. Votre adresse réseau n’est pas enregistrée avec eux.',
   'Ihre Nachricht, dieses Bild und der Link zu dieser Ansicht gehen an den Autor des Projekts. Sie werden bei Google Cloud in Zürich gespeichert und nach sechs Monaten gelöscht. Ihre Netzwerkadresse wird nicht mitgespeichert.',
   'Il messaggio, questa immagine e il link a questa vista vanno all’autore del progetto. Sono conservati su Google Cloud a Zurigo ed eliminati dopo sei mesi. Il tuo indirizzo di rete non viene salvato con essi.'
  ],
 Send: ['Envoyer', 'Senden', 'Invia'],
 'New version': ['Nouvelle version', 'Neue Version', 'Nuova versione'],
 Reload: ['Recharger', 'Neu laden', 'Ricarica'],
 Sending: ['Envoi en cours', 'Wird gesendet', 'Invio in corso'],
 'Sending failed. Check your connection and try again.': [
  'L’envoi a échoué. Vérifiez votre connexion et réessayez.',
  'Senden fehlgeschlagen. Prüfen Sie die Verbindung und versuchen Sie es erneut.',
  'Invio non riuscito. Controlla la connessione e riprova.'
 ],
 'Too many messages for now. Try again in a few minutes.': [
  'Trop de messages pour l’instant. Réessayez dans quelques minutes.',
  'Im Moment zu viele Nachrichten. Versuchen Sie es in einigen Minuten erneut.',
  'Troppi messaggi per ora. Riprova tra qualche minuto.'
 ],
 'Thank you': ['Merci', 'Danke', 'Grazie'],
 'Your feedback was sent. It helps to improve the city.': [
  'Votre avis est envoyé. Il aide à améliorer la ville.',
  'Ihr Feedback wurde gesendet. Es hilft, die Stadt zu verbessern.',
  'Il tuo commento è stato inviato. Aiuta a migliorare la città.'
 ],
 Next: ['Suivant', 'Weiter', 'Avanti'],
 'Back to the city': ['Retour à la ville', 'Zurück zur Stadt', 'Torna alla città']
};
export const language = document.documentElement.lang;
const column = ['fr', 'de', 'it'].indexOf(language);
export function t(key: string) {
 return messages[key]?.[column] ?? key;
}
export function viewName(name: string) {
 return name.split(' · ').map(t).join(' · ');
}
