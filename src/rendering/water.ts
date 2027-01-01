import {cityData} from '../data/cityData';
import * as THREE from 'three';
import {regionalAir} from '../ground/distantTerrain';
import {lightWater} from './cityLight';
import {roulantOpening} from '../roads/portRoulant';
import {ouestOpening} from '../roads/tunnelOuest';
import {nidWater} from '../roads/nidRamp';
import {Reflector} from 'three/addons/objects/Reflector.js';
export function createWater(onReady: () => void) {
 // Ripple distortion already filters the reflected view. Keep its full
 // resolution without a separate multisampled colour and depth buffer.
 const water = new Reflector(new THREE.PlaneGeometry(90000, 90000), {
  textureWidth: 1024,
  textureHeight: 1024,
  clipBias: 0.004,
  multisample: 0
 });
 water.rotation.x = -Math.PI / 2;
 water.position.y = 0.05;
 const material = water.material as THREE.ShaderMaterial;
 material.fog = true;
 Object.assign(material.uniforms, THREE.UniformsUtils.clone(THREE.UniformsLib.fog));
 material.uniforms.time = {value: 0};
 material.uniforms.beforeFill = {value: 0};
 material.uniforms.westBay = {value: 0};
 material.uniforms.sunDirection = {value: new THREE.Vector3()};
 material.uniforms.sunTint = {value: new THREE.Color()};
 material.uniforms.wind = {value: 1};
 material.uniforms.lightLevel = {value: 1};
 material.uniforms.farAir = regionalAir;
 const fallback = new THREE.DataTexture(new Uint8Array([255, 255]), 1, 1, THREE.RGFormat);
 fallback.needsUpdate = true;
 material.uniforms.shoreMap = {value: fallback};
 material.uniforms.shoreBounds = {value: new THREE.Vector4(-3000, -2500, 6000, 5000)};
 material.uniforms.shoreMax = {value: 150};
 material.uniforms.depthMax = {value: 12};
 void fetch('/data/shore-distance.json')
  .then(r => {
   if (!r.ok) throw Error('Shore-distance field unavailable');
   return r.json();
  })
  .then(async data => {
   const response = await cityData(String(data.dataUrl));
   if (!response.ok) throw Error('Shore field binary unavailable');
   const buffer: ArrayBuffer = await response.arrayBuffer();
   const bytes = new Uint8Array(buffer);
   if (bytes.length !== 2 * data.columns * data.rows || !Number.isFinite(data.maxDepth) || data.maxDepth <= 0)
    throw Error('Shore field encoding mismatch');
   const texture = new THREE.DataTexture(bytes, data.columns, data.rows, THREE.RGFormat);
   texture.minFilter = texture.magFilter = THREE.LinearFilter;
   texture.needsUpdate = true;
   material.uniforms.shoreMap.value = texture;
   material.uniforms.shoreMax.value = data.maxDistance;
   material.uniforms.depthMax.value = data.maxDepth;
   const b = data.bounds;
   material.uniforms.shoreBounds.value.set(b.minX, b.minZ, b.width, b.depth);
   fallback.dispose();
   water.userData.shorelineReady = true;
   onReady();
  })
  .catch(error => console.warn(error));
 material.vertexShader = `uniform mat4 textureMatrix; varying vec4 mirrorCoord; varying vec3 worldPosition; void main(){vec4 world=modelMatrix*vec4(position,1.);worldPosition=world.xyz;mirrorCoord=textureMatrix*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*world;}`;
 material.fragmentShader = `
uniform sampler2D tDiffuse;uniform sampler2D shoreMap;uniform vec4 shoreBounds;uniform float shoreMax,depthMax;
uniform float time;uniform float beforeFill;uniform float westBay;uniform float wind;uniform float lightLevel;uniform float farAir;uniform vec3 sunDirection;uniform vec3 sunTint;
varying vec4 mirrorCoord;varying vec3 worldPosition;
#ifdef USE_FOG
 uniform vec3 fogColor;
 uniform float fogDensity;
#endif
float lakeHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float lakeNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lakeHash(i),lakeHash(i+vec2(1.,0.)),f.x),mix(lakeHash(i+vec2(0.,1.)),lakeHash(i+vec2(1.,1.)),f.x),f.y);}
void main(){
 vec2 p=worldPosition.xz;
 ${roulantOpening(true)}
 ${ouestOpening(true)}
 ${nidWater}
 vec2 q=p+vec2(lakeNoise(p*.013+time*.018),lakeNoise(p*.011-vec2(time*.013,0.)))*2.4;
 float footprint=max(length(dFdx(p)),length(dFdy(p)));vec2 slope=vec2(0.);
 // Incommensurate directions and a slowly warped domain break visible wave rows.
 for(int i=0;i<8;i++){
  float k=float(i),angle=.35+k*2.39996323;
  vec2 direction=vec2(cos(angle),sin(angle));float frequency=.065*pow(1.58,k);
  float resolved=1.-smoothstep(.8,2.0,footprint*frequency);
  float phase=dot(q,direction)*frequency+time*sqrt(9.81*frequency)*.45+k*1.73;
  slope+=direction*cos(phase)*(.018/(1.+k*.12))*resolved;
 }
 slope+=vec2(lakeNoise(q*.7+time*.13)-.5,lakeNoise(q*.61-time*.11)-.5)*.025;
 // Break up long reflected silhouettes with shorter wind-driven ripples.
 // Fade frequencies above the projected pixel footprint before sampling.
 float nearWave=1.-smoothstep(.17,1.35,footprint);
 vec2 gust=vec2(.79,-.61);
 float fetch=.35+.65*lakeNoise(q*.085+time*.048*gust);
 float ripple=sin(dot(q,gust)*9.8+time*4.2+3.*lakeNoise(q*.75));
 slope+=gust*ripple*fetch*.034*nearWave;
 slope+=vec2(lakeNoise(q*3.+gust*time*.66),lakeNoise(q*4.-gust*time*.53))*.051*nearWave-.0255*nearWave;
 // Short capillary waves break up reflected trees and the waterline.
 // Attenuate the pattern once a pixel spans more than one crest.
 float fineWave=1.-smoothstep(.035,.174,footprint);
 vec2 crosswind=vec2(.61,.79);
 vec2 phase=vec2(dot(q,gust)*21.,dot(q,crosswind)*28.);
 vec2 crests=sin(phase+vec2(6.7,-7.6)*time+3.*sin(q.yx*2.8+time));
 slope+=fineWave*(gust*crests.x+crosswind*crests.y)*(.009+.026*fetch);
 slope*=wind;vec3 n=normalize(vec3(-slope.x,1.,-slope.y)),v=normalize(cameraPosition-worldPosition);
 float fresnel=.02037+.97963*pow(1.-max(dot(v,n),0.),5.);
 vec3 lateral=normalize(vec3(v.z,0.,-v.x)+vec3(.00001,0.,0.));
 vec2 bend=vec2(dot(slope,lateral.xz),dot(slope,v.xz));
 // Wind lanes break the reflected skyline into short horizontal bands.
 float roughness=.63+.82*fetch;
 vec2 shoreUV=(p-shoreBounds.xy)/shoreBounds.zw;
 vec2 edge=min(shoreUV,1.-shoreUV)*shoreBounds.zw;
 vec2 field=vec2(1.);
 if(min(edge.x,edge.y)>=0.)field=texture2D(shoreMap,shoreUV).rg;
 // Today's distance and bed survey stop at today's shore. Use an
 // illustrative depth for the former water instead of a phantom beach.
 if(beforeFill>0.){
  // East to x 1700 plus the 45 m fade, over the Maladière cove filled in the 1960s.
  vec2 margin=min(p-vec2(155.,-755.),vec2(1745.,200.)-p);
  // Maladière stays open until 1969, after the neighbouring fill has begun.
  float basin=smoothstep(1260.,1290.,p.x)*(1.-smoothstep(-560.,-530.,p.y));
  float historic=mix(beforeFill,min(1.,36.*beforeFill),basin);
  vec2 west=min(p-vec2(-205.,-27.),vec2(245.,255.)-p);
  float mask=max(westBay*smoothstep(0.,45.,min(west.x,west.y)),historic*smoothstep(0.,45.,min(margin.x,margin.y)));
  field=mix(field,vec2(.35,.48),mask);
 }
 float shore=field.r*shoreMax;
 // Shelter the first few metres so reflected masonry meets its foot.
 roughness*=mix(.22,1.,smoothstep(0.,6.,shore));
 vec2 uv=mirrorCoord.xy/mirrorCoord.w+bend*vec2(.077,.36)*roughness;
 vec3 reflected=texture2D(tDiffuse,clamp(uv,.001,.999)).rgb;
 float evening=1.-smoothstep(.12,.68,lightLevel);
 reflected=reflected/(vec3(1.)+reflected*(.52-.22*evening))
  *mix(vec3(.81,.91,.98),vec3(.96,.94,1.),evening);
 // Approximate optical response: gravel fades over 4.6 m, colour over 12 m.
 // Blend to open water across the last 500 m of the local survey texture,
 // so the pale shallows taper off and do not stop at its straight edge.
 float depth=mix(depthMax,field.g*depthMax,smoothstep(0.,500.,min(edge.x,edge.y)));
 float shallows=1.-smoothstep(.06,4.6,depth);
 vec3 base=mix(vec3(.016,.187,.167),vec3(.008,.056,.115),smoothstep(.4,depthMax,depth));
 if(shallows>0.){
  float bed=lakeNoise(p*.79+slope)*.6+lakeNoise(p*2.36+slope*2.)*.4;
  vec3 gravel=mix(vec3(.106,.159,.073),vec3(.032,.195,.154),smoothstep(.04,1.4,depth));
  float clarity=exp(-depth*.26/max(.23,v.y));
  float stones=lakeNoise(p*9.3+3.6*slope);
  gravel*=1.+(stones-.5)*.71*fineWave;
  base=mix(base,gravel*(.55+bed*.88),shallows*clarity);
 }
 base*=lightLevel;
 if(shallows>.01&&nearWave>.0){
  vec2 sand=p*4.32+slope*3.2;
  float a=sin(sand.x+sin(sand.y+time*.88)*1.3+time*.52);
  float b=sin(dot(sand,vec2(.47,.88))+.93*sin(sand.x-time*.73));
  float glint=pow(max(0.,1.-abs(a+b*.74)),9.);
  base+=sunTint*vec3(.063,.089,.052)*glint*shallows*nearWave*max(0.,sunDirection.y);
 }
 float sun=max(dot(reflect(-sunDirection,n),v),0.);
 float sparkle=pow(sun,max(190.,510./(wind*wind)))*1.24+.115*pow(sun,36.);
 sparkle+=.83*pow(sun,1024.)*nearWave;
 float mirror=mix(.265,.102,shallows*max(0.,v.y))+.91*fresnel;
 vec3 col=mix(base,reflected,min(.944,mirror))+sunTint*sparkle;
 if(shore<3.2){
  float chop=lakeNoise(q*1.72+time*.24);
  float rim=shore+.42*chop-.19*sin(time*1.76+q.x*.71+q.y*.92);
  float crest=1.-smoothstep(.035,.18+min(.38,footprint),abs(rim-.57));
  float wash=(1.-smoothstep(.2,3.2,shore))*smoothstep(.45,.81,chop);
  col=mix(col,vec3(.58,.69,.66)*lightLevel,(wash*.26+crest*chop*.4)*nearWave);
 }
 float haze=0.;
 #ifdef USE_FOG
  float reach=length(cameraPosition-worldPosition),path=reach*fogDensity;
  haze=1.-exp(-path*path*.54);
  // Open water beyond the city keeps the far shore's thicker air.
  haze+=(1.-haze)*(1.-exp(-max(0.,reach-3000.)*.00007*farAir));
  col=mix(col,fogColor,haze*.83);
 #endif
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;
 lightWater(material);
 return water;
}
