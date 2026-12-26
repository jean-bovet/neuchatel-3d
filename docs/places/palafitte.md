# Hôtel Palafitte

The hotel stands on the east shore at Monruz. Its pavilions fan out along three timber walks over the lake and three terraces on the bank. The model lives in `src/places/palafitte-place.ts` and is drawn with the shared place batches. It adds no texture and no animation.

## Sources

- SWISSIMAGE 10 cm (© swisstopo), tile data status 2023, read on 22 December 2026 through the federal WMS for LV95 2563900–2564120, 1205950–1206130. It gives the plan: pavilion positions and orientations, the curved walks, the forked shore link, the main building, the entrance canopy, the paved drive and the bathing pontoon.
- [“Moderne Pfahlbauten” in Neuchâtel im Neuenburgersee](https://commons.wikimedia.org/wiki/File:%22Moderne_Pfahlbauten%22_in_Neuch%C3%A2tel_im_Neuenburgersee_(2016).jpg), JoachimKohler-HB, 22 May 2016, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Lake fronts: white loggia surround, full-height glazing, steel terrace rail, bathing ladder, side bay, round piles under a dark frame.
- [Hôtel Palafitte à Neuchâtel 02](https://commons.wikimedia.org/wiki/File:H%C3%B4tel_Palafitte_%C3%A0_Neuch%C3%A2tel_02.jpg), Philippe Mignot, 25 December 2015, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Side view: horizontal timber cladding, roof rising towards the lake, surround leaning outwards, white shutter, pile spacing.
- The 58 m² suites and 10 m² terraces are the hotel's own description, carried over from the earlier model and not checked again.

No photograph, texture or colour sample was imported. The 2015 and 2016 photographs may not show the present furniture or paintwork.

## Measured and inferred

Local coordinates are metres east, up and south from LV95 2561200, 1204500 and LN02 429 m.

- **Measured on the aerial image.** The 38 rear thresholds and orientations (24 over the lake, 14 on the bank) keep the earlier half-metre tracing; the three lake rows were compared again with the image, the shore rows only by eye. Roof plan near 5 m by 13 m, the narrow bay along one side, walk width near 3.4 m, the fork joining the middle and east arcs to the bank, the gangway to the west arc, the 47 m reception bar, its two lower blocks, the canopy beyond its north-east end, the drive and the cross-shaped pontoon.
- **Estimated from the photographs.** Deck about 2.1 m above the water in May 2016, modelled 2.45 m above the viewer's lake surface so the walks meet the bank. Wall height 2.75 m at the entrance rising to 3.5 m at the lake, piles 0.34 m across, rail height 1.02 m.
- **Inferred.** Rail on the shore side of the walks, pile and beam layout under the decks, pavilion doors and door canopies, façades and storey heights of the main building, restaurant terrace and quay wall, lamp positions along the drive, hedge sizes, tree positions and crowns. The bank rows share one terrace level set just above the terrain grid, which is coarse here.

## Rendering

- Shared geometry: one pitched shell, roof, roof edge, leaning cheek and open pile, each stored once in the architecture archive. Everything else is the common unit box.
- Lower rail, uprights, loungers and ladders are in the nearby fittings group. The body keeps the top rails so terraces read from a distance.
- Lake-facing glazing uses the lit pane finish, so suites glow at dusk without a light of their own. The three drive lamps use the common lamp.
- The drive is a ten-triangle strip in the paving batch, laid on sampled terrain heights.
