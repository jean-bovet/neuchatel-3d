# Street activity

Live now runs [cars and bicycles](../road-users.md) around the camera and
[scheduled buses](../transn.md) on the [street network](../traffic-network.md).
Pausing holds the current positions. The fixed avenue and promenade loops
described below belong to the original version.

## Original implementation for issue #61

Live activity starts the existing synthetic routes together. Switching it off restores the original landmark poses. The clock uses the viewer’s capped frame interval, independent of lighting and water. Routes outside the existing distance limits (380 m for the market, 850 m for the quay and 1,350 m for the avenue) skip updates and catch up when they return. Nearby routes behind the camera can still update.

## Movement and limits

The 32 walkers and four bicycles follow separate strips along Quai Osterwald. Walkers ease into opposing lanes over 0.4 seconds. The 16 shoppers follow a closed curve at Place des Halles. Six cars and two buses share a 41.25 second cycle on Avenue du Premier-Mars. The local bus spends six seconds at the stop and closes its doors before leaving. The initial pose is halfway through this stop.

The quay and avenue reuse their existing finite stretches. Actors wrap to the other end, which can be visible in wide views. No animated pedestrian route crosses the avenue. Vehicles pass over the marked crossings without simulated cross traffic. Positions, speeds and stops are illustrative. No new map data was added.

## Checks for issue #61

A 20 Hz sample over 158 seconds on flat ground covered every loop. Minimum horizontal centre separations were 0.80 m between promenade walkers after the adjustment (0.53 m during it), 1.40 m between shoppers and 1.24 m between cyclists. The smallest lateral bicycle to walker separation was 2.76 m. Oriented rectangles of 11.2 × 2.6 m for buses and 5 × 2.1 m for cars gave at least 1.69 m of separation along a separating axis and 2.12 m clearance from the 6.1 m island. This samples moving bodies and excludes mirrors, open doors and street furniture.

Compare the promenade, stop, market, quay and roundabout with Live activity off and on. Desktop and phone emulation showed matching static framing in daylight and dusk. A desktop WebGL loss and restore restarted motion. Switching off returned both buses to their original positions and stopped instance updates.

The routes reuse existing geometry and draw calls. With all routes active, up to 988 existing instance matrices change per tick (608 promenade, 312 market, 60 cycling, 8 bus wheels). At 64 bytes each this is about 62 KiB per tick, excluding uniforms, door vertices and driver overhead. There are no new textures.
