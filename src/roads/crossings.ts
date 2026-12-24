import * as T from 'three';
import {zebras} from './crossingData';

// One 64 KiB lookup shared by all the asphalt materials. The first 48
// rows index 100 m squares. The remaining texels hold local crossings.
// Include a margin so the bars and ramps continue through grid edges.
const cell = (x: number) => Math.floor((x + 3200) / 100);
const bins = Array.from({length: 64 * 48}, () => [] as number[][]);
for (const row of zebras) {
 const [x, z] = row;
 for (let j = cell(z - 6); j <= cell(z + 6); j++)
  for (let i = cell(x - 6); i <= cell(x + 6); i++) {
   if (i < 0 || i >= 64 || j < 0 || j >= 48) throw Error('Crossing outside street grid');
   bins[64 * j + i].push(row);
  }
}

function lookup() {
 const data = new Float32Array(64 * 64 * 4);
 let next = bins.length;
 bins.forEach((group, i) => {
  data[4 * i] = next;
  data[4 * i + 1] = group.length;
  for (const row of group) data.set(row, 4 * next++);
 });
 const texture = new T.DataTexture(data, 64, 64, T.RGBAFormat, T.FloatType);
 texture.needsUpdate = true;
 return texture;
}
const crossingMap = lookup();

export function crossingRamp(x: number, z: number) {
 const i = cell(x),
  j = cell(z);
 if (i < 0 || i >= 64 || j < 0 || j >= 48) return 1;
 let ramp = 1;
 for (const [cx, cz, u, v] of bins[64 * j + i]) {
  const a = x - cx,
   b = z - cz;
  if (a * a + b * b > 25) continue;
  const along = Math.abs(a * u + b * v) / Math.hypot(u, v);
  ramp = Math.min(ramp, Math.max(0, along - 1.55));
 }
 return ramp;
}

export function crossingUniform(mat: T.MeshStandardMaterial) {
 Object.assign(mat, {crossingMap});
 const compile = mat.onBeforeCompile.bind(mat);
 mat.onBeforeCompile = (s, r) => {
  compile(s, r);
  s.uniforms.crossingMap = {value: crossingMap};
  s.fragmentShader = 'uniform highp sampler2D crossingMap;\n' + s.fragmentShader;
 };
}

// Evaluate in world metres directly on the road. No floating decals or
// extra geometry. Clear white lane dashes between the yellow bars.
export const crossingPaint = `
 if(footprint<1.2){
  ivec2 tile=ivec2(floor((roadXZ+3200.)*.01));
  if(all(greaterThanEqual(tile,ivec2(0)))&&all(lessThan(tile,ivec2(64,48)))){
   ivec2 span=ivec2(texelFetch(crossingMap,tile,0).xy);
   for(int j=0;j<span.y;j++){
    int k=span.x+j;
    vec4 mark=texelFetch(crossingMap,ivec2(k%64,k/64),0);
    vec2 delta=roadXZ-mark.xy;
    if(dot(delta,delta)>36.)continue;
    float radius=length(mark.zw);
    vec2 d=mark.zw/radius;
    float u=abs(dot(delta,d)),v=abs(dot(delta,vec2(-d.y,d.x)));
    float aa=clamp(.42*footprint,.012,.46);
    float rim=max(u-1.6,v-radius);
    float bar=abs(mod(v+.4,.8)-.4)-.216;
    float coverage=1.-smoothstep(-aa,aa,bar);
    vec3 stripe=mix(vec3(.122,.13,.125),vec3(.98,.67,.065),coverage);
    diffuseColor.rgb=mix(diffuseColor.rgb,stripe,
      (1.-smoothstep(-aa,aa,rim))*(1.-smoothstep(.55,1.2,footprint)));
   }
  }
 }`;
