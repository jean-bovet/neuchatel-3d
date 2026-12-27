import * as T from 'three';
import {zebras} from './crossingData';
import {centreLines} from './centreJunctions';

// One 64 KiB lookup shared by all the asphalt materials. The first 48
// rows index 100 m squares. The remaining texels hold local crossings.
// Include a margin so the bars and ramps continue through grid edges.
const cell = (x: number) => Math.floor((x + 3200) / 100);
const bins = Array.from({length: 64 * 48}, () => ({bars: [] as number[][], lines: [] as number[][]}));
for (const row of zebras) {
 const [x, z] = row;
 for (let j = cell(z - 6); j <= cell(z + 6); j++)
  for (let i = cell(x - 6); i <= cell(x + 6); i++) {
   if (i < 0 || i >= 64 || j < 0 || j >= 48) throw Error('Crossing outside street grid');
   bins[64 * j + i].bars.push(row);
  }
}

function lookup() {
 const data = new Float32Array(64 * 64 * 4);
 // Reuse the remaining texels. Store the centre and half-vector of
 // each painted line, then its style. Only touched tiles fetch these.
 for (const [x, z, a, b, width, teeth = 0] of centreLines) {
  for (let j = cell(Math.min(z, b) - 1); j <= cell(Math.max(z, b) + 1); j++)
   for (let i = cell(Math.min(x, a) - 1); i <= cell(Math.max(x, a) + 1); i++) {
    const tile = 64 * j + i;
    bins[tile].lines.push([(x + a) / 2, (z + b) / 2, (a - x) / 2, (b - z) / 2], [width, teeth]);
   }
 }
 let next = bins.length;
 bins.forEach(({bars, lines}, i) => {
  data.set([next, next + bars.length, next + bars.length + lines.length], 4 * i);
  // Half-vectors are shorter than 6 m, so a 16 m offset per bar
  // preserves the signed component to better than a millimetre.
  for (const [x, z, u, v, count = 0] of bars) data.set([x, z, u + 16 * count, v], 4 * next++);
  for (const mark of lines) data.set(mark, 4 * next++);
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
 for (const [cx, cz, u, v, count] of bins[64 * j + i].bars) {
  const a = x - cx,
   b = z - cz;
  // Reach both ends of the longer Halles and Place-d'Armes crossings.
  if (a * a + b * b > 25 && (!count || a * a + b * b > u * u + v * v + 4)) continue;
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
   ivec4 span=ivec4(texelFetch(crossingMap,tile,0));
   float aa=clamp(.42*footprint,.012,.46);
   for(int k=span.x;k<span.y;k++){
    vec4 mark=texelFetch(crossingMap,ivec2(k%64,k/64),0);
    vec2 delta=roadXZ-mark.xy;
    if(dot(delta,delta)>42.)continue;
    float count=round(mark.z/16.);
    mark.z-=16.*count;
    float radius=length(mark.zw);
    vec2 d=mark.zw/radius;
    float u=abs(dot(delta,d)),v=abs(dot(delta,vec2(-d.y,d.x)));
    float rim=max(u-1.6,v-radius);
    float bar=abs(mod(v+.4,.8)-.4)-.216;
    if(count>0.){
     float pitch=2.*radius/count;
     bar=abs(mod(v+radius,pitch)-.5*pitch)-.26*pitch;
    }
    float coverage=1.-smoothstep(-aa,aa,bar);
    vec3 stripe=mix(vec3(.122,.13,.125),vec3(.98,.67,.065),coverage);
    diffuseColor.rgb=mix(diffuseColor.rgb,stripe,
      (1.-smoothstep(-aa,aa,rim))*(1.-smoothstep(.55,1.2,footprint)));
   }
   for(int k=span.y;k<span.z;k+=2){
    vec4 line=texelFetch(crossingMap,ivec2(k%64,k/64),0);
    vec2 delta=roadXZ-line.xy;
    if(any(greaterThan(abs(delta),abs(line.zw)+1.)))continue;
    vec2 style=texelFetch(crossingMap,ivec2((k+1)%64,(k+1)/64),0).xy;
    float r=length(line.zw);
    vec2 d=line.zw/r;
    float u=dot(delta,d),v=dot(delta,vec2(-d.y,d.x));
    float edge=max(abs(u)-r,abs(v)-.5*abs(style.x));
    if(style.y>0.){
     float pitch=2.*r/style.y;
     float tooth=abs(mod(u+r,pitch)-.5*pitch);
     edge=max(abs(u)-r,max(-v,tooth+.5*v-.5*style.x));
    }
    vec3 ink=style.x<0.?vec3(.98,.67,.065):vec3(.78,.75,.65);
    diffuseColor.rgb=mix(diffuseColor.rgb,ink,(1.-smoothstep(-aa,aa,edge))*(1.-smoothstep(.35,.85,footprint)));
   }
  }
 }`;
