import * as THREE from 'three';
import type {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import type {Sky} from 'three/addons/objects/Sky.js';
import {phone} from '../app/phone';
import {regionalAir} from '../ground/distantTerrain';
import {setSeason} from '../ground/season';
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
 const ambient = new THREE.HemisphereLight(0xc6dcf3, 0x81735b, 2);
 scene.add(ambient);
 const sun = new THREE.DirectionalLight(0xffe3b0, 3);
 sun.castShadow = true;
 sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
 Object.assign(sun.shadow.camera, {left: -1700, right: 1700, top: 1700, bottom: -1700, near: 1, far: 6500});
 sun.shadow.bias = -0.0002;
 sun.shadow.normalBias = 0.6;
 scene.add(sun, sun.target);
 function applySky() {
  photoSky.update(solarDirection(dateInput.value || '2026-06-21', +timeInput.value), weather.value === 'overcast');
 }
 function softenShadows() {
  // PCF radius is in texels. Avoid metre-wide blur on the overview map.
  const extent = sun.shadow.camera.right;
  const diffusion = weather.value === 'overcast' ? 1.65 : weather.value === 'haze' ? 1.3 : 1;
  sun.shadow.radius = extent <= 80 ? 2.15 * diffusion : extent <= 208 ? 1.54 * diffusion : extent <= 570 ? 1.08 : 0.85;
 }
 function updateSun() {
  setSeason(layers.vegetation, dateInput.value);
  const h = +timeInput.value,
   direction = solarDirection(dateInput.value || '2026-06-21', h);
  const daylight = THREE.MathUtils.smoothstep(direction.y, -0.12, 0.25);
  const overcast = weather.value === 'overcast',
   haze = weather.value === 'haze';
  sun.position.copy(direction).multiplyScalar(4000).add(sun.target.position);
  const sunClarity = THREE.MathUtils.smoothstep(direction.y, 0, 0.65);
  sun.color.setRGB(1, THREE.MathUtils.lerp(0.58, 0.98, sunClarity), THREE.MathUtils.lerp(0.32, 0.94, sunClarity));
  // Scatter more of the direct beam into sky light as cloud cover grows.
  const beam = overcast ? 0.12 : haze ? 0.73 : 1;
  sun.intensity = 3.12 * THREE.MathUtils.smoothstep(direction.y, 0, 0.12) * (0.65 + 0.35 * sunClarity) * beam;
  // Keep shader variants across sunset. Initialise the shadow map on a
  // direct night visit, then leave it cached until the sun returns.
  sun.shadow.autoUpdate = sun.intensity > 0;
  sun.shadow.needsUpdate = sun.shadow.map === null;
  softenShadows();
  ambient.intensity = 0.285 + daylight * (0.8 + 0.81 * (1 - beam));
  buildingNight.value = 1 - daylight;
  pipeline.setNight(buildingNight.value);
  skyU.sunPosition.value.copy(direction);
  skyU.turbidity.value = overcast ? 18 : haze ? 8 : 3;
  waterMaterial.uniforms.sunDirection.value.copy(direction);
  waterMaterial.uniforms.lightLevel.value = 0.105 + 0.895 * daylight;
  waterMaterial.uniforms.wind.value = breeze.value = overcast ? 1.8 : 1;
  const fog = new THREE.Color().setHSL(
   0.575 - direction.y * 0.016,
   overcast ? 0.075 : 0.195,
   0.54 + direction.y * 0.12
  );
  const dusk = overcast ? 0 : daylight * (1 - THREE.MathUtils.smoothstep(direction.y, 0.05, 0.32));
  // Warm grazing light and cool sky fill diverge as the sun reaches the ridge.
  ambient.color
   .set(0xc6dcf3)
   .lerp(new THREE.Color(0xb5cbff), dusk)
   .lerp(new THREE.Color(0x94baff), 1 - daylight);
  ambient.groundColor
   .set(0x81735b)
   .lerp(new THREE.Color(0xe69869), dusk * 0.73)
   .lerp(new THREE.Color(0x635d75), 1 - daylight);
  ambient.intensity += 0.245 * dusk;
  sun.color.g *= 1 - 0.174 * dusk;
  sun.color.b *= 1 - 0.244 * dusk;
  waterMaterial.uniforms.sunTint.value.copy(sun.color).multiplyScalar(sun.intensity);
  // Retain the blue cast of distant ridges as the horizon warms.
  fog.lerp(new THREE.Color(0xdf9e86), dusk * 0.82);
  fog.lerp(new THREE.Color(0x111e32), 1 - daylight);
  fogLayer.color.copy(fog);
  // Clear daylight loses about 2% contrast at 1 km, 8% at 2 km and 18% at
  // 3 km, so the edge of the city stays readable from the centre.
  const dayDensity = haze ? 0.00036 : overcast ? 0.00021 : 0.00015;
  // Density at lake level. The haze formula thins it with height, per pixel
  // (rendering/haze.ts).
  fogLayer.density = THREE.MathUtils.lerp(0.00013, dayDensity, daylight) + dusk * 0.00007;
  // The far shore and the mountains keep the thicker air they had.
  const farDensity = haze ? 0.00072 : overcast ? 0.00046 : 0.00039;
  regionalAir.value = THREE.MathUtils.clamp(
   (THREE.MathUtils.lerp(0.00013, farDensity, daylight) + dusk * 0.00038) / 0.00013,
   0.4,
   4
  );
  photoSky.veil.value.copy(fog);
  photoSky.mist.value = (haze ? 0.75 : overcast ? 0.53 : 0.35) * (0.42 + 0.58 * daylight);
  const clockText = new Intl.DateTimeFormat('en-GB', {
   timeZone: 'Europe/Zurich',
   hour: '2-digit',
   minute: '2-digit',
   hourCycle: 'h23'
  }).format(swissInstant(dateInput.value || '2026-06-21', h));
  document.querySelector('#clock')!.textContent = clockText;
  document.querySelector('#sun-toggle span')!.textContent = clockText;
  timeInput.setAttribute('aria-valuetext', clockText);
  const [hours, minutes] = clockText.split(':').map(Number);
  timeInput.value = String(hours + minutes / 60);
  for (const clock of clocks) clock.setTime(hours + minutes / 60);
  renderer.shadowMap.needsUpdate = true;
  applySky();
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
  sun.shadow.normalBias = size === 80 ? 0.061 : size === 208 ? 0.13 : size === 570 ? 0.32 : 0.8;
  renderer.shadowMap.needsUpdate = true;
 }
 return {updateSun, updateShadowExtent};
}
