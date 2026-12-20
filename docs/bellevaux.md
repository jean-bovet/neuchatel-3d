# Bellevaux roads

Bellevaux was the first neighbourhood to receive graded roads with raised pavements. The same approach now covers the other neighbourhoods, as summarised under “Reusable road rendering” in [AGENTS.md](../AGENTS.md). This note records the Bellevaux measurements and the memory comparison that led to it.

The work covers residential and service roads on the 380 × 280 m Bellevaux terrain tile. It uses the existing OpenStreetMap centrelines in `geography.json`, swisstopo heights and the SWISSIMAGE aerial image in `bellevaux.webp`. See [data rights](../LICENSES.md).

## Interpretation

The extract does not specify lane widths or pavement materials. The two avenues use an estimated 6.2 m carriageway with 1.45 m footways on each side. Other residential streets use 5.26 m and 1.12 m respectively. Drives use 3.4 m without footways. The pale bars on Avenue de Bellevaux follow the image approximately. Their purpose is uncertain. No separate crossing or lane inventory was available.

The renderer samples the original centreline at intervals of at most nine metres and interpolates the grade. It levels the cross-section with an extra 1.7 m beside pavements for the outer terrain triangles, then blends back to the hillside over three metres. This is an approximation on the two-metre terrain grid. The last ten metres of the tile retain progressively more of the original relief to meet neighbouring terrain.

The main carriageways share a quarter-metre mask. Two smoothing passes round the boundary of the joined roads. The asphalt, kerb face and paving all follow that boundary. A separate pavement mesh stands 12 cm above the road and drops to about 1.4 cm at service entrances and tile edges. These dimensions and turning curves are visual estimates. The existing street shader draws the paving joints along the curves. Turning Roads off reveals the aerial image on the adjusted terrain. Footpaths, retaining walls and trees were outside this work. They were added later for the whole city.

## Road paint

Short dashed triangles on Rue Emile-Argand and Rue Jaquet-Droz approximate the markings visible in SWISSIMAGE. They do not establish right of way. Dashed centre lines on Avenue de Bellevaux and Avenue du Mail are illustrative, with gaps at the mapped side roads and the existing transverse bars. Other residential streets keep their unmarked stretches.

The road texture stores one unsigned byte per pixel. Zero is outside the road, 96 represents the gutter, 128 represents asphalt and higher values encode paint coverage. The shader restores the colours, sharpens the edges nearby and uses filtered coverage farther away. The markings add no new mesh or texture.

## Texture memory

The road canvas is temporary. Packing it into an R8 texture replaces the previous four-channel sRGB texture at the same resolution. The conversion needs a temporary pixel readback during loading. These figures count the WebGL texture levels, excluding driver padding, temporary allocations and other layers.

| Device | Resolution | Levels | Previous bytes | R8 bytes |
| --- | --- | ---: | ---: | ---: |
| Desktop | 1900 × 1400 | 11 | 14,185,276 | 3,546,319 |
| Phone | 950 × 700 | 10 | 3,545,276 | 886,319 |

Each level halves both dimensions, rounding down to a minimum of one pixel. The performance check guards the format, dimensions and mipmap setting on both devices.

## Geometry memory

The asphalt uses the terrain's buffers with separate texture coordinates computed by the material. A 17 mm offset keeps the surface above the ground. Each of the 8,725 pavement segments uses the same 14 vertices and eight triangles. Each end stores four floats for the position and distance along the street, plus four signed millimetre values for the width vector, rise and skirt. The colour and contact-shadow passes reconstruct the same shape.

| Extra buffer bytes over the original viewer | First version | Shared geometry |
| --- | ---: | ---: |
| Asphalt grid | 1,180,992 | 0 |
| Pavements, including all instances | 3,110,720 | 419,352 |
| Approach subdivisions | 106,920 | 106,920 |
| Total | 4,398,632 | 526,272 |

The desktop and emulated phone builds saved 3,872,360 bytes each at the junction. The comparison counts each unique vertex and index buffer once, including the instance attributes. It excludes textures, driver overhead and temporary allocations. Each additional pavement segment costs 48 bytes. Texture resolution and geometry outside the tile were unchanged.

## Visual checks

Compare Rue Emile-Argand at Chemin du Bois-de-Foux from above, Avenue de Bellevaux looking uphill at street level, and Avenue du Mail facing northeast. Check the boundary where the normal road strips resume. Inspect the same views at dusk and on a narrow display. The source image still shows trees and shadows beside the modelled roads.
