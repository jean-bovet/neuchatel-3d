import {t} from './locale';
import {cityJson} from './cityData';
import {checkpoint,performancePanel} from './performance';
import {watchFirstDraw,firstDrawFrame,firstDrawDone,freshShaders,prepareShadersFromScratch} from './firstDraw';
import * as THREE from 'three';
import {destinations} from './destinations';
import {frameLocation,neighbourhoods} from './addressSearch';
import {readView,shareView,viewLink} from './shareView';
import {locationControl} from './locationControl';
import {guidedWalks} from './walks';
import {onStoryTap,storyPicker} from './storyPicking';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mapNavigation} from './mapNavigation';
import {Sky} from 'three/addons/objects/Sky.js';
import {photographicSky} from './atmosphere';
import {createWater} from './water';
import {lakeShape} from './places/breakwater';
import {createTerrain,createRoads} from './terrain';
import {releaseArraysAfterUpload} from './releaseCopies';
import {graphicsLost} from './switches';
import {loadDistricts} from './geography';
import {loadHill,prepareHill} from './hill';
import {createPlaces,places,sites,gradePlaces} from './places';
import {phone} from './phone';
import {prepareArchitecture} from './places/prepare';
import {godetSurface} from './places/godet';
import {stationClock,stationSign,stationTrain} from './places/gare';
import {postalClock} from './places/poste';
import {cellarClock} from './places/terreaux';
import {basilicaClocks} from './places/rouge';
import {diesseClock} from './places/diesseTower';
import {createMarket} from './places/marche';
import {centralStreets,terreaux,ecluse} from './places/streets';
import {westStreets} from './places/west';
import {streetSheet} from './places/bellevaux';
import {westBridges} from './places/westBridges';
import {vineyardPaths,vineyards} from './places/vines';
import {fieldRows} from './places/fieldRows';
import {plantDistrict,streetLanterns,type District} from './district';
import {lampsOn,treesOn} from './hillLight';
import {buildingData,loadBuildings,buildingNight} from './buildings';
import type {Geography} from './geography';
import {CameraGround} from './cameraGround';
import {createFarel} from './farel';
import {solarDirection,swissInstant} from './solar';
import {createVegetation,foliageTime} from './vegetation';
import {fountainTime,breeze} from './places/fountain';
import {setSeason} from './season';
import {createActivity} from './activity';
import {steamer} from './steamer';
import {funicular,clearFunicular} from './funicular';
import {createRenderPipeline} from './renderPipeline';
import {createDistantTerrain} from './distantTerrain';
import {createHistoricSurfaces,type HistoricSurface} from './historicSurfaces';
import './style.css';
import './settings.css';

declare global {
 interface Window {cityStartup:{step(name:string):void;finish():void;fail():void}}
}
const startup=window.cityStartup;
let firstFrame=true;
// Let the browser paint the new label before synchronous geometry work.
async function stage(name:string,key:string){
 checkpoint(key);
 startup.step(t(name));
 await new Promise<void>(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
}
checkpoint('graphics');
startup.step(t('Starting graphics'));
document.querySelector('#app')!.innerHTML=`<header class="panel"><p>${t('Switzerland · 46.99° N / 6.93° E')}</p><h1>Neuchâtel</h1></header>
<div class="top-actions">
 <button id="capture" aria-label="${t('Save a screenshot')}" title="${t('Save a screenshot')}">
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 6.75H7l1.7-3h6.6l1.7 3h2.5a2 2 0 0 1 2 2v9.5a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2v-9.5a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4.15"/></svg>
 </button>
 <button id="settings" aria-label="${t('Settings')}" title="${t('Settings')}" aria-controls="settings-panel" aria-expanded="false">
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 2-.5 2.4-2 .85-2.1-1.3-2.45 2.6L4.2 8.6l-.8 1.85-1.9.4v3.3l2.2.5.85 1.9-1.1 1.85 2.5 2.3 2-1.15 1.85.7.45 2h3.5l.45-2 1.85-.7 2 1.15 2.5-2.3-1.1-1.85.85-1.9 2.2-.5v-3.3l-1.9-.4-.8-1.85 1.25-2.05-2.45-2.6-2.1 1.3-2-.85L14 2Z"/><circle cx="12" cy="12.2" r="3.6"/></svg>
 </button>
</div>
<div id="restore-hint" role="status" hidden></div>
<aside class="settings panel hidden" id="settings-panel"><div role="tablist" aria-label="${t('Settings')}">${['Scene','Graphics','Performance'].map((name,i)=>`<button type="button" role="tab" id="tab-${name.toLowerCase()}" aria-controls="${i<2?'pane-':''}${name.toLowerCase()}" aria-selected="${!i}">${t(name)}</button>`).join('')}</div>
<section id="pane-scene" role="tabpanel" aria-labelledby="tab-scene"><label>${t('Landmark')}<select id="landmark"><option value="">${t('Choose a place')}</option><option value="collegiale">Collégiale</option><option value="chateau">Château</option><option value="station">${t('Railway station')}</option></select></label>
<label>${t('Date')}<input id="date" type="date" value="2026-06-21" aria-label="${t('Swiss date')}"></label>
<label>${t('Navigation')}<select id="navigation"><option value="orbit">${t('Map')}</option><option value="fly">${t('Free flight')}</option></select></label>
<label>${t('Atmosphere')}<select id="weather"><option value="clear">${t('Clear')}</option><option value="haze">${t('Lake haze')}</option><option value="overcast">${t('Overcast')}</option></select></label>
<label><span>${t('Automatic tour')}</span><input type="checkbox" id="tour"></label>
<label><span>${t('Fullscreen')}</span><input type="checkbox" id="fullscreen"></label><p></p></section>
<section id="pane-graphics" role="tabpanel" aria-labelledby="tab-graphics" hidden><label>${t('Quality')}<select id="quality"><option value="high">Ultra</option><option value="balanced" selected>${t('Balanced')}</option><option value="low">${t("Battery Saver")}</option></select></label>
<label><span>${t('Live activity')}</span><input type="checkbox" id="live-activity" autocomplete="off" disabled></label>
<span class="tag">${t('Layers')}</span>${['Terrain','Buildings','Roads','Water','Vegetation','Activity'].map(n=>`<label><span>${t(n)}</span><input type="checkbox" data-layer="${n.toLowerCase()}" checked></label>`).join('')}
<span class="tag">${t('Effects')}</span>${[['Sun shadows','layer="shadows'],['Contact shadows','effect="occlusion'],['Bloom','effect="bloom'],['Distance haze','effect="haze']].map(([n,data])=>`<label><span>${t(n)}</span><input type="checkbox" data-${data}" checked></label>`).join('')}</section>
<section id="performance" role="tabpanel" aria-labelledby="tab-performance" hidden></section></aside><section class="controls"><div class="row"><div class="views"><button data-view="lake" class="active">${t('Waterfront')}</button>
<button data-view="roofs">${t('Old town')}</button>
<button data-view="port">${t('Port')}</button>
</div><div class="view-actions"><div class="time"><label for="time">${t('Sun')}</label>
<input type="range" id="time" min="6" max="20.5" step=".05" value="17"><output id="clock">17:00</output></div></div></div><div class="divider"></div><div class="row"><span class="hint">${t('Drag to move · Scroll to zoom · Option-drag to rotate or tilt · H to hide')}</span></div></section><div class="status" id="status">${t('Loading geographic data')}</div>`;
// The composer handles antialiasing. Photo export copies the frame synchronously.
const renderer=new THREE.WebGLRenderer();if(freshShaders)prepareShadersFromScratch(renderer.getContext());renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0xb6c9cf);const distanceFog=new THREE.FogExp2(0xb6c9cf,.00013);scene.fog=distanceFog;
document.querySelector('#app')!.insertAdjacentHTML('beforeend',`<div class="credits">© swisstopo · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">${t('© OpenStreetMap contributors')}</a> · ${t("Sky: Poly Haven")}</div>`);
document.querySelector('.credits')!.insertAdjacentHTML('beforeend',`<span class="project-links"><a href="/credits.html" aria-haspopup="dialog">${t('Data credits')}</a> · <a href="/whats-new.html" aria-haspopup="dialog">${t('What’s new')}</a> · <a href="https://github.com/jean-bovet/neuchatel-3d" target="_blank" rel="noopener">${t('Source code')}</a></span>`);
// Each project page opens over the city and loads on first use.
function pageDialog(id:string,href:string,title:string,close:string,frameTitle:string){
 const link=document.querySelector<HTMLAnchorElement>('.credits a[href="'+href+'"]')!;
 const dialog=document.createElement('dialog');
 dialog.id=id+'-dialog';
 dialog.className='page-dialog';
 dialog.setAttribute('aria-labelledby',id+'-title');
 dialog.innerHTML=`<form method="dialog">
 <h2 id="${id}-title">${title}</h2>
 <button autofocus aria-label="${close}" title="${close}">×</button>
</form><iframe title="${frameTitle}"></iframe>`;
 document.body.append(dialog);
 link.onclick=e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  const frame=dialog.querySelector('iframe')!;
  if(!frame.hasAttribute('src'))frame.src=link.href;
  dialog.showModal();
 };
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 dialog.onclick=e=>{
  if(e.target===dialog)dialog.close();
 };
}
pageDialog('credits','/credits.html',t('Data & credits'),t('Close credits'),t('City data, sources and licenses'));
pageDialog('news','/whats-new.html',t('What’s new'),t('Close'),t('Improvements to the city by date'));
const touch=matchMedia('(pointer: coarse)').matches;
const navigationHelp=document.querySelector('#pane-scene p')!;
function showNavigationHelp(flying:boolean){
 navigationHelp.textContent=flying
  ?(touch?t('Drag to look around. Spread two fingers to fly forward or pinch to go back. Drag with two fingers to move sideways or change altitude.'):t('Drag to look around. Use W/A/S/D to move, Q to descend and E to rise. Hold Shift to travel faster.'))
  :(touch?t('Drag to move. Pinch to zoom, twist to rotate or slide two fingers up or down to tilt. Double-tap and drag to zoom with one hand.'):t('Drag to move. Scroll or pinch to zoom. Option-drag (Alt), right-drag or drag the compass to rotate or tilt. Use the arrow keys to move. Hold Shift with the arrows to rotate and tilt, or Option to rotate.'));
}
showNavigationHelp(false);
document.querySelector<HTMLSelectElement>('#landmark')!.add(new Option('Tour des Prisons','prisons'),3);
const dateInput=document.querySelector<HTMLInputElement>('#date')!;
const camera=new THREE.PerspectiveCamera(40,innerWidth/innerHeight,1,300000);camera.position.set(80,20,400);
// Use the spherical pose solver without registering its default orbit gestures.
const controls=new OrbitControls(camera);
controls.minDistance=8;controls.maxDistance=25000;controls.target.set(-150,44,-170);
const ambient=new THREE.HemisphereLight(0xc6dcf3,0x81735b,2);scene.add(ambient);
const sun=new THREE.DirectionalLight(0xffe3b0,3);sun.castShadow=true;sun.shadow.mapSize.set(phone?1024:2048,phone?1024:2048);Object.assign(sun.shadow.camera,{left:-1700,right:1700,top:1700,bottom:-1700,near:1,far:6500});sun.shadow.bias=-.0002;sun.shadow.normalBias=.6;scene.add(sun,sun.target);
const sky=new Sky();sky.scale.setScalar(90000);scene.add(sky);const skyU=sky.material.uniforms;skyU.turbidity.value=3;skyU.rayleigh.value=1.5;skyU.mieCoefficient.value=.005;skyU.mieDirectionalG.value=.82;
const photoSky=photographicSky(scene,sky,renderer);
function applySky(){photoSky.update(solarDirection(dateInput.value||'2026-06-21',+timeInput.value),document.querySelector<HTMLSelectElement>('#weather')!.value==='overcast');}
const water=createWater(wake);scene.add(water);const waterMaterial=water.material as THREE.ShaderMaterial;
// The boat and tram views are framed at this instant.
waterMaterial.uniforms.time.value=4;
const layers:Record<string,THREE.Object3D>={water};let geography:Geography;let ready=false;
const pipeline=createRenderPipeline(renderer,scene,camera,{excludeFromAO:()=>[water,sky,photoSky.mesh,...(layers.distant?[layers.distant]:[]),...(layers.vegetation?layers.vegetation.children.filter(c=>c.userData.excludeFromAO):[])]});
let activity:ReturnType<typeof createActivity>|undefined;
let cableCar:ReturnType<typeof funicular>;
let cruise:ReturnType<typeof steamer>;
let regionalCredits='';
const timeInput=document.querySelector<HTMLInputElement>('#time')!;
timeInput.min='0';timeInput.max='23.95';timeInput.value='20.2';
const postalTime=postalClock();
const stationTime=stationClock();
const towerClocks=[...basilicaClocks(),diesseClock(),cellarClock()];
function softenShadows(){
 // PCF radius is in texels. Avoid metre-wide blur on the overview map.
 const extent=sun.shadow.camera.right;
 const weather=document.querySelector<HTMLSelectElement>('#weather')!.value;
 const diffusion=weather==='overcast'?1.65:weather==='haze'?1.3:1;
 sun.shadow.radius=extent<=80?2.15*diffusion:extent<=208?1.54*diffusion:extent<=570?1.08:.85;
}
function updateSun(){
 setSeason(layers.vegetation,dateInput.value);
 const h=+timeInput.value,direction=solarDirection(dateInput.value||'2026-06-21',h);
 const weather=document.querySelector<HTMLSelectElement>('#weather')!.value;
 const daylight=THREE.MathUtils.smoothstep(direction.y,-.12,.25);
 const overcast=weather==='overcast',haze=weather==='haze';
 sun.position.copy(direction).multiplyScalar(4000).add(sun.target.position);
 const sunClarity=THREE.MathUtils.smoothstep(direction.y,0,.65);
 sun.color.setRGB(1,THREE.MathUtils.lerp(.58,.98,sunClarity),THREE.MathUtils.lerp(.32,.94,sunClarity));
 // Scatter more of the direct beam into sky light as cloud cover grows.
 const beam=overcast?.12:haze?.73:1;
 sun.intensity=3.12*THREE.MathUtils.smoothstep(direction.y,0,.12)*(.65+.35*sunClarity)*beam;
 // Keep shader variants across sunset. Initialise the shadow map on a
 // direct night visit, then leave it cached until the sun returns.
 sun.shadow.autoUpdate=sun.intensity>0;
 sun.shadow.needsUpdate=sun.shadow.map===null;
 softenShadows();
 ambient.intensity=.285+daylight*(.80+.81*(1-beam));buildingNight.value=1-daylight;
 pipeline.setNight(buildingNight.value);
 skyU.sunPosition.value.copy(direction);skyU.turbidity.value=overcast?18:haze?8:3;
 waterMaterial.uniforms.sunDirection.value.copy(direction);
 waterMaterial.uniforms.lightLevel.value=.105+.895*daylight;
 waterMaterial.uniforms.wind.value=breeze.value=overcast?1.8:1;
 const fog=new THREE.Color().setHSL(.575-direction.y*.016,overcast?.075:.195,.54+direction.y*.12);
 const dusk=overcast?0:daylight*(1-THREE.MathUtils.smoothstep(direction.y,.05,.32));
 // Warm grazing light and cool sky fill diverge as the sun reaches the ridge.
 ambient.color.set(0xc6dcf3).lerp(new THREE.Color(0xb5cbff),dusk)
  .lerp(new THREE.Color(0x94baff),1-daylight);
 ambient.groundColor.set(0x81735b).lerp(new THREE.Color(0xe69869),dusk*.73)
  .lerp(new THREE.Color(0x635d75),1-daylight);
 ambient.intensity+=.245*dusk;
 sun.color.g*=1.-.174*dusk;
 sun.color.b*=1.-.244*dusk;
 waterMaterial.uniforms.sunTint.value.copy(sun.color).multiplyScalar(sun.intensity);
 // Retain the blue cast of distant ridges as the horizon warms.
 fog.lerp(new THREE.Color(0xdf9e86),dusk*.82);
 fog.lerp(new THREE.Color(0x111e32),1-daylight);distanceFog.color.copy(fog);
 // Clear daylight loses about 14% contrast at 1 km, under 0.2% at 100 m.
 const dayDensity=haze?.00072:overcast?.00046:.00039;
 distanceFog.density=THREE.MathUtils.lerp(.00013,dayDensity,daylight)+dusk*.00038;
 photoSky.veil.value.copy(fog);
 photoSky.mist.value=(haze?.75:overcast?.53:.35)*(.42+.58*daylight);
 const clockText=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Zurich',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(swissInstant(dateInput.value||'2026-06-21',h));
 document.querySelector('#clock')!.textContent=clockText;
 document.querySelector('#sun-toggle span')!.textContent=clockText;
 timeInput.setAttribute('aria-valuetext',clockText);
 const [hours,minutes]=clockText.split(':').map(Number);timeInput.value=String(hours+minutes/60);
 postalTime.setTime(hours+minutes/60);
 for(const clock of towerClocks)clock.setTime(hours+minutes/60);
 stationTime.setTime(hours+minutes/60);
 renderer.shadowMap.needsUpdate=true;applySky();
}
const sunButton=document.createElement('button');
sunButton.id='sun-toggle';
sunButton.setAttribute('aria-expanded','false');
sunButton.setAttribute('aria-controls','time');
sunButton.innerHTML=`<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg><span></span>`;
sunButton.setAttribute('aria-labelledby','sun-label sun-toggle');
document.querySelector('label[for=time]')!.id='sun-label';
timeInput.parentElement!.before(sunButton);
const sunOpen=()=>sunButton.getAttribute('aria-expanded')==='true';
const closeSun=()=>sunButton.setAttribute('aria-expanded','false');
sunButton.onclick=()=>sunButton.setAttribute('aria-expanded',String(!sunOpen()));
document.addEventListener('pointerdown',e=>{
 if(sunOpen()&&!(e.target as Element).closest('#sun-toggle,.time'))closeSun();
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&sunOpen()){closeSun();sunButton.focus();}
});
timeInput.oninput=updateSun;dateInput.onchange=updateSun;updateSun();
const ground=new CameraGround();
async function init(){try{
 checkpoint('data');
 startup.step(t('Loading and decoding city data'));
 const architecture=prepareArchitecture();
 const json=<T,>(file:string)=>cityJson<T>('/data/'+file+'.json');
 // District edge blending only needs the base terrain. Start it as soon as that arrives.
 const [land,core,historic,credits,district,measured,plants,hillData]=await Promise.all([
  json<Geography>('geography').then(async g=>{await loadDistricts(g);return g;}),
  json<Pick<Geography,'terrain'>>('terrain-core'),
  json<{polygons:HistoricSurface[]}>('historic-surfaces'),
  fetch('/data/REGIONAL_CREDITS.txt').then(r=>{if(!r.ok)throw Error('Regional source credits missing');return r.text();}),
  json<District>('district'),buildingData(),json<Parameters<typeof createVegetation>[1]>('vegetation'),loadHill()
 ]);
 await stage('Shaping the terrain and lake','terrain');
 geography=land;geography.coreTerrain=core.terrain;
 geography.surfaceAreaIds=new Set(historic.polygons.map(p=>p.id));
 regionalCredits=credits;
 // Reflect only within the actual lake perimeter, not an infinite flooded plane.
 const shape=lakeShape(geography.water);
 water.geometry.dispose();water.geometry=new THREE.ShapeGeometry(shape);
 const hill=prepareHill(geography,district,hillData);
 hillLayers=hill.setLayers;
 const streetPlan=gradePlaces(geography);
 const west=westStreets(geography);
 const vinePaths=vineyardPaths(geography,plants.vineyards);
 // The worker can assemble the surrounding mountains while we build the city.
 const regionalTerrain=createDistantTerrain(geography,ground);
 ground.add(geography.hill!,hill.terrain.geometry.attributes.position.array,true);
 const {group:landscape,districts}=createTerrain(geography,ground,plants);
 layers.terrain=landscape;landscape.add(hill.terrain);
 const sheets=streetPlan.map(plan=>streetSheet(plan,districts.get(plan.tile)!));
 geography.surfaceAreaIds.add(1349177644); // footway through the paved market
 for(const id of [45068587,45068588])geography.surfaceAreaIds.add(id); // garden paths on the Faubourg du Lac
 for(const id of [31131505,1149417967,1149417970])geography.surfaceAreaIds.add(id); // Rue des Chavannes
 await stage('Laying out streets and squares','streets');
 const streets=centralStreets(geography);
 const stationRoad=terreaux(geography);
 const ecluseRoad=ecluse(geography);
 const bayRoad=godetSurface(geography);
 const roadNetwork=createRoads(geography,ground);
 layers.roads=roadNetwork;
 layers.roads.add(westBridges(geography,ground));
 layers.roads.add(...west,...vinePaths,...sheets);
 layers.roads.add(streets,bayRoad,stationRoad,ecluseRoad);
 const squares=createHistoricSurfaces(geography,historic.polygons.filter(p=>!hill.ids.has(p.id)));
 layers.roads.add(hill.group,squares);
 // Ground-level strips and inland paving sit behind the shoreline in the
 // small lake reflection. Leave bridges and other child meshes visible.
 mirrorPaving.push(roadNetwork.material);
 squares.children.forEach(o=>mirrorPaving.push((o as THREE.Mesh<THREE.BufferGeometry,THREE.Material>).material));
 // Link water, terrain and street programs while the CPU builds the city.
 // If the sky is still loading, avoid preparing a second lighting variant.
 // Phones hide most street detail in the first view: prepare the ground only.
 if(scene.environment&&!renderer.getContext().isContextLost())
  pipeline.prewarm(phone?[landscape]:Object.values(layers));
 await stage('Preparing buildings and landmarks','buildings');
 const buildings=loadBuildings(district,geography,measured,ground);
 layers.buildings=buildings.group;
 // Link the measured city's programs while the CPU assembles the places. The
 // sky often arrives too late for the ground's to be queued above.
 camera.lookAt(controls.target);
 if(scene.environment&&!renderer.getContext().isContextLost())
  pipeline.prewarm([buildings.group,inView([landscape])]);
 const prepared=await architecture();
 const placesStart=performance.now();
 const fittings=createPlaces(geography,layers.buildings,layers.roads,district.trees,buildingNight,prepared,()=>{
  // Places come and go near the camera. Mark them before their first frame.
  releaseArraysAfterUpload(layers.buildings);releaseArraysAfterUpload(layers.roads);
  pipeline.sceneChanged();renderer.shadowMap.needsUpdate=true;wake();
 },phone,()=>transition?.to);
 performance.measure('city-places',{start:placesStart});
 const finishingStart=performance.now();
 // Keep the measured skyline and waterfront in the moving lake reflection.
 // Narrow inland features return for the settled frame and photo export.
 reflectionExtras.push(layers.roads);
 for(const name of ['Old town joinery','Residential chimney stacks','Maladière seating','harbour fittings','seyon','chavannes']){
  const detail=layers.buildings.getObjectByName(name);
  if(detail)reflectionExtras.push(detail);
 }
 // Landmark detail far from the camera is too small to read in a moving
 // reflection, yet drawing it again nearly doubled those frames. The
 // measured city, trees and boats stay. Phone groups are already nearby.
 if(!phone){
  const groups=new Map(layers.buildings.children.map(group=>[group.name,group]));
  for(const {id,target} of sites){
   const group=groups.get(id);
   if(group&&!reflectionExtras.includes(group))reflectionPlaces.push({group,target:new THREE.Vector3().fromArray(target)});
  }
 }
 layers.buildings.add(postalTime.dial);
 for(const clock of towerClocks)layers.buildings.add(clock.dial);
 layers.buildings.add(stationSign());
 layers.buildings.add(stationTime.dial);
 for(const landmark of layers.buildings.userData.landmarks){
  const target=landmark.cameraTarget as number[];
  views[landmark.key]={position:[target[0]+95,target[1]+28,target[2]+115],target};
  if(landmark.key==='prisons')views.prisons={position:[-257,65,-15],target:[-209,47,-82]};
 }
 Object.assign(views,monumentViews);
 const farel=createFarel(geography);
 layers.buildings.add(farel);
 const {x:fx,y:fy,z:fz}=farel.position;
 views.farel={position:[fx+10.3,fy+4,fz-.85],target:[fx,fy+2.23,fz],fov:45};
 performance.measure('city-finishing',{start:finishingStart});
 await stage('Planting trees and vineyards','trees');
 clearFunicular(plants.survey);
 const vegetation=createVegetation(geography,plants,measured.data,ground);
 layers.vegetation=vegetation;
 layers.vegetation.add(vineyards(geography,plants.vineyards,buildingNight,ground));
 const crops=fieldRows(geography,plants,measured.data.buildings,ground);
 layers.vegetation.add(...crops);
 const trees=plantDistrict(district,geography,layers.vegetation);
 sceneDetail=(camera,moving,maximum,inMotion)=>{
  buildings.updateTrim(camera,maximum);
  roadNetwork.updatePavements(camera.position);
  trees(camera,moving,maximum);
  vegetation.updateCrowns(camera,moving&&!maximum);
  for(const mesh of crops){
   const distance=mesh.geometry.boundingBox!.distanceToPoint(camera.position);
   mesh.visible=distance<1350;
   mesh.geometry.setDrawRange(0,distance<180?Infinity:mesh.geometry.index!.count*.8);
  }
  fittings(camera,maximum,moving,tourInput.checked?'':transition?.name,inMotion);
 };
 setSeason(layers.vegetation,dateInput.value);
 await stage('Adding lights and street details','lights');
 activity=createActivity(geography);layers.activity=activity.group;
 cableCar=funicular(geography,layers.roads,layers.activity);
 cruise=steamer(geography,layers.buildings,buildingNight);
 activity.group.add(createMarket(geography,buildingNight));
 activity.group.add(stationTrain(geography,buildingNight));
 activity.group.add(streetLanterns(geography));
 for(const [name,object] of Object.entries(layers))if(name!=='water'){
  releaseArraysAfterUpload(object);
  scene.add(object);
 }
 pipeline.sceneChanged();
 // Queue the rest of the first view too: a draw waits for each missing program.
 if(scene.environment&&!renderer.getContext().isContextLost())
  pipeline.prewarm([inView([water,layers.roads,layers.vegetation])]);
 watchFirstDraw(renderer.getContext());
 await stage('Compiling shaders and drawing the city','draw');
 renderer.shadowMap.needsUpdate=true;ready=true;
 live.disabled=false;
 try{
  live.checked=sessionStorage.getItem('restore-trains')==='yes';
  sessionStorage.removeItem('restore-trains');
 }catch{ /* Storage can be off. */ }
 if(live.checked)void toggleLive();
 walks=guidedWalks(views,monumentMenu);
 const picker=storyPicker(measured,views,walks.stops,groundDistance);
 surface=picker.surface;
 cancelPick=onStoryTap(canvas,()=>!map.quickZoom&&layers.buildings.visible&&!tourInput.checked&&!document.body.classList.contains('ui-hidden'),(x,y)=>{
  const id=picker.pick(camera,x,y);
  if(id)walks.show(id);
 });
 previewMonument();
 void regionalTerrain.then(terrain=>{
  layers.distant=terrain;
  terrain.visible=document.querySelector<HTMLInputElement>('[data-layer="terrain"]')!.checked;
  releaseArraysAfterUpload(terrain);
  scene.add(terrain);pipeline.sceneChanged();wake();
 }).catch(error=>console.error('Regional terrain could not load',error));
 wake();
 }catch(error){startup.fail();console.error(error);}}
void init();
const views:Record<string,{position:number[];target:number[];fov?:number}>={lake:{position:[80,20,400],target:[-150,44,-170],fov:40},
// Look west from above the port, across the old town towards Castle Hill.
roofs:{position:[353,130,76],target:[-32,20,-112],fov:34},port:{position:[492,33,76],target:[386,5,-51],fov:43},panorama:{position:[-800,1150,-1700],target:[200,0,700]}};
views.station={position:[684.24,140,-504.43],target:[554.24,45,-694.43]};
views.alps={position:[-40,175,-580],target:[2100,235,800],fov:34};
views.chaumont={position:[2800,980,-4600],target:[200,30,1400]};
const monumentViews={
 terrace:{position:[-198,63,-105],target:[-164,51,-161],fov:51},
 garden:{position:[-110,49,-147],target:[-116,41,-168],fov:54},
 houses:{position:[-161,44.5,-135.2],target:[-148,39,-132],fov:55},
 dusk:{position:[-209,74,-79],target:[-155,49,-173],fov:41},
 night:{position:[-220,52,-133],target:[-190,50,-163],fov:54},
 parviseglise:{position:[-231,61,-140],target:[-191,48,-160],fov:49},
 ascent:{position:[-139,41,-142.6],target:[-161,37,-133.3],fov:52},
 escalier:{position:[-112,36.1,-156.45],target:[-124,36.8,-156.3],fov:53},
 landing:{position:[-189,37.4,-117],target:[-199,38.6,-137],fov:50},
 bend:{position:[-128,45,-148],target:[-129,39,-161],fov:57},
 cour:{position:[-114,50,-201],target:[-126,44,-210],fov:56},
 hochberg:{position:[-90,43.25,-154],target:[-98.6,44.35,-177],fov:35},
 collegiale:{position:[-151,70,-101],target:[-169,61,-175],fov:46},
 portal:{position:[-214,50,-141],target:[-192,51,-162],fov:48},
 chateau:{position:[-65,69,-126],target:[-122,48,-198],fov:39},
 courtyard:{position:[-122,46,-197],target:[-129,51.4,-216],fov:58}
};
const monumentMenu=document.querySelector<HTMLSelectElement>('#landmark')!;
monumentMenu.add(new Option('Collégiale · West portal','portal'),2);
monumentMenu.add(new Option('Château · Courtyard','courtyard'),4);
monumentMenu.add(new Option('Guillaume Farel','farel'),3);
monumentMenu.add(new Option('Château · Armoiries','hochberg'),5);
for(const [id,title] of [['parviseglise','Parvis de la Collégiale'],['ascent','Rue de la Collégiale'],['escalier','Escalier du Château'],['cour','Château · Paving'],['landing','Collégiale · Steps'],['bend','Château · Approach']]){
 monumentMenu.add(new Option(title,id));
}
const districtHours:Record<string,number>={terrace:17,garden:13,houses:16,dusk:21.6,night:22.4};
for(const [id,title] of Object.entries({terrace:'Church terrace',garden:'Château gardens',houses:'Old town façades',dusk:'Hill at dusk',night:'Parvis at night'})){
 monumentMenu.add(new Option(title,id));
}
for(const {id,name,eye,target,fov,hour} of places){
 views[id]={position:eye,target,fov};districtHours[id]=hour;
 monumentMenu.add(new Option(name,id));
}
let previousDate:string|undefined;
function setDistrictHour(key:string){
 if(key==='automne'){
  previousDate??=dateInput.value;
  dateInput.value='2026-10-18';
 }else if(previousDate!==undefined){
  if(dateInput.value==='2026-10-18')dateInput.value=previousDate;
  previousDate=undefined;
 }
 timeInput.value=String(districtHours[key]);updateSun();
}
function previewMonument(){
 if(!ready)return;
 const key=location.hash.slice(1);
 const shared=readView(location.hash);
 if(shared){
  previousDate=undefined;
  dateInput.value=shared.date;
  timeInput.value=String(shared.hour);
  weather.value=shared.weather;
  updateSun();
  monumentMenu.value='';
  goTo('',shared);
  return;
 }
 if(!Object.hasOwn(views,key)){
  const district=neighbourhoods.find(d=>d.id===key);
  if(district?.x!==undefined&&district.z!==undefined)locate(district.x,district.z,true);
  return;
 }
 monumentMenu.value=key;
 if(!Object.hasOwn(monumentViews,key)&&!Object.hasOwn(districtHours,key)&&key!=='farel'){
  goTo(key);return;
 }
 if(districtHours[key])setDistrictHour(key);
 else {timeInput.value=key==='farel'?'10':key==='hochberg'?'11.5':['parviseglise','ascent','escalier','cour','landing','bend'].includes(key)?'14.5':'15.5';updateSun();}
 goTo(key);
}
window.addEventListener('hashchange',previewMonument);
monumentMenu.add(new Option('Panorama','panorama'));
document.querySelector<HTMLSelectElement>('#landmark')!.add(new Option('Alpine panorama','alps'));
document.querySelector<HTMLSelectElement>('#landmark')!.add(new Option('Above Chaumont','chaumont'));
monumentMenu.onchange=()=>{
 const key=monumentMenu.value;
 if(!key)return;
 history.replaceState(null,'','#'+key);
 previewMonument();
};
let transition:{name:string;start:number;arc:number;from:THREE.Vector3;to:THREE.Vector3;targetFrom:THREE.Vector3;targetTo:THREE.Vector3;fovFrom:number;fovTo:number}|undefined;
let walks:ReturnType<typeof guidedWalks>,cancelPick:()=>void,forgetLocation:(()=>void)|undefined,located=false;
let surface:ReturnType<typeof storyPicker>['surface']|undefined;
function goTo(name:string,v=views[name]){
 forgetLocation?.();located=false;
 cancelPick?.();
 const story=walks?.view(name);
 map.reset();
 wake();
 const from=camera.position.clone(),to=new THREE.Vector3(...v.position as [number,number,number]);
 tourInput.checked=false;controls.enabled=!fly;
 const instant=story&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 transition={name,start:performance.now()-(instant?2200:0),from,to,arc:ground.arc(from,to),
  targetFrom:controls.target.clone(),targetTo:new THREE.Vector3(...v.target as [number,number,number]),
  fovFrom:camera.fov,fovTo:v.fov||48};
 document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',(b as HTMLElement).dataset.view===name));
}
document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(b=>b.onclick=()=>{
 monumentMenu.value='';
 history.replaceState(null,'',location.pathname+location.search);
 goTo(b.dataset.view!);
});
function locate(x:number,z:number,wide:boolean){
 monumentMenu.value='';
 goTo('',frameLocation(x,z,wide,(e,s)=>ground.height(e,s)));
}
destinations(monumentMenu,(x,z,wide,id)=>{
 history.replaceState(null,'',location.pathname+location.search+(id?'#'+id:''));
 locate(x,z,wide);
});
// The position stays in memory just long enough to frame it: nothing in the
// address bar, nothing kept. A later choice or gesture drops a pending
// request. Until the next named view, a graphics restart must not write this
// view into the link either; only Share and Copy link do, when asked.
forgetLocation=locationControl((x,z)=>{
 history.replaceState(null,'',location.pathname+location.search);
 locate(x,z,true);
 located=true;
});
for(const type of ['pointerdown','wheel'] as const)renderer.domElement.addEventListener(type,forgetLocation,{passive:true});
window.addEventListener('keydown',e=>{
 if(!['Tab','Shift','Control','Alt','Meta'].includes(e.key)&&!(e.target as HTMLElement).matches('input,select,textarea,button'))forgetLocation!();
});
for(const id of ['#navigation','#tour'])document.querySelector(id)!.addEventListener('change',forgetLocation);
const weather=document.querySelector<HTMLSelectElement>('#weather')!;
const currentView=()=>({position:camera.position.toArray(),target:controls.target.toArray(),fov:camera.fov,
 date:dateInput.value||'2026-06-21',hour:+timeInput.value,weather:weather.value});
shareView(currentView);
const settingsPanel=document.querySelector<HTMLElement>('#settings-panel')!;
const settingsButton=document.querySelector<HTMLButtonElement>('#settings')!;
settingsButton.onclick=()=>{
 const open=!settingsPanel.classList.toggle('hidden');
 settingsButton.setAttribute('aria-expanded',String(open));
};
// Scene, Graphics and Performance: one tab shows at a time.
const tabs=Array.from(settingsPanel.querySelectorAll<HTMLElement>('[role=tab]'));
tabs.forEach((tab,i)=>{
 tab.onclick=()=>tabs.forEach(other=>{
  other.setAttribute('aria-selected',String(other===tab));
  document.getElementById(other.getAttribute('aria-controls')!)!.hidden=other!==tab;
 });
 tab.onkeydown=e=>{
  const step=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
  if(!step)return;
  const next=tabs[(i+step+tabs.length)%tabs.length];
  next.focus();next.click();
 };
});
const hint=document.querySelector<HTMLElement>('#restore-hint')!;
let hintTimer:number,tap:PointerEvent|undefined;
function setHidden(hidden:boolean){
 tap=undefined;
 document.body.classList.toggle('ui-hidden',hidden);
 clearTimeout(hintTimer);
 hint.hidden=!hidden;
 if(hidden){
  hint.textContent=matchMedia('(pointer: coarse)').matches?t('Tap anywhere to show controls'):t('Click anywhere or press H to show controls');
  hintTimer=window.setTimeout(()=>{hint.hidden=true;},2600);
 }
}
const hideButton=document.createElement('button');
hideButton.id='hide';
hideButton.textContent=t('Hide controls');
settingsPanel.querySelector('#fullscreen')!.closest('label')!.after(hideButton);
hideButton.onclick=()=>{
 settingsPanel.classList.add('hidden');
 settingsButton.setAttribute('aria-expanded','false');
 setHidden(true);
};
// A browser may synthesize a click after a drag. Track the entire gesture
// without intercepting pointer capture or changing the camera controls.
const canvas=renderer.domElement;
// Keep temporary gesture hiding independent of the explicit Hide command.
const contacts=new Map<number,PointerEvent>();
canvas.addEventListener('pointerdown',e=>{
 if(sunButton.getClientRects().length)contacts.set(e.pointerId,e);
});
canvas.addEventListener('pointermove',e=>{
 const start=contacts.get(e.pointerId);
 if(start&&Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>7)
  document.body.classList.add('navigating');
});
function finishGesture(e:PointerEvent){
 if(contacts.delete(e.pointerId)&&!contacts.size)document.body.classList.remove('navigating');
}
for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)
 window.addEventListener(type,finishGesture);
window.addEventListener('blur',()=>{
 contacts.clear();
 document.body.classList.remove('navigating');
});
canvas.addEventListener('pointerdown',e=>{
 tap=document.body.classList.contains('ui-hidden')&&e.isPrimary&&e.button===0?e:undefined;
});
function checkTap(e:PointerEvent){
 if(!tap)return;
 const tolerance=tap.pointerType==='mouse'?3:7;
 if(tap.pointerId!==e.pointerId||Math.hypot(e.clientX-tap.clientX,e.clientY-tap.clientY)>tolerance)tap=undefined;
}
canvas.addEventListener('pointermove',checkTap);
canvas.addEventListener('pointerup',e=>{
 checkTap(e);
 if(tap&&e.timeStamp-tap.timeStamp<600)setHidden(false);
 tap=undefined;
});
function cancelTap(){tap=undefined;}
canvas.addEventListener('pointercancel',cancelTap);
canvas.addEventListener('wheel',cancelTap,{passive:true});
window.addEventListener('blur',cancelTap);
document.querySelector<HTMLButtonElement>('#capture')!.onclick=()=>{
 wake();
 reflectionDue=true;
 const size=renderer.getSize(new THREE.Vector2()),ratio=renderer.getPixelRatio(),reflectionSize=water.getRenderTarget().width;
 sceneDetail?.(camera,false,true);
 try{
  const edge=touch?2560:3840,pixels=touch?4000000:3840*2160;
  const scale=Math.min(edge/Math.max(size.x,size.y),Math.sqrt(pixels/(size.x*size.y)));
  const width=Math.floor(size.x*scale),height=Math.floor(size.y*scale);
  renderer.setDrawingBufferSize(width,height,1);
  pipeline.resize(width,height,1);
  const reflectionEdge=touch?1024:2048;
  water.getRenderTarget().setSize(reflectionEdge,reflectionEdge);
  pipeline.render();
  const image=document.createElement('canvas');image.width=renderer.domElement.width;image.height=renderer.domElement.height;
  const ctx=image.getContext('2d')!;ctx.drawImage(renderer.domElement,0,0);ctx.font='18px sans-serif';ctx.fillStyle='#ffffff';ctx.shadowColor='#000000';ctx.shadowBlur=5;
  let y=image.height-24;
  const credit=(text:string,spacing:number)=>{
   const lines:string[]=[];
   let line='';
   for(const word of text.split(/\s+/)){
    const candidate=line?`${line} ${word}`:word;
    if(line&&ctx.measureText(candidate).width>image.width-56){lines.push(line);line=word;}
    else line=candidate;
   }
   lines.push(line);
   for(const row of lines.reverse()){ctx.fillText(row,28,y);y-=spacing;}
  };
  credit(`© swisstopo · ${t('© OpenStreetMap contributors')} · ${t('Sky: Poly Haven')} (CC0) · ${t('Château frieze adapted from Gabd')}, Wikimedia Commons, CC BY-SA 3.0 (creativecommons.org/licenses/by-sa/3.0/)`,22);
  ctx.font='13px sans-serif';
  credit(regionalCredits.match(/Bundesamt[\s\S]*?(?=\n\nVertical|$)/)?.[0]||regionalCredits,17);
  image.toBlob(blob=>{
   if(!blob)return;
   const a=document.createElement('a');
   a.download=`neuchatel-${Date.now()}.png`;
   a.href=URL.createObjectURL(blob);
   a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  },'image/png');
 }finally{
  sceneDetail?.(camera,false,quality.value==='high');
  renderer.setDrawingBufferSize(size.x,size.y,ratio);
  pipeline.resize(size.x,size.y,ratio);
  water.getRenderTarget().setSize(reflectionSize,reflectionSize);
  mirrorFov=0;
 }
};
// The view angle of the last lake reflection. A resized reflection target is
// empty: zero the angle to redraw it.
let mirrorFov=0;
document.querySelector<HTMLSelectElement>('#quality')!.onchange=e=>{const q=(e.target as HTMLSelectElement).value as 'low'|'balanced'|'high';renderer.setPixelRatio(q==='high'?Math.min(devicePixelRatio,2):q==='low'?1:Math.min(devicePixelRatio,1.5));const size=q==='high'?1536:q==='low'?512:1024;water.getRenderTarget().setSize(size,size);mirrorFov=0;pipeline.setQuality(q);pipeline.resize(innerWidth,innerHeight);};
document.querySelector<HTMLSelectElement>('#weather')!.onchange=updateSun;
document.querySelectorAll<HTMLInputElement>('[data-layer]').forEach(c=>c.onchange=()=>{if(c.dataset.layer==='shadows')renderer.shadowMap.enabled=c.checked;else if(layers[c.dataset.layer!])layers[c.dataset.layer!].visible=c.checked;if(c.dataset.layer==='terrain'&&layers.distant)layers.distant.visible=c.checked;renderer.shadowMap.needsUpdate=true;});
document.querySelectorAll<HTMLInputElement>('[data-effect]').forEach(c=>c.onchange=()=>{pipeline.setEffects({occlusion:document.querySelector<HTMLInputElement>('[data-effect="occlusion"]')!.checked,bloom:document.querySelector<HTMLInputElement>('[data-effect="bloom"]')!.checked});scene.fog=document.querySelector<HTMLInputElement>('[data-effect="haze"]')!.checked?distanceFog:null;});
let fly=false;
const pointers=new Map<number,THREE.Vector2>();
document.querySelector<HTMLSelectElement>('#navigation')!.onchange=e=>{
 fly=(e.target as HTMLSelectElement).value==='fly';
 map.reset();showNavigationHelp(fly);
 document.querySelector<HTMLElement>('.hint')!.textContent=fly?t('Drag to look · W/A/S/D to fly · Q/E to descend or rise · H to hide'):t('Drag to move · Scroll to zoom · Option-drag to rotate or tilt · H to hide');
 controls.enabled=!fly&&!tourInput.checked;
 pointers.clear();
};
canvas.tabIndex=0;
canvas.addEventListener('pointerdown',e=>{
 canvas.focus();
 if(!fly||tourInput.checked||e.button!==0||pointers.size>=2)return;
 canvas.setPointerCapture(e.pointerId);
 pointers.set(e.pointerId,new THREE.Vector2(e.clientX,e.clientY));
});
for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)
 canvas.addEventListener(type,e=>pointers.delete(e.pointerId));
window.addEventListener('blur',()=>pointers.clear());
canvas.addEventListener('pointermove',e=>{
 const previous=pointers.get(e.pointerId);
 if(!previous||tourInput.checked)return;
 transition=undefined;
 const dx=e.clientX-previous.x,dy=e.clientY-previous.y;
 if(pointers.size===1){
  const angles=new THREE.Euler().setFromQuaternion(camera.quaternion,'YXZ');
  angles.y-=dx*.003;
  angles.x=THREE.MathUtils.clamp(angles.x-dy*.003,-1.5,1.5);
  camera.quaternion.setFromEuler(angles);
 }else{
  // Track changes in finger separation and midpoint independently.
  const [a,b]=pointers.values();
  const other=previous===a?b:a;
  const spread=Math.hypot(e.clientX-other.x,e.clientY-other.y)-previous.distanceTo(other);
  camera.translateZ(-spread);
  camera.translateX(dx*.25);
  camera.position.y-=dy*.25;
 }
 previous.set(e.clientX,e.clientY);
 wake();
});
document.querySelector<HTMLInputElement>('#fullscreen')!.onchange=async e=>{try{if((e.target as HTMLInputElement).checked)await document.documentElement.requestFullscreen();else if(document.fullscreenElement)await document.exitFullscreen();}catch{(e.target as HTMLInputElement).checked=false;}};
document.addEventListener('fullscreenchange',()=>{document.querySelector<HTMLInputElement>('#fullscreen')!.checked=!!document.fullscreenElement;});
const keys=new Set<string>();window.addEventListener('keydown',e=>{if((e.target as HTMLElement).matches('input,select,textarea'))return;keys.add(e.code);if(e.code==='KeyH'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey)setHidden(!document.body.classList.contains('ui-hidden'));});window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());
// Fly mode: look at the double-clicked wall, roof, ground or lake.
renderer.domElement.addEventListener('dblclick',e=>{if(!fly)return;const point=surface?.(camera,e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);if(point){controls.target.copy(point);settledPivot.copy(point);camera.lookAt(point);}});
// Distance along a ray to the ground or the lake, read from the height grid
// alone: microseconds, where a scene raycast takes tens of milliseconds.
// Buildings are ignored. Undefined when the ray stays above ground.
const marchPoint=new THREE.Vector3();
function groundDistance(origin:THREE.Vector3,direction:THREE.Vector3){
 if(!ready)return;
 const clearance=(t:number)=>{marchPoint.copy(origin).addScaledVector(direction,t);return marchPoint.y-Math.max(.05,ground.height(marchPoint.x,marchPoint.z));};
 if(clearance(0)<=0)return;
 for(let near=0,far=1;near<controls.maxDistance;near=far,far+=Math.max(1,far*.02)){
  if(clearance(far)>0)continue;
  for(let i=0;i<12;i++){const mid=(near+far)/2;if(clearance(mid)>0)near=mid;else far=mid;}
  return far;
 }
}
// A pan carries the pivot along at its height, so after panning up a hill it can
// end inside the slope. When the line of sight meets the ground before the pivot,
// pull the pivot forward to that point. It stays on the view axis, so the picture
// does not move. A pivot above the ground (on a roof or a tower) is kept.
const viewAxis=new THREE.Vector3(),settledPivot=controls.target.clone(),pivotLastFrame=controls.target.clone();
function liftPivot(){
 camera.getWorldDirection(viewAxis);
 const ground=groundDistance(camera.position,viewAxis);
 if(ground!==undefined&&ground<camera.position.distanceTo(controls.target))controls.target.copy(camera.position).addScaledVector(viewAxis,Math.max(controls.minDistance,ground));
 settledPivot.copy(controls.target);
}
const map=mapNavigation(canvas,camera,controls,ground,groundDistance,()=>{
 transition=undefined;
},wake);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);pipeline.resize(innerWidth,innerHeight);});
let frames=0,lastStats=0,lastFrame=0;const velocity=new THREE.Vector3();
const flyDirection=new THREE.Vector3(),flyRight=new THREE.Vector3(),flyDesired=new THREE.Vector3();
const tourInput=document.querySelector<HTMLInputElement>('#tour')!;
let tourPath:THREE.CatmullRomCurve3|undefined,tourTarget:THREE.CatmullRomCurve3|undefined,tourStart=0;
tourInput.onchange=()=>{
 map.reset();
 pointers.clear();
 controls.enabled=!fly&&!tourInput.checked;
 if(!tourInput.checked)return;
 walks?.pause();
 cancelPick?.();
 // Keep the tour offshore as it turns toward the panorama.
 const offshore={position:[950,150,460],target:[300,15,-40]};
 const stops=[views.lake,views.roofs,offshore,views.panorama];
 // Start at the current stop without adding a zero-length leg to the loop.
 const start=stops.findIndex(p=>camera.position.distanceTo(new THREE.Vector3().fromArray(p.position))<1);
 const poses=start<0?stops:[...stops.slice(start+1),...stops.slice(0,start)];
 tourPath=new THREE.CatmullRomCurve3([camera.position.clone(),...poses.map(p=>new THREE.Vector3().fromArray(p.position))],true);
 tourTarget=new THREE.CatmullRomCurve3([controls.target.clone(),...poses.map(p=>new THREE.Vector3().fromArray(p.target))],true);
 tourStart=performance.now();
 transition=undefined;
};
// Keep the shadow map stationary while orbiting. Recenter only after a pan.
const shadowFocus=new THREE.Vector3();
let shadowSize=1700,lastShadowMove=-Infinity;
function updateShadowExtent(now:number,moving:boolean){
 const distance=camera.position.distanceTo(controls.target);
 // At street level one shadow texel covers 8 cm. Keep the same texture
 // allocation and use hysteresis when crossing into neighbourhood views.
 const size=distance<(shadowSize===80?63:52)?80:
  distance<(shadowSize===208?285:240)?208:
  distance<(shadowSize===570?805:740)?570:1700;
 if(size===shadowSize&&(size===1700||controls.target.distanceTo(shadowFocus)<size*.32))return;
 // Avoid repeated atlas updates during short pans, but never let the focus
 // approach the edge. Changes in sunlight invalidate shadows independently.
 if(moving&&size===shadowSize&&now-lastShadowMove<150&&controls.target.distanceTo(shadowFocus)<size*.66)return;
 lastShadowMove=now;
 shadowSize=size;
 sun.position.sub(sun.target.position);
 if(size<1700){
  shadowFocus.copy(controls.target).divideScalar(16).round().multiplyScalar(16);
  sun.target.position.copy(shadowFocus);
 }
 else sun.target.position.set(0,0,0);
 sun.position.add(sun.target.position);
 Object.assign(sun.shadow.camera,{left:-size,right:size,top:size,bottom:-size});
 sun.shadow.camera.updateProjectionMatrix();
 softenShadows();
 sun.shadow.bias=size===80?-.000008:size===208?-.000022:size===570?-.000068:-.0002;
 sun.shadow.normalBias=size===80?.061:size===208?.13:size===570?.32:.8;
 renderer.shadowMap.needsUpdate=true;
}
const quality=document.querySelector<HTMLSelectElement>('#quality')!;
const diagnostics=performancePanel(settingsPanel.querySelector<HTMLElement>('#performance')!,renderer,quality,
 async(say,stop)=>(await import('./benchmark')).movementTest({renderer,pipeline,water,goTo,saver:()=>quality.value==='low'},say,stop));
if(phone){
 quality.value='low';
 quality.dispatchEvent(new Event('change'));
 window.addEventListener('city-photo',wake);
}
const live=document.querySelector<HTMLInputElement>('#live-activity')!;
let fleet:ReturnType<typeof import('./trains').trains>|undefined,loadingTrains=false;
async function toggleLive(){
 if(live.checked&&!fleet&&!loadingTrains){
  // The city can animate while the optional passenger trains load.
  wake();
  loadingTrains=true;
  try{
   const {trains}=await import('./trains');
   if(!live.checked)return;
   fleet=trains(geography,ground,buildingNight);
   layers.activity.add(fleet.group);
   pipeline.sceneChanged();
  }catch(error){
   console.error('Passenger trains unavailable',error);
  }finally{loadingTrains=false;}
 }
 if(fleet)fleet.group.visible=live.checked;
 wake();
}
live.onchange=toggleLive;
const status=document.querySelector<HTMLElement>('#status')!;
let request=0,until=0,nextAmbient=0,dirty=false,contextLost=false;
function schedule(){
 if(ready&&!contextLost&&!document.hidden&&!request)request=requestAnimationFrame(animate);
}
function wake(){
 dirty=true;
 const now=performance.now();
 nextAmbient=0;
 if(!request&&ready){
  lastFrame=lastStats=now;frames=0;
  status.textContent='';
  status.hidden=true;
 }
 until=now+100;
 schedule();
}
controls.addEventListener('change',wake);
renderer.domElement.addEventListener('webglcontextlost',()=>{
 contextLost=true;
 graphicsLost(true);
 cancelAnimationFrame(request);request=0;
});
// Geometry and photos keep no page copy once on the graphics chip, so a
// restored context starts again: reload at the same view (the share link
// keeps the place, date, hour and weather). At most once in ten seconds.
renderer.domElement.addEventListener('webglcontextrestored',()=>{
 if(ready&&!located)history.replaceState(null,'',viewLink(currentView()));
 let last=0;
 try{last=Number(sessionStorage.getItem('context-reload'))||0;}catch{ /* Storage can be off. */ }
 setTimeout(()=>{
  try{if(live.checked)sessionStorage.setItem('restore-trains','yes');}catch{ /* Storage can be off. */ }
  try{sessionStorage.setItem('context-reload',String(Date.now()));}catch{ /* Storage can be off. */ }
  location.reload();
 },Math.max(0,last+10000-Date.now()));
});
for(const event of ['input','change','resize'])
 window.addEventListener(event,wake,{capture:true,passive:true});
renderer.domElement.addEventListener('dblclick',wake);
window.addEventListener('keydown',()=>{if(fly)wake();});
THREE.DefaultLoadingManager.onLoad=()=>{performance.mark('city-assets-loaded');wake();};
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){cancelAnimationFrame(request);request=0;keys.clear();velocity.set(0,0,0);}
 else wake();
});
// The reflection includes its own world-to-texture projection. Reuse both
// together for nearby poses, then refresh immediately on the settled frame.
let reflectionDue=true,lastReflection=-Infinity;
const mirrorEye=new THREE.Vector3(),mirrorRotation=new THREE.Quaternion();
let wasMoving=false;
let movingMirror=false;
const reflectionExtras:THREE.Object3D[]=[];
const reflectionPlaces:{group:THREE.Object3D;target:THREE.Vector3}[]=[];
const restoreMirror:THREE.Object3D[]=[];
const mirror=water.onBeforeRender;
const mirrorPaving:THREE.Material[]=[];
water.onBeforeRender=function(...args){
 if(!reflectionDue)return;
 const omitPaving=phone&&quality.value==='low'&&!movingMirror;
 if(omitPaving)for(const m of mirrorPaving)m.visible=false;
 if(movingMirror){
  for(const o of reflectionExtras)if(o.visible){
   restoreMirror.push(o);o.visible=false;
  }
  const reach=(350*.445/Math.tan(camera.fov*Math.PI/360))**2;
  for(const {group,target} of reflectionPlaces)if(group.visible&&camera.position.distanceToSquared(target)>reach){
   restoreMirror.push(group);group.visible=false;
  }
 }
 try{mirror.apply(this,args);}finally{
  if(omitPaving)for(const m of mirrorPaving)m.visible=true;
  for(const o of restoreMirror)o.visible=true;
  restoreMirror.length=0;
 }
 lastReflection=performance.now();
 mirrorEye.copy(camera.position);mirrorRotation.copy(camera.quaternion);mirrorFov=camera.fov;
};
const previousView=new THREE.Matrix4(),previousProjection=new THREE.Matrix4();
let sceneDetail:((camera:THREE.PerspectiveCamera,moving:boolean,maximum:boolean,inMotion?:boolean)=>void)|undefined;
let hillLayers:((land:boolean,streets:boolean)=>void)|undefined;
// A slow drag or a short pause leaves frames without a camera change. Keep
// the moving view through them, then draw the settled view once. Switching
// on every such frame resized the scene buffers twice per pointer event.
const settleDelay=200;
let lastManual=-Infinity;
// The meshes in view, listed alone: a hidden child needs no program yet.
function inView(roots:THREE.Object3D[]){
 const group=new THREE.Group(),meshes:THREE.Object3D[]=[];
 camera.updateMatrixWorld();
 const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 for(const root of roots){
  root.updateMatrixWorld();
  root.traverseVisible(o=>{if(o instanceof THREE.Mesh&&frustum.intersectsObject(o))meshes.push(o);});
 }
 group.traverse=visit=>meshes.forEach(visit);
 return group;
}
function renderCity(now:number,scripted=false,requested=true){
 hillLayers?.(layers.terrain.visible,layers.roads.visible);
 camera.updateMatrixWorld();
 const changed=!previousView.equals(camera.matrixWorld)||!previousProjection.equals(camera.projectionMatrix);
 previousView.copy(camera.matrixWorld);
 previousProjection.copy(camera.projectionMatrix);
 const input=changed&&now<until;
 // Flights and jumps settle on their first still frame, as before.
 if(input&&!scripted)lastManual=now;
 const holding=!firstFrame&&!input&&now-lastManual<settleDelay;
 const moving=!firstFrame&&(!!transition||tourInput.checked||input)||holding;
 const navigating=moving&&quality.value!=='high';
 updateShadowExtent(now,navigating);
 // Nothing new to show: leave the last moving frame on screen.
 if(holding&&!changed&&!requested&&!live.checked&&!renderer.shadowMap.needsUpdate){
  pipeline.pause(now);
  return true;
 }
 const elapsed=performance.now()-lastReflection;
 // People watch the city, not the water. Where frames have arrived late, a
 // drag by hand keeps the reflection it has, which stays anchored to the
 // lake, until the view has travelled or turned far. Flights refresh it as
 // before, and so does the settled frame.
 const byHand=pipeline.strained&&!scripted&&now-lastManual<settleDelay;
 const [reach,turn]=byHand?[Math.max(60,camera.position.y*.5),.985]:[Math.max(4,camera.position.y*.08),.99965];
 const movedFar=camera.position.distanceToSquared(mirrorEye)>reach**2||
  Math.abs(mirrorRotation.dot(camera.quaternion))<turn||Math.abs(mirrorFov-camera.fov)>1;
 reflectionDue=renderer.shadowMap.needsUpdate||quality.value==='high'||
  (navigating?(movedFar||!byHand&&(!wasMoving||elapsed>=40)):(wasMoving||changed||!live.checked||now<until||elapsed>=100));
 wasMoving=navigating;
 sceneDetail?.(camera,moving&&!renderer.shadowMap.needsUpdate,quality.value==='high',moving);
 if(firstFrame){
  // Queue the first view's shaders together before any draw waits for linking.
  pipeline.prewarm([inView([layers.buildings])]);
 }
 movingMirror=navigating;
 try{pipeline.render(moving,now);}finally{movingMirror=false;}
 return moving;
}
function animate(now:number){
 if(document.hidden){request=0;return;}
 // Ambient motion needs fewer redraws than orbit, flight or a camera tour.
 // Keep the deadline relative to the previous tick on 60, 90 and 120 Hz panels.
 const running=live.checked&&layers.activity.visible;
 const ambientOnly=live.checked&&now>=until&&!transition&&!tourInput.checked&&
  !(fly&&(keys.size||velocity.lengthSq()>.001))&&quality.value!=='high';
 if(ambientOnly){
  const interval=1000/(quality.value==='low'?20:30);
  if(now+.6<nextAmbient){request=requestAnimationFrame(animate);return;}
  nextAmbient=(Math.abs(now-nextAmbient)>interval?now:nextAmbient)+interval;
 }else{
  nextAmbient=0;
  if(quality.value==='low'&&now-lastFrame<31){request=requestAnimationFrame(animate);return;}
 }
 const requested=dirty;
 dirty=false;
 const dt=Math.max(0,Math.min((now-lastFrame)/1000,ambientOnly?.1:.05));
 lastFrame=now;
 if(running){fleet?.update(dt);cableCar(dt);cruise(dt);}
 if(live.checked){
  waterMaterial.uniforms.time.value+=dt;foliageTime.value+=dt;
  if(layers.activity?.visible)fountainTime.value+=dt;
 }
 const arriving=transition&&now-transition.start>=2200&&['autobus','flaneurs','arret','pedalier','courses','regate','rame','voitures','virageauto'].includes(transition.name);
 const scripted=!!transition||tourInput.checked;
 if(transition){
  const f=THREE.MathUtils.clamp((now-transition.start)/2200,0,1),s=f*f*(3-2*f);
  camera.position.lerpVectors(transition.from,transition.to,s);
  camera.position.y+=4*s*(1-s)*transition.arc;
  controls.target.lerpVectors(transition.targetFrom,transition.targetTo,s);
  camera.fov=THREE.MathUtils.lerp(transition.fovFrom,transition.fovTo,s);camera.updateProjectionMatrix();camera.lookAt(controls.target);
  if(live.checked)activity?.cue(transition.name,waterMaterial.uniforms.time.value,(1-f)*2.2);
  if(f===1){transition=undefined;settledPivot.copy(controls.target);}
 }
 if(fly&&!transition&&!tourInput.checked){
  const direction=camera.getWorldDirection(flyDirection);
  const right=flyRight.crossVectors(direction,camera.up).normalize(),desired=flyDesired.set(0,0,0);
  const speed=keys.has('ShiftLeft')?250:85;
  if(keys.has('KeyW'))desired.add(direction);if(keys.has('KeyS'))desired.sub(direction);
  if(keys.has('KeyD'))desired.add(right);if(keys.has('KeyA'))desired.sub(right);
  if(keys.has('KeyE'))desired.y+=1;if(keys.has('KeyQ'))desired.y-=1;
  if(desired.lengthSq()>0)desired.normalize().multiplyScalar(speed);
  velocity.lerp(desired,1-Math.exp(-dt*4));camera.position.addScaledVector(velocity,dt);
  controls.target.copy(camera.position).addScaledVector(direction,100);
 }else if(!fly&&!tourInput.checked){
  velocity.set(0,0,0);
  if(!transition)map.update(now,dt);
  // Keep upward-looking street presets stable when the user takes over.
  // Tighten back to the usual limit as the camera orbits above its target.
  const {x,y,z}=camera.position,t=controls.target;
  const polar=Math.atan2(Math.hypot(x-t.x,z-t.z),y-t.y);
  controls.maxPolarAngle=Math.max(Math.PI*.52,polar+1e-8);
  // The pose solver reports this frame's own gesture as a change. That view
  // is drawn below, so it must not request one more frame.
  const pending=dirty;
  controls.update();
  dirty=pending;
  // Once a pan comes to rest, make sure the pivot did not end inside a hill.
  if(transition)settledPivot.copy(controls.target);
  else if(controls.target.distanceToSquared(settledPivot)>1e-4&&controls.target.distanceToSquared(pivotLastFrame)<1e-6)liftPivot();
  pivotLastFrame.copy(controls.target);
 }
 if(tourInput.checked&&tourPath&&tourTarget){
  // Travel at constant speed and aim at the matching point of the same leg.
  const u=(Math.max(0,now-tourStart)/120000)%1;
  const t=tourPath.getUtoTmapping(u,u*tourPath.getLength());
  tourPath.getPoint(t,camera.position);
  tourTarget.getPoint(t,controls.target);
  camera.lookAt(controls.target);
 }
 const lift=ground.constrain(camera.position,scripted);
 if(lift>0){
  if(fly&&!scripted){
   controls.target.y+=lift;
   if(velocity.y<0)velocity.y=0;
  }else camera.lookAt(controls.target);
 }
 map.sync();
 if(arriving)until=now;
 activity?.update(waterMaterial.uniforms.time.value,buildingNight.value,camera.position,running ? dt : 0);
 lampsOn.value=layers.activity?.visible?buildingNight.value:0;
 treesOn.value=layers.vegetation?.visible?1:0;
 if(firstFrame)firstDrawFrame();
 const movingFrame=renderCity(now,scripted,requested);frames++;
 if(firstFrame){
  firstFrame=false;
  firstDrawDone();
  checkpoint('first-frame');
  startup.finish();
  requestAnimationFrame(()=>diagnostics.complete());
 }
 request=0;
 const moving=transition||tourInput.checked||(fly&&(keys.size||velocity.lengthSq()>.001));
 // Orbit damping can invalidate the view during controls.update(). After a
 // reduced frame, always draw the settled view once before going to sleep.
 if(moving||live.checked||dirty||movingFrame){
  if(now-lastStats>750){
   const fps=Math.round(frames*1000/(now-lastStats));
   diagnostics.sample(fps);
   status.textContent=fps+' FPS';
   status.hidden=false;
   lastStats=now;frames=0;
  }
  schedule();
 }else{
  status.hidden=true;
  status.textContent=t('At rest');
 }
}
Object.assign(window,{neuchatel:{scene,camera,controls,renderer,pipeline,layers,goTo,groundDistance,get ready(){return ready;}}});
