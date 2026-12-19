# Bellevaux road pilot

The pilot covers residential and service roads on the 380 × 280 m Bellevaux terrain tile. It uses the existing OpenStreetMap centrelines in `geography.json`, swisstopo heights and the SWISSIMAGE aerial image in `bellevaux.webp`. See [data rights](../LICENSES.md).

## Interpretation

The extract does not specify lane widths or pavement materials. The two avenues use an estimated 6.2 m carriageway with 1.45 m footways on each side. Other residential streets use 5.26 m and 1.12 m respectively. Drives use 3.4 m without footways. The pale bars on Avenue de Bellevaux follow the image approximately. Their purpose is uncertain. No separate crossing or lane inventory was available.

The renderer samples the original centreline at intervals of at most nine metres and interpolates the grade. It levels the cross-section with an extra 1.7 m beside pavements for the outer terrain triangles, then blends back to the hillside over three metres. This is an approximation on the two-metre terrain grid. The last ten metres of the tile retain progressively more of the original relief to meet neighbouring terrain.

The main carriageways share a quarter-metre mask. Two smoothing passes round the boundary of the joined roads. The asphalt, kerb face and paving all follow that boundary. A separate pavement mesh stands 12 cm above the road and drops to about 1.4 cm at service entrances and tile edges. These dimensions and turning curves are visual estimates. The existing street shader draws the paving joints along the curves. Turning Roads off reveals the aerial image on the adjusted terrain. Footpaths, retaining walls and trees are outside this pilot.

## Road paint

Short dashed triangles on Rue Emile-Argand and Rue Jaquet-Droz approximate the markings visible in SWISSIMAGE. They do not establish right of way. Dashed centre lines on Avenue de Bellevaux and Avenue du Mail are illustrative, with gaps at the mapped side roads and the existing transverse bars. Other residential streets keep their unmarked stretches.

The existing asphalt texture encodes paint coverage in its colour channels. The shader sharpens the edges nearby and uses filtered coverage farther away. The markings add no new mesh or texture.

## Visual checks

Compare Rue Emile-Argand at Chemin du Bois-de-Foux from above, Avenue de Bellevaux looking uphill at street level, and Avenue du Mail facing northeast. Check the boundary where the normal road strips resume. Inspect the same views at dusk and on a narrow display. The source image still shows trees and shadows beside the modelled roads.
