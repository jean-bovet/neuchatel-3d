# Bellevaux road pilot

The pilot covers residential and service roads on the 380 × 280 m Bellevaux terrain tile. It uses the existing OpenStreetMap centrelines in `geography.json`, swisstopo heights and the SWISSIMAGE aerial image in `bellevaux.webp`. See [data rights](../LICENSES.md).

## Interpretation

The extract does not specify lane widths or pavement materials. The two avenues use an estimated 6.2 m carriageway with 1.45 m footways on each side. Other residential streets use 5.26 m and 1.12 m respectively. Drives use 3.4 m without footways. The pale bars on Avenue de Bellevaux follow the image approximately. Their purpose is uncertain. No separate crossing or lane inventory was available.

The renderer samples the original centreline at intervals of at most nine metres and interpolates the grade. It levels the cross-section and blends back to the hillside within three metres of the outer edge. This is an approximation on the two-metre terrain grid. The last ten metres of the tile retain progressively more of the original relief to meet neighbouring terrain.

One road layer follows the same triangles as the ground. Successive passes join the paving, kerbs, gutters and asphalt across the network. Kerbs and paving joints are drawn on the surface. They have no vertical faces. Turning Roads off reveals the aerial image on the adjusted terrain. The pilot leaves footpaths, retaining walls and tree cover outside the road surface unchanged.

## Visual checks

Compare Rue Emile-Argand at Chemin du Bois-de-Foux from above, Avenue de Bellevaux looking uphill at street level, and Avenue du Mail facing northeast. Check the boundary where the normal road strips resume. Inspect the same views at dusk and on a narrow display. The source image still shows trees and shadows beside the modelled roads.
