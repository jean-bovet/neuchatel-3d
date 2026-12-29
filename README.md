# Neuchâtel 3D

Explore the waterfront and old town of Neuchâtel, Switzerland, in your browser. Fly from the harbour to the Château, follow the shoreline or watch the evening light move across the Jura.

**[neuchatel-3d.ch](https://neuchatel-3d.ch/)**

[![Neuchâtel seen from above the lake: the quays, the old town and the Château](docs/neuchatel.jpg)](https://neuchatel-3d.ch/#v1/265,150,370,15,15,-15,46,15.5,2026-06-21,clear)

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

Zoom in on a street and the binoculars appear: centre the street and tap them to look around from there. Turn your phone or, without a compass, drag to turn. Tap the binoculars again to leave. Use Share view or Copy link under the share button to send someone the same standing spot. Shared street views and the [Place Pury demo](https://neuchatel-3d.ch/#pury360) briefly highlight the binoculars. Neither the demo nor the binoculars need GPS.

Tap the location button for a single position fix. On a phone, hold it upright and allow compass access to look around from a nearby mapped street or path. The alignment is approximate. Tap the button again or drag the map to leave. The viewer processes position and orientation on the device, without saving them or following you as you walk. Sharing a view includes the camera position and direction.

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

[Development notes](docs/development.md) cover all controls, the benchmarks, the limits and how to record the fly-through video. [Adding to the city](docs/contributing.md) says what you can add, which files to touch and what to measure. [Contributing](CONTRIBUTING.md) says how to report something or send a change.

## Inspiration

Special thanks to [chchaoo’s Chicago Cityscape](https://github.com/chchaoo/chicago-cityscape). Its waterfront reflections, transitions between daylight and night, and procedural windows inspired this project. We studied its rendering techniques and developed the Neuchâtel renderer independently around Swiss survey data. [Perth Synthetic Reality](https://github.com/elcronos/perth-synthetic-reality) also informed the treatment of terrain and landmarks.

## License

Original software and documentation are [MIT licensed](LICENSE). Maps, survey data, photographs and third-party software have [separate terms and credits](LICENSES.md). Open **Data credits** in the viewer to download the map source and read the bundled notices.
