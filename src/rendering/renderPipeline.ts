import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {SMAAPass} from 'three/addons/postprocessing/SMAAPass.js';

type Quality = 'low' | 'balanced' | 'high';
interface Options {
 excludeFromAO: () => THREE.Object3D[];
}

/** Keep expensive geometry AO below the presentation resolution. */
class CityAO extends GTAOPass {
 private readonly hidden: THREE.Object3D[] = [];
 private readonly customNormals = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
 private excluded?: THREE.Object3D[];
 private readonly facadeDetails: THREE.Mesh[] = [];
 invalidate() {
  this.excluded = undefined;
 }
 private collectExclusions() {
  this.customNormals.clear();
  this.facadeDetails.length = 0;
  const objects = this.exclusions();
  // Include currently hidden layers so changing visibility needs no rescan.
  this.scene.traverse(object => {
   if (!(object instanceof THREE.Mesh)) return;
   const material = object.material;
   if (object.userData.facadeDetail) this.facadeDetails.push(object);
   if (object.userData.contactNormals) this.customNormals.set(object, material);
   if (Array.isArray(material) ? material.some(m => m.transparent) : material.transparent) objects.push(object);
  });
  return objects;
 }
 resolutionScale = 0.5;
 constructor(
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  private exclusions: () => THREE.Object3D[]
 ) {
  super(scene, camera, 1, 1);
  this.output = GTAOPass.OUTPUT.Default;
  // Concentrate the same samples near wheel, bench and wall contacts.
  // A shorter depth cutoff keeps foreground objects off distant façades.
  this.blendIntensity = 0.79;
  this.updateGtaoMaterial({
   radius: 1.35,
   thickness: 0.59,
   distanceExponent: 2,
   distanceFallOff: 1,
   scale: 1,
   samples: 12,
   screenSpaceRadius: false
  });
  this.updatePdMaterial({radius: 3, rings: 2, samples: 8});
 }
 override setSize(width: number, height: number) {
  super.setSize(
   Math.max(1, Math.round(width * (this.resolutionScale ?? 0.5))),
   Math.max(1, Math.round(height * (this.resolutionScale ?? 0.5)))
  );
 }
 override render(
  renderer: THREE.WebGLRenderer,
  write: THREE.WebGLRenderTarget,
  read: THREE.WebGLRenderTarget,
  delta: number,
  mask: boolean
 ) {
  const hidden = this.hidden;
  for (const object of (this.excluded ??= this.collectExclusions())) {
   if (object.visible) {
    hidden.push(object);
    object.visible = false;
   }
  }
  // The half-resolution normal pass still sees the measured building shells.
  // Skip distant fittings only here, keeping colour and reflections intact.
  if (this.resolutionScale === 0.5 && renderer.domElement.height <= 1440) {
   const reach = (250 * 0.445) / Math.tan(((this.camera as THREE.PerspectiveCamera).fov * Math.PI) / 360);
   for (const mesh of this.facadeDetails) {
    if (!mesh.visible) continue;
    const geometry = mesh.geometry;
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    if (geometry.boundingSphere!.distanceToPoint(this.camera.position) > reach) {
     hidden.push(mesh);
     mesh.visible = false;
    }
   }
  }
  // A Reflector must not run onBeforeRender while MeshNormalMaterial overrides
  // the scene: its recursive render would replace the lake's colour reflection.
  // The default normal override only sees the undeformed profile.
  for (const mesh of this.customNormals.keys()) mesh.material = mesh.userData.contactNormals;
  try {
   super.render(renderer, write, read, delta, mask);
  } finally {
   for (const [mesh, material] of this.customNormals) mesh.material = material;
   for (const object of hidden) object.visible = true;
   hidden.length = 0;
  }
 }
}

/** Linear HDR scene -> local occlusion -> restrained bloom -> ACES/sRGB once. */
export function createRenderPipeline(
 renderer: THREE.WebGLRenderer,
 scene: THREE.Scene,
 camera: THREE.PerspectiveCamera,
 options: Options
) {
 renderer.info.autoReset = false;
 const composer = new EffectComposer(renderer);
 const renderPass = new RenderPass(scene, camera),
  ao = new CityAO(scene, camera, options.excludeFromAO);
 const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.08, 0.3, 2.5),
  antialias = new SMAAPass(),
  output = new OutputPass();
 // Grade scene radiance in the existing output pass, before ACES.
 output.material.fragmentShader = output.material.fragmentShader.replace(
  'gl_FragColor = texture2D( tDiffuse, vUv );',
  `$&
 vec3 c=gl_FragColor.rgb;
 float y=dot(c,vec3(.2126,.7152,.0722));
 gl_FragColor.rgb=max(vec3(0.),mix(vec3(y),c,1.016)*mix(vec3(.953,.995,1.038),vec3(1.022,1.01,.982),smoothstep(.04,.82,y)));`
 );
 composer.addPass(renderPass);
 composer.addPass(ao);
 composer.addPass(bloom);
 composer.addPass(antialias);
 composer.addPass(output);
 let quality: Quality = 'balanced',
  occlusionEnabled = true,
  bloomEnabled = true;
 let width = renderer.getSize(new THREE.Vector2()).x,
  height = renderer.getSize(new THREE.Vector2()).y,
  pixelRatio = renderer.getPixelRatio();
 let renderScale = 1,
  budget = 2400000,
  next = budget,
  calm = 20,
  pace = Infinity,
  strained = false,
  lastMove = 0,
  sampleStart = 0,
  samples = 0,
  late = 0;
 // Keep the canvas at its presentation size. Only the intermediate scene
 // buffers change resolution, and only after sustained differences in pace.
 // `now` is the display's frame time. The time a frame starts to draw varies
 // too much to tell whether it missed a refresh.
 function navigationScale(moving: boolean, now: number) {
  if (!moving || quality === 'high') {
   lastMove = 0;
   return 1;
  }
  // Resizing the buffers costs a late frame. A larger budget waits for the
  // next gesture, whose first frame resizes anyway. A smaller one is relief
  // and applies at once.
  if (!lastMove) budget = next;
  if (!lastMove || now - lastMove > 500) {
   sampleStart = now;
   samples = late = 0;
  } else {
   // A frame that misses a refresh arrives a whole refresh later. The
   // shortest interval seen is the pace to hold: a browser may cap frames
   // at 30 Hz, and low quality draws every other refresh on purpose.
   const gap = now - lastMove;
   pace = Math.min(pace, gap);
   if (gap > Math.max(quality === 'low' ? 42 : 25, pace * 1.4)) late++;
   if (++samples >= 8 && now - sampleStart >= 450) {
    const ms = (now - sampleStart) / samples;
    // Several late frames in half a second: fewer pixels at once. A larger
    // budget is tried again only after some ten seconds of smooth movement,
    // so a passing overload is not kept for the whole visit.
    if (late >= samples * 0.15) {
     budget = next = Math.max(950000, budget * 0.72);
     calm = 0;
     strained = true;
    } else if (ms < 20 && ++calm > 20) next = Math.min(quality === 'low' ? 1300000 : 3600000, budget * 1.2);
    samples = late = 0;
    sampleStart = now;
   }
  }
  lastMove = now;
  const pixels = width * height * pixelRatio * pixelRatio;
  return Math.min(1, Math.max(0.45, Math.sqrt(budget / pixels)));
 }
 function resize(w: number, h: number, ratio = renderer.getPixelRatio()) {
  width = w;
  height = h;
  pixelRatio = ratio;
  lastMove = 0;
  renderScale = 1;
  budget = next = quality === 'low' ? 1300000 : 2400000;
  calm = 20;
  pace = Infinity;
  strained = false;
  // Avoid multiplying export dimensions by the display ratio during restore.
  if (ratio > 1) {
   composer.setSize(w, h);
   composer.setPixelRatio(ratio);
  } else {
   composer.setPixelRatio(ratio);
   composer.setSize(w, h);
  }
 }
 function setQuality(value: Quality) {
  quality = value;
  ao.enabled = occlusionEnabled && value !== 'low';
  bloom.enabled = bloomEnabled && value !== 'low';
  antialias.enabled = value !== 'low';
  ao.resolutionScale = value === 'high' ? 0.75 : 0.5;
  resize(width, height, pixelRatio);
 }
 function setEffects(effects: {occlusion: boolean; bloom: boolean}) {
  occlusionEnabled = effects.occlusion;
  bloomEnabled = effects.bloom;
  ao.enabled = occlusionEnabled && quality !== 'low';
  bloom.enabled = bloomEnabled && quality !== 'low';
 }
 function setNight(value: number) {
  const n = THREE.MathUtils.clamp(value, 0, 1);
  bloom.strength = THREE.MathUtils.lerp(0.086, 0.235, n);
  bloom.threshold = THREE.MathUtils.lerp(2.05, 0.96, n);
 }
 resize(width, height, pixelRatio);
 function render(moving = false, now = performance.now()) {
  const scale = navigationScale(moving, now);
  if (scale !== renderScale) {
   renderScale = scale;
   composer.setPixelRatio(pixelRatio * scale);
  }
  renderer.info.reset();
  const detailed = ao.enabled,
   glow = bloom.enabled;
  if (moving && quality === 'balanced') {
   ao.enabled = false;
   // Retain the glow of illuminated windows at dusk and at night.
   if (bloom.strength <= 0.09) bloom.enabled = false;
  }
  try {
   composer.render();
  } finally {
   ao.enabled = detailed;
   bloom.enabled = glow;
  }
 }
 return {
  render,
  resize,
  setQuality,
  setNight,
  setEffects,
  sceneChanged: () => ao.invalidate(),
  // A frame left undrawn during a gesture must not count as a slow one.
  pause(now: number) {
   sampleStart = now;
   samples = late = 0;
   if (lastMove) lastMove = now;
  },
  // Request programs before the first lake reflection needs their uniforms.
  // Compile for the linear scene pass, leaving the active target unchanged.
  prewarm(layers: THREE.Object3D[]) {
   const target = renderer.getRenderTarget();
   try {
    renderer.setRenderTarget(composer.readBuffer);
    for (const layer of layers) renderer.compile(layer, camera, scene);
   } finally {
    renderer.setRenderTarget(target);
   }
  },
  get renderScale() {
   return renderScale;
  },
  // Frames have arrived late on this display since its last resize.
  get strained() {
   return strained;
  },
  get quality() {
   return quality;
  },
  dispose() {
   renderPass.dispose();
   ao.dispose();
   bloom.dispose();
   antialias.dispose();
   output.dispose();
   composer.dispose();
  }
 };
}
