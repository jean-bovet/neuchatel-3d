import * as THREE from 'three';
import {smoothNormals} from '../rendering/vertexStorage';
import {trimTerrain} from './terrainRange';
import type {TerrainGrid} from '../data/geography';
import {shadeGround} from '../rendering/hillLight';
import {cityImagery} from './centreImagery';
import {groundCover} from './green';
import {hochbergFanSetts} from '../rendering/hochbergFinishes';
import {terraceSubgrade} from './hochbergTerraces';

// Material IDs are stored in a lossless, south-up mask.
// The relief and paving share vertices so that no ribbons float at junctions.
export function hillGround(
 t: TerrainGrid,
 paving: THREE.Texture,
 edge: number[][],
 light: THREE.Texture,
 stairCut: (x: number, z: number, height: number) => number
) {
 let geo = new THREE.PlaneGeometry(t.width, t.depth, t.columns - 1, t.rows - 1);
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
 // Retriangulate the terrace neighborhood at 25 cm rather than cutting
 // holes into the original 50 cm hill with a texture mask. Fine boundary
 // vertices are interpolated on the unchanged coarse edges, so the patch
 // remains watertight even where it meets the original grid.
 const fine = new THREE.PlaneGeometry(60, 32, 240, 128);
 fine.rotateX(-Math.PI / 2);
 fine.translate(-108, 0, -170);
 const pp = fine.attributes.position;
 const baseUv = geo.attributes.uv,
  baseIndex = geo.index!;
 const xyz = Array.from(pos.array),
  tex = Array.from(baseUv.array),
  indices: number[] = [];
 const inside = (i: number) => pos.getX(i) >= -138 && pos.getX(i) <= -78 && pos.getZ(i) >= -186 && pos.getZ(i) <= -154;
 for (let i = 0; i < baseIndex.count; i += 3) {
  const a = baseIndex.getX(i),
   b = baseIndex.getX(i + 1),
   c = baseIndex.getX(i + 2);
  if (!(inside(a) && inside(b) && inside(c))) indices.push(a, b, c);
 }
 for (let i = 0; i < pp.count; i++) {
  const x = pp.getX(i),
   z = pp.getZ(i);
  const u = ((x - t.minX) / t.width) * (t.columns - 1),
   v = ((z - t.minZ) / t.depth) * (t.rows - 1);
  const a = Math.floor(u),
   b = Math.floor(v),
   fx = u - a,
   fz = v - b;
  const y = (i: number, j: number) => pos.getY(j * t.columns + i);
  const height = THREE.MathUtils.lerp(
   THREE.MathUtils.lerp(y(a, b), y(a + 1, b), fx),
   THREE.MathUtils.lerp(y(a, b + 1), y(a + 1, b + 1), fx),
   fz
  );
  const edge = x === -138 || x === -78 || z === -186 || z === -154;
  xyz.push(x, edge ? height : stairCut(x, z, terraceSubgrade(x, z, height)), z);
  tex.push(u / (t.columns - 1), 1 - v / (t.rows - 1));
 }
 const offset = pos.count;
 for (const i of fine.index!.array) indices.push(offset + i);
 fine.dispose();
 geo.dispose();
 geo = new THREE.PlaneGeometry(1, 1);
 geo.clearGroups();
 geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
 geo.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
 geo.setIndex(indices);
 smoothNormals(geo);
 const aerial = cityImagery();
 // Paving and ground use the identical half-metre mesh. Select their colour
 // in a single fragment pass, retaining the independent layer controls.
 paving.flipY = false;
 paving.needsUpdate = true;
 paving.generateMipmaps = false;
 paving.magFilter = paving.minFilter = THREE.NearestFilter;
 const ground = new THREE.MeshStandardMaterial({map: paving, roughness: 1});
 ground.userData.seasonGrass = '(pavement&&id<24.?1.:0.)';
 ground.userData.seasonGrassMask = '1.-corner';
 const showRoads = {value: true},
  showTerrain = {value: true};
 ground.onBeforeCompile = s => {
  s.uniforms.uPhoto = {value: aerial};
  s.uniforms.uShowRoads = showRoads;
  s.uniforms.uShowTerrain = showTerrain;
  s.vertexShader = s.vertexShader
   .replace('#include <common>', '#include <common>\nvarying vec3 vHill;')
   .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHill=position;');
  s.fragmentShader =
   groundCover +
   hochbergFanSetts +
   s.fragmentShader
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
    if(!pavement)diffuseColor.rgb=mix(diffuseColor.rgb,turf(diffuseColor.rgb,p,length(fwidth(p)),.4),green*blend);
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
    if(id<50.){
     // Fine pale garden gravel from M18; preserve the surveyed paving mask.
     color=looseGround(vec3(.365,.324,.246),vHill.xz,length(fwidth(vHill.xz)),1.);
     detail=0.;
    }
    float relief=(.43*hue-.44*(1.-bevel.x*bevel.y)+.14*(f.y-.5))*detail;
    if(pavement)diffuseColor.rgb=color*(.94+relief+.14*fleck+.065*sin(p.x*.72)*sin(p.y*1.25));
    // Keep the fan pattern on the Rue de la Collégiale approach and bend.
    vec2 street=min(vHill.xz-vec2(-175.,-184.),vec2(-125.,-144.)-vHill.xz);
    float fan=smoothstep(0.,3.,min(street.x,street.y));
    if(pavement&&road&&id>=50.&&fan>0.){
     diffuseColor.rgb=mix(diffuseColor.rgb,hochbergSetts(p),fan);
     // Recessed iron drain in the setts near the foot of the bend.
     vec2 drain=mat2(.529,.849,-.849,.529)*(vHill.xz-vec2(-131.92,-164.98));
     vec2 q=abs(drain);
     if(q.x<.235&&q.y<.32){
      vec2 slot=abs(fract(drain/vec2(.038,.103))-.5);
      float opening=step(slot.x,.28)*step(slot.y,.36)*step(q.x,.21)*step(q.y,.293);
      diffuseColor.rgb=mix(vec3(.155,.139,.115),vec3(.048,.041,.036),opening);
     }
    }
    if(pavement&&id<24.){
     // Keep mown strips and grass flecks inside the surveyed lawn mask.
     float growth=.5+.27*sin(p.x*.72)*sin(p.y*1.25)+.18*sin(p.y*.64+p.x*.32);
     vec3 lawn=mix(vec3(.067,.132,.038),vec3(.162,.208,.054),growth);
     diffuseColor.rgb=turf(lawn,p,length(fwidth(p)),1.);
    }
    // The stair-side verge meets the wall as a planted shoulder with a gravel approach.
    vec2 verge=mat2(.89,.46,-.46,.89)*(vHill.xz-vec2(-124.15,-162.2));
    vec2 shoulder=abs(verge)-vec2(1.60,2.02);
    float lip=length(max(shoulder,0.))+min(max(shoulder.x,shoulder.y),0.);
    float corner=(1.-smoothstep(.63,1.19,lip))*step(36.9,vHill.y)*(id<50.?1.:0.);
    vec2 bank=vHill.xz-vec2(-122.953,-163.166);
    // Follow the measured end wall and fade to gravel before the stair landing.
    vec2 margin=vec2(dot(bank,vec2(.324,.946)),dot(bank,vec2(-.946,.324)));
    float vergeRun=smoothstep(-.1,.45,margin.x)*(1.-smoothstep(2.8,3.68,margin.x));
    float vergeWidth=smoothstep(-.10,.22,margin.y)*(1.-smoothstep(1.28,1.82,margin.y));
    corner=max(corner,vergeRun*vergeWidth*smoothstep(37.1,37.65,vHill.y));
    if(corner>0.){
     float pixel=length(fwidth(vHill.xz));
     float edge=1.-smoothstep(-.16,.22,lip+.20*clumps(vHill.xz*4.));
     float grassEdge=max(edge,vergeRun*vergeWidth);
     grassEdge*=smoothstep(.03,.29,margin.y);
     vec3 grassColor=turf(vec3(.077,.14,.04)+.025*clumps(vHill.xz*3.6),vHill.xz,pixel,0.);
     vec3 gravelColor=looseGround(vec3(.32,.289,.228),vHill.xz,pixel,1.);
     diffuseColor.rgb=mix(diffuseColor.rgb,mix(gravelColor,grassColor,grassEdge),corner);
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
