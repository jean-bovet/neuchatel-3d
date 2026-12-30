# Port de Neuchâtel in 1946

The model covers a 550 × 290 m cut through the port, the open square behind it and the old shore to the east. The slice ends in open water beyond the two narrow arms. Its straight outer edges are cuts, including the one immediately east of the first complete courtyard block.

## Evidence and reuse

[SWISSIMAGE HIST 1946](https://www.swisstopo.admin.ch/en/orthoimage-swissimage-hist-1946) © swisstopo, black and white, 1 m ground sampling. The date identifies the aerial survey. It does not date construction. [Free geodata terms](https://www.swisstopo.admin.ch/en/terms-of-use-free-geodata-and-geoservices) allow processing and redistribution including commercial use with source credit. Keep © swisstopo on the derived plan, views and copies. Only original drawing instructions and interpreted coordinates ship. No aerial tiles are embedded. The owner's photo index was checked for coverage. Modern ground photos cannot establish the 1946 layout.

To repeat the comparison, use the [historical tile](https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage-product_1946/default/1946/2056/25/552/568.jpeg) as a template. Stitch columns 552 through 554 west to east, rows 567 through 569 north to south, 256 px per tile. For visual comparison only, substitute [modern SWISSIMAGE](https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/2056/25/552/568.jpeg) © swisstopo (current endpoint, checked 29 December 2026, same terms, capture year unspecified).

The LV95 top left is E 2,561,312 N 1,204,848. Rotate clockwise 32.4° in image space about pixel (0,330), putting that point at (0,0). Read metres u along the waterfront and v lakeward, cropping u = 0…550, v = 5…295. With c and s the cosine and sine of that angle, E = 2,561,312 + cu + sv, N = 1,204,518 + su − cv. The scene uses this rotated plan centred on (275,150), positive height up. Water is the city's nominal 429 m LN02 reference. No 1946 lake gauge or terrain heights are inferred.

The historical dataset itself is not available for free download. The trace is the project's interpretation of the public interactive layer under the [FSDI terms for analysis and publication](https://www.geo.admin.ch/en/general-terms-of-use-fsdi). Neither the model nor the map source offers a copy of the mosaic.

## Comparing positions

The formula above gives nominal tile coordinates. For comparison with today's map, add roughly 8 m east and 3 m south (subtract 3 from N), consistent with the aerial comparison. This is an approximate local registration. Translating the entire cut and its centre together leaves the independent scene unchanged.

As a cross-check, match 69 × 69 px patches centred at the following (u,v) positions on the rotated images. Blur greyscale with a 1.5 px Gaussian and maximise normalised cross-correlation over ±15 integer pixels on both axes. The best shifts from old to modern were (8,9) at (166,49), (4,5) at (495,58), (8,6) at (400,126), (2,8) at (133,172) and (7,8) at (220,221). These five matches scored 0.60–0.81 and averaged about 9 m east and 3 m south after rotation back. Two weaker matches at (392,58) and (302,148) scored below 0.5. Shadows, roof parallax and real changes limit local agreement. Do not use the shift to infer small changes in quay width.

## Reading the trace

- Follow the tonal break from the west beach around the basin to the long avenue. The inner corners near (149,101) and (297,100), the two outer tips near (199,260) and (243,260) and the promenade near v = 176 are checks. Leave the gap at each narrow arm as suggested by dark pixels. Widths and connections at this scale are ambiguous.
- East of the harbour the modern marina, projecting stone barrier, round plaza and large roof on reclaimed ground are absent from the photograph. The model leaves this area as water. The open strip along the east quay instead has small dark groups interpreted as low structures and trees. West of the basin, broken roof groups and gardens replace today's more regular outlines. The square behind the landing stays open. Light streaks at the landing are interpreted as moored boats and piers, with uncertain separation.
- Draw principal streets through light gaps between roof groups. Group dark ridges and adjoining light planes into rectangular wings. Small dark marks may be shadows, trees or sheds. Errors of several metres or more are plausible, particularly for roof displacement, oblique streets, narrow piers and shadowed courtyards. This is a selective reading, not a parcel survey or an inventory of demolitions.
- All heights, roof pitches, windows, chimneys, boats, planting, road widths, colours, flat ground and lighting are illustrative. Day and dusk show the same geometry. Neither simulates the capture time.
