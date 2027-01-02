import * as THREE from 'three';
import type {District} from '../ground/district';
import type {TerrainGrid} from '../data/geography';

// Inferred positions beside the paths and entrances. The red channel stores
// their falloff, green stores canopy occlusion and blue stores ground cover.
export const lanterns = [
 [-222, -166],
 [-218, -144],
 [-198, -143],
 [-198, -165],
 [-177, -150],
 [-153, -165],
 [-139.5, -169.75],
 [-158, -138],
 [-180.5, -126.5],
 [-125.32, -158.88],
 [-123, -196],
 [-134, -209],
 [-140, -145],
 [-186.5, -119.25],
 [-208, -150]
];
export const lampsOn = {value: 0},
 treesOn = {value: 1};
export function groundLight(g: TerrainGrid, data: District, hanging: THREE.Vector3[] = []) {
 const w = g.width * 4,
  h = g.depth * 4,
  bytes = new Uint8Array(w * h * 4);
 function spot(x: number, z: number, r: number, channel: number, intensity: number) {
  const cx = (x - g.minX) * 4,
   cy = (g.minZ + g.depth - z) * 4,
   span = r * 4;
  for (let j = Math.max(0, Math.floor(cy - span)); j < Math.min(h, cy + span); j++) {
   for (let i = Math.max(0, Math.floor(cx - span)); i < Math.min(w, cx + span); i++) {
    const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cy) / span;
    if (d >= 1) continue;
    const idx = 4 * (j * w + i) + channel;
    const falloff = channel === 0 ? (1 - d * d) ** 2 / (1 + 6 * d * d) : 1 - THREE.MathUtils.smoothstep(d, 0.12, 1);
    bytes[idx] = Math.max(bytes[idx], Math.round(255 * intensity * falloff));
   }
  }
 }
 for (const [x, z] of lanterns) spot(x, z, 9, 0, 1);
 for (const {x, z} of hanging) spot(x, z, 5, 0, 0.89);
 for (const [x, z, r] of data.trees) {
  spot(x, z, r * 1.28, 1, 0.53);
  spot(x, z, 1.15, 1, 0.9);
  spot(x, z, r * 1.85, 2, 1);
 }
 for (const [x, z] of data.shrubs) {
  spot(x, z, 0.95, 1, 0.74);
  spot(x, z, 0.81, 3, 1);
 }
 const texture = new THREE.DataTexture(bytes, w, h);
 texture.minFilter = texture.magFilter = THREE.LinearFilter;
 texture.needsUpdate = true;
 return texture;
}

export function shadeGround(shader: THREE.WebGLProgramParametersWithUniforms, texture: THREE.Texture) {
 shader.uniforms.uHillLight = {value: texture};
 shader.uniforms.uLamps = lampsOn;
 shader.uniforms.uTrees = treesOn;
 shader.vertexShader = shader.vertexShader
  .replace('#include <common>', '#include <common>\nvarying vec2 vHillUV;')
  .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHillUV=uv;');
 shader.fragmentShader = shader.fragmentShader
  .replace(
   '#include <common>',
   `#include <common>
 varying vec2 vHillUV;
 uniform sampler2D uHillLight;
 uniform float uLamps,uTrees;`
  )
  .replace(
   '#include <roughnessmap_fragment>',
   `
    vec4 field=texture2D(uHillLight,vHillUV);
    if(pavement&&id<24.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.083,.041)*(.74+.52*grain),field.a*uTrees);
    if(!pavement)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.087,.139,.041)*(.65+.7*grain),field.b*uTrees*.94);
    diffuseColor.rgb*=1.-field.g*uTrees*.79;
    #include <roughnessmap_fragment>`
  )
  .replace(
   '#include <emissivemap_fragment>',
   `#include <emissivemap_fragment>
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.55,.208)*uLamps*field.r*1.6;`
  );
}
