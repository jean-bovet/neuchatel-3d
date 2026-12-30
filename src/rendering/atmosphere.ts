import * as THREE from 'three';
import {SkyLoader} from './skyPixels';
import {phone} from '../app/phone';
import {releaseImageAfterUpload} from './releaseCopies';

const compactSkies = import.meta.env.PROD && import.meta.env.VITE_PHONE_SKIES === '1' && phone;

// Undo pack-data's logarithmic encoding before filtering or blending.
// Match SkyLoader's linear half-float texture, including its orientation.
async function phoneSky(name: string) {
 const image = await new THREE.ImageLoader().loadAsync('/phone/assets/' + name + '.webp');
 const {naturalWidth: width, naturalHeight: height} = image;
 if (width !== 2048 || height !== 1024) throw Error('Invalid sky size');
 const canvas = document.createElement('canvas');
 canvas.width = width;
 canvas.height = height;
 const context = canvas.getContext('2d');
 if (!context) throw Error('Sky decode failed');
 context.drawImage(image, 0, 0);
 const pixels = context.getImageData(0, 0, width, height).data;
 canvas.width = 0;
 const linear = Uint16Array.from({length: 256}, (_, i) => THREE.DataUtils.toHalfFloat((2 ** ((i * 12) / 255) - 1) / 8));
 const data = new Uint16Array(pixels.length),
  opaque = THREE.DataUtils.toHalfFloat(1);
 for (let i = 0; i < data.length; i += 4) {
  data[i] = linear[pixels[i]];
  data[i + 1] = linear[pixels[i + 1]];
  data[i + 2] = linear[pixels[i + 2]];
  data[i + 3] = opaque;
 }
 const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.HalfFloatType);
 texture.colorSpace = THREE.LinearSRGBColorSpace;
 texture.minFilter = texture.magFilter = THREE.LinearFilter;
 texture.flipY = true;
 texture.needsUpdate = true;
 return texture;
}

/** Photographic sky blending, with the panorama's bright sun aligned in azimuth. */
export function photographicSky(scene: THREE.Scene, fallback: THREE.Object3D, renderer: THREE.WebGLRenderer) {
 const uniforms = {
  a: {value: null as THREE.DataTexture | null},
  b: {value: null as THREE.DataTexture | null},
  blend: {value: 0},
  offsetA: {value: 0},
  offsetB: {value: 0},
  cloud: {value: 0},
  intensity: {value: 0.8}
 };
 const nightB = {value: false},
  dusk = {value: 0},
  sunward = {value: new THREE.Vector3()};
 const veil = {value: new THREE.Color()},
  mist = {value: 0};
 const material = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {...uniforms, nightB, dusk, sunward, veil, mist},
  vertexShader:
   'varying vec3 direction;void main(){vec4 world=modelMatrix*vec4(position,1.);direction=world.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*world;}',
  fragmentShader: `uniform sampler2D a;uniform sampler2D b;uniform float blend;uniform float offsetA;uniform float offsetB;uniform float intensity;varying vec3 direction;
 uniform bool nightB;
 uniform float dusk;
 uniform vec3 sunward;
 uniform vec3 veil;
 uniform float mist,cloud;
 void main(){vec3 d=normalize(direction);vec2 uv=vec2(atan(d.z,d.x)/6.28318530718+.5,asin(clamp(d.y,-1.,1.))/3.14159265359+.5);vec3 ca=texture2D(a,vec2(fract(uv.x+offsetA),uv.y)).rgb;vec3 cb=texture2D(b,vec2(fract(uv.x+offsetB),uv.y)).rgb;
 // Roll off extreme HDR values before bloom. The sun already lights the scene.
 ca/=max(1.,max(ca.r,max(ca.g,ca.b))/18.);
 cb/=max(1.,max(cb.r,max(cb.g,cb.b))/18.);
 // Keep the night panorama's horizon glow below the bloom threshold.
 if(nightB){
   float peakB=max(cb.r,max(cb.g,cb.b));
   cb=cb*vec3(.16,.31,.58)/(1.+peakB*1.9);
 }
 vec3 radiance=mix(ca,cb,blend)*intensity;
 float grey=dot(radiance,vec3(.213,.715,.072));
 radiance=mix(radiance,vec3(.89,.94,1.)*grey/(.75+.36*grey),cloud);
 float band=exp(-3.35*abs(d.y));
 float forwardGlow=pow(max(0.,dot(d,sunward)),6.)*(1.-cloud);
 vec3 horizon=mix(vec3(.75,.57,.62),vec3(1.38,.58,.21),forwardGlow);
 radiance*=mix(vec3(1.),mix(vec3(.41,.52,.89),horizon,band),dusk);
 radiance+=vec3(.37,.105,.035)*forwardGlow*band*dusk;
 float lowSun=exp(-7.*abs(d.y))*dusk;
 radiance=mix(radiance,radiance*vec3(1.12,.715,.448),lowSun);
 radiance+=vec3(.43,.112,.028)*lowSun*forwardGlow;
 // Blend the low sky into the same air colour used for the Jura. Keep
 // the brightest part of the sunset local to the solar azimuth.
 float air=band*band*mist;
 vec3 scatter=mix(vec3(.062,.115,.21),vec3(.78,.28,.084),dusk);
 radiance+=scatter*band*pow(max(0.,dot(d,sunward)),18.)*mist*(1.-cloud);
 radiance=mix(radiance,veil,air*(1.-.6*forwardGlow));
 radiance*=mix(vec3(1.),vec3(.78,.92,1.12),(1.-band)*(1.-forwardGlow)*dusk);
 float peak=max(radiance.r,max(radiance.g,radiance.b));
 gl_FragColor=vec4(radiance/(1.+max(0.,peak-1.5)/5.),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`
 });
 const mesh = new THREE.Mesh(new THREE.SphereGeometry(80000, 32, 16), material);
 mesh.renderOrder = -1000;
 mesh.frustumCulled = false;
 mesh.visible = false;
 scene.add(mesh);
 const lightingScene = new THREE.Scene();
 lightingScene.add(new THREE.Mesh(mesh.geometry, material));
 const pmrem = new THREE.PMREMGenerator(renderer);
 let environmentTarget: THREE.WebGLRenderTarget | undefined;
 const names = ['kloppenheim_06_puresky_2k', 'belfast_sunset_puresky_2k', 'qwantani_night_puresky_2k'];
 const maps: THREE.DataTexture[] = [],
  sunAngles: number[] = [];
 const loading = new Map<number, Promise<void>>();
 let revision = 0;
 function load(index: number) {
  const pending = loading.get(index);
  if (pending) return pending;
  const original = () => new SkyLoader().loadAsync(`/assets/${names[index]}.hdr`);
  const source = compactSkies ? phoneSky(names[index]).catch(original) : original();
  const request = source
   .then(texture => {
    texture.mapping = THREE.EquirectangularReflectionMapping;
    const {data, width} = texture.image as {data: Uint16Array; width: number};
    let peak = -Infinity,
     brightest = 0;
    for (let i = 0; i < data.length; i += 4) {
     // Nonnegative HDR radiance has the same ordering in half-float bits.
     const value = data[i];
     if (value > peak) {
      peak = value;
      brightest = i / 4;
     }
    }
    sunAngles[index] = ((brightest % width) / width - 0.5) * Math.PI * 2;
    // Later sky blends sample the uploaded panorama. Only the peak scan
    // above needs the decoded pixels on the CPU.
    maps[index] = releaseImageAfterUpload(texture);
   })
   .finally(() => loading.delete(index));
  loading.set(index, request);
  return request;
 }
 let lastDirection = new THREE.Vector3(0, 1, 0),
  lastOvercast = -1,
  lastMist = -1;
 // `overcast` runs from 0, clear, to 1.
 function update(direction: THREE.Vector3, overcast: number) {
  if (renderer.getContext().isContextLost()) return;
  if (environmentTarget && lastMist === mist.value && lastOvercast === overcast && lastDirection.equals(direction))
   return;
  lastMist = mist.value;
  lastDirection = direction.clone();
  lastOvercast = overcast;
  const current = ++revision;
  const nightMix = 1 - THREE.MathUtils.smoothstep(direction.y, -0.085, 0.012);
  const sunsetMix = 1 - THREE.MathUtils.smoothstep(direction.y, 0.04, 0.35);
  const mix = nightMix > 0 ? nightMix : sunsetMix;
  const first = nightMix > 0 ? 1 : 0;
  const from = mix === 1 ? first + 1 : first,
   to = mix === 0 ? first : first + 1;
  if (!maps[from] || !maps[to]) {
   // Share in-flight requests during slider changes. Only the latest
   // selection may replace the sky and regenerate its environment map.
   const missing = [...new Set([from, to])].filter(i => !maps[i]);
   Promise.all(missing.map(load))
    .then(() => {
     if (current !== revision) return;
     lastMist = -1;
     update(direction, overcast);
    })
    .catch(() => {
     if (current !== revision) return;
     lastMist = -1;
     mesh.visible = false;
     fallback.visible = true;
     if (compactSkies) {
      scene.environment = null;
      environmentTarget?.dispose();
      environmentTarget = undefined;
     }
     console.warn('Photographic sky unavailable. Using the procedural sky.');
    });
   return;
  }
  scene.background = null;
  fallback.visible = false;
  mesh.visible = true;
  uniforms.cloud.value = overcast;
  nightB.value = to === 2;
  sunward.value.copy(direction).normalize();
  dusk.value = sunsetMix * (1 - nightMix) * (1 - 0.78 * overcast);
  uniforms.a.value = maps[from];
  uniforms.b.value = maps[to];
  uniforms.blend.value = mix;
  const azimuth = Math.atan2(direction.z, direction.x);
  uniforms.offsetA.value = (sunAngles[from] - azimuth) / (Math.PI * 2);
  uniforms.offsetB.value = (sunAngles[to] - azimuth) / (Math.PI * 2);
  uniforms.intensity.value =
   THREE.MathUtils.lerp(0.8 - 0.32 * overcast, 0.25, nightMix) * (1 - 0.49 * sunsetMix * (1 - nightMix));
  const previous = environmentTarget;
  environmentTarget = pmrem.fromScene(lightingScene, 0, 1, 100000, {size: 128});
  scene.environment = environmentTarget.texture;
  scene.environmentRotation.set(0, 0, 0);
  scene.environmentIntensity = THREE.MathUtils.lerp(0.41 + 0.11 * overcast, 0.16, nightMix);
  previous?.dispose();
 }
 return {update, mesh, veil, mist};
}
