# Gare de Neuchâtel

Use `#gare` for the pedestrian approach, `#stationfront` for the east entrance and
`#horloge` for the suspended clock. `#gareouest` looks up the ramp toward
the other clock. Both sets of hands follow the viewer’s Swiss time.
Compare the overhead `#quais` view with `#garevoie` under the first island roof.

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
