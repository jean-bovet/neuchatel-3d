import * as T from 'three';
import {lampsOn} from './hillLight';

// One metre per texel covers the station, centre and western approaches.
// Red is the land footprint, green the longer streak on the water.
// The ground archive registers lamps on the page. Geometry workers and
// the archive generator only need the lamp meshes, never a 16 MiB light map.
const w = 4096,
 h = 2048,
 bytes = new Uint8Array(typeof document === 'undefined' ? 0 : w * h * 2);
const field = new T.DataTexture(bytes, w, h, T.RGFormat);
const originX = 2304,
 originZ = 1408;
const uvScale = `vec2(${w}.,${h}.)`,
 offset = `vec2(${originX}.5,${originZ}.5)`;
field.minFilter = field.magFilter = T.LinearFilter;
field.needsUpdate = true;
export function registerLamp(x: number, z: number) {
 if (!bytes.length) return;
 const u = x + originX,
  v = z + originZ;
 for (let j = Math.max(0, Math.floor(v) - 32); j <= Math.min(h - 1, v + 32); j++) {
  for (let i = Math.max(0, Math.floor(u) - 13); i <= Math.min(w - 1, u + 13); i++) {
   const r = (j - v) ** 2 + (i - u) ** 2,
    n = (j * w + i) * 2;
   const falloff = Math.max(0, 1 - r / 147) ** 2 / (1 + r * 0.072);
   bytes[n] = Math.max(bytes[n], Math.round(255 * falloff));
   const streak = Math.exp(-((i - u) ** 2 / 6.25 + (j - v) ** 2 / 275));
   bytes[n + 1] = Math.max(bytes[n + 1], Math.round(streak * 255));
  }
 }
 field.needsUpdate = true;
}
export function litGround(material: T.MeshStandardMaterial) {
 const original = material.onBeforeCompile.bind(material);
 material.onBeforeCompile = (shader, renderer) => {
  original(shader, renderer);
  Object.assign(shader.uniforms, {streetField: {value: field}, streetNight: lampsOn});
  shader.vertexShader =
   'varying vec2 streetUV;\n' +
   shader.vertexShader.replace(
    '#include <begin_vertex>',
    `
    #include <begin_vertex>
    streetUV=(transformed.xz+${offset})/${uvScale};
  `
   );
  shader.fragmentShader =
   'varying vec2 streetUV;uniform sampler2D streetField;uniform float streetNight;\n' +
   shader.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    `
    #include <emissivemap_fragment>
    if(streetNight>0. && all(greaterThan(streetUV,vec2(0.))) && all(lessThan(streetUV,vec2(1.)))){
      float pool=texture2D(streetField,streetUV).r;
      vec3 lamp=mix(vec3(.94,.445,.146),vec3(1.,.724,.393),pool);
      totalEmissiveRadiance+=streetNight*pool*lamp*(.145+diffuseColor.rgb);
    }
  `
   );
 };
}
export function lightWater(m: T.ShaderMaterial) {
 Object.assign(m.uniforms, {streetField: {value: field}, streetNight: lampsOn});
 m.fragmentShader =
  'uniform sampler2D streetField;uniform float streetNight;\n' +
  m.fragmentShader.replace(
   'float haze=',
   `
  vec2 lightUV=(p+${offset}+slope*59.)/${uvScale};
  if(streetNight>0. && all(greaterThan(lightUV,vec2(0.))) && all(lessThan(lightUV,vec2(1.)))){
   float streak=texture2D(streetField,lightUV).g;
   float broken=mix(.28,1.28,smoothstep(.008,.062,abs(bend.x)));
   col+=vec3(1.,.557,.193)*streetNight*streak*broken*(.28+.72*fresnel);
  }
  float haze=`
  );
}
