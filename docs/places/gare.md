# Gare de Neuchâtel

Use `#gare` for the pedestrian approach, `#stationfront` for the east entrance and
`#horloge` for the suspended clock. `#gareouest` looks up the ramp toward
the other clock. Both sets of hands follow the viewer’s Swiss time.
Compare the overhead `#quais` view with `#garevoie` under the first island roof.

## Chemin du Châble

The [mapped steps](https://www.openstreetmap.org/way/49771177) run 12.90 m
between ways 1353881836 and 49771173. The [SWISSIMAGE photograph](https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2563900,1206417,2563960,1206477&WIDTH=600&HEIGHT=600&FORMAT=image/jpeg)
shows the north junction and steps on both approaches. Trees hide the south
mouth. Neither portal profile is visible. The [city notice](https://www.neuchatelville.ch/fileadmin/sites/ne_ville/fichiers/presse/communiques_presse/imported/2010/chemin_20du_20chable.pdf)
describes pedestrian access during works, not a permanent cross section.

The upper grade falls to 473.4 m LN02 then rises 0.2 m beside the bank.
Keep the junction at about 473.46 m plus 18 cm of paving. The [swisstopo profile](https://api3.geo.admin.ch/rest/services/profile.json?geom=%7B%22type%22%3A%22LineString%22%2C%22coordinates%22%3A%5B%5B2563919.5%2C1206468%5D%2C%5B2563925.42%2C1206455.59%5D%2C%5B2563926.83%2C1206452.87%5D%2C%5B2563933.53%2C1206441.85%5D%2C%5B2563939.76%2C1206431.6%5D%5D%7D&sr=2056&nb_points=46&distinct_points=true&elevation_models=COMB)
reads 472.3 and 469.0 m near the mapped ends but 474.7–474.8 m over
the railway. Those terrain samples mix the bank, sunken stair and deck.
The [swissTLM3D underpass axis](../sources.md#chemin-du-châble-railway-steps)
gives 471.83 m at the north lip and 469.324 m at the south. The upper
stair axis ends 0.32 m away at the same north height. Keep the existing
475.6 m railway and assumed flat soffit at 474.85 m, leaving at least
3.02 m of headroom. The 2 m opening, retaining walls and bank returns
are estimates. Ten 18.1 cm risers descend from the junction. Inside,
two flights of seven 17.9 cm risers have 70 cm treads, an 80 cm central
landing and half a metre of level paving at either end.

The last 1.3 m turns onto the lower path at 469.08 m. Its estimated
18% grade rejoins the existing bed 10 m down the path. After 80 cm,
nine 1.56 m wide treads with 80 cm going and 14.4 cm falls sit 2 cm
above the bedding at their uphill edges. They stop at 8 m before the
next automatically fitted flight. The camera follows a smooth slope
through the steps and returns to the terrain over the first metre
of the lower path. The exact stair arrangement remains unverified.
See `#chablenord` and `#chablepass`.

## Passage sous-voies

The subway follows [OpenStreetMap way 1505092668](https://www.openstreetmap.org/way/1505092668)
under the seven tracks. Each island has mapped steps on the west
(ways 579951163, 579951167 and 579951165, 26 or 27 steps) and a covered
ramp on the east (ways 579951161, 579951159 and 579951157). On the north
side [way 1222102214](https://www.openstreetmap.org/way/1222102214) is
the ramp along the last track and [way 32078637](https://www.openstreetmap.org/way/32078637)
the 42 steps to Faubourg de la Gare. The [SWISSIMAGE photograph](https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2561660,1205120,2561780,1205270&WIDTH=1200&HEIGHT=1500&FORMAT=image/jpeg)
shows that ramp and the steps in the open. The platform roofs hide
every island access, and no ground-level photograph of the bore, the
portal or the wells was verified.

Swiss height samples give [475.6 m LN02](https://api3.geo.admin.ch/rest/services/height?easting=2561722.04&northing=1205246.86)
on the north landing, [479.1 m](https://api3.geo.admin.ch/rest/services/height?easting=2561669.8&northing=1205220.3)
at the top of the ramp, [482.3 m](https://api3.geo.admin.ch/rest/services/height?easting=2561740.9&northing=1205256.2)
above the steps and [479.5 m](https://api3.geo.admin.ch/rest/services/height?easting=2561732.32&northing=1205225.37)
on the platforms. The floor is level at 475.6 m, 4.3 m below the
modelled platform top, which fits 26 risers of 0.166 m.

### Height check, 31 December 2026

The open court was read again on swissALTI3D at 0.5 m (2021 tiles
2561-1205, © swisstopo, EPSG 2056/5728, bilinear at pixel centres), along
the station frame of `stationPass.ts` (u along the platforms from the
bore, metres LN02):

| Place | Measured | Before | Now |
| --- | ---: | ---: | ---: |
| Landing, u 2 to 11 | 475.60 to 475.63 | 475.6 | 475.6 |
| Ramp, u −10, −30, −48 | 476.42, 477.72, 478.97 | 476.47, 477.84, 479.07 | 476.42, 477.72, 478.89 |
| Ramp top, u −50 to −52 | 479.05 to 479.13 | 479.3 | 479.1 |
| First landing, u 15.7 to 17.1 | 477.8 | none (477.4 on the flight) | 477.8 |
| Second landing, u 21.7 to 22.8 | 480.1 | none (479.5 on the flight) | 480.0 |
| Head of the steps, u 27 to 29.5 | 482.15 to 482.26 | 481.7 | 482.2 |

The street steps are therefore three flights of fourteen risers of
0.157 m with two landings, not one flight of 42 risers of 0.145 m, and
their feet and heads follow the measured breaks (11.3, 15.6, 17.1,
21.6, 22.8 and 27.0 m). The ramp top now meets the modelled ground,
which reads 479.07 to 479.09 m there: the earlier 0.2 m step is gone.
The swissTLM3D stair axis (482.14 m) and the height sample above (482.3 m)
agree with the new head.

Approximations. The modelled bank north of the head comes from the 2 m
terrain and only reaches 482.2 m about 1.4 m beyond the measured wall
(across −58.7 instead of −57.2). The head landing is drawn 2.1 m deep,
to across −59.0, so that it meets the modelled pavement without a dip,
with a skirt on each side. The flights keep the mapped centreline and
the 3.2 m court width. The 14-14-14 split of the 42 mapped steps is
inferred from the three equal rises.

Left as they are, with the reason:

- **Floor under the tracks, 475.6 m.** swissTLM3D gives 475.05 m at
  every underground vertex (axes 06DE9401, 36B12AC2, 51F5255B and the
  island branches) but 475.49 m at its own junction in the open court,
  3 m away, where the terrain reads 475.60 m. Those vertices cannot be
  seen from the air, and a 0.5 m drop within 3 m of the portal is not a
  believable grade beside a 6.6 % ramp. The floor stays level with the
  measured landing. A section of the subway or a level taken inside
  would settle it.
- **South end.** The real passage continues as stairs to the hall
  (axis E472CFE0, 475.05 to 479.57 m). It is indoors and not drawn, so
  the bore still ends at a wall.
- **Island ramps and stairs, 479.915 m.** Their tops are the platform
  decks of `garePlatforms.ts`, not heights of the passage. The 479.15 to
  479.42 m read on the swissTLM3D ramp axes lie under the roofs. On the
  uncovered platform ends the 0.5 m terrain reads 479.55 to 479.84 m on
  the first two islands (model 0.1 to 0.35 m high), 479.37 to 479.50 m
  on the third (model about 0.45 m high) and 478.9 to 479.1 m on the
  ballast (model 479.135 m). Lowering one ramp top alone would leave a
  step at the deck. A correction belongs to the platforms: one deck
  height per island, with the roof posts, benches, edge lines and both
  accesses moved together.
- **Walking onto a platform.** The camera ground does not know the
  raised decks: at the head of each island stair and ramp the eye drops
  about 0.5 m onto the track grade (0.8 m back up). This was so before
  and is a matter for the platforms too.

The mapped stair feet and ramp feet put the bore walls about 6 m apart.
That width, the 2.6 m headroom, the 2.6 m wells, the two flights with
a landing, the parapets, the lining colours and the lamp strip are
approximations. No photograph shows how the roofs are carried over the
wells. A roof post that would stand in a well, or within 3 m of its
head, is drawn as a pair of posts beside the parapets under a cross
beam, and a shelter that would overlap a well moves along the platform
to the nearest clear bay. Both are approximations.
The hall stairs and escalators, the west leg to the car park
(way 28157543) and the Fun'ambule link (ways 155193668, 823217733 and
823217735) are indoors and are not drawn: the bore ends at a wall
under the first platform. See `#stationpass`, `#stationpassquai` and
`#stationpassvoies`.

## Measurements

The existing swissBUILDINGS3D shell sets the wall and roof lines. The south
wall spans about 50.2 m. The west wall spans 32.7 m with a central projection
of about 0.16 m. The separate west canopy measures about 34.4 × 7.8 m at
485.34 m LN02. In the viewer’s local frame its roof is at 56.34 m.

The straight section uses the existing OpenStreetMap track axes, rotated
about the point E 2,561,740, N 1,205,194 in LV95. The three surveyed island
roofs extend about 152, 152 and 106 m. Their valleys sit 54.27, 54.27 and
54.52 m above the viewer datum of 429 m LN02. The last roof tapers at the
west end. Its supports use a narrower constant span.

The rails and wheel centres share a simplified 1.435 m spacing. The rail
head is 50.436 m above the datum. Platform heights, markings, steel sections,
seating, numbered signs and the five-car train are illustrative. The parked
train belongs to Activity and has no connection to moving traffic.

## Place de la Gare

The [September 2024 CFF brochure](https://sbb-immobilien.ch/wp-content/uploads/2024/08/IM-BW-NAK_VO_Appel_offres_surface_commercial_Neuchatel.pdf)
shows the **west** clock on the cover. Compare the approach ramp in the
[wide CFF view](https://cdn.img.sbb.ch/content/dam/internet/shared/images/gebaeude/bahnhoefe/Bahnhof-Neuchatel.jpg).
Page 10 locates Parvis Ouest, Parvis Est, the tracks and the row of shops
along Place de la Gare. Page 14 shows the south doors, including the
stairs and the separate accesses around unit 307. We approximate their
positions on a thirteen-bay grid. The shop displays, blinds, fascia colours
and lighting are illustrative. They do not identify current tenants.

Looking inland from the lake, east is on the right. The long south wall
turns north at the east end. The nine upper bays above the postal lockers
face the east forecourt, with the glazed entrance to their right on a low
wing. Compare the Commons entrance below with the
[oblique view](https://c.nau.ch/i/kryNW/1360/680/bahnhof-neuenburg.jpg)
and [wider doorway view](https://bnj.blob.core.windows.net/assets/Htdocs/Images/IF_Content_813/574254.jpg).
The survey places that wing 13.9 m behind the south wall, with its flat
edge at 54.82 m above the datum. The cantilever, roof lights, directory,
ticket machines and sign spacing are visual estimates. The smaller hanging
clock and town name are retained scene details whose positions are unverified.

The street follows the bend of OSM way 1166198765. The bundled SWISSIMAGE
inset shows trees along the south frontage and transverse markings near
the two forecourts. Crown shapes, crossing widths, yellow paint and lane
edges are approximations. The model omits individual shop interiors,
terrace furniture and overhead street wiring.

## Visual references

The two fans follow the OSM ways in geography.json. The straight platform
ends ease back to the mapped turnouts. Rail height, ballast shoulders,
sleeper phase, contact heights and transverse supports are inferred.
The [station photograph](https://c.nau.ch/i/oDwwp/680/sbb.jpg) and the
bundled SWISSIMAGE station inset informed the appearance. No photograph
from the news site is bundled. The switches are static visual approximations.

Beyond the station, the open track profile uses an inferred 34 ‰ grade
limit, lifted above terrain samples at the centre, both sides of the gauge
and between rows. Ballast shoulders return to the original ground. This can
overestimate rail height on steep banks. Road decks and tunnels are treated
as separate levels. The Vauseyon approach replaces whole 20 m terrain cells
with a 2 m inset. Its floor follows both OSM axes and an estimated grade
between the [published station heights](https://www.schienenverkehr-schweiz.ch/Strecken/Bahnstrecke_Neuchatel_-_Buttes_und_Pontarlier).
The cutting width and side slopes are inferred.

An eastern 2.5 m inset separates the two railway grades under the road
bridges. The shorter crossing shares an inferred 2.5% road plane with
its kerbs and approaches, blended into the survey over the next 17 m.
The longer span has an inferred 1.25 m camber. The 17 additional
railway decks use local minimum levels estimated from adjoining banks
and roads, independent of the existing two-track Serrières viaduct.
At Vauseyon the two OSM ways 32115121 and 37214730 run through one
vault. Their mean endpoints are 57.6 m apart, consistent with the
[58 m listed length](https://www.travers-info.ch/fr/cartech.shtml).
The [SWISSIMAGE aerial photograph of both ends](https://wms.geo.admin.ch/?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:2056&BBOX=2560150,1204330,2560280,1204480&WIDTH=1300&HEIGHT=1500&FORMAT=image/jpeg)
shows the footway crossing the northern approach and the narrow southern
cutting beside Chemin de la Caille. It does not show the portal faces
straight on. The 9.6 m opening, 7.25 m crown, masonry and projecting
returns are estimates, not measured profiles.

The [swisstopo terrain profile](https://api3.geo.admin.ch/rest/services/profile.json?geom=%7B%22type%22%3A%22LineString%22%2C%22coordinates%22%3A%5B%5B2560231%2C1204449%5D%2C%5B2560194%2C1204359%5D%5D%7D&sr=2056&nb_points=20&distinct_points=true)
samples the exposed bed at about 473.1–473.2 m LN02 to the north and
473.6–473.7 m to the south. The model uses 474.65 m at the north end
to join the existing elevated viaduct within its grade limit and 473.72 m
at the south end, then blends into the previous cutting by local z = 212 m.
The underground grade is interpolated. The passenger service now runs
through the vault and ends around the bend southwest of the cutting.

The remaining arched portals and the short eastern concrete cover
are illustrations of mapped tunnel ends.
Wing walls, ballast shoulders, parapets and masonry are illustrative.
One canopy intersecting the Vauseyon retaining face is omitted.
Shared track nodes split the eastern turnouts at the mapped switches.
The [Gibet line description](https://www.dokumentationszentrum-eisenbahnforschung.org/neuchatel-lachaux-de-fonds-lelocle)
and [Bern line diagram](https://www.schienenverkehr-schweiz.ch/Strecken/Bahnstrecke_Bern_-_Neuenburg)
help distinguish the branches. The [Vauseyon works photograph](https://media.arcinfo.ch/media/image/105/nf_medium_16_9/chantier-cff-15798.jpg)
shows the narrow corridor and a cantilever. Supports, clearances, wire
heights and the choice of electrified sidings are visual estimates only.
The separate Littorail alignment and train are unchanged.

These Wikimedia Commons photographs informed original geometry and lettering.
No photographs are included in the viewer or its downloads.

- [Entrance and postal lockers](https://commons.wikimedia.org/wiki/File:Entr%C3%A9e_de_la_gare_de_Neuch%C3%A2tel.jpg).
- [West clock and forecourt supports](https://commons.wikimedia.org/wiki/File:Neuch%C3%A2tel_station.JPG). The dial, parapet, finish and column spacing are approximations.
- [Platform structure and blue signs](https://commons.wikimedia.org/wiki/File:Neuchatel_RE_96454_040417.jpg). Braces and lights follow the roof profile. The numbers are illustrative and provide no timetable information.
