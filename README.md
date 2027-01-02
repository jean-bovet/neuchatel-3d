# Neuchâtel 3D

Explore the waterfront and old town of Neuchâtel, Switzerland, in your browser. Fly from the harbour to the Château, follow the shoreline or watch the evening light move across the Jura.

**[neuchatel-3d.ch](https://neuchatel-3d.ch/)**

[![Neuchâtel seen from above the lake: the quays, the old town and the Château](docs/neuchatel.jpg)](https://neuchatel-3d.ch/)

© swisstopo · © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Regional elevation sources](public/data/REGIONAL_CREDITS.txt) · Skies by [Poly Haven](public/assets/README.md)

## Six places

Select a picture to open the place in the viewer.

<table>
<tr>
<td width="33%"><a href="https://neuchatel-3d.ch/#chateau"><img src="docs/chateau.jpg" alt="Château"></a><br>Château</td>
<td width="33%"><a href="https://neuchatel-3d.ch/#collegiale"><img src="docs/collegiale.jpg" alt="Collégiale"></a><br>Collégiale</td>
<td width="33%"><a href="https://neuchatel-3d.ch/#halles"><img src="docs/halles.jpg" alt="Place des Halles"></a><br>Place des Halles</td>
</tr>
<tr>
<td width="33%"><a href="https://neuchatel-3d.ch/#pury"><img src="docs/pury.jpg" alt="Place Pury"></a><br>Place Pury</td>
<td width="33%"><a href="https://neuchatel-3d.ch/#dupeyrou"><img src="docs/dupeyrou.jpg" alt="Palais DuPeyrou"></a><br>Palais DuPeyrou</td>
<td width="33%"><a href="https://neuchatel-3d.ch/#esplanade"><img src="docs/esplanade.jpg" alt="Esplanade du Mont-Blanc"></a><br>Esplanade du Mont-Blanc</td>
</tr>
</table>

## About

The viewer shows 3,863 buildings, the terrain and aerial imagery from Swiss survey data, at their surveyed positions and heights. Date, time of day and weather change the light. Windows, stonework, planting, traffic and water are approximations drawn from references. [What is measured](docs/sources.md) lists them place by place.

It runs in English, French, German and Italian, following the browser language.

Open **History** (the clock with a backward arrow beside the sun) and drag the slider back to **1776**. Follow the [open Seyon](docs/history-seyon.md) through town before its diversion in 1843. From above the port, drag forward to see the quays take shape, the railway arrive and the lake recede along Beaux-Arts. Tap the chevron for year shortcuts, dating evidence and historical sources. Choose **1905** to compare the town plan, **1946** for the aerial reference year or **Today** to restore the full city. The sunlight control works independently.

The 1776 view draws on three published reproductions of David Colin’s plan: the town centre, which sets the [lake shore](docs/history-1776-shore.md), [Place des Halles](docs/history-1776-buildings.md) and the [DuPeyrou promenade](docs/history-1776-streets.md). Open **Historical sources → Maps → Further sources** for the links. We have not seen the original or the complete copy. A question mark flags the least certain years.

The [buildings](docs/time-blocks.md), [waterfront](docs/time-shore.md) and [streets and trees](docs/time-streets.md) are estimates between limited observations, especially before 1850. Most demolished buildings are missing. Outside the waterfront from the port to Maladière, the shore and relief remain modern.

The [historical sources](https://neuchatel-3d.ch/sources.html) have a page of their own, which opens without the 3D city. It lists each source with its holder and its use, and every section and map has a link to share. Under **Maps**, pick a sheet by its small picture. Zoom in, drag the image and switch **Traces** off to inspect the underlying print. Each sheet links to its source. The [Siegfried editions](docs/time-streets.md) show which routes were mapped by a given year. The [Baedeker town plan](docs/time-blocks.md) records built-up areas in 1905. Neither establishes an exact construction date.

**History → Historical sources** shows the same page over the city. Use it to compare [1946 and 2023 aerials](docs/history-aerial.md), explore [construction periods](docs/history-ages.md) or inspect the maps. Only the aerial comparison requests the 1946 photographs directly from swisstopo. The separate [1946 port](docs/history-waterfront.md) reconstruction remains available through What’s new. Its heights and colours are estimated.

Zoom down to an open street, choose a landmark in Places or open [Place Pury](https://neuchatel-3d.ch/#pury360). Tap or click the ground to walk straight toward it. Drag to look around as you walk, or turn your phone if motion access is available. On a keyboard, use W/A/S/D or the arrow keys. Pinch or scroll out to return to the map. Share view and Copy link share your standing spot.

The location button asks for a single position fix. A precise fix near an open path starts you at street level. Otherwise you can choose a suggested starting point. If you then choose “Follow me as I walk”, the position is read continuously until you stop, leave the street view or hide the page. Position and orientation stay on the device, and no route is saved. Sharing a view reveals where you are looking from.

Created by [Jean Bovet](https://jean-bovet.ch/) with Noam Bovet, using GPT Astra 6.3 and Claude. Jean chose the places and compared each view with the real city. The code was written with these two AI coding models from OpenAI and Anthropic, respectively.

[Progress](docs/progress.md) shows where the project stands: open work, streets checked and what shipped lately.

## Run locally

Use Node.js 22.12+ and a browser with WebGL 2. The city data is included.

```sh
npm ci
npm run dev
```

Open [the city](http://127.0.0.1:5173/). Drag to move, scroll to zoom, and hold Option (Alt) while dragging to rotate or tilt. Press H to hide the controls.

## Build and test

```sh
npm run build
npx playwright install chromium
npm test
npm run preview
```

The tests run the built site in a browser and need a GPU. They also hold every file and a settled frame to the size and speed limits in `perf-budgets.json`. Serve `dist/` at the root of a domain.

[Development notes](docs/development.md) cover all controls, the benchmarks, the limits and how to record the fly-through video. [Adding to the city](docs/adding-to-the-city.md) says what you can add, which files to touch and what to measure. [Contributing](CONTRIBUTING.md) says how to report something or send a change.

## Inspiration

Special thanks to [chchaoo’s Chicago Cityscape](https://github.com/chchaoo/chicago-cityscape). Its waterfront reflections, transitions between daylight and night, and procedural windows inspired this project. We studied its rendering techniques and developed the Neuchâtel renderer independently around Swiss survey data. [Perth Synthetic Reality](https://github.com/elcronos/perth-synthetic-reality) also informed the treatment of terrain and landmarks.

## License

Original software and documentation are [MIT licensed](LICENSE). Maps, survey data, photographs and third-party software have [separate terms and credits](LICENSES.md). Open **Data credits** in the viewer to download the map source and read the bundled notices.
