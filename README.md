# Neuchâtel 3D

Explore the waterfront and old town of Neuchâtel, Switzerland, in your browser. Fly from the harbour to the Château, follow the shoreline or watch the evening light move across the Jura.

![The Neuchâtel waterfront](docs/waterfront.jpg)

© swisstopo · © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Regional elevation sources](public/data/REGIONAL_CREDITS.txt) · Skies by [Poly Haven](public/assets/README.md)

## Run locally

Use Node.js 22.12+ or a current LTS release, npm and a browser with WebGL 2 and hardware acceleration. The processed city, imagery and skies are included.

```sh
npm ci
npm run dev
```

Open [the city](http://127.0.0.1:5173/) or jump to [the Château](http://127.0.0.1:5173/#chateau). Drag to orbit, scroll to zoom, right-drag to pan and double-click to focus. Press H to toggle the controls or select Hide. A single tap or click brings them back. Dragging and zooming keep them hidden.

## Build and test

```sh
npm run build
npx playwright install chromium
npm test
npm run preview
```

The tests load the production viewer with compressed and fallback data and check the downloadable source and credits. Serve `dist/` at the root of a domain. Paths such as `/data/` assume a root deployment.

The build prepares static architectural details and verifies their geometry against the live generators. A worker expands the compressed shapes during startup. The viewer falls back to live construction if the worker is unavailable or late. Add `?performance=1` to open the report and check **Prebuilt areas**. In development this also enables the archive generated at server startup. Restart the development server after changing geometry to refresh that archive. Ordinary development views use live construction.

The build generates notices and a separate map-source download from the included data, TypeScript and Python sources. Review these inputs before distributing a modified build. Python preprocessing scripts document the data pipeline. Some steps require external downloads and local source caches. They are optional for viewing the city.

## What is measured

The viewer renders 3,863 buildings using Swiss survey geometry. It processes LV95 coordinates in metres and renders east, up and south relative to E 2,561,200, N 1,204,500 and 429 m LN02. The detailed area covers part of the city. Façade details, planting, traffic, water and atmospheric effects include artistic approximations.

The [Banque Cantonale at Place Pury](http://127.0.0.1:5173/#bcn) follows the swissBUILDINGS3D shell. The entrance, balconies, gates and planting are interpretations of the [square façade](https://www.rtn.ch/rtn/Actualite/Region/20240626-Un-projet-pour-des-entreprises-neuchateloises-plus-durables.html) and [lake façade](https://www.bcn.ch/la-bcn/actualites-et-medias/actualites/la-bcn-releve-ses-conditions-dinteret). The photographs are not bundled.

## Inspiration

Special thanks to [chchaoo’s Chicago Cityscape](https://github.com/chchaoo/chicago-cityscape). Its waterfront reflections, transitions between daylight and night, and procedural windows inspired this project. We studied its rendering techniques and developed the Neuchâtel renderer independently around Swiss survey data. [Perth Synthetic Reality](https://github.com/elcronos/perth-synthetic-reality) also informed the treatment of terrain and landmarks.

## License

Original software and documentation are [MIT licensed](LICENSE). Maps, survey data, photographs and third-party software have [separate terms and credits](LICENSES.md). Open **Data credits** in the viewer to download the map source and read the bundled notices.
