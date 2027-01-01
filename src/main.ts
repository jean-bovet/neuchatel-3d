import {t} from './app/locale';
import {cityJson} from './data/cityData';
import {checkpoint, performancePanel} from './app/performance';
import {watchFirstDraw, firstDrawFrame, firstDrawDone, freshShaders, prepareShadersFromScratch} from './app/firstDraw';
import * as THREE from 'three';
import {destinations} from './app/destinations';
import {guide} from './app/guide';
import {historyOpen, openHistory, onHistoryClose} from './history/history';
import {timeline} from './history/timeline';
import {frameLocation, neighbourhoods} from './app/addressSearch';
import {readView, shareView, viewLink} from './app/shareView';
import {advance, walkingInput, type Walker} from './app/walking';
import {port, chateau, inModel} from './app/location';
import {locationControl} from './app/locationControl';
import {aligned, follow, streetPoint, readSpot, spotHash, pury, type Aim} from './app/streetView';
import {guidedWalks} from './app/walks';
import {onStoryTap, storyPicker} from './app/storyPicking';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mapNavigation} from './app/mapNavigation';
import {Sky} from 'three/addons/objects/Sky.js';
import {photographicSky} from './rendering/atmosphere';
import {createWater} from './rendering/water';
import {lakeShape} from './places/breakwater';
import {shortGrass} from './ground/grass';
import {createTerrain, createRoads} from './ground/terrain';
import {keepArray, releaseArraysAfterUpload} from './rendering/releaseCopies';
import {graphicsLost} from './app/switches';
import {loadDistricts} from './data/geography';
import {loadHill, prepareHill} from './ground/hill';
import {createPlaces, sites, gradePlaces, type Route} from './places';
import {phone} from './app/phone';
import {prepareArchitecture} from './places/shared/prepare';
import {godetSurface} from './places/godet-place';
import {stationClock, stationSign, stationTrain} from './places/gare';
import {postalClock} from './places/poste';
import {cellarClock} from './places/terreaux';
import {basilicaClocks} from './places/rouge-place';
import {diesseClock} from './places/cadran-place';
import {createMarket} from './places/marche-place';
import {centralStreets, terreaux, ecluse, pavingPlan} from './roads/streets';
import {westStreets} from './places/west';
import {streetSheet} from './places/bellevaux';
import {details as passageDetails} from './roads/passages';
import {westBridges} from './roads/westBridges';
import {vineyardPaths, vineyards} from './places/vines';
import {fieldRows} from './ground/fieldRows';
import {plantDistrict, streetLanterns, type District} from './ground/district';
import {lampsOn, treesOn} from './rendering/hillLight';
import {buildingData, loadBuildings} from './buildings/buildings';
import {buildingNight} from './rendering/evening';
import type {Geography} from './data/geography';
import {CameraGround, tunnelFloor} from './ground/cameraGround';
import {createFarel} from './places/farel';
import {createVegetation, foliageTime} from './ground/vegetation';
import {fountainTime} from './places/shared/fountain';
import {seasonAppearance, autumnLeaves, defaultDate, seasonalSurface, setSeason, snowfall} from './ground/season';
import {createActivity} from './moving/activity';
import {steamer} from './moving/steamer';
import {funicular, clearFunicular} from './moving/funicular';
import {ecluseFunicular, clearEcluse} from './moving/ecluse';
import {createRenderPipeline} from './rendering/renderPipeline';
import {installHaze} from './rendering/haze';
import {buildPage, showNavigationHelp} from './app/page';
import {views, monumentViews, districtHours, fillLandmarkMenu, opening} from './app/views';
import {settingsTabs} from './app/settingsTabs';
import {hideControls} from './app/hideControls';
import {sunToggle} from './app/sunToggle';
import {savePhoto} from './app/savePhoto';
import {openFeedback} from './app/feedback';
import {newVersion} from './app/newVersion';
import {welcome} from './app/welcome';
import {createDaylight} from './rendering/daylight';
import {swissHour} from './rendering/solar';
import {lakeReflection} from './rendering/lakeReflection';
import {createDistantTerrain} from './ground/distantTerrain';
import {createHistoricSurfaces, type HistoricSurface} from './ground/historicSurfaces';
import './app/style.css';
import './app/settings.css';
import './app/cityFlight.css';

declare global {
 interface Window {
  cityStartup: {step(name: string): void; part(fraction: number): void; finish(): void; fail(): void};
 }
}
const startup = window.cityStartup;
let firstFrame = true;
let painted = 0;
async function paint() {
 await new Promise<void>(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
 painted = performance.now();
}
// Let the browser paint the new label before synchronous geometry work.
async function stage(name: string, key: string) {
 checkpoint(key);
 startup.step(t(name));
 await paint();
}
// Progress inside a long step, from 0 to 1. A repaint waits for the next
// frame, which slows the step: the screen is refreshed a few times a second,
// not at every call.
async function progress(fraction: number) {
 startup.part(fraction);
 if (performance.now() - painted > 300) await paint();
}
checkpoint('graphics');
startup.step(t('Starting graphics'));
buildPage();
installHaze();
// The composer handles antialiasing. Photo export copies the frame synchronously.
const renderer = new THREE.WebGLRenderer();
if (freshShaders) prepareShadersFromScratch(renderer.getContext());
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb6c9cf);
const distanceFog = new THREE.FogExp2(0xb6c9cf, 0.00013);
scene.fog = distanceFog;
const dateInput = document.querySelector<HTMLInputElement>('#date')!;
const camera = new THREE.PerspectiveCamera(opening.fov, innerWidth / innerHeight, 1, 300000);
camera.position.fromArray(opening.position);
// Use the spherical pose solver without registering its default orbit gestures.
const controls = new OrbitControls(camera);
controls.minDistance = 8;
controls.maxDistance = 25000;
controls.target.fromArray(opening.target);
const sky = new Sky();
sky.scale.setScalar(90000);
scene.add(sky);
const snow = snowfall();
let fallingLeaves: ReturnType<typeof autumnLeaves> | undefined;
scene.add(snow);
const skyU = sky.material.uniforms;
skyU.turbidity.value = 3;
skyU.rayleigh.value = 1.5;
skyU.mieCoefficient.value = 0.005;
skyU.mieDirectionalG.value = 0.82;
const photoSky = photographicSky(scene, sky, renderer);
const water = createWater(wake);
scene.add(water);
const waterMaterial = water.material as THREE.ShaderMaterial;
// The boat and tram views are framed at this instant.
waterMaterial.uniforms.time.value = 4;
const quality = document.querySelector<HTMLSelectElement>('#quality')!;
const reflection = lakeReflection(water, camera, () => phone && quality.value === 'low');
const layers: Record<string, THREE.Object3D> = {water};
let geography: Geography;
let ready = false;
// The streets the bird's flight passes next (app/cityFlight.ts).
const route: Route = {ready: true, hurry: true};
const pipeline = createRenderPipeline(renderer, scene, camera, {
 excludeFromAO: () => [
  water,
  sky,
  photoSky.mesh,
  snow,
  ...(fallingLeaves ? [fallingLeaves] : []),
  ...(layers.distant ? [layers.distant] : []),
  ...(layers.terrain?.children.filter(c => c.userData.excludeFromAO) ?? []),
  ...(layers.vegetation ? layers.vegetation.children.filter(c => c.userData.excludeFromAO) : [])
 ]
});
let activity: ReturnType<typeof createActivity> | undefined;
let cableCar: ReturnType<typeof funicular>;
let cityCars: ReturnType<typeof ecluseFunicular>;
let cruise: ReturnType<typeof steamer>;
let regionalCredits = '';
const timeInput = document.querySelector<HTMLInputElement>('#time')!;
const weather = document.querySelector<HTMLSelectElement>('#weather')!;
timeInput.min = '0';
timeInput.max = '23.95';
// Open at the time on the clocks of Neuchâtel. Automated browsers keep one
// fixed hour, so budgets and captures do not depend on when they run.
timeInput.value = navigator.webdriver ? '20.2' : String(swissHour());
const postalTime = postalClock();
const stationTime = stationClock();
const towerClocks = [...basilicaClocks(), diesseClock(), cellarClock()];
const sunButton = sunToggle(timeInput);
const years = timeline(preparePast, idlePast, showYear, () => {
 bird?.yield();
 transition = undefined;
 map.reset();
});
const {updateSun, updateShadowExtent, turnTo, turning} = createDaylight({
 scene,
 renderer,
 pipeline,
 camera,
 controls,
 sky,
 photoSky,
 water,
 fog: distanceFog,
 layers,
 dateInput,
 timeInput,
 weather,
 clocks: [postalTime, ...towerClocks, stationTime]
});
timeInput.oninput = () => updateSun();
dateInput.onchange = () => updateSun();
const seasonSelect = document.querySelector<HTMLSelectElement>('#season')!;
document.querySelector<HTMLButtonElement>('#season-toggle')!.onclick = () => {
 seasonSelect.selectedIndex = (seasonSelect.selectedIndex + 1) % 4;
 seasonSelect.dispatchEvent(new Event('change'));
};
seasonSelect.onchange = event => {
 const season = (event.currentTarget as HTMLSelectElement).value;
 const dates: Record<string, string> = {spring: '04-20', summer: '06-21', autumn: '10-23', winter: '01-15'};
 dateInput.value = (dateInput.value.slice(0, 4) || '2026') + '-' + dates[season];
 weather.value = season === 'winter' ? 'overcast' : 'clear';
 updateSun();
 wake();
};
weather.onchange = () => updateSun();
updateSun();
const ground = new CameraGround();
let updateCourts: ((eye: THREE.Vector3, travelling: boolean) => void) | undefined;
async function init() {
 try {
  checkpoint('data');
  startup.step(t('Loading and decoding city data'));
  const architecture = prepareArchitecture();
  const json = <T>(file: string) => cityJson<T>('/data/' + file + '.json');
  // District edge blending only needs the base terrain. Start it as soon as that arrives.
  const [land, core, historic, credits, district, measured, plants, hillData] = await Promise.all([
   json<Geography>('geography').then(async g => {
    await loadDistricts(g);
    return g;
   }),
   json<Pick<Geography, 'terrain'>>('terrain-core'),
   json<{polygons: HistoricSurface[]}>('historic-surfaces'),
   fetch('/data/REGIONAL_CREDITS.txt').then(r => {
    if (!r.ok) throw Error('Regional source credits missing');
    return r.text();
   }),
   json<District>('district'),
   buildingData(),
   json<Parameters<typeof createVegetation>[1]>('vegetation'),
   loadHill()
  ]);
  await stage('Shaping the terrain and lake', 'terrain');
  geography = land;
  geography.coreTerrain = core.terrain;
  geography.surfaceAreaIds = new Set(historic.polygons.map(p => p.id));
  regionalCredits = credits;
  // Reflect only within the actual lake perimeter, not an infinite flooded plane.
  const shape = lakeShape(geography.water);
  water.geometry.dispose();
  water.geometry = new THREE.ShapeGeometry(shape);
  const hill = prepareHill(geography, district, hillData);
  hillLayers = hill.setLayers;
  const streetPlan = gradePlaces(geography);
  const west = westStreets(geography);
  // The worker can assemble the surrounding mountains while we build the city.
  const regionalTerrain = createDistantTerrain(geography, ground);
  ground.add(geography.hill!, hill.terrain.geometry.attributes.position.array, true);
  const {group: landscape, districts, detail} = createTerrain(geography, ground, plants, wake);
  const grass = shortGrass(ground, phone, (x, z) => hill.lawn(x, z) ?? detail.lawn(x, z));
  reflection.paving.push(grass.mesh.material);
  updateCourts = (eye, travelling) => {
   detail.update(eye, travelling);
   grass.update(eye, travelling, detail.cover.version, camera);
  };
  layers.terrain = landscape;
  landscape.add(hill.terrain);
  const vinePaths = vineyardPaths(geography, plants.vineyards, ground);
  const sheets = streetPlan.map(plan => streetSheet(plan, districts.get(plan.tile)!));
  geography.surfaceAreaIds.add(1349177644); // footway through the paved market
  for (const id of [45068587, 45068588]) geography.surfaceAreaIds.add(id); // garden paths on the Faubourg du Lac
  for (const id of [31131505, 1149417967, 1149417970]) geography.surfaceAreaIds.add(id); // Rue des Chavannes
  await stage('Laying out streets and squares', 'streets');
  const streets = centralStreets(geography);
  const stationRoad = terreaux(geography);
  const ecluseRoad = ecluse(geography);
  const bayRoad = godetSurface(geography);
  geography.furniture = [];
  const roadNetwork = createRoads(pavingPlan(geography), ground);
  keepArray(roadNetwork.geometry.attributes.position.array);
  keepArray(roadNetwork.geometry.index!.array);
  layers.roads = roadNetwork;
  layers.roads.add(westBridges(geography, ground));
  layers.roads.add(...west, ...vinePaths, ...sheets);
  layers.roads.add(streets, bayRoad, stationRoad, ecluseRoad);
  const squares = createHistoricSurfaces(
   geography,
   historic.polygons.filter(p => !hill.ids.has(p.id))
  );
  layers.roads.add(hill.group, squares);
  // Ground-level strips and inland paving sit behind the shoreline in the
  // small lake reflection. Leave bridges and other child meshes visible.
  reflection.paving.push(roadNetwork.material);
  squares.children.forEach(o =>
   reflection.paving.push((o as THREE.Mesh<THREE.BufferGeometry, THREE.Material>).material)
  );
  // Link water, terrain and street programs while the CPU builds the city.
  // If the sky is still loading, avoid preparing a second lighting variant.
  // On phones aim the camera before selecting the ground to prepare.
  // Compiling the whole landscape also links hidden courtyards and districts.
  // Mark the seasonal surfaces first: a material changed afterwards would
  // be compiled a second time.
  seasonalSurface(landscape, true);
  seasonalSurface(layers.roads, true);
  camera.lookAt(controls.target);
  const early = scene.environment && !renderer.getContext().isContextLost();
  if (early) pipeline.prewarm(phone ? [inView([landscape])] : Object.values(layers));
  // Compile close grass only when a patch is actually in view.
  seasonalSurface(grass.mesh, true);
  landscape.add(grass.mesh);
  await stage('Preparing buildings and landmarks', 'buildings');
  const buildings = loadBuildings(district, geography, measured, ground);
  layers.buildings = buildings.group;
  seasonalSurface(layers.buildings);
  // Link the measured city's programs while the CPU assembles the places. The
  // sky often arrives too late for the ground's to be queued above.
  if (scene.environment && !renderer.getContext().isContextLost())
   pipeline.prewarm(phone && early ? [buildings.group] : [buildings.group, inView([landscape])]);
  // The measured city is about two fifths of this step, the places the rest.
  await progress(0.4);
  const prepared = await architecture();
  const placesStart = performance.now();
  const fittings = await createPlaces(
   geography,
   layers.buildings,
   layers.roads,
   district.trees,
   buildingNight,
   prepared,
   () => {
    // Places come and go near the camera. Mark them before their first frame.
    seasonalSurface(layers.buildings);
    seasonalSurface(layers.roads, true);
    releaseArraysAfterUpload(layers.buildings);
    releaseArraysAfterUpload(layers.roads);
    pipeline.sceneChanged();
    renderer.shadowMap.needsUpdate = true;
    wake();
   },
   phone,
   () => transition?.to,
   route,
   built => progress(0.4 + 0.6 * built)
  );
  performance.measure('city-places', {start: placesStart});
  const finishingStart = performance.now();
  // Keep the measured skyline and waterfront in the moving lake reflection.
  // Narrow inland features return for the settled frame and photo export.
  reflection.extras.push(layers.roads);
  for (const name of [
   'Old town joinery',
   'Residential chimney stacks',
   'Maladière seating',
   'harbour fittings',
   'seyon',
   'chavannes'
  ]) {
   const detail = layers.buildings.getObjectByName(name);
   if (detail) reflection.extras.push(detail);
  }
  // Landmark detail far from the camera is too small to read in a moving
  // reflection, yet drawing it again nearly doubled those frames. The
  // measured city, trees and boats stay. Phone groups are already nearby.
  if (!phone) {
   const groups = new Map(layers.buildings.children.map(group => [group.name, group]));
   for (const {id, target} of sites) {
    const group = groups.get(id);
    if (group && !reflection.extras.includes(group))
     reflection.places.push({group, target: new THREE.Vector3().fromArray(target)});
   }
  }
  layers.buildings.add(postalTime.dial);
  for (const clock of towerClocks) layers.buildings.add(clock.dial);
  layers.buildings.add(stationSign());
  layers.buildings.add(stationTime.dial);
  for (const landmark of layers.buildings.userData.landmarks) {
   const target = landmark.cameraTarget as number[];
   views[landmark.key] = {position: [target[0] + 95, target[1] + 28, target[2] + 115], target};
   if (landmark.key === 'prisons') views.prisons = {position: [-257, 65, -15], target: [-209, 47, -82]};
  }
  Object.assign(views, monumentViews);
  const farel = createFarel(geography);
  layers.buildings.add(farel);
  const {x: fx, y: fy, z: fz} = farel.position;
  views.farel = {position: [fx + 10.3, fy + 4, fz - 0.85], target: [fx, fy + 2.23, fz], fov: 45};
  performance.measure('city-finishing', {start: finishingStart});
  await stage('Planting trees and vineyards', 'trees');
  clearFunicular(plants.survey);
  clearEcluse(plants.survey);
  const vegetation = createVegetation(geography, plants, measured.data, ground, district.trees);
  layers.vegetation = vegetation;
  layers.vegetation.add(vineyards(geography, plants.vineyards, buildingNight, ground));
  const crops = fieldRows(geography, plants, measured.data.buildings, ground);
  layers.vegetation.add(...crops);
  const trees = plantDistrict(district, geography, layers.vegetation);
  sceneDetail = (camera, moving, maximum, inMotion) => {
   buildings.updateTrim(camera, maximum);
   roadNetwork.updatePavements(camera.position);
   trees(camera, moving, maximum);
   vegetation.updateCrowns(camera, moving && !maximum);
   for (const mesh of crops) {
    const distance = mesh.geometry.boundingBox!.distanceToPoint(camera.position);
    mesh.visible = distance < 1350;
    mesh.geometry.setDrawRange(0, distance < 180 ? Infinity : mesh.geometry.index!.count * 0.8);
   }
   fittings(camera, maximum, moving, touring() ? '' : transition?.name, inMotion);
  };
  seasonalSurface(layers.roads, true);
  seasonalSurface(layers.buildings);
  seasonalSurface(layers.vegetation);
  setSeason(layers.vegetation, dateInput.value);
  await stage('Adding lights and street details', 'lights');
  // Retain only the paving needed by walkers after the first GPU upload.
  layers.roads.traverse(o => {
   if (o instanceof THREE.Mesh && / paving (solid|asphalt)$/.test(o.name)) {
    keepArray(o.geometry.attributes.position.array);
    if (o.geometry.index) keepArray(o.geometry.index.array);
   }
  });
  const walls = measured.data.meshes.walls.positions;
  activity = createActivity(
   geography,
   layers.roads,
   wake,
   new Float32Array(measured.buffer, walls.offset, walls.count),
   camera,
   detail.support
  );
  layers.activity = activity.group;
  cableCar = funicular(geography, layers.roads, layers.activity);
  cityCars = ecluseFunicular(geography, layers.roads, layers.activity);
  cruise = steamer(geography, layers.buildings, buildingNight);
  activity.group.add(createMarket(geography, buildingNight));
  activity.group.add(stationTrain(geography, buildingNight));
  activity.group.add(streetLanterns(geography));
  for (const [name, object] of Object.entries(layers))
   if (name !== 'water') {
    releaseArraysAfterUpload(object);
    scene.add(object);
   }
  pipeline.sceneChanged();
  // Queue the rest of the first view too: a draw waits for each missing program.
  if (scene.environment && !renderer.getContext().isContextLost())
   pipeline.prewarm([inView([water, layers.roads, layers.vegetation])]);
  watchFirstDraw(renderer.getContext());
  await stage('Compiling shaders and drawing the city', 'draw');
  // The first frame itself, and what only it asks for, is the last tenth.
  // A device keeps the shaders it prepared: a return visit draws at once,
  // as it always did. The first visit shows how far its long wait is.
  if (freshShaders || !drawnBefore()) await drawInParts(progress);
  renderer.shadowMap.needsUpdate = true;
  ready = true;
  live.disabled = false;
  // The city opens moving, unless the visitor turned Live off before or asks
  // for reduced motion. Scripted browsers open at rest, as the tests expect.
  let choice: string | null = null;
  try {
   choice = sessionStorage.getItem('restore-trains') === 'yes' ? 'on' : localStorage.getItem('city-live');
   sessionStorage.removeItem('restore-trains');
  } catch {
   /* Storage can be off. */
  }
  live.checked = choice
   ? choice === 'on'
   : !navigator.webdriver && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (live.checked) void toggleLive();
  walks = guidedWalks(views, monumentMenu);
  const picker = storyPicker(measured, views, walks.stops, groundDistance);
  surface = picker.surface;
  cancelPick = onStoryTap(
   canvas,
   () =>
    !street &&
    !map.quickZoom &&
    layers.buildings.visible &&
    !touring() &&
    !bird?.touched &&
    !document.body.classList.contains('ui-hidden'),
   (x, y) => {
    const id = picker.pick(camera, x, y);
    if (id) walks.show(id);
   }
  );
  previewMonument();
  void regionalTerrain
   .then(terrain => {
    layers.distant = terrain;
    seasonalSurface(terrain, true);
    terrain.visible = document.querySelector<HTMLInputElement>('[data-layer="terrain"]')!.checked;
    releaseArraysAfterUpload(terrain);
    scene.add(terrain);
    pipeline.sceneChanged();
    wake();
   })
   .catch(error => console.error('Regional terrain could not load', error));
  wake();
 } catch (error) {
  startup.fail();
  console.error(error);
 }
}
void init();
const monumentMenu = document.querySelector<HTMLSelectElement>('#landmark')!;
fillLandmarkMenu(monumentMenu);
let previousDate: string | undefined;
function setDistrictHour(key: string) {
 if (key === 'automne') {
  previousDate ??= dateInput.value;
  dateInput.value = '2026-10-18';
 } else if (previousDate !== undefined) {
  if (dateInput.value === '2026-10-18') dateInput.value = previousDate;
  previousDate = undefined;
 }
 timeInput.value = String(districtHours[key]);
 updateSun();
}
function previewMonument() {
 if (!ready) return;
 const key = location.hash.slice(1);
 if (key.startsWith('history-') && openHistory(key.slice(8))) {
  history.replaceState(null, '', location.pathname + location.search);
  return;
 }
 if (key === 'flight') {
  if (!firstFrame) void flyCity();
  return;
 }
 const spot = readSpot(location.hash);
 if (spot) {
  if (spot === pury) setDistrictHour('pury');
  if (forgetLocation?.begin(spot, {exact: spot !== pury, prompt: false}) && spot === pury) {
   shown = 'pury';
   monumentMenu.value = 'pury';
  }
  return;
 }
 const shared = readView(
  key === 'history-1776' ? '#year/1776/v1/40,235,210,-70,8,-115,46,14,2026-06-21,clear' : location.hash
 );
 if (shared) {
  void years.seek(shared.year ?? 2023, false);
  previousDate = undefined;
  dateInput.value = shared.date;
  timeInput.value = String(shared.hour);
  weather.value = shared.weather;
  updateSun();
  monumentMenu.value = '';
  goTo('', shared);
  return;
 }
 if (!Object.hasOwn(views, key)) {
  const district = neighbourhoods.find(d => d.id === key);
  if (district?.x !== undefined && district.z !== undefined) locate(district.x, district.z, true);
  return;
 }
 monumentMenu.value = key;
 if (!Object.hasOwn(monumentViews, key) && !Object.hasOwn(districtHours, key) && key !== 'farel') {
  goTo(key);
  return;
 }
 if (districtHours[key]) setDistrictHour(key);
 else {
  timeInput.value =
   key === 'farel'
    ? '10'
    : key === 'hochberg'
      ? '11.5'
      : ['parviseglise', 'ascent', 'escalier', 'cour', 'landing', 'bend'].includes(key)
        ? '14.5'
        : '15.5';
  updateSun();
 }
 goTo(key);
}
window.addEventListener('hashchange', previewMonument);
monumentMenu.onchange = () => {
 const key = monumentMenu.value;
 if (!key) return;
 history.replaceState(null, '', '#' + key);
 previewMonument();
};
let transition:
 | {
    name: string;
    start: number;
    arc: number;
    from: THREE.Vector3;
    to: THREE.Vector3;
    targetFrom: THREE.Vector3;
    targetTo: THREE.Vector3;
    fovFrom: number;
    fovTo: number;
    returnAngles?: {from: THREE.Spherical; to: THREE.Spherical};
   }
 | undefined;
let walks: ReturnType<typeof guidedWalks>,
 cancelPick: () => void,
 forgetLocation: ReturnType<typeof locationControl> | undefined,
 located = false;
let surface: ReturnType<typeof storyPicker>['surface'] | undefined;
// The view last flown to; none until then, as the viewer opens on a view of its own.
let shown = '';
function goTo(name: string, v = views[name], fromLocation = false) {
 if (!fromLocation) forgetLocation?.();
 located = fromLocation;
 cancelPick?.();
 const story = walks?.view(name);
 map.reset();
 wake();
 bird?.yield();
 controls.enabled = !fly;
 startFlight(name, v, !!story);
 shown = name;
}
function startFlight(
 name: string,
 v: (typeof views)[string],
 respectReducedMotion: boolean
): NonNullable<typeof transition> {
 const from = camera.position.clone(),
  to = new THREE.Vector3().fromArray(v.position);
 const instant = respectReducedMotion && matchMedia('(prefers-reduced-motion: reduce)').matches;
 transition = {
  name,
  start: performance.now() - (instant ? 2200 : 0),
  from,
  to,
  arc: ground.arc(from, to),
  targetFrom: controls.target.clone(),
  targetTo: new THREE.Vector3(...(v.target as [number, number, number])),
  fovFrom: camera.fov,
  fovTo: v.fov || 48
 };
 return transition;
}
// A view that is not in the landmark menu: the waterfront, the old town from above, the port.
function overview(name: string) {
 monumentMenu.value = '';
 history.replaceState(null, '', location.pathname + location.search);
 goTo(name);
}
function locate(x: number, z: number, wide: boolean) {
 monumentMenu.value = '';
 goTo(
  '',
  frameLocation(x, z, wide, (e, s) => ground.height(e, s))
 );
}
destinations(
 monumentMenu,
 (x, z, wide, id) => {
  history.replaceState(null, '', location.pathname + location.search + (id ? '#' + id : ''));
  locate(x, z, wide);
 },
 overview,
 () => shown,
 id => {
  if (['lake', 'roofs', 'tourchaumont'].includes(id)) return false;
  const v = views[id === 'chateau' ? 'courtyard' : id === 'stade' ? 'maladieresport' : id === 'gare' ? 'parvis' : id];
  if (!v) return false;
  const [x, , z] = v.target;
  const heading = Math.atan2(x - v.position[0], v.position[2] - z);
  // Prefer the plaza or courtyard over the nearest road below the landmark.
  const approach = ['chateau', 'stade', 'gare'].includes(id)
   ? {x: v.position[0], z: v.position[2]}
   : streetPoint(x - 18 * Math.sin(heading), z + 18 * Math.cos(heading), undefined, geography.roads, ground);
  const spot =
   id === 'port'
    ? port
    : id === 'collegiale'
      ? {...chateau, bearing: 46}
      : id === 'pury'
        ? pury
        : approach && {...approach, bearing: (Math.atan2(x - approach.x, approach.z - z) * 180) / Math.PI};
  if (!spot || !forgetLocation?.begin(spot, {quiet: true, exact: true})) return false;
  if (districtHours[id]) setDistrictHour(id);
  shown = id;
  monumentMenu.value = id;
  history.replaceState(null, '', location.pathname + location.search + '#' + id);
  return true;
 }
);
guide(() => shown);
// The position stays in memory just long enough to frame it: nothing in the
// address bar, nothing kept. A later choice or gesture drops a pending
// request. Until the next named view, a graphics restart must not write this
// view into the link either. Only Share, Copy link and Feedback include it on request.
let street: Walker | undefined;
function sight({heading, pitch}: Aim) {
 return viewAxis.set(Math.sin(heading) * Math.cos(pitch), Math.sin(pitch), -Math.cos(heading) * Math.cos(pitch));
}
forgetLocation = locationControl(
 (x, z, accuracy, aim, initial, exact) => {
  const gps = accuracy !== undefined;
  if (!aim) {
   camera.getWorldDirection(viewAxis);
   aim = initial ?? {heading: Math.atan2(viewAxis.x, -viewAxis.z), pitch: 0};
  }
  const raised = frameLocation(x, z, true, (e, s) => ground.height(e, s));
  // A shared walk can end between mapped paths. Restore that exact open spot.
  const point =
   exact && ground.height(x, z) > 0.1 && ground.roofs?.floor(x, z) === -Infinity
    ? {x, y: ground.height(x, z) + 1.6, z}
    : streetPoint(x, z, accuracy, geography.roads, ground);
  if (!gps && !point) return false;
  history.replaceState(null, '', location.pathname + location.search);
  monumentMenu.value = '';
  if (!point) {
   goTo('', raised, true);
   return false;
  }
  const eye = new THREE.Vector3(point.x, point.y, point.z);
  const privateView = located || gps;
  goTo('', {position: eye.toArray(), target: eye.addScaledVector(sight(aim), 10).toArray(), fov: 65}, true);
  located = privateView;
  street = {current: {...aim}, wanted: {...aim}, point, offset: {heading: 0, pitch: 0}};
  if (matchMedia('(prefers-reduced-motion: reduce)').matches && transition) transition.start -= 2200;
  controls.enabled = false;
  camera.near = 0.1;
  camera.updateProjectionMatrix();
  return true;
 },
 aim => {
  if (!street) return;
  street.wanted = {
   heading: aim.heading + street.offset.heading,
   pitch: THREE.MathUtils.clamp(aim.pitch + street.offset.pitch, -1.3, 1.48)
  };
  if (!aligned(street.current, street.wanted)) wake();
 },
 () => {
  if (!street) return;
  const {x, z} = street.point;
  clearWalking();
  street = undefined;
  camera.near = 1;
  camera.updateProjectionMatrix();
  if (touring()) return;
  const flight = startFlight(
   '',
   frameLocation(x, z, true, (e, s) => ground.height(e, s)),
   true
  );
  const from = new THREE.Spherical().setFromVector3(flight.targetFrom.clone().sub(flight.from));
  const to = new THREE.Spherical().setFromVector3(flight.targetTo.clone().sub(flight.to));
  const turn = to.theta - from.theta;
  to.theta = from.theta + Math.atan2(Math.sin(turn), Math.cos(turn));
  flight.returnAngles = {from, to};
  controls.enabled = !fly;
  wake();
 }
);
function streetZoom(factor: number) {
 if (!street || transition) return;
 const fov = camera.fov * factor;
 if (fov > 78) return forgetLocation?.();
 camera.fov = Math.max(30, fov);
 camera.updateProjectionMatrix();
 wake();
}
const clearWalking = walkingInput(
 renderer.domElement,
 () => (transition ? undefined : street),
 (x, y) => {
  const hit = surface?.(camera, (x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2);
  if (!hit || Math.abs(hit.y - ground.height(hit.x, hit.z)) > 0.1 || hit.distanceTo(camera.position) > 150) return;
  return {x: hit.x, z: hit.z};
 },
 streetZoom,
 wake
);
renderer.domElement.addEventListener('pointerdown', () => {
 if (!street) forgetLocation!();
});
renderer.domElement.addEventListener(
 'wheel',
 e => {
  if (!street) return forgetLocation!();
  e.preventDefault();
  e.stopImmediatePropagation();
  streetZoom(Math.exp(THREE.MathUtils.clamp(e.deltaY * (e.deltaMode ? 0.04 : 0.002), -0.3, 0.3)));
 },
 {passive: false}
);
window.addEventListener('keydown', e => {
 if (street) {
  if (e.key === 'Escape' && e.target === renderer.domElement) forgetLocation!();
  return;
 }
 if (
  !['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key) &&
  !(e.target as HTMLElement).matches('input,select,textarea,button')
 )
  forgetLocation!();
});
document.querySelector('#navigation')!.addEventListener('change', forgetLocation);
const currentView = () => ({
 year: historical ? Math.min(2022, Math.round(years.year)) : undefined,
 position: camera.position.toArray(),
 target: controls.target.toArray(),
 fov: camera.fov,
 date: dateInput.value || defaultDate,
 hour: +timeInput.value,
 weather: weather.value
});
shareView(currentView, () => {
 if (historical) return;
 const spot = street?.point;
 return spot && spotHash(spot);
});
const {settingsPanel, settingsButton} = settingsTabs();
const canvas = renderer.domElement;
const setHidden = hideControls(canvas, settingsPanel, settingsButton, sunButton);
savePhoto(
 renderer,
 pipeline,
 water,
 () => {
  wake();
  reflection.due = true;
  if (!historical) sceneDetail?.(camera, false, true);
  return regionalCredits;
 },
 () => {
  if (!historical) sceneDetail?.(camera, false, quality.value === 'high');
  reflection.fov = 0;
 },
 () => (historical ? Math.round(years.year) : undefined)
);
// The form's picture is the view as it is drawn now.
for (const key of ['sources', 'buildings'])
 document.querySelector<HTMLButtonElement>('#open-' + key)!.onclick = () => openHistory(key);
document.querySelector<HTMLButtonElement>('#feedback')!.onclick = () => {
 // Feedback accepts the original camera link format. Keep the year in
 // the annotated picture, without changing the deployed relay contract.
 const link = viewLink({...currentView(), year: undefined});
 openFeedback(
  () => {
   pipeline.render();
   return canvas;
  },
  // Always the link, also after "Go to my location": the visitor sends it
  // knowingly, and the form says so.
  link.slice(link.indexOf('#')),
  located,
  historical ? Math.round(years.year) : undefined
 );
};
document.querySelector<HTMLSelectElement>('#quality')!.onchange = e => {
 const q = (e.target as HTMLSelectElement).value as 'low' | 'balanced' | 'high';
 renderer.setPixelRatio(
  q === 'high' ? Math.min(devicePixelRatio, 2) : q === 'low' ? 1 : Math.min(devicePixelRatio, 1.5)
 );
 const size = q === 'high' ? 1536 : q === 'low' ? 512 : 1024;
 water.getRenderTarget().setSize(size, size);
 reflection.fov = 0;
 pipeline.setQuality(q);
 pipeline.resize(innerWidth, innerHeight);
 // Battery Saver rests the city too; the Live button turns it back on.
 if (q === 'low' && live.checked) {
  live.checked = false;
  void toggleLive();
 }
};
document.querySelectorAll<HTMLInputElement>('[data-layer]').forEach(
 c =>
  (c.onchange = () => {
   if (c.dataset.layer === 'shadows') renderer.shadowMap.enabled = c.checked;
   else if (historical && c.dataset.layer !== 'water') past?.layer(c.dataset.layer!, c.checked);
   else if (layers[c.dataset.layer!]) layers[c.dataset.layer!].visible = c.checked;
   if (c.dataset.layer === 'terrain' && layers.distant) layers.distant.visible = c.checked;
   renderer.shadowMap.needsUpdate = true;
  })
);
function effects() {
 pipeline.setEffects({
  // The normal override cannot see the time-dependent vertex positions.
  occlusion: !historical && document.querySelector<HTMLInputElement>('[data-effect="occlusion"]')!.checked,
  bloom: document.querySelector<HTMLInputElement>('[data-effect="bloom"]')!.checked
 });
 scene.fog = document.querySelector<HTMLInputElement>('[data-effect="haze"]')!.checked ? distanceFog : null;
}
document.querySelectorAll<HTMLInputElement>('[data-effect]').forEach(c => (c.onchange = effects));
let fly = false;
const pointers = new Map<number, THREE.Vector2>();
document.querySelector<HTMLSelectElement>('#navigation')!.onchange = e => {
 fly = (e.target as HTMLSelectElement).value === 'fly';
 map.reset();
 showNavigationHelp(fly);
 document.querySelector<HTMLElement>('.hint')!.textContent = fly
  ? t('Drag to look · W/A/S/D to fly · Q/E to descend or rise · H to hide')
  : t('Drag to move · Scroll to zoom · Option-drag to rotate or tilt · H to hide');
 controls.enabled = !fly && !touring();
 pointers.clear();
};
canvas.tabIndex = 0;
canvas.addEventListener('pointerdown', e => {
 canvas.focus();
 if (street || !fly || touring() || e.button !== 0 || pointers.size >= 2) return;
 canvas.setPointerCapture(e.pointerId);
 pointers.set(e.pointerId, new THREE.Vector2(e.clientX, e.clientY));
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
 canvas.addEventListener(type, e => pointers.delete(e.pointerId));
window.addEventListener('blur', () => pointers.clear());
canvas.addEventListener('pointermove', e => {
 const previous = pointers.get(e.pointerId);
 if (!previous || touring()) return;
 transition = undefined;
 const dx = e.clientX - previous.x,
  dy = e.clientY - previous.y;
 if (pointers.size === 1) {
  const angles = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
  angles.y -= dx * 0.003;
  angles.x = THREE.MathUtils.clamp(angles.x - dy * 0.003, -1.5, 1.5);
  camera.quaternion.setFromEuler(angles);
 } else {
  // Track changes in finger separation and midpoint independently.
  const [a, b] = pointers.values();
  const other = previous === a ? b : a;
  const spread = Math.hypot(e.clientX - other.x, e.clientY - other.y) - previous.distanceTo(other);
  camera.translateZ(-spread);
  camera.translateX(dx * 0.25);
  camera.position.y -= dy * 0.25;
 }
 previous.set(e.clientX, e.clientY);
 wake();
});
document.querySelector<HTMLInputElement>('#fullscreen')!.onchange = async e => {
 try {
  if ((e.target as HTMLInputElement).checked) await document.documentElement.requestFullscreen();
  else if (document.fullscreenElement) await document.exitFullscreen();
 } catch {
  (e.target as HTMLInputElement).checked = false;
 }
};
document.addEventListener('fullscreenchange', () => {
 document.querySelector<HTMLInputElement>('#fullscreen')!.checked = !!document.fullscreenElement;
});
const keys = new Set<string>();
window.addEventListener('keydown', e => {
 if ((e.target as HTMLElement).matches('input,select,textarea')) return;
 if (street && (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey)) return;
 if (street && /^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code)) {
  e.preventDefault();
  wake();
 }
 keys.add(e.code);
 if (e.code === 'KeyH' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey)
  setHidden(!document.body.classList.contains('ui-hidden'));
});
window.addEventListener('keyup', e => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());
// Fly mode: look at the double-clicked wall, roof, ground or lake.
renderer.domElement.addEventListener('dblclick', e => {
 if (!fly) return;
 const point = surface?.(camera, (e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
 if (point) {
  controls.target.copy(point);
  settledPivot.copy(point);
  camera.lookAt(point);
 }
});
// Distance along a ray to the ground or the lake, read from the height grid
// alone: microseconds, where a scene raycast takes tens of milliseconds.
// Buildings count only when asked, from the roof map. Undefined when the ray
// stays above ground.
const marchPoint = new THREE.Vector3();
function groundDistance(origin: THREE.Vector3, direction: THREE.Vector3, buildings = false) {
 if (!ready) return;
 // A level ray inside a narrow gallery would run through the houses.
 buildings ||= passageDetails.narrow(origin.x, origin.y, origin.z) !== undefined;
 const clearance = (t: number) => {
  marchPoint.copy(origin).addScaledVector(direction, t);
  const {x, z} = marchPoint;
  return (
   marchPoint.y -
   Math.max(0.05, tunnelFloor(x, marchPoint.y, z) ?? (buildings ? ground.surface(x, z) : ground.height(x, z)))
  );
 };
 if (clearance(0) <= 0) return;
 for (let near = 0, far = 1; near < controls.maxDistance; near = far, far += Math.max(1, far * 0.02)) {
  if (clearance(far) > 0) continue;
  for (let i = 0; i < 12; i++) {
   const mid = (near + far) / 2;
   if (clearance(mid) > 0) near = mid;
   else far = mid;
  }
  return far;
 }
}
// A pan carries the pivot along at its height, so after panning up a hill it can
// end inside the slope. When the line of sight meets the ground before the pivot,
// pull the pivot forward to that point. It stays on the view axis, so the picture
// does not move. A pivot above the ground (on a roof or a tower) is kept.
// Keep the navigation limit before mapNavigation gives the controls rounding room.
const minPivotDistance = controls.minDistance,
 viewAxis = new THREE.Vector3(),
 settledPivot = controls.target.clone(),
 pivotLastFrame = controls.target.clone();
function liftPivot() {
 camera.getWorldDirection(viewAxis);
 const ground = groundDistance(camera.position, viewAxis);
 if (ground !== undefined && ground < camera.position.distanceTo(controls.target))
  controls.target.copy(camera.position).addScaledVector(viewAxis, Math.max(minPivotDistance, ground));
 settledPivot.copy(controls.target);
}
const map = mapNavigation(
 canvas,
 camera,
 controls,
 ground,
 groundDistance,
 () => {
  transition = undefined;
 },
 wake,
 heading => {
  const {x, z} = camera.position;
  if (
   !historical &&
   !fly &&
   !street &&
   !touring() &&
   inModel(x, z) &&
   ground.roofs?.floor(x, z) === -Infinity &&
   ground.height(x, z) > 0.1
  )
   forgetLocation?.begin({x, z, bearing: (heading * 180) / Math.PI}, {quiet: true, exact: true});
 }
);
window.addEventListener('resize', () => {
 camera.aspect = innerWidth / innerHeight;
 camera.updateProjectionMatrix();
 renderer.setSize(innerWidth, innerHeight);
 pipeline.resize(innerWidth, innerHeight);
});
let frames = 0,
 lastStats = 0,
 lastFrame = 0;
const velocity = new THREE.Vector3();
const flyDirection = new THREE.Vector3(),
 flyRight = new THREE.Vector3(),
 flyDesired = new THREE.Vector3();
// The film's flight through the seasons, loaded when someone asks for it.
let bird: ReturnType<typeof import('./app/cityFlight').cityFlight> | undefined;
function touring() {
 return !!bird?.flying;
}
async function flyCity() {
 if (!ready || touring()) return;
 try {
  const {cityFlight} = await import('./app/cityFlight');
  bird ??= cityFlight({
   camera,
   target: controls.target,
   scene: () => ({date: dateInput.value || defaultDate, hour: +timeInput.value, weather: weather.value}),
   show(scene) {
    dateInput.value = scene.date;
    timeInput.value = String(scene.hour);
    weather.value = scene.weather;
    updateSun();
   },
   turn(scene, seconds) {
    const from = dateInput.value;
    dateInput.value = scene.date;
    timeInput.value = String(scene.hour);
    weather.value = scene.weather;
    turnTo(from, seconds);
    wake();
   },
   prepare(ahead, hurry = false) {
    route.ahead = ahead;
    route.hurry = hurry;
    route.ready = !phone || !ahead;
   },
   prepared: () => route.ready,
   release(free) {
    if (!free) {
     forgetLocation?.();
     walks?.pause();
     cancelPick?.();
     map.reset();
     pointers.clear();
     transition = undefined;
     monumentMenu.value = '';
     history.replaceState(null, '', location.pathname + location.search);
    } else settledPivot.copy(controls.target);
    controls.enabled = free && !fly;
   },
   freeze() {
    const image = still();
    return () => image?.remove();
   },
   wake
  });
  bird.start();
 } catch (error) {
  console.error('The flight is unavailable', error);
  newVersion();
 }
}
document.querySelector<HTMLButtonElement>('#fly-city')!.onclick = flyCity;
const diagnostics = performancePanel(
 settingsPanel.querySelector<HTMLElement>('#performance')!,
 renderer,
 quality,
 async (say, stop) =>
  (await import('./app/benchmark')).movementTest(
   {renderer, pipeline, water, goTo, saver: () => quality.value === 'low'},
   say,
   stop
  )
);
// Phones open on Balanced like a desktop; Battery Saver stays a choice in Settings.
if (phone) window.addEventListener('city-photo', wake);
const live = document.querySelector<HTMLInputElement>('#live-activity')!;
let fleet: ReturnType<typeof import('./moving/trains').trains> | undefined,
 loadingTrains = false;
async function toggleLive() {
 if (live.checked && !fleet && !loadingTrains) {
  // The city can animate while the optional passenger trains load.
  wake();
  loadingTrains = true;
  try {
   const {trains} = await import('./moving/trains');
   if (!live.checked) return;
   fleet = trains(geography, ground, buildingNight);
   layers.activity.add(fleet.group);
   pipeline.sceneChanged();
  } catch (error) {
   console.error('Passenger trains unavailable', error);
   newVersion();
  } finally {
   loadingTrains = false;
  }
 }
 wake();
}
live.onchange = () => {
 try {
  localStorage.setItem('city-live', live.checked ? 'on' : 'off');
 } catch {
  /* Storage can be off. */
 }
 void toggleLive();
};
const status = document.querySelector<HTMLElement>('#status')!;
let request = 0,
 until = 0,
 nextAmbient = 0,
 dirty = false,
 contextLost = false;
function schedule() {
 if (ready && !contextLost && !document.hidden && !request) request = requestAnimationFrame(animate);
}
function wake() {
 dirty = true;
 const now = performance.now();
 nextAmbient = 0;
 if (!request && ready) {
  lastFrame = lastStats = now;
  frames = 0;
  status.textContent = '';
  status.hidden = true;
 }
 until = now + 100;
 schedule();
}
controls.addEventListener('change', wake);
onHistoryClose(wake);
renderer.domElement.addEventListener('webglcontextlost', () => {
 contextLost = true;
 graphicsLost(true);
 cancelAnimationFrame(request);
 request = 0;
});
// Geometry and photos keep no page copy once on the graphics chip, so a
// restored context starts again: reload at the same view (the share link
// keeps the place, date, hour and weather). At most once in ten seconds.
renderer.domElement.addEventListener('webglcontextrestored', () => {
 if (ready && !located) history.replaceState(null, '', viewLink(currentView()));
 let last = 0;
 try {
  last = Number(sessionStorage.getItem('context-reload')) || 0;
 } catch {
  /* Storage can be off. */
 }
 setTimeout(
  () => {
   try {
    if (live.checked) sessionStorage.setItem('restore-trains', 'yes');
   } catch {
    /* Storage can be off. */
   }
   try {
    sessionStorage.setItem('context-reload', String(Date.now()));
   } catch {
    /* Storage can be off. */
   }
   location.reload();
  },
  Math.max(0, last + 10000 - Date.now())
 );
});
for (const event of ['input', 'change', 'resize']) window.addEventListener(event, wake, {capture: true, passive: true});
renderer.domElement.addEventListener('dblclick', wake);
window.addEventListener('keydown', () => {
 if (fly) wake();
});
THREE.DefaultLoadingManager.onLoad = () => {
 performance.mark('city-assets-loaded');
 wake();
};
// A hidden page draws nothing (below). A window that stays in view while the
// visitor works in another one keeps its picture and answers the pointer, but
// Live activity waits for the window to be the active one again.
let away = false;
const lively = () => live.checked && !away && !historical;
let historical = false;
let past: Awaited<ReturnType<typeof import('./history/pastCity').pastCity>> | undefined;
let releasePast = 0;
let currentLake: THREE.BufferGeometry;
function idlePast() {
 clearTimeout(releasePast);
 if (!past || historical || years.open) return;
 // Allow a quick reopen without holding unused geometry indefinitely.
 releasePast = window.setTimeout(() => {
  past?.dispose();
  past = undefined;
 }, 20000);
}
function preparePast(signal: AbortSignal) {
 clearTimeout(releasePast);
 if (past) return;
 return loadPast(signal);
}
async function loadPast(signal: AbortSignal) {
 // Paint the timeline before synchronous terrain generation, even with cached data.
 const paint = new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
 const [{pastCity}] = await Promise.all([import('./history/pastCity'), paint]);
 signal.throwIfAborted();
 const city = await pastCity(geography, phone, signal);
 if (signal.aborted) city.dispose();
 else past = city;
}
// The picture on screen now, held over the city while it changes underneath.
function still() {
 const image = document.createElement('canvas');
 image.width = canvas.width;
 image.height = canvas.height;
 const context = image.getContext('2d');
 if (!context) return;
 pipeline.render();
 context.drawImage(canvas, 0, 0);
 image.className = 'era-transition';
 image.setAttribute('aria-hidden', 'true');
 canvas.after(image);
 return image;
}
function showYear(year: number, evidence: boolean) {
 if (!past) return;
 const active = year < 2023;
 if (active !== historical) {
  // The full-detail survey and reconstructed meshes have different
  // topology. Blend only that boundary, then animate the actual geometry.
  if (!firstFrame && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
   const image = still();
   if (image) {
    const blend = image.animate([{opacity: 1}, {opacity: 0}], {duration: 380, easing: 'ease-out'});
    blend.onfinish = blend.oncancel = () => image.remove();
   }
  }
  historical = active;
  live.disabled = active;
  document.body.classList.toggle('in-past', active);
  if (active) {
   clearTimeout(releasePast);
   currentLake = water.geometry;
   water.geometry = past.lake;
   scene.add(past.group);
  } else {
   water.geometry = currentLake;
   past.group.removeFromParent();
   reflection.fov = 0;
   idlePast();
  }
  document.querySelectorAll<HTMLInputElement>('[data-layer]').forEach(input => {
   const name = input.dataset.layer!;
   if (!layers[name] || name === 'water') return;
   layers[name].visible = !active && input.checked;
   past!.layer(name, input.checked);
  });
  effects();
  pipeline.sceneChanged();
 }
 if (active) past.update(year, evidence);
 waterMaterial.uniforms.beforeFill.value = 1 - THREE.MathUtils.smoothstep(year, 1960, 1970);
 waterMaterial.uniforms.westBay.value = 1 - THREE.MathUtils.smoothstep(year, 1867, 1868);
 renderer.shadowMap.needsUpdate = true;
 wake();
}
for (const type of ['blur', 'focus'] as const)
 window.addEventListener(type, () => {
  away = !document.hasFocus();
  wake();
 });
document.addEventListener('visibilitychange', () => {
 if (document.hidden) {
  cancelAnimationFrame(request);
  request = 0;
  keys.clear();
  velocity.set(0, 0, 0);
 } else wake();
});
let wasMoving = false;
const previousView = new THREE.Matrix4(),
 previousProjection = new THREE.Matrix4();
let sceneDetail:
 | ((camera: THREE.PerspectiveCamera, moving: boolean, maximum: boolean, inMotion?: boolean) => void)
 | undefined;
let hillLayers: ((land: boolean, streets: boolean) => void) | undefined;
// A slow drag or a short pause leaves frames without a camera change. Keep
// the moving view through them, then draw the settled view once. Switching
// on every such frame resized the scene buffers twice per pointer event.
const settleDelay = 200;
let lastManual = -Infinity;
// The meshes in view, listed alone: a hidden child needs no program yet.
function inView(roots: THREE.Object3D[]) {
 const group = new THREE.Group(),
  meshes: THREE.Object3D[] = [];
 camera.updateMatrixWorld();
 const frustum = new THREE.Frustum().setFromProjectionMatrix(
  new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
 );
 for (const root of roots) {
  root.updateMatrixWorld();
  root.traverseVisible(o => {
   if (o instanceof THREE.Mesh && frustum.intersectsObject(o)) meshes.push(o);
  });
 }
 group.traverse = visit => meshes.forEach(visit);
 return group;
}
function drawnBefore() {
 try {
  return localStorage.getItem('city-drawn') === '1';
 } catch {
  return false;
 }
}
/** On a first visit most of the wait is the first frame: the device prepares
 * each material at its first draw, where the page can neither see nor share
 * the work. Draw the first view a few materials at a time behind the loading
 * screen instead, so the page can show how far it is. The work is the same.
 * A return visit, where the device kept what it prepared, draws the first
 * part quickly and leaves the rest to the first frame, as before. */
async function drawInParts(report: (drawn: number) => Promise<void>) {
 const gl = renderer.getContext();
 // Without its sky the city is lit differently: nothing is prepared twice.
 if (gl.isContextLost() || !scene.environment) return;
 const parts = new Map<THREE.Material, THREE.Mesh[]>(),
  masks = new Map<THREE.Mesh, number>();
 // A mesh on no layer is drawn by no pass, whatever shows or hides it.
 inView([scene]).traverse(o => {
  const mesh = o as THREE.Mesh,
   material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  if (!material || !mesh.layers.mask) return;
  if (!parts.has(material)) parts.set(material, []);
  parts.get(material)!.push(mesh);
  masks.set(mesh, mesh.layers.mask);
  mesh.layers.mask = 0;
 });
 const waiting = [...parts.values()],
  total = waiting.length,
  pixel = new Uint8Array(4);
 // The first part is the sky, the lake and the screen effects alone. They
 // are counted as a quarter of the work, as measured on one computer.
 let size = 0,
  part: THREE.Mesh[] = [];
 firstDrawFrame();
 try {
  while (!gl.isContextLost()) {
   const start = performance.now();
   // Each part is drawn alone: the parts before it would only cost again.
   for (const mesh of part) mesh.layers.mask = 0;
   part = waiting.splice(0, size).flat();
   for (const mesh of part) mesh.layers.mask = masks.get(mesh)!;
   // The first frame draws the last part, with all the others.
   if (!waiting.length) break;
   renderer.shadowMap.needsUpdate = true;
   renderCity(start, true, true, size > 0);
   // A draw returns before the device has done its work: wait for it.
   gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
   const took = performance.now() - start;
   // Half a second is far more than these few draws take once prepared.
   if (!size && took < 500) break;
   // Each part also draws the sky, the lake and the screen effects again,
   // so quick parts grow and slow ones shrink. The limits are chosen.
   if (took < 200) size *= 2;
   else if (took > 900) size >>= 1;
   size = Math.max(1, size);
   await report((1 + (3 * (total - waiting.length)) / total) / 4);
  }
 } finally {
  for (const [mesh, mask] of masks) mesh.layers.mask = mask;
  pipeline.pause(performance.now());
 }
}
function renderCity(now: number, scripted = false, requested = true, again = false) {
 if (!historical) hillLayers?.(layers.terrain.visible, layers.roads.visible);
 camera.updateMatrixWorld();
 const changed = !previousView.equals(camera.matrixWorld) || !previousProjection.equals(camera.projectionMatrix);
 previousView.copy(camera.matrixWorld);
 previousProjection.copy(camera.projectionMatrix);
 const input = changed && now < until;
 // Flights and jumps settle on their first still frame, as before.
 if (input && !scripted) lastManual = now;
 const holding = !firstFrame && !input && now - lastManual < settleDelay;
 const moving = (!firstFrame && (!!transition || touring() || input)) || holding;
 const navigating = moving && quality.value !== 'high';
 updateShadowExtent(now, navigating);
 // Nothing new to show: leave the last moving frame on screen.
 if (holding && !changed && !requested && !lively() && !renderer.shadowMap.needsUpdate) {
  pipeline.pause(now);
  return true;
 }
 const elapsed = performance.now() - reflection.last;
 // People watch the city, not the water. Where frames have arrived late, a
 // drag by hand keeps the reflection it has, which stays anchored to the
 // lake, until the view has travelled or turned far. Flights refresh it as
 // before, and so does the settled frame.
 const byHand = pipeline.strained && !scripted && now - lastManual < settleDelay;
 const [reach, turn] = byHand
  ? [Math.max(60, camera.position.y * 0.5), 0.985]
  : [Math.max(4, camera.position.y * 0.08), 0.99965];
 const movedFar = reflection.movedFar(reach, turn);
 reflection.due =
  renderer.shadowMap.needsUpdate ||
  quality.value === 'high' ||
  (navigating
   ? movedFar || (!byHand && (!wasMoving || elapsed >= 40))
   : wasMoving || changed || !lively() || now < until || elapsed >= 100);
 wasMoving = navigating;
 // A later part of the first draw leaves the view as the first part set it.
 if (!historical && !again)
  sceneDetail?.(camera, moving && !renderer.shadowMap.needsUpdate, quality.value === 'high', moving);
 if (firstFrame && !again) {
  // Queue the first view's shaders together before any draw waits for linking.
  pipeline.prewarm([inView([layers.buildings])]);
 }
 reflection.moving = navigating;
 try {
  pipeline.render(moving || years.moving, now);
 } finally {
  reflection.moving = false;
 }
 return moving;
}
function animate(now: number) {
 if (document.hidden || (!firstFrame && historyOpen())) {
  request = 0;
  return;
 }
 // Ambient motion needs fewer redraws than orbit or flight.
 // Keep the deadline relative to the previous tick on 60, 90 and 120 Hz panels.
 const running = lively() && layers.activity.visible;
 const ambientOnly =
  lively() &&
  now >= until &&
  !transition &&
  !touring() &&
  !(fly && (keys.size || velocity.lengthSq() > 0.001)) &&
  quality.value !== 'high';
 if (ambientOnly) {
  const interval = 1000 / (quality.value === 'low' ? 20 : 30);
  if (now + 0.6 < nextAmbient) {
   request = requestAnimationFrame(animate);
   return;
  }
  nextAmbient = (Math.abs(now - nextAmbient) > interval ? now : nextAmbient) + interval;
 } else {
  nextAmbient = 0;
  if (quality.value === 'low' && now - lastFrame < 31) {
   request = requestAnimationFrame(animate);
   return;
  }
 }
 const requested = dirty;
 dirty = false;
 const dt = Math.max(0, Math.min((now - lastFrame) / 1000, ambientOnly ? 0.1 : 0.05));
 lastFrame = now;
 if (running) {
  fleet?.update(dt);
  cableCar(dt);
  cityCars(dt);
  cruise(dt);
 }
 if (lively()) {
  waterMaterial.uniforms.time.value += dt;
  foliageTime.value += dt;
  if (layers.activity?.visible) fountainTime.value += dt;
 }
 const arriving =
  transition &&
  now - transition.start >= 2200 &&
  ['autobus', 'flaneurs', 'arret', 'pedalier', 'courses', 'regate', 'rame', 'voitures', 'virageauto'].includes(
   transition.name
  );
 const scripted = !!transition || touring();
 if (transition) {
  const f = THREE.MathUtils.clamp((now - transition.start) / 2200, 0, 1),
   s = transition.returnAngles ? f * f * (3 - 2 * f) : f * f * f * (10 + f * (6 * f - 15));
  camera.position.lerpVectors(transition.from, transition.to, s);
  camera.position.y += 4 * s * (1 - s) * transition.arc;
  if (transition.returnAngles && f < 1) {
   const {from, to} = transition.returnAngles;
   controls.target
    .setFromSphericalCoords(
     THREE.MathUtils.lerp(from.radius, to.radius, s),
     THREE.MathUtils.lerp(from.phi, to.phi, s),
     THREE.MathUtils.lerp(from.theta, to.theta, s)
    )
    .add(camera.position);
  } else controls.target.lerpVectors(transition.targetFrom, transition.targetTo, s);
  camera.fov = THREE.MathUtils.lerp(transition.fovFrom, transition.fovTo, s);
  camera.updateProjectionMatrix();
  camera.lookAt(controls.target);
  if (lively()) activity?.cue(transition.name, waterMaterial.uniforms.time.value, (1 - f) * 2.2);
  if (f === 1) {
   transition = undefined;
   settledPivot.copy(controls.target);
  }
 }
 if (street) {
  if (!transition) {
   if (advance(street, keys, ground, dt)) {
    const {x, z} = street.point;
    camera.position.set(x, ground.height(x, z) + 1.6, z);
    wake();
   }
   if (follow(street.current, street.wanted, dt)) wake();
   controls.target.copy(camera.position).addScaledVector(sight(street.current), 10);
   camera.lookAt(controls.target);
  }
 } else if (fly && !transition && !touring()) {
  const direction = camera.getWorldDirection(flyDirection);
  const right = flyRight.crossVectors(direction, camera.up).normalize(),
   desired = flyDesired.set(0, 0, 0);
  const speed = keys.has('ShiftLeft') ? 250 : 85;
  if (keys.has('KeyW')) desired.add(direction);
  if (keys.has('KeyS')) desired.sub(direction);
  if (keys.has('KeyD')) desired.add(right);
  if (keys.has('KeyA')) desired.sub(right);
  if (keys.has('KeyE')) desired.y += 1;
  if (keys.has('KeyQ')) desired.y -= 1;
  if (desired.lengthSq() > 0) desired.normalize().multiplyScalar(speed);
  velocity.lerp(desired, 1 - Math.exp(-dt * 4));
  camera.position.addScaledVector(velocity, dt);
  controls.target.copy(camera.position).addScaledVector(direction, 100);
 } else if (!fly && !touring()) {
  velocity.set(0, 0, 0);
  if (!transition) map.update(now, dt);
  // Keep upward-looking street presets stable when the user takes over.
  // Tighten back to the usual limit as the camera orbits above its target.
  const {x, y, z} = camera.position,
   t = controls.target;
  const polar = Math.atan2(Math.hypot(x - t.x, z - t.z), y - t.y);
  controls.maxPolarAngle = Math.max(Math.PI * 0.52, polar + 1e-8);
  // The pose solver reports this frame's own gesture as a change. That view
  // is drawn below, so it must not request one more frame.
  const pending = dirty;
  controls.update();
  dirty = pending;
  // Once a pan comes to rest, make sure the pivot did not end inside a hill.
  if (transition) settledPivot.copy(controls.target);
  else if (
   controls.target.distanceToSquared(settledPivot) > 1e-4 &&
   controls.target.distanceToSquared(pivotLastFrame) < 1e-6
  )
   liftPivot();
  pivotLastFrame.copy(controls.target);
 }
 bird?.update(dt);
 if (turning(dt)) wake();
 // The map's own moves are constrained as they happen. Flight moves here.
 // Ease down to eye height without the orbit camera's extra ground clearance.
 const lift = street
  ? Math.max(0, ground.height(camera.position.x, camera.position.z) + 1.6 - camera.position.y)
  : bird?.flying
    ? 0 // Its route clears every roof.
    : ground.constrain(camera.position, scripted, !fly);
 if (street) camera.position.y += lift;
 else {
  // In a narrow gallery the walls are 0.4 m away: a metre would cut them open.
  const {x, y, z} = camera.position,
   near = passageDetails.narrow(x, y, z) === undefined ? 1 : 0.2;
  if (camera.near !== near) {
   camera.near = near;
   camera.updateProjectionMatrix();
  }
 }
 if (!historical) updateCourts?.(camera.position, !!transition);
 if (lift > 0 || (!street && !bird?.flying && ground.blocked)) {
  if (fly && !scripted) {
   controls.target.y += lift;
   if (lift > 0 && velocity.y < 0) velocity.y = 0;
  } else camera.lookAt(controls.target);
 }
 bird?.level(dt);
 map.sync();
 if (arriving) until = now;
 if (!historical)
  activity?.update(
   waterMaterial.uniforms.time.value,
   buildingNight.value,
   camera.position,
   running ? dt : 0,
   !!transition,
   dateInput.value || defaultDate,
   +timeInput.value
  );
 lampsOn.value = layers.activity?.visible ? buildingNight.value : 0;
 treesOn.value = layers.vegetation?.visible ? 1 : 0;
 // Snow and leaves fall with Live activity. Without it they hang in the air,
 // like the lake and the trees, and the viewer comes to rest.
 const falling = lively() ? dt : 0;
 snow.update(camera, falling);
 // Allocate the citywide leaf buffers only when the season first needs them.
 if (
  !fallingLeaves &&
  layers.vegetation?.visible &&
  layers.vegetation.userData.leafEmitters &&
  seasonAppearance.value.y > 0.22 &&
  seasonAppearance.value.z < 0.73
 ) {
  fallingLeaves = autumnLeaves(layers.vegetation);
  scene.add(fallingLeaves);
  // The ambient-occlusion pass caches the list of objects it leaves out.
  pipeline.sceneChanged();
 }
 fallingLeaves?.update(camera, falling, layers.vegetation?.visible);
 if (firstFrame) firstDrawFrame();
 const movingFrame = renderCity(now, scripted, requested);
 frames++;
 if (firstFrame) {
  firstFrame = false;
  firstDrawDone();
  checkpoint('first-frame');
  startup.finish();
  try {
   localStorage.setItem('city-drawn', '1');
  } catch {
   /* Storage is optional. */
  }
  if (location.hash === '#flight') void flyCity();
  else if (!historyOpen() && !street) welcome();
  requestAnimationFrame(() => diagnostics.complete());
 }
 request = 0;
 const moving = transition || touring() || (fly && (keys.size || velocity.lengthSq() > 0.001));
 // Orbit damping can invalidate the view during controls.update(). After a
 // reduced frame, always draw the settled view once before going to sleep.
 if (moving || lively() || dirty || movingFrame) {
  if (now - lastStats > 750) {
   const fps = Math.round((frames * 1000) / (now - lastStats));
   diagnostics.sample(fps);
   status.textContent = fps + ' FPS';
   status.hidden = false;
   lastStats = now;
   frames = 0;
  }
  schedule();
 } else {
  status.hidden = true;
  status.textContent = t('At rest');
 }
}
Object.assign(window, {
 neuchatel: {
  scene,
  camera,
  controls,
  renderer,
  pipeline,
  layers,
  goTo,
  groundDistance,
  ground,
  get ready() {
   return ready;
  }
 }
});
