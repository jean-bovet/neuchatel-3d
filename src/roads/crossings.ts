import * as T from 'three';
import {zebras} from './crossingData';
import {centreLines} from './centreJunctions';

// One 64 KiB lookup shared by all the asphalt materials. The first 48
// rows index 100 m squares. The remaining texels hold local crossings.
// Include a margin so the bars and ramps continue through grid edges.
const cell = (x: number) => Math.floor((x + 3200) / 100);
const bins = Array.from({length: 64 * 48}, () => ({bars: [] as number[][], lines: [] as number[][]}));
function index(row: number[], style?: number[]) {
 const [x, z, u, v] = row;
 const r = style ? Math.max(Math.abs(u), Math.abs(v)) + 1 : 6;
 for (let j = cell(z - r); j <= cell(z + r); j++)
  for (let i = cell(x - r); i <= cell(x + r); i++) {
   if (i < 0 || i >= 64 || j < 0 || j >= 48) throw Error('Crossing outside street grid');
   const bin = bins[64 * j + i];
   if (style) bin.lines.push(row, style);
   else bin.bars.push(row);
  }
}

function lookup() {
 const data = new Float32Array(64 * 64 * 4);
 // Reuse the remaining texels. Store the centre and half-vector of
 // each painted line, then its style. Only touched tiles fetch these.
 for (const row of zebras) index(row);
 for (const [x, z, a, b, ...style] of centreLines) index([(x + a) / 2, (z + b) / 2, (a - x) / 2, (b - z) / 2], style);
 let next = bins.length;
 bins.forEach(({bars, lines}, i) => {
  data.set([next, next + bars.length, next + bars.length + lines.length], 4 * i);
  // Half-vectors are shorter than 6 m. Pack bar count and gap in
  // decimetres in the two components without changing the CPU ramp.
  // A measured depth rides above the count, in steps of 10 cm.
  for (const [x, z, u, v, count = 0, gap = 0, depth = 0] of bars)
   data.set([x, z, u + 16 * (count + 32 * Math.round(10 * depth)), v + 160 * gap], 4 * next++);
  for (const mark of lines) data.set(mark, 4 * next++);
 });
 const texture = new T.DataTexture(data, 64, 64, T.RGBAFormat, T.FloatType);
 texture.needsUpdate = true;
 return texture;
}
const crossingMap = lookup();
// Keep the original CPU ramp locations when paint is moved or omitted.
// The new Evole bars are on a sheet with its own paving.
for (const bin of bins) {
 if (bin.bars.length)
  bin.bars = bin.bars.filter(
   ([x, z]) => !(x === -886.38 && z === -133.57) && !(x === -599.49 && z === -86.32) && !(x === -507.6 && z === 56.66)
  );
}
index([-888.02, -132.96, -3.13, 1.16]);
index([-598.63, -84.98, 2.81, -1.8]);
// Charles-Knapp, OSM 369027174. No yellow bars visible on SWISSIMAGE.
index([-85.42, -765.75, 2.12, -1.26]);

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
   for(int k=span.x;k<span.z;k++){
    vec4 mark=texelFetch(crossingMap,ivec2(k%64,k/64),0);
    vec2 delta=roadXZ-mark.xy;
    bool line=k>=span.y;
    if(line)k++;
    if(dot(delta,delta)>42.+(line?dot(mark.zw,mark.zw):0.))continue;
    vec2 code=line?vec2(0.):round(mark.zw/16.);
    mark.zw-=16.*code;
    float deep=floor(code.x/32.);
    code.x-=32.*deep;
    float r=length(mark.zw);
    vec2 d=mark.zw/r;
    float u=dot(delta,d),v=dot(delta,vec2(-d.y,d.x));
    vec3 ink=vec3(.98,.67,.065);
    float rim;
    if(line){
     vec2 style=texelFetch(crossingMap,ivec2(k%64,k/64),0).xy;
     float edge=abs(v)-.5*abs(style.x);
     if(style.y>0.){
      float pitch=2.*r/style.y;
      edge=max(-v,abs(mod(u+r,pitch)-.5*pitch)+.5*(v-style.x));
     }
     if(style.x>0.)ink=vec3(.78,.75,.65);
     rim=max(abs(u)-r,edge);
    }else{
     v=abs(v);
     rim=max(abs(u)-(deep>0.?.05*deep:1.6),v-r);
     float bar=abs(mod(v+.4,.8)-.4)-.216;
     if(code.x>0.){
      // Keep the full rim so the road centreline stops at the refuge.
      float gap=.05*code.y;
      float pitch=2.*(r-gap)/code.x;
      bar=abs(mod(v+r,pitch)-.5*pitch)-.26*pitch;
      if(gap>0.)bar=max(bar,gap-v);
     }
     ink=mix(ink,vec3(.122,.13,.125),smoothstep(-aa,aa,bar));
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,ink,
      (1.-smoothstep(-aa,aa,rim))*(1.-smoothstep(line?.35:.55,line?.85:1.2,footprint)));
   }
  }
 }`;
