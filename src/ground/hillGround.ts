import * as THREE from 'three';
import {smoothNormals} from '../rendering/vertexStorage';
import {trimTerrain} from './terrainRange';
import type {TerrainGrid} from '../data/geography';
import {shadeGround} from '../rendering/hillLight';
import {cityImagery} from './centreImagery';

// Material IDs are stored in a lossless, south-up mask.
// The relief and paving share vertices so that no ribbons float at junctions.
export function hillGround(t: TerrainGrid, paving: THREE.Texture, edge: number[][], light: THREE.Texture) {
 const geo = new THREE.PlaneGeometry(t.width, t.depth, t.columns - 1, t.rows - 1);
 geo.rotateX(-Math.PI / 2);
 geo.translate(t.minX + t.width / 2, 0, t.minZ + t.depth / 2);
 const pos = geo.attributes.position;
 for (let i = 0; i < pos.count; i++) {
  pos.setY(i, t.heights[i] - 429);
  // Bring the adjacent high and low rows inside the 35 cm surveyed shell.
  // Otherwise the diagonal of each half-metre cell protrudes through stone.
  const x = pos.getX(i),
   z = pos.getZ(i);
  const k = edge.findIndex(p => p[0] >= x);
  if (k <= 0) continue;
  const [a, b] = edge[k - 1],
   [c, d] = edge[k];
  const front = THREE.MathUtils.lerp(b, d, (x - a) / (c - a));
  const delta = z - front;
  if (delta >= -0.67 && delta < 0.33) pos.setZ(i, front + (delta < -0.17 ? -0.26 : -0.08));
 }
 smoothNormals(geo);
 const aerial = cityImagery();
 // Paving and ground use the identical half-metre mesh. Select their colour
 // in a single fragment pass, retaining the independent layer controls.
 paving.flipY = false;
 paving.needsUpdate = true;
 paving.generateMipmaps = false;
 paving.magFilter = paving.minFilter = THREE.NearestFilter;
 const ground = new THREE.MeshStandardMaterial({map: paving, roughness: 1});
 const showRoads = {value: true},
  showTerrain = {value: true};
 ground.onBeforeCompile = s => {
  s.uniforms.uPhoto = {value: aerial};
  s.uniforms.uShowRoads = showRoads;
  s.uniforms.uShowTerrain = showTerrain;
  s.vertexShader = s.vertexShader
   .replace('#include <common>', '#include <common>\nvarying vec3 vHill;')
   .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHill=position;');
  s.fragmentShader = s.fragmentShader
   .replace(
    '#include <common>',
    `#include <common>
   uniform sampler2D uPhoto;
   uniform bool uShowRoads,uShowTerrain;
   varying vec3 vHill;
   float stoneRand(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`
   )
   .replace(
    '#include <map_fragment>',
    `
    float id=texture2D(map,vMapUv).r*255.;
    bool pavement=uShowRoads&&id>=10.;
    if(!pavement&&!uShowTerrain)discard;
    vec2 p=vHill.xz;
    vec3 photo=texture2D(uPhoto,vec2((p.x+3000.)/6000.,1.-(p.y+2500.)/5000.)).rgb;
    vec2 d=min(p-vec2(-262.,-230.),vec2(-66.,-94.)-p);
    float blend=smoothstep(0.,9.,min(d.x,d.y));
    float green=smoothstep(.0,.038,photo.g-photo.r);
    float grain=fract(sin(dot(floor(p*15.),vec2(41.3,17.1)))*4537.);
    vec3 base=mix(vec3(.224,.204,.158),vec3(.084,.134,.047),green)*(.83+.30*grain);
    diffuseColor.rgb=mix(photo,base,blend*.88);
    p=mat2(.883,.469,-.469,.883)*vHill.xz;
    bool slabs=id>165.&&id<231.;
    bool court=id>131.&&id<165.;
    bool road=id<93.;
    vec2 size=slabs?vec2(.68,.39):court?vec2(.156,.128):vec2(.195,.144);
    vec2 tile=p/size;
    vec2 aa=max(fwidth(tile),vec2(.0001));
    if(!slabs)tile.y+=.72*cos(p.x*1.8)+.10*sin(p.x*3.6);
    tile.x+=floor(tile.y)*.5;
    vec2 f=fract(tile);
    float fleck=stoneRand(floor(p*58.))-.5;
    vec2 bevel=smoothstep(vec2(.012),vec2(.067)+aa*.65,min(f,1.-f)+fleck*.023);
    float detail=1.-smoothstep(.38,1.35,max(aa.x,aa.y));
    float hue=stoneRand(floor(tile))-.5;
    vec3 color=road?vec3(.221,.208,.179):court?vec3(.38,.349,.283):vec3(.311,.29,.246);
    if(slabs)color=vec3(.47,.422,.322);
    if(id>230.)color=vec3(.135,.132,.12);
    if(id<50.){color=vec3(.334,.276,.19);detail=0.;}
    float relief=(.43*hue-.44*(1.-bevel.x*bevel.y)+.14*(f.y-.5))*detail;
    if(pavement)diffuseColor.rgb=color*(.94+relief+.14*fleck+.065*sin(p.x*.72)*sin(p.y*1.25));
    if(pavement&&id<24.){
     // Keep mown strips and grass flecks inside the surveyed lawn mask.
     float growth=.5+.27*sin(p.x*.72)*sin(p.y*1.25)+.18*sin(p.y*.64+p.x*.32);
     float swath=.067*sin(p.x*2.64+.18*sin(p.y*.57));
     vec3 turf=mix(vec3(.067,.132,.038),vec3(.162,.208,.054),growth);
     diffuseColor.rgb=turf*(1.+swath+(grain-.5)*.27*detail);
    }
   `
   )
   .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(pavement)roughnessFactor=.86;');
  shadeGround(s, light);
 };
 const terrain = new THREE.Mesh(geo, ground);
 terrain.receiveShadow = true;
 terrain.name = 'Hill relief';
 trimTerrain(terrain);
 const roads = new THREE.Mesh(geo, ground);
 roads.receiveShadow = true;
 roads.name = 'Continuous stone paving';
 roads.visible = false;
 return {
  terrain,
  roads,
  setLayers(land: boolean, streets: boolean) {
   showTerrain.value = land;
   showRoads.value = streets;
   roads.visible = !land && streets;
  }
 };
}
