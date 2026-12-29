import * as THREE from 'three';
import type {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import type {Sky} from 'three/addons/objects/Sky.js';
import {phone} from '../app/phone';
import {regionalAir} from '../ground/distantTerrain';
import {defaultDate, seasonName, setSeason, turnSeason} from '../ground/season';
import {breeze} from '../places/shared/fountain';
import type {photographicSky} from './atmosphere';
import {buildingNight} from './evening';
import type {createRenderPipeline} from './renderPipeline';
import {solarDirection, swissInstant} from './solar';
import type {createWater} from './water';

type Parts = {
 scene: THREE.Scene;
 renderer: THREE.WebGLRenderer;
 pipeline: ReturnType<typeof createRenderPipeline>;
 camera: THREE.PerspectiveCamera;
 controls: OrbitControls;
 sky: Sky;
 photoSky: ReturnType<typeof photographicSky>;
 water: ReturnType<typeof createWater>;
 fog: THREE.FogExp2;
 layers: Record<string, THREE.Object3D>;
 dateInput: HTMLInputElement;
 timeInput: HTMLInputElement;
 weather: HTMLSelectElement;
 clocks: {setTime(hour: number): void}[];
};
// Sun, sky light, haze and shadows for the chosen date, hour and weather.
export function createDaylight({
 scene,
 renderer,
 pipeline,
 camera,
 controls,
 sky,
 photoSky,
 water,
 fog: fogLayer,
 layers,
 dateInput,
 timeInput,
 weather,
 clocks
}: Parts) {
 const skyU = sky.material.uniforms,
  waterMaterial = water.material as THREE.ShaderMaterial;
 const ambient = new THREE.HemisphereLight(0xc6dcf3, 0xa48b70, 2);
 scene.add(ambient);
 const sun = new THREE.DirectionalLight(0xffe3b0, 3);
 sun.castShadow = true;
 sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
 Object.assign(sun.shadow.camera, {left: -1700, right: 1700, top: 1700, bottom: -1700, near: 1, far: 6500});
 sun.shadow.bias = -0.0002;
 sun.shadow.normalBias = 0.6;
 scene.add(sun, sun.target);
 // The air drawn now. One value each from 0 to 1, so weathers can blend.
 let cloud = 0,
  mist = 0;
 const direction = new THREE.Vector3();
 const inAir = (clear: number, hazy: number, overcast: number) =>
  clear + (hazy - clear) * mist + (overcast - clear) * cloud;
 function softenShadows() {
  // PCF radius is in texels. Avoid metre-wide blur on the overview map.
  const extent = sun.shadow.camera.right;
  const diffusion =
   inAir(1, 1.35, 2) * (1 + 0.47 * (1 - THREE.MathUtils.smoothstep(sun.position.y - sun.target.position.y, 0, 1900)));
  sun.shadow.radius = extent <= 80 ? 2.15 * diffusion : extent <= 208 ? 1.58 * diffusion : extent <= 570 ? 1.08 : 0.85;
 }
 // `still` keeps the shadow map: behind clouds a small step of the sun hardly
 // shows, and drawing it again would hold up a moving view.
 function updateSun(still = false) {
  change = undefined;
  // An empty date field means the default date, for the season as for the sun.
  setSeason(layers.vegetation, dateInput.value || defaultDate);
  aim();
  shine();
  if (!still) renderer.shadowMap.needsUpdate = true;
 }
 // Follow the fields from one season, hour and weather to the next in front of
 // the visitor's eyes. The fields already hold the new ones.
 let change:
  | {
     seconds: number;
     past: number;
     frame: number;
     sun: THREE.Vector3;
     to: THREE.Vector3;
     air: number[];
     dress(u: number): boolean;
    }
  | undefined;
 function turnTo(from: string, seconds: number) {
  const sun = direction.clone(),
   air = [cloud, mist],
   turn = turnSeason(layers.vegetation, from || defaultDate, dateInput.value || defaultDate);
  aim();
  change = {seconds, past: 0, frame: 0, sun, to: direction.clone(), air: [...air, cloud, mist], dress: turn};
  direction.copy(sun);
  [cloud, mist] = air;
 }
 // One frame of that change. True while it lasts.
 function turning(dt: number) {
  if (!change) return false;
  change.past += dt;
  const u = THREE.MathUtils.smootherstep(change.past, 0, change.seconds),
   {sun, to, air} = change;
  const dressed = change.dress(u);
  direction.lerpVectors(sun, to, u).normalize();
  cloud = THREE.MathUtils.lerp(air[0], air[2], u);
  mist = THREE.MathUtils.lerp(air[1], air[3], u);
  shine();
  // Shadows follow the sun. A phone draws them again on every third frame.
  if (u < 1 ? !phone || change.frame++ % 3 === 0 : change.past - dt < change.seconds)
   renderer.shadowMap.needsUpdate = true;
  if (u >= 1 && dressed) change = undefined;
  return true;
 }
 // Reads the fields: the sun and air they ask for, the clocks and the buttons.
 function aim() {
  const season = document.querySelector<HTMLSelectElement>('#season')!;
  season.value = seasonName(dateInput.value || defaultDate);
  const button = document.querySelector<HTMLButtonElement>('#season-toggle')!;
  button.textContent = ['🌷', '☀️', '🍂', '❄️'][season.selectedIndex];
  button.setAttribute('aria-label', season.options[season.selectedIndex].text);
  const h = +timeInput.value;
  direction.copy(solarDirection(dateInput.value || defaultDate, h));
  cloud = +(weather.value === 'overcast');
  mist = +(weather.value === 'haze');
  const clockText = new Intl.DateTimeFormat('en-GB', {
   timeZone: 'Europe/Zurich',
   hour: '2-digit',
   minute: '2-digit',
   hourCycle: 'h23'
  }).format(swissInstant(dateInput.value || defaultDate, h));
  document.querySelector('#clock')!.textContent = clockText;
  document.querySelector('#sun-toggle span')!.textContent = clockText;
  timeInput.setAttribute('aria-valuetext', clockText);
  const [hours, minutes] = clockText.split(':').map(Number);
  timeInput.value = String(hours + minutes / 60);
  for (const clock of clocks) clock.setTime(hours + minutes / 60);
 }
 function shine() {
  const daylight = THREE.MathUtils.smoothstep(direction.y, -0.12, 0.25);
  sun.position.copy(direction).multiplyScalar(4000).add(sun.target.position);
  // Longer paths through the atmosphere attenuate blue first. Bound the
  // optical path at the horizon and fade the solar disc separately.
  const air = 1 / Math.max(0.085, direction.y + 0.045) - 0.96;
  const beam = inAir(1, 0.63, 0.045);
  sun.color.setRGB(1, Math.exp(-0.064 * air), Math.exp(-0.151 * air));
  sun.intensity =
   3.58 * THREE.MathUtils.smoothstep(direction.y, -0.008, 0.055) * Math.exp(-air * (0.075 + 0.07 * mist)) * beam;
  // Keep shader variants across sunset. Initialise the shadow map on a
  // direct night visit, then leave it cached until the sun returns.
  sun.shadow.autoUpdate = sun.intensity > 0;
  sun.shadow.needsUpdate = sun.shadow.map === null;
  softenShadows();
  ambient.intensity = 0.32 + daylight * (0.65 + 1.48 * (1 - beam));
  // Keep the sky bright through civil twilight while street lights come on.
  buildingNight.value = 1 - THREE.MathUtils.smoothstep(direction.y, -0.085, 0.095);
  renderer.toneMappingExposure = 0.968 + 0.22 * (1 - daylight) + 0.055 * (1 - beam);
  pipeline.setNight(buildingNight.value);
  skyU.sunPosition.value.copy(direction);
  skyU.turbidity.value = inAir(3, 8, 18);
  waterMaterial.uniforms.sunDirection.value.copy(direction);
  waterMaterial.uniforms.lightLevel.value = 0.105 + 0.895 * daylight * (0.77 + 0.23 * beam);
  waterMaterial.uniforms.wind.value = breeze.value = 1 + 0.8 * cloud;
  const fog = new THREE.Color().setHSL(0.59 - direction.y * 0.012, 0.27 - 0.185 * cloud, 0.56 + direction.y * 0.145);
  const dusk = (1 - cloud) * daylight * (1 - THREE.MathUtils.smoothstep(direction.y, 0.05, 0.41));
  // Warm grazing light and cool sky fill diverge as the sun reaches the ridge.
  ambient.color
   .set(0xbddaff)
   .lerp(new THREE.Color(0x9ebfff), dusk)
   .lerp(new THREE.Color(0x849fd5), 1 - daylight);
  ambient.groundColor
   .set(0xa48b70)
   .lerp(new THREE.Color(0xf8ac78), dusk * 0.73)
   .lerp(new THREE.Color(0x756983), 1 - daylight);
  ambient.color.lerp(new THREE.Color(0xe4e9f0), daylight * 0.78 * cloud);
  ambient.intensity += 0.34 * dusk;
  waterMaterial.uniforms.sunTint.value.copy(sun.color).multiplyScalar(sun.intensity);
  // Retain the blue cast of distant ridges as the horizon warms.
  fog.lerp(new THREE.Color(0xffb485), dusk * 0.68);
  fog.lerp(new THREE.Color(0x192943), 1 - daylight);
  fogLayer.color.copy(fog);
  // Clear daylight loses about 2% contrast at 1 km, 8% at 2 km and 18% at
  // 3 km, so the edge of the city stays readable from the centre.
  const dayDensity = inAir(0.00015, 0.00036, 0.00021);
  // Density at lake level. The haze formula thins it with height, per pixel
  // (rendering/haze.ts).
  fogLayer.density = THREE.MathUtils.lerp(0.00013, dayDensity, daylight) + dusk * 0.00007;
  // The far shore and the mountains keep the thicker air they had.
  const farDensity = inAir(0.00039, 0.00072, 0.00046);
  regionalAir.value = THREE.MathUtils.clamp(
   (THREE.MathUtils.lerp(0.00013, farDensity, daylight) + dusk * 0.00038) / 0.00013,
   0.4,
   4
  );
  photoSky.veil.value.copy(fog);
  photoSky.mist.value = inAir(0.42, 0.75, 0.55) * (0.42 + 0.58 * daylight);
  photoSky.update(direction, cloud);
 }
 // Keep the shadow map stationary while orbiting. Recenter only after a pan.
 const shadowFocus = new THREE.Vector3();
 let shadowSize = 1700,
  lastShadowMove = -Infinity;
 function updateShadowExtent(now: number, moving: boolean) {
  const distance = camera.position.distanceTo(controls.target);
  // At street level one shadow texel covers 8 cm. Keep the same texture
  // allocation and use hysteresis when crossing into neighbourhood views.
  const size =
   distance < (shadowSize === 80 ? 63 : 52)
    ? 80
    : distance < (shadowSize === 208 ? 285 : 240)
      ? 208
      : distance < (shadowSize === 570 ? 805 : 740)
        ? 570
        : 1700;
  if (size === shadowSize && (size === 1700 || controls.target.distanceTo(shadowFocus) < size * 0.32)) return;
  // Avoid repeated atlas updates during short pans, but never let the focus
  // approach the edge. Changes in sunlight invalidate shadows independently.
  if (
   moving &&
   size === shadowSize &&
   now - lastShadowMove < 150 &&
   controls.target.distanceTo(shadowFocus) < size * 0.66
  )
   return;
  lastShadowMove = now;
  shadowSize = size;
  sun.position.sub(sun.target.position);
  if (size < 1700) {
   shadowFocus.copy(controls.target).divideScalar(16).round().multiplyScalar(16);
   sun.target.position.copy(shadowFocus);
  } else sun.target.position.set(0, 0, 0);
  sun.position.add(sun.target.position);
  Object.assign(sun.shadow.camera, {left: -size, right: size, top: size, bottom: -size});
  sun.shadow.camera.updateProjectionMatrix();
  softenShadows();
  sun.shadow.bias = size === 80 ? -0.000008 : size === 208 ? -0.000022 : size === 570 ? -0.000068 : -0.0002;
  sun.shadow.normalBias = size === 80 ? 0.05 : size === 208 ? 0.11 : size === 570 ? 0.32 : 0.8;
  renderer.shadowMap.needsUpdate = true;
 }
 return {updateSun, updateShadowExtent, turnTo, turning};
}
