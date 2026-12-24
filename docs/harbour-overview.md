# Harbour visibility

## Sources and estimates

Reviewed 22 December 2026. The [city aerial photograph](https://www.neuchatelville.ch/fileadmin/sites/ne_ville/images/Sortir_et_decouvrir/Le_lac/port_de_neuchatel_web.jpg)
shows parallel passenger berths and long white roofs standing out against
the water. [Le port de Neuchatel](https://commons.wikimedia.org/wiki/File:Le_port_de_Neuchatel.jpg)
by Dmst, 23 September 2011, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/),
shows low cabin boats mixed with tall masts. Both were visual checks only.

The overview reuses the [existing marina](le-port.md), including its mapped
axes (© OpenStreetMap contributors, ODbL), estimated eastern finger, boat
spacing and seeded mast choices. The fourth pier carries a simplified version
of the existing illustrative launch. Its red waterline, continuous dark
window band and wheelhouse are visual estimates. Vessel positions and types
are illustrative. The [steamer](steamer.md) stays independent.

## Loading and distance

The phone shows one merged deck and boat batch until nearby detail takes
over. The eastern bank has its own shorter range. For eight seconds after
leaving, one detached harbour can return without regenerating its geometry.
The expiry timer disposes of the buffers without requesting a frame.
The first visit still builds the full harbour on the main thread.

Desktop keeps the prepared detail and switches to the overview beyond
340 m, returning inside 300 m. High quality retains full detail. Both use
the distance to a bounding box scaled to a roughly 48° vertical field of
view. The deck batch leaves at 1,800 m and returns inside 1,600 m.
These thresholds are estimates. Exclusive visibility avoids overlapping
surfaces. Fine features can still change at the switch.

## Check

Run `node tests/browser/check-harbour-overview.mjs` after the default production
build. It forces uncompressed ground recovery and checks the phone approach,
departure, reversal and idle expiry. The independent pack pilot stays optional.

In a single Chromium Metal comparison with 9b4bdfb, a 390 × 844 touch
viewport at 2× looking from (519, 86, 242) to (408, 2, −38) at 51° used
four more draw calls and 12,416 more submitted triangles including extra
passes. Scene geometry grew by 318,168 bytes with unchanged texture count.
The reversal avoided 18,563,280 bytes of buffer uploads, at the cost of
keeping those buffers briefly. At (805, 210, 880) the 1440 × 900 desktop
view submitted 437,052 fewer triangles and seven fewer calls, with 515,240
additional bytes of scene geometry. These are emulated and desktop results.
They do not measure physical phone performance or driver memory.
