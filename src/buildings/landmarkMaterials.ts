import {patina} from '../rendering/patina';
import * as THREE from 'three';
import {collegialeOpening} from '../roads/collegialePass';

type LandmarkKind = 'collegiale' | 'chateau' | 'prisons';

/** Photographic surface studies on the unchanged, measured monument shells. */
export function landmarkMaterial(kind: LandmarkKind, roof: boolean, night: {value: number}) {
 const material = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: roof ? (kind === 'collegiale' ? 0.43 : 0.78) : 0.94,
  side: THREE.DoubleSide
 });
 // One program for all six surfaces. These branches are uniform per draw.
 material.customProgramCacheKey = () => 'monument';
 material.onBeforeCompile = shader => {
  shader.uniforms.monument = {value: kind === 'collegiale' ? 0 : kind === 'chateau' ? 1 : 2};
  shader.uniforms.roof = {value: roof};
  shader.uniforms.uLandmarkNight = night;
  shader.vertexShader = shader.vertexShader
   .replace(
    '#include <common>',
    `#include <common>
varying vec3 vMonumentPosition;varying vec3 vMonumentNormal;`
   )
   .replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
vMonumentPosition=position;vMonumentNormal=normal;`
   );
  shader.fragmentShader = shader.fragmentShader.replace(
   '#include <common>',
   `#include <common>
uniform int monument;
uniform bool roof;
uniform float uLandmarkNight;varying vec3 vMonumentPosition;varying vec3 vMonumentNormal;
float monumentHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float weathering(vec2 p){
 vec2 i=floor(p),s=smoothstep(vec2(0.),vec2(1.),fract(p));
 return mix(mix(monumentHash(i),monumentHash(i+vec2(1,0)),s.x),
            mix(monumentHash(i+vec2(0,1)),monumentHash(i+1.),s.x),s.y)-.5;
}
vec3 monumentStone(vec3 p,vec3 n,bool rubble){
 vec2 t=normalize(vec2(-n.z,n.x)+vec2(.00001));vec2 uv=vec2(dot(p.xz,t),p.y);
 float row=floor(uv.y/(rubble?.28:.38));
 vec2 cell=vec2(uv.x/(rubble?.56:.86)+mod(row,2.)*.5,uv.y/(rubble?.28:.38));
 vec2 aa=max(fwidth(uv)/vec2(.86,.38),vec2(.001)),f=fract(cell);
 float joints=max(1.-smoothstep(.009,.009+aa.x,min(f.x,1.-f.x)),1.-smoothstep(.009,.009+aa.y,min(f.y,1.-f.y)));
 float detail=1.-smoothstep(.3,1.2,max(aa.x,aa.y)),grain=monumentHash(floor(cell));
 vec3 masonry=mix(vec3(.23,.22,.18),vec3(.37,.35,.28),grain);
 float footprint=max(fwidth(uv.x),fwidth(uv.y));
 float beds=1.-smoothstep(.004,.016+footprint,min(f.y,1.-f.y)*(rubble?.28:.38));
 float pores=weathering(uv*vec2(34.,61.))*(1.-smoothstep(.008,.033,footprint));
 if(rubble)return mix(masonry*(1.+(grain-.5)*.16*detail+pores*.24),
                      vec3(.47,.42,.32),max(joints,beds)*.64*detail);
 // Filter Hauterive stone tint and patina below one pixel.
 float blockTint=.5+(grain-.5)*detail*(monument==0?.28:1.);
 vec3 limestone=mix(vec3(.49,.285,.075),vec3(.74,.485,.19),blockTint);
 float patina=weathering(uv*.53)*.19+pores*.25
  +weathering(uv*4.)*.14*(1.-smoothstep(.08,.25,footprint))
  +weathering(uv*vec2(12.,28.))*.19*(1.-smoothstep(.015,.045,footprint));
 float edge=(1.-smoothstep(0.,aa.y+.022,f.y))*.095;
 if(monument==0){
  // Fine dressed Hauterive limestone. Heat altered iron oxides are colour
  // changes in the stone itself, not soot, paint, or raised decals.
  float cloud=weathering(uv*vec2(.44,.38))+.30*weathering(uv*1.42);
  float oxidized=smoothstep(.16,.47,cloud)*smoothstep(.08,.58,abs(n.x)+abs(n.z));
  vec3 iron=mix(vec3(.55,.25,.115),vec3(.61,.33,.245),.5+weathering(uv*.71));
  limestone=mix(limestone,iron,oxidized*.78);
  return limestone*(1.+patina*.36+((grain-.5)*.023-max(joints,beds)*.145+edge*.36)*detail);
 }
 return limestone*(1.+patina+((grain-.5)*.065-max(joints,beds)*.32+edge)*detail);
}
vec3 monumentTiles(vec3 p,vec3 n,bool glazed){
 vec3 rowAxis=cross(vec3(0.,1.,0.),n);rowAxis=length(rowAxis)<.01?vec3(1.,0.,0.):normalize(rowAxis);
 vec3 slopeAxis=normalize(cross(n,rowAxis));vec2 tile=vec2(dot(p,rowAxis)/.22,dot(p,slopeAxis)/.29);
 if(monument==1)tile*=vec2(1.15,1.23);
 if(glazed){
  vec2 a=vec2(.8834,-.4686),b=vec2(.4686,.8834);
  // Snap adjoining roof facets to the same church axes; a course is a
  // constant height, not a separate UV projection on every survey triangle.
  vec2 axis=abs(dot(rowAxis.xz,a))>abs(dot(rowAxis.xz,b))?a:b;
  tile=vec2(dot(p.xz,axis)/.22,p.y/.19);
 }
 vec2 aa=max(fwidth(tile),vec2(.001));float detail=1.-smoothstep(.4,1.8,max(aa.x,aa.y));
 vec3 color=vec3(.23,.095,.052);
 if(glazed){
  float motif=min(abs(fract((floor(tile.x)+floor(tile.y))/12.)-.5),abs(fract((floor(tile.x)-floor(tile.y))/12.)-.5));
  float tone=monumentHash(floor(tile));
  color=motif<.038?vec3(.8,.68,.426):motif<.085?mix(vec3(.36,.035,.012),vec3(.42,.043,.015),tone):motif<.18?mix(vec3(.035,.177,.051),vec3(.066,.239,.081),tone):mix(vec3(.029,.048,.09),vec3(.047,.075,.123),tone);
 }
 vec2 f=fract(tile+vec2(mod(floor(tile.y),2.)*.5,0.));
 float tail=(f.x-.5)*(f.x-.5)*.31;
 float lap=smoothstep(.021,.069+aa.y,abs(f.y-.106-tail));
 float joint=max(1.-smoothstep(.012,.05+aa.x,min(f.x,1.-f.x)),1.-lap);
 if(!glazed)color*=mix(vec3(.78,.84,.87),vec3(1.26,1.18,1.11),.5+weathering(tile*vec2(.08,.31)));
 float variation=monumentHash(floor(tile));return color*(1.+((variation-.5)*.32-joint*.33+.21*(f.y-.5))*detail+.13*weathering(tile*.12));
}`
  );
  shader.fragmentShader = shader.fragmentShader.replace(
   '#include <clipping_planes_fragment>',
   `if(monument==1&&!roof){vec3 vCityPos=vMonumentPosition;${collegialeOpening}}
#include <clipping_planes_fragment>`
  );
  shader.fragmentShader = shader.fragmentShader.replace(
   '#include <color_fragment>',
   `#include <color_fragment>
  vec3 p=vMonumentPosition,n=normalize(vMonumentNormal);
  if(monument==0){
    bool spire=abs(n.y)<.38&&p.y>67.8;
    diffuseColor.rgb=roof&&!spire?monumentTiles(p,n,true):monumentStone(p,n,false);
  }else if(monument==2){
    if(p.y>(roof?47.:38.))diffuseColor.rgb=monumentStone(p,n,true);
    else diffuseColor.rgb=roof?monumentTiles(p,n,false):vec3(.57,.49,.34);
  }else if(roof){
    // The flat survey faces at the base of the stairwell belong to the
    // castle plinth. Match the dressed masonry visible beside the door.
    bool plinth=abs(p.y-32.737)<.003&&p.x> -88.1&&p.x< -82.9&&p.z< -180.7&&p.z> -184.2;
    diffuseColor.rgb=plinth?vec3(.51,.46,.37)*(1.+.24*weathering(p.xz*8.)):monumentTiles(p,n,false);
  }
  else{
    vec2 wall=vec2(dot(p.xz,vec2(-n.z,n.x)),p.y);
    float age=.075*weathering(wall*.8)+.084*weathering(wall*vec2(6.,.55))+
      .19*weathering(wall*31.)*(1.-smoothstep(.008,.045,length(fwidth(wall))));
    diffuseColor.rgb=mix(vec3(.68,.66,.61),vec3(.88,.86,.8),clamp(.58+age*1.5,0.,1.));
    float base=1.-smoothstep(31.,37.,p.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,monumentStone(p,n,false),base*.72);
    vec2 rel=p.xz-vec2(-139.6,-211.9);
    vec2 court=vec2(dot(rel,vec2(.9063,-.4227)),dot(rel,vec2(.4227,.9063)));
    float wing=step(-.25,court.x)*step(court.x,20.94)*step(abs(court.y),.35);
    float tower=step(20.35,court.x)*step(court.x,25.25)*step(-.9,court.y)*step(court.y,4.3);
    vec3 blocks=monumentStone(p+vec3(weathering(wall*2.)*.24,weathering(wall*4.)*.076,0.),n,true);
    blocks*=vec3(1.31,1.12,.88)*(1.+.34*weathering(wall*11.)+.16*weathering(wall*2.));
    diffuseColor.rgb=mix(diffuseColor.rgb,blocks,max(wing,tower));
  }`
  );
  shader.fragmentShader = shader.fragmentShader.replace(
   '#include <emissivemap_fragment>',
   `#include <emissivemap_fragment>
  if(monument!=2){
    vec2 along=vec2(-n.z,n.x);
    float bay=dot(p.xz,along);
    float altitude=max(0.,p.y-(monument==0?42.:32.));
    float band=abs(fract(bay/7.1+.2)-.5)*7.1;
    float beam=exp(-pow(band/(.88+.24*altitude),2.));
    float wash=(.21+.79*beam)*exp(-altitude*.066);
    if(monument==0)wash+=.29*exp(-abs(p.y-64.)*.081);
    if(roof)wash*=abs(n.y)<.38?.85:.09;
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.47)*wash*uLandmarkNight*1.09;
  }`
  );
  patina(shader, 'vMonumentPosition', 'monument==0?.25:1.');
 };
 return material;
}
