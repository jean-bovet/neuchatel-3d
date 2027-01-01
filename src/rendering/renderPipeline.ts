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
  // Beyond 3 km the 2.1 m radius is far below a pixel and below what the
  // depth buffer resolves: only noise is left, and it drew the outline of
  // the city's lake bed on the water. Fade the shading out before that.
  // The build removes the spaces from three.js's shader text.
  this.gtaoMaterial.fragmentShader = this.gtaoMaterial.fragmentShader.replace(
   /ao\s*=\s*pow\(\s*ao\s*,\s*scale\s*\);/,
   shaded => shaded + '\nao = mix(ao, 1., smoothstep(1500., 3000., -viewPos.z));'
  );
  this.gtaoMaterial.needsUpdate = true;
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
    if (mesh.userData.inReach) {
     mesh.userData.reach = reach;
     if (mesh.userData.inReach(this.camera, reach)) continue;
    } else {
     const geometry = mesh.geometry;
     if (!geometry.boundingSphere) geometry.computeBoundingSphere();
     if (geometry.boundingSphere!.distanceToPoint(this.camera.position) <= reach) continue;
    }
    hidden.push(mesh);
    mesh.visible = false;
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
   for (const mesh of this.facadeDetails) if (mesh.userData.fronts) mesh.userData.reach = Infinity;
   hidden.length = 0;
  }
 }
}

// Strength of the colour grade, 0 (none) to 1.
const GRADE = 1;
const gradeShader = /* glsl */ `
uniform float uGrade;
uniform float uGradeDay;
vec3 gradeColour( vec3 c ) {
	const vec3 W = vec3( 0.2126, 0.7152, 0.0722 );
	c = clamp( c, 0.0, 1.0 );
	float l = dot( c, W );
	// Contrast about mid grey, worked on the square root so that the bend
	// sits where the eye puts the middle, not in the highlights.
	vec3 p = sqrt( c );
	p = mix( p, p * p * ( 3.0 - 2.0 * p ), 0.30 * ( 0.55 + 0.45 * uGradeDay ) );
	vec3 g = p * p;
	// Shadows lifted towards blue, highlights warmed.
	float shade = ( 1.0 - sqrt( l ) );
	g += vec3( -0.004, 0.004, 0.016 ) * shade * shade * uGradeDay;
	g *= mix( vec3( 1.0 ), vec3( 1.045, 1.008, 0.94 ), smoothstep( 0.30, 0.95, l ) * ( 0.4 + 0.6 * uGradeDay ) );
	// Where green leads, deepen it and pull it from blue towards olive.
	float lead = clamp( ( c.g - max( c.r, c.b ) ) / max( l, 0.04 ) * 4.0, 0.0, 1.0 );
	g = mix( g, g * vec3( 1.02, 1.07, 0.84 ), lead * uGradeDay );
	// A little more colour overall.
	g = mix( vec3( dot( g, W ) ), g, 1.10 );
	return mix( c, clamp( g, 0.0, 1.0 ), uGrade );
}
`;

/** Linear HDR scene -> local occlusion -> restrained bloom -> ACES, grade, sRGB once. */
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
 // A surface seen exactly edge-on can give one pixel that is not a number. The
 // glow would blur it into a coloured rectangle over most of the picture for one
 // frame, so leave such pixels out of it. The test reads the bits (an exponent
 // of all ones): graphics compilers may drop isnan() and comparisons.
 const highPass = bloom.materialHighPassFilter;
 highPass.fragmentShader = highPass.fragmentShader.replace(
  /float v ?= ?luminance/, // the build strips the spaces from shaders
  `if ( any( equal( floatBitsToUint( texel.rgb ) & 0x7f800000u, uvec3( 0x7f800000u ) ) ) ) texel = vec4( 0.0 );
   $&`
 );
 // Grade the picture after the film curve, in the same pass: no extra draw.
 // uGrade is the strength; uGradeDay fades the shadow lift out at night so
 // dark stays dark. Every amount is chosen for appearance, not measured.
 const grade = {value: GRADE},
  gradeDay = {value: 1};
 Object.assign(output.uniforms, {uGrade: grade, uGradeDay: gradeDay});
 output.material.fragmentShader = output.material.fragmentShader
  .replace('uniform sampler2D tDiffuse;', 'uniform sampler2D tDiffuse;' + gradeShader)
  .replace('#ifdef SRGB_TRANSFER', 'gl_FragColor.rgb = gradeColour( gl_FragColor.rgb );\n#ifdef SRGB_TRANSFER');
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
  bloom.strength = THREE.MathUtils.lerp(0.08, 0.23, n);
  bloom.threshold = THREE.MathUtils.lerp(2.5, 0.9, n);
  gradeDay.value = 1 - n;
 }
 function setGrade(value: number) {
  grade.value = THREE.MathUtils.clamp(value, 0, 1);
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
  setGrade,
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
