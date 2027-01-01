# Surviving buildings through time

The city uses the 2023 swissBUILDINGS3D walls and roofs, surveyed positions and levels and SWISSIMAGE-derived roof colours (© swisstopo). Local metres run east, up and south from E 2561200, N 1204500, 429 m LN02. [Sources and rights](../LICENSES.md) apply. The owner's photo index was checked for coverage. Contemporary views cannot establish the 1946 skyline.

## Dates

[Office fédéral de la statistique, Registre fédéral des bâtiments et des logements](https://www.housing-stat.ch/fr/data/supply/public.html), Neuchâtel, 29 December 2026. Follow [the age map reproduction notes](history-ages.md) for the exact archive hashes, point matching, exclusions and software. Run `python scripts/history-ages.py /path/to/6458.zip --blocks --check` at the root. Omit `--check` to regenerate only `public/data/time-blocks.json`. Keep the archive outside the project.

One integer per survey record in manifest order excluding the 20 supplementary post records. The 783 accepted years are four digits. The 2,653 period codes are GBAUP minus 8010, from 1 to 13. Zero means unknown (427). Verify ordering against the existing age map's survey digest with `node --experimental-strip-types --test tests/unit/time-blocks.test.mjs`.

- A register year normally marks completion. Ease up during the preceding year. Some dates recur often, particularly 1902. The evidence below takes precedence at identified landmarks.
- For the [1830 core and undated survey records](history-dates.md), use the mapped sites, overlapping register periods and yard evidence first. Remaining undated and pre-1919 records in the estimated old centre are at full height by 1850. Elsewhere spread the first period over 1850–1918 and the remaining unknowns over 1918–1946. Spread the second period over 1918–1945. Allow five years for each rise. The [Maladière stadium](places/maladiere.md) and mast rise from 2004 to 2007.
- For later periods use the previous inclusive upper boundary to the current one, clipped to 1946–2023. Rise over 40% of the interval. In all periods spread starts over the time remaining before the final possible start using the first four hexadecimal survey ID digits (zero if missing). Neither phase nor duration establishes a construction date.
- Ground availability takes precedence. Delay the start until land forms at the centre of the survey bounds and allow at least a year to rise. The [Bains des Dames](../src/places/pavilions.ts) and canopy 5956C1F4 straddle water. Use their most inland roof vertices against the modern lake outline. Suppress permanently offshore records and the [bare jetty deck](../src/places/breakwater.ts) AE690DB2 whose frame belongs to the modern scene. Shore transitions and overhangs are approximate.

Full height always uses the modern survey. Surviving buildings may have changed shape, and unknowns can include modern buildings. Windows, façade finishes and corner posts under otherwise unsupported canopies are illustrative. The 20 support records share their parent's timing and lowest pivot. The same year uniform moves the geometry in the colour and shadow passes.

## Before the aerial survey

Historical references checked 29 December 2026. The written sources below supply historical facts only. The 1905 plan and its traces are described separately below.

The city's [Galeries de l’histoire teaching guide](https://www.neuchatelville.ch/fileadmin/sites/ne_ville/images/archives/user_upload/Galeries_CarnetEnseignant.pdf#page=7), pp. 7, 10–11, describes eastward development along Faubourg de l’Hôpital, lakeward extension and diversion of the Seyon in 1843. Approximate the centre with an ellipse around (−45, −125), radii 245 and 157 m, spanning the castle hill, Halles and Hôtel de Ville. Continue east along the surveyed addresses of the Faubourg, allowing 41 m either side in z for building depth. This is an illustrative selection of survivors. It misses outlying settlements, earlier station buildings and demolished blocks. It retains modern alterations. One exception: the Collégiale's north tower stays at the height of the choir roof until it is built in 1867–68 ([1769 scene](history-1769.md)).

Match the following survey IDs by location and extent. The dates represent the whole present volume even where additions came later.

- The guide dates Hôtel DuPeyrou (6394D8C1) to 1771, overriding the register match of 1902. The [municipal school chronology](https://www.neuchatelville.ch/fileadmin/sites/ne_ville/fichiers/Sortir_et_decouvrir/college_des_parcs/1914-2014_le_college_des_Parcs_Claire_Piguet.pdf#page=4) supplies Collège Latin (1FE475E1, 1835), Terreaux north and south (6F677A00, 1853 and 1C975425, 1893), Promenade (3157AE60, 1868) and Parcs (C7349254, 1914).
- Use the [postal inauguration](https://static.mycity.travel/manage/uploads/8/58/91778/3/neuchatel-a-pied.pdf#page=4) in 1896 for 6AF6CE4B and the [station inauguration](https://www.neuchatelville.ch/fileadmin/sites/ne_ville/fichiers/presse/Vivre_la_ville/imported/2017/No12_26_04_2017_LOW.pdf#page=3) in 1936 for CC85CE45. For the [Église rouge](https://www.neuchatelville.ch/sortir-et-decouvrir/visiter-neuchatel/edifices-remarquables/) (A0920B58) show the documented construction interval 1897–1906.

## Landmark phases and lost buildings

The ≈ in the viewer marks an estimated scene even in a year with a dated photograph. The owner's local photo index was checked for all three sites. Modern photos cannot establish lost forms.

- The [museum](https://www.mahn.ch/fr/le-musee-1) opened in 1884. The [City's illustrated account, p. 12](https://www.neuchatelville.ch/fileadmin/sites/ne_ville/fichiers/presse/Vivre_la_ville/imported/2011/VLV_20no_202.pdf#page=12) dates the dome to 1886–87 and the low wings to 1952 and 1953. Limit the central roof and compress the outer bays of survey 29CE5D1D along its long axis until those dates. Both wings grow together because their order is uncertain. Heights and junctions are illustrative.
- See [the stations and football ground](history-venues.md) for the two Sablons predecessors, the 1924 expansion, the former stadium, its lighting and terraces, and the 2007 pitch.

The optional colour key shows how surveyed buildings and the [lost buildings](history-lost.md) were dated. Turquoise marks documented years, gold marks periods or map evidence, and lavender marks inferred timing. Separate venue and port batches keep their original colours. The key describes timing evidence only. It cannot confirm the shape of a historical roof.

## Neuchâtel in Baedeker, 1905

[Neuchâtel, 1:10,000](https://archive.org/stream/02491087.5441.emory.edu/02491087_5441#page/n370/mode/1up), Geographische Anstalt von Wagner & Debes, Leipzig, in Karl Baedeker, *Switzerland and the adjacent portions of Italy, Savoy, and Tyrol*, 1905, at p. 237. This is the publication year. The survey date is unknown. The plate is a traveller’s town plan with grouped houses and symbols. No reusable historical parcel survey was established from SITN, the municipal archives, ETH, e-rara or Gallica.

Public-domain print, credited to the firm, with no individual cartographer identified ([German term for anonymous works](https://www.gesetze-im-internet.de/urhg/__66.html)). Emory University, Manuscript, Archives and Rare Book Library, via [Internet Archive Book Images](https://www.flickr.com/photos/internetarchivebookimages/14740475256/) and [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Switzerland-_and_the_adjacent_portions_of_Italy,_Savoy,_and_Tyrol_-_handbook_for_travellers_(1905)_(14740475256).jpg). The scan is marked “No known copyright restrictions” ([Flickr Commons](https://www.flickr.com/commons/usage/)). Original JPEG SHA-256 `bf549c37ffd97ee1e0ab41113b92c8f4088aaafb2b738cd88cd5c24cb8eeefd4`. The gallery uses the complete plate converted with `cwebp -metadata none -resize 1280 0 -q 76`. Scale each overlay coordinate by the corresponding image dimension ratio and round to the nearest pixel.

Hand-trace the orange areas as [57 polygons](../src/history/blocks/plan.ts), keeping the two large Beaux-Arts courts open. Fit a least-squares similarity from the original 2048 × 1364 pixels (u right, v down) to the centres of the modern LV95 survey bounds in local metres. The controls below are approximate visual centres, given as (u, v, survey ID prefix).

```text
988 915 6AF6CE4B     1227 752 3157AE60    1112 474 6394D8C1
1931 364 A0920B58     348 788 EA00076D     421 741 1BFC9017
851 707 1C975425      821 652 6F677A00    1296 850 29CE5D1D
1659 491 A1974A12
x = 0.728595 u − 0.008673 v − 423.709
z = 0.008673 u + 0.728595 v − 752.185
```

Control residuals are 7.3 m RMS, maximum 9.4 m. These are fit errors, with no independent accuracy estimate for outlying streets. The plan supports block occupancy only. A survey centre just inside a trace can belong to a replacement building. No missing houses are inferred from empty areas and the renderer keeps the measured modern footprints.

Outside the estimated 1850 centre, test the survey bounds centre against the polygons once. For a match, shorten the first period to 1850–1905 and assign undated buildings to 1880–1905, keeping the five-year rise, phase and land constraint above. The 1880 lower bound is illustrative to avoid filling suburbs at the start. Later periods, explicit years and landmarks retain priority. The plan changes completion times for 81 survey records including Bellevue, with 31 additional buildings complete in 1905 on the original shore model. No 1946 or later timing changes.

The square marked *a* west of the port matches Rue du Musée 1 (80CD4140). Use [construction in 1859–61](https://journals.openedition.org/edl/pdf/237#page=8) and the [1861 opening](https://imagesdupatrimoine.ch/notices/le-port-de-neuchatel-avant-la-correction-des-eaux-du-jura/) for the Grand Hôtel Bellevue. [The building survived the conversion to offices around 1920](https://www.rtn.ch/rtn/Actualite/Region/20190725-L-ancien-Hotel-des-impots-est-en-pleine-transformation.html), so the register match of 1919 is too late for its first appearance.

## Port changes

Use the [1946 interpretation](history-waterfront.md) of SWISSIMAGE HIST 1946 © swisstopo. Rotate each wing of [the trace](../src/history/waterfront/trace.ts) back by 32.4° and apply the approximate registration correction of 8 m east and 3 m south, putting the trace origin at (120, −15).

Intersect each rotated rectangle with the projected survey polygons from the age map procedure before simplification. Keep zero-based wings 4–9, 11, 19–25. These have at most about 5% overlap with any surviving roof apart from wing 21, about 49% under the roof dated 1998. Omit the other groups where the survey already represents substantial parts of the old blocks. Small overlaps are within tracing uncertainty.

Seat the hipped wings at the supplied ground level at their centres. With no earlier identification, stagger their appearance from 1920–1938 (or later if the land forms later), reaching full height in 1946. Ease them down from 1946 to 2023, ending wing 21 by 1997 and landing sheds 22 and 23 by 1960 before the quay retreats. Construction and removal dates, uses and historical heights are unknown.

The [Maladière reconstructions](history-lost.md) add eleven volumes across time, including the Desor estate, riding hall, gasworks and former school. Their silhouettes and removal dates are estimates. Most other demolished structures remain absent.
