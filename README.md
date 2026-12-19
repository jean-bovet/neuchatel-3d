# Neuchâtel 3D

Explore the waterfront and old town of Neuchâtel, Switzerland, in your browser. Fly from the harbour to the Château, follow the shoreline or watch the evening light move across the Jura.

**[neuchatel-3d.ch](https://neuchatel-3d.ch/)**

![The Neuchâtel waterfront](docs/waterfront.jpg)

© swisstopo · © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Regional elevation sources](public/data/REGIONAL_CREDITS.txt) · Skies by [Poly Haven](public/assets/README.md)

## Six places

Select a picture to open the place in the viewer.

<table>
<tr>
<td width="33%"><a href="https://neuchatel-3d.ch/#chateau"><img src="docs/chateau.jpg" alt="Château"></a><br>Château</td>
<td width="33%"><a href="https://neuchatel-3d.ch/#collegiale"><img src="docs/collegiale.jpg" alt="Collégiale"></a><br>Collégiale</td>
<td width="33%"><a href="https://neuchatel-3d.ch/#halles"><img src="docs/halles.jpg" alt="Place des Halles"></a><br>Place des Halles</td>
</tr>
<tr>
<td width="33%"><a href="https://neuchatel-3d.ch/#pury"><img src="docs/pury.jpg" alt="Place Pury"></a><br>Place Pury</td>
<td width="33%"><a href="https://neuchatel-3d.ch/#dupeyrou"><img src="docs/dupeyrou.jpg" alt="Palais DuPeyrou"></a><br>Palais DuPeyrou</td>
<td width="33%"><a href="https://neuchatel-3d.ch/#esplanade"><img src="docs/esplanade.jpg" alt="Esplanade du Mont-Blanc"></a><br>Esplanade du Mont-Blanc</td>
</tr>
</table>

## Run locally

The viewer and credits use the first supported browser language (English, French, German or Italian), falling back to English. Change your browser’s language order and reload to switch. Place names and the regional provider statement retain their original spelling.

Use Node.js 22.12+ or a current LTS release, npm and a browser with WebGL 2 and hardware acceleration. The processed city, imagery and skies are included.

```sh
npm ci
npm run dev
```

Open [the city](http://127.0.0.1:5173/) or jump to [the Château](http://127.0.0.1:5173/#chateau). Drag to move the map. Use the compass to face north and 2D or 3D to switch between overhead and tilted views. Press H to toggle the controls or select Hide. A single tap or click brings them back. Dragging and zooming keep them hidden.

- Mouse and keyboard — Scroll to zoom toward the pointer or double-click to zoom in. Hold Option (Alt) and drag sideways to rotate or vertically to tilt. Right-drag works too. Move with the arrow keys, hold Shift with the arrows to rotate or tilt, and zoom with + and −. Option with the left and right arrows rotates too. Click the compass to face north, or drag it to rotate and tilt.
- Trackpad — Swipe with two fingers to pan, pinch to zoom, or hold Shift while scrolling to tilt. Two-finger rotation depends on browser support. Some browsers report swipes as mouse wheel events.
- Touch — Pinch to zoom, twist to rotate or slide two fingers together vertically to tilt. Double-tap to zoom in or tap with two fingers to zoom out. For one-handed zoom, double-tap and drag down or up on the second tap.

For Free flight, change Navigation in Settings. On touchscreens, drag to look around, spread two fingers to fly forward or pinch to go back. Drag two fingers together to move sideways or change altitude.

Open Places to browse neighbourhoods such as [Les Parcs](http://127.0.0.1:5173/#lesparcs) or search for a street and number, for example `Parcs 49`. Set the date and sunlight, then reopen Places and choose Copy link or Share view where supported. The link includes the exact viewpoint, date, local time and atmosphere. It leaves out your search text, but the location itself is visible to the recipient.

## Build and test

After building, `npm run benchmark:loading` compares first and return visits on a local origin. It simulates a phone on 4G (12 Mbps, 80 ms request delay) and desktop Wi-Fi (80 Mbps, 20 ms). It expires cache entries immediately, supports ETag revalidation and checks that unchanged archives avoid repeat requests. Times are milliseconds until the viewer reports visibility. Bytes count response bodies served, including partial transfers. These are comparative local measurements.

The build stores elevation differences in centimetres and building coordinates in millimetres, with references for repeated vertices and one colour per building surface. It decodes the archives and checks every grid and building byte against the original data. Vite hashes the compressed files so the viewer can reuse cached copies until their contents change. The plain files remain available for recovery. When a desktop architecture download times out, the viewer remembers the archive path and a one-hour retry deadline in local storage and generates the same geometry locally. Storage is optional.

After building, run `npm run benchmark:navigation` on a GPU to compare orbit, zoom and forward flight on desktop and an emulated phone. Each route warms up for 12 rendered frames and samples 60 more. Compare repeated runs on the same machine at the same render scale. The output includes FPS, 95th percentile frame time in milliseconds, mean triangles and draw calls per frame, and distinct scene materials. Phone navigation is capped at 30 FPS.

```sh
npm run build
npx playwright install chromium
npm test
npm run test:find
npm run preview
```

The tests load the production viewer with compressed and fallback data and check the downloadable source and credits. Serve `dist/` at the root of a domain. Paths such as `/data/` assume a root deployment.

`npm test` also guards performance against the limits in `perf-budgets.json`. It checks the size of every built file and image, the files a desktop and a phone download at startup, and the draw calls, triangles, geometry and texture counts of a settled frame on two fixed views. It prints startup times and memory for information only, because they vary by machine. The browser checks need a GPU, so run `npm test` locally before merging to `main`. The Pages workflow repeats the size check alone.

A check fails above its limit. Fix the regression, or record a new limit with `node scripts/check-budgets.mjs --update` or `node scripts/check-performance.mjs --update` and give the reason in the commit. Tighten the limits the same way in the commit that makes something smaller.

The build prepares static architectural details and verifies their geometry against the live generators. A worker expands the compressed shapes during startup. The viewer falls back to live construction if the worker is unavailable or late. Add `?performance=1` to open the report and check **Prebuilt areas**. In development this also enables the archive generated at server startup. Restart the development server after changing geometry to refresh that archive. Ordinary development views use live construction.

The build generates notices and a separate map-source download from the included data, TypeScript and Python sources. Review these inputs before distributing a modified build. Python preprocessing scripts document the data pipeline. Some steps require external downloads and local source caches. They are optional for viewing the city.

## Record a fly-through

After building, `scripts/record-flight.mjs` records a fixed flight: along the quays from the Esplanade du Mont-Blanc, around the harbour, then over the old town to the Château, from late afternoon into dusk. It draws every frame on its own clock, so the video is smooth on any machine and the same flight can be recorded again as the city changes. Video needs [ffmpeg](https://ffmpeg.org/) on the PATH. Write videos outside the project.

```sh
node scripts/record-flight.mjs --watch
node scripts/record-flight.mjs --out ~/Movies/neuchatel.mp4
node scripts/record-flight.mjs --out ~/Movies/neuchatel-tall.mp4 --size 1080x1920
node scripts/record-flight.mjs --still public/share.jpg --size 1200x630 --at 0.27 --hour 15.5
```

`--watch` plays the flight in a browser window at its real speed, to judge the route before recording. The last command renders the link preview image, and `--place chateau` renders one of the viewer's own places instead. Each frame carries the data credits, and the video ends on a card with the full source statement.

## What is measured

Places searches locally. The first search loads a single address index (62 kB, about 23 kB gzipped). The index covers 3,435 existing official entrances on 231 streets in 2000 Neuchâtel. Coverage is approximate. We keep points within 3 m of a modelled building’s bounding box with walls, rounded to metres. Buildings and addresses can differ in date. Neighbourhoods use existing views or approximate centres along the corresponding street.

To regenerate, pass the [swisstopo LV95 CSV archive](https://data.geo.admin.ch/ch.swisstopo.amtliches-gebaeudeadressverzeichnis/amtliches-gebaeudeadressverzeichnis_ch/amtliches-gebaeudeadressverzeichnis_ch_2056.csv.zip) stored outside the project to `python3 scripts/addresses.py` and save stdout as `public/data/addresses.json`. Check coverage and update the date in LICENSES.md.

The viewer renders 3,863 buildings using Swiss survey geometry. It processes LV95 coordinates in metres and renders east, up and south relative to E 2,561,200, N 1,204,500 and 429 m LN02. The detailed area covers part of the city. Façade details, planting, traffic, water and atmospheric effects include artistic approximations.

The [Banque Cantonale at Place Pury](http://127.0.0.1:5173/#bcn) follows the swissBUILDINGS3D shell. The entrance, balconies, gates and planting are interpretations of the [square façade](https://www.rtn.ch/rtn/Actualite/Region/20240626-Un-projet-pour-des-entreprises-neuchateloises-plus-durables.html) and [lake façade](https://www.bcn.ch/la-bcn/actualites-et-medias/actualites/la-bcn-releve-ses-conditions-dinteret). The photographs are not bundled.

### Landmark views

The following views use swissBUILDINGS3D for the main volumes. Windows, stonework, clocks, planting and sculpture are visual estimates from the linked references. The museum lunette is an original sketch. Photographs stay outside the viewer and its downloads.

| View fragment | Visual reference |
| --- | --- |
| `#maison`, `#oriel` | [Maison des Halles](https://www.neuchatelville.ch/sortir-et-decouvrir/visiter-neuchatel/edifices-remarquables/) |
| `#latin`, `#bibliotheque` | [Collège Latin](https://www.rfj.ch/Htdocs/Images/Pictures/1756402.jpg) and [entrance](https://www.neuchatelville.ch/fileadmin/_processed_/1/6/csm_Photo_Lucas_Vuitel__3__65455a1f94.jpg) |
| `#posteface` | [Hôtel des Postes](https://flatfox.ch/fr/flat/hotel-des-postes-2000-neuchatel/619138/) |
| `#cadran` | [Tour de Diesse](https://www.photos-neuch.net/Neuch/diesse_hiver.html) |
| `#ville`, `#fronton` | [Hôtel de Ville](https://www.j3l.ch/en/P34086/things-to-do/culture-museums/guided-city-tour/guided-tours-of-the-town-hall) |
| `#hotel` | [Hôtel Beau-Rivage](https://www.rtn.ch/rtn/Actualite/Region/20260605-Beau-Rivage-le-sentiment-que-le-vaisseau-amiral-de-l-hotellerie-neuchateloise-se-saborde.html) |
| `#eglise` | [Basilique Notre-Dame, FOFQ](https://commons.wikimedia.org/wiki/File:%C3%89glise_Notre-Dame_2.jpg) ([CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)) |
| `#museeface` | [Musée d’art et d’histoire](https://dominikgehl.com/neuchatel-mahn) |

### Historic buildings

The walls follow the survey. Roof ornaments, window spacing, planting and signage are approximations from the linked views. The courthouse view shows the cantonal court on Rue du Pommier.

- `#salon` [Hôtel DuPeyrou](https://commons.wikimedia.org/wiki/File:H%C3%B4tel_du_Peyrou_-_fa%C3%A7ade_sud.jpg) · Nfriedli · CC0
- `#temple` [Temple du Bas](https://www.eren.ch/neuchatel/culture/patrimoine-architectural/temple-du-bas/) · Paroisse de Neuchâtel
- `#rempart` [Tour des Prisons](https://www.neuchatelville.ch/fantastique/batiments) · Ville de Neuchâtel
- `#canons` [Maison des Chanoines](https://commons.wikimedia.org/wiki/File:Haus_der_Kanoniker.JPG) · Heddielise · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- `#cercle` [Cercle National](https://aasn-archi.ch/projets/cercle-national/) · Reto Duriet · AASN
- `#tourelle` [Hôtel de l’Union commerciale](https://commons.wikimedia.org/wiki/File:L%E2%80%99Union_Commerciale_-_Neuch%C3%A2tel_(4871741621).jpg) · Yannick Bammert · CC BY 2.0
- `#universite` [Université de Neuchâtel](https://www.unine.ch/campus/heures-douverture/) · Université de Neuchâtel
- `#passage` [Théâtre du Passage](https://www.local.ch/fr/d/neuchatel/2000/theatre/theatre-du-passage-Z7-NJsn9QrcgrCPsPfbnjQ) · Benoît Frachebourg
- `#justice` [Hôtel judiciaire](https://www.photos-neuch.net/Neuch/vb_judiciaire.html) · Photos Neuchâtel

### Modern landmarks

The survey sets the main volumes. Glazing, the station canopy, stadium panels and scoreboard, terraces, stone cladding and dome details are interpretations. The observatory view focuses on Pavillon Hirsch.

- `#stationfront` [Gare de Neuchâtel](https://www.rtn.ch/rtn/Actualite/Region/20201019-Debut-des-travaux-en-gare-de-Neuchatel.html) · RTN
- `#ofs` [Tour de l’OFS](https://dominikgehl.com/neuchatel-tour-ofs) · Dominik Gehl
- `#stade` [Stade de la Maladière](https://www.neuchatelville.ch/medias/actualites/detail/les-autorites-neuchateloises-autorisent-yverdon-sport-a-demarrer-sa-saison-de-super-league-au-stade-de-la-maladiere) · Ville de Neuchâtel
- `#beaulac` [Hôtel Beaulac](https://beaulac.ch/) · Hôtel Beaulac
- `#casino` [Casino de Neuchâtel](https://www.casino-neuchatel.ch/infos-pratiques/) · Casino Neuchâtel
- `#duerrenmatt` [Centre Dürrenmatt](https://www.nb.admin.ch/en/centre-duerrenmatt-neuchatel-en) · Swiss National Library
- `#observatoire` [Observatoire cantonal](https://commons.wikimedia.org/wiki/File:Neuch%C3%A2tel,_L%27Observatoire,_Le_Pavillon_Hirsch.JPG) · Sinenomine2 · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)

Garden flowers, the shapes of individual crowns and groups of low shrubs around hillside trees are procedural approximations.

### Old town streets

Follow `#puryest`, `#seyonbas`, `#hallesouest` and `#ruechateau` from Place Pury to Rue du Château. The uphill paving follows OpenStreetMap way 26480453. Doorways follow the local slope along swissBUILDINGS3D walls. Decorative finishes, signs and shop trades are illustrative.

### Rue des Terreaux

The lower lane and upper terrace interpolate the local survey heights separately at the retaining wall. Kerbs, contact shading, crossing paint and paving patterns are schematic. The junction at Caves du Palais follows OpenStreetMap road centrelines.

The [Collège des Terreaux](https://eoren.ch/centre-scolaire/centre-des-terreaux/), [Muséum d’histoire naturelle](https://commons.wikimedia.org/wiki/File:MNHN_Neuchatel_001.jpg) and [Caves du Palais](https://grard.ch/projet/reconversion-caves-du-palais/) use the surveyed building volumes. The school footbridge, window layouts, museum banners and cellar façade are visual approximations. Reference photography by Éorén, Chandres ([CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)) and Serge Grard is excluded from the build.

The façade study uses stepped window surrounds, shutter slats and carved stone profiles to suggest depth over intact surveyed walls. The profiles, colours and surface weathering are visual approximations.

## How it was built

Jean Bovet created Neuchâtel 3D with the help of GPT Astra 6.3, an AI coding model from OpenAI. Jean chose the places, compared each view with the real city and decided when it was good enough. The code was written with the model under that direction.

A few rules kept the result honest:

- **Measured first.** Buildings, terrain and imagery come from Swiss survey data and keep their surveyed positions and heights. What the survey does not record, such as windows, stonework and planting, is drawn from references and named as an approximation under [What is measured](#what-is-measured).
- **Checked by machine.** Every change runs against the tests and the size and speed limits described under [Build and test](#build-and-test), in a real browser.
- **Written independently.** Other 3D cities were studied for ideas. None of their code, shaders or assets is used.

## Inspiration

Special thanks to [chchaoo’s Chicago Cityscape](https://github.com/chchaoo/chicago-cityscape). Its waterfront reflections, transitions between daylight and night, and procedural windows inspired this project. We studied its rendering techniques and developed the Neuchâtel renderer independently around Swiss survey data. [Perth Synthetic Reality](https://github.com/elcronos/perth-synthetic-reality) also informed the treatment of terrain and landmarks.

## License

Original software and documentation are [MIT licensed](LICENSE). Maps, survey data, photographs and third-party software have [separate terms and credits](LICENSES.md). Open **Data credits** in the viewer to download the map source and read the bundled notices.
