# Playgrounds

The street furniture layer draws one batch per playground, with its shared solid finish and 185 m distance limit. The geometry is built locally. It needs no image, archive entry or custom place. The ground and court disappear with the equipment.

## Add a layout

Add an entry to `playgrounds` in [playgrounds.ts](../../src/roads/playgrounds.ts). Copy an existing entry to reuse its finish and ground clearance.

- Set `position` to [x, z, yaw]. Use city metres east and south. Yaw is in degrees, positive from east towards north.
- Set `outline` to the width and depth of the rectangular play area in metres. The low timber border follows its edges.
- Give each item in `pieces` a kind (`swing`, `seesaw`, `net` or `frame`), local x and z offsets from the centre and a turn in degrees relative to the pad.
- For a separate red court, add `court` with its own city x, z, yaw, width and depth. Check the corners against trees, paths and street furniture.

The pad samples the viewer's surveyed terrain at intervals of at most 80 cm. Each support samples the terrain at its own foot. The small vertical offsets clear existing ground finishes, including the raised Jardin anglais lawn. The paint follows the court slope. No grading changes the terrain.

As with benches, visitors can walk through the whole site. Simulated pedestrians avoid the swing frame, see-saw beam, climbing tower and rope bridges. The edging, pads and court reserve no space. No equipment is a seat for the resident animation.

## Evidence and limits

On 31 December 2026 the layouts were read from the project's SWISSIMAGE mosaic (© swisstopo, `public/data/centre.jpg`, acquisition date uncertain). The upper left is LV95 E 2,560,900 and N 1,204,900. At three pixels per metre, image column and row divided by three give city x and z after subtracting 300 and 400 respectively. Heights use the existing swissALTI3D surface in LN02 relative to 429 m.

The author's photographs show the timber see-saw and three blue rope hoops at Jardin anglais, and the sand, metal supports, suspended steps and red playing surface at Chemin de la Boine 29. The equipment profiles, swing seats, counts, colours, pad boundaries and court markings are estimates. No slide could be identified. The Jardin anglais pad sits west of the inventory point to clear the existing tree, fountain planting and diagonal path. At Boine the pad leaves space beside the mapped benches. The simulated court follows the terrain, so its slope can differ from the real paved court.
