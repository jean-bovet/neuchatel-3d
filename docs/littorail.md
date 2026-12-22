# Littorail along the lake

The scene follows one through track from Place Pury via Évole and
Champ-Bougin to Port-de-Serrières. It leaves the existing depot fan and
the bay landmark curve intact.

## Evidence

* © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
  Swiss Overpass extract, 21 December 2026. Ways 35681675, 43141417,
  1125602311, 43141416, 44431600 and 37323366 trace the route. Stop nodes
  12163755092, 559344524, 12163755094 and 12163790510 and platforms
  35681677, 1125449168, 657027595 and 1125456845
  locate the boarding areas. Coordinates were transformed from WGS84 to
  LV95, rounded to decimetres and simplified. East and south are relative
  to E 2561200, N 1204500. The adapted map coordinates are offered under
  ODbL in the map source described in LICENSES.md.
* [SWISSIMAGE](https://map.geo.admin.ch/#/map?lang=fr&center=2560700,1204200&z=17&bgLayer=ch.swisstopo.swissimage)
  © swisstopo shows the corridor between the road and the lakeside path,
  passing inland of the depot. The LN02 profile uses the local terrain
  samples minus 429 m, smoothed with estimated ballast clearance and tied
  to the existing 5.22 m rail heads at both ends of the bay.
* The [western aerial](https://map.geo.admin.ch/#/map?lang=fr&center=2559700,1203650&z=16&bgLayer=ch.swisstopo.swissimage)
  shows the track on the lake side of the highway and two footbridges.
  The federal [profile service](https://api3.geo.admin.ch/rest/services/profile.json)
  supplied DTM2 heights along the LV95 line on 21 December 2026
  (© swisstopo, 160 requested samples including the Évole approach).
  Western ground levels run from about 431.6 to 432.5 m LN02. The
  smoothed rail heads sit roughly 45 cm above those samples.
* [Place Pury photographs](https://www.tramsandtrains.de/schweiz/neuchatel/index.php),
  [Serrières](https://www.photos-neuch.net/Neuch/littorail.html),
  [Port-de-Serrières](https://tundria.com/trams/CHE/Neuchatel-2023.php)
  and the [Évole yard references](sources.md) inform the platform edging
  and overhead equipment. No reference images are distributed.

## Limits

West of the 4 m grid the ground mesh samples at 20 m intervals. The
grade follows the rendered triangles at one-metre intervals along the
centreline and 1.6 m to each side. Where a bank protrudes through the
ballast, its supporting land vertices are lowered in proportion to their
triangle weights. The mesh shares those vertices beyond the track.
Lake vertices and the core boundary stay fixed. Retaining faces support
the bed over low patches. Adjacent slopes and paths remain approximate.

At Port-de-Serrières the tram stops on the lake-side track, about 23 m
before the end of the model. Reversal there is a simulation choice.
The real line continues toward Boudry.

The second tracks at Place Pury and Port-de-Serrières, switches, shelters and detailed bridge
structure are omitted. Platform lengths, signs, clearances, sleepers,
pole spacing and wire profiles are illustrative. The service uses an
estimated 11 m/s cruise, ten seconds to accelerate or brake, ten seconds
at Évole and Champ-Bougin and eighteen at each end.
The live clock controls the extended run. With live activity off, the
original bay pose and ambient motion remain available.
