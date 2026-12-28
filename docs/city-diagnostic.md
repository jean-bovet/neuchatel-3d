# City data review

After `npm ci`, run this from the project root. Choose an existing parent outside the checkout. The command creates a fresh directory and refuses to overwrite an earlier run.

```sh
review=$(mktemp -d)
node scripts/city-diagnostic.mjs "$review/city"
node --test tests/unit/city-diagnostic.test.mjs
```

Open `city.svg` locally and zoom to the blue rings (height) and pink dots (trunk conflicts). Search `findings.json` for a survey ID or a way number. The report gives local x east and z south in metres and Swiss LV95 east and north. Roof and ground elevations are LN02 metres. Missing or empty required layers, incomplete terrain grids or a short roof buffer give a nonzero exit and a report listing unavailable layers. Review flags alone allow the command to succeed.

## How to interpret the map

- The solid frame encloses the 5,980 × 4,980 m geography grid. The dashed frame marks the finer 2,000 × 1,600 m core. These are terrain boundaries. Individual datasets have different extents, so empty areas may be outside the survey. The check detects absent layers, not local holes.
- For each building, subtract bilinear ground elevation at each surveyed roof vertex from that vertex's elevation. Use the 4 m core grid inside its frame and the 20 m grid elsewhere. Show the largest difference and flag values below 2 m or above 45 m before rounding. These review thresholds isolate unusually low structures and towers. Generated support posts are excluded. A roof with no in-bounds vertex is unmeasured. Coarse terrain near a retaining wall can put even the highest point below ground.
- Check trunk centres in the terrain frame from vegetation survey rows, remaining mapped nodes and district trees. Skip reserved indices and count linked mapped nodes once. The source is the zero-based row in vegetation survey, vegetation trees or district trees. A node number identifies an OSM tree when available. LiDAR crown centres approximate trunk positions. Runtime planting, procedural filler, local grading and viewer exclusions can change the scene.
- A building hit uses projected roof triangles, including overhangs. Water uses point-in-polygon on each geography ring. The report identifies surveyed buildings by ID, roads by OSM way and water by zero-based ring index. Multiple triangles or segments of the same feature count once per trunk.
- Roads include paths and steps. Ignore bridges and tunnels. Flag centres within the nominal half width of a segment, including endpoints. Following `scripts/clear-trunks.py`, use 3.5 m for motorway, primary and secondary, 3 for tertiary, 2.63 for residential, 1.7 for service, 1.5 for cycleways, 1 for footways, pedestrian ways and steps, 0.83 for paths and 2.1 otherwise (also way 43141407). Links inherit the parent class. These approximations omit trunk radius, railways and custom paving.

## Reference run for issue #150

The prepared city yielded 3,863 roofs, 4,736 surface ways, 23 water rings and 58,459 trunk positions. All layers were present. There were 61 low and two high roofs, 81 trunks on ways and none under roofs or in water. Review the −0.76 m roof at LV95 (2562434.23, 1205432.94) against finer ground and the trunk on way 36784801 at (2563068.25, 1205260.25) against the actual road level before considering corrections.

Inputs are the prepared local survey and map files under `public/data`. © swisstopo and © OpenStreetMap contributors (ODbL). See [data rights](../LICENSES.md). Keep both outputs local. The diagnostic reads the inputs without changing them, and the build and downloadable map source exclude the review files.
