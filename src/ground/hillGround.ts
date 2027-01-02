import * as THREE from 'three';
import {smoothNormals} from '../rendering/vertexStorage';
import {trimTerrain} from './terrainRange';
import type {TerrainGrid} from '../data/geography';
import {shadeGround} from '../rendering/hillLight';
import {cityImagery} from './centreImagery';
import {groundCover} from './green';
import {hochbergFanSetts} from '../rendering/hochbergFinishes';
import {terraceSubgrade, terraceHeight} from './hochbergTerraces';
import {stairCafeFloor} from '../places/stairCafeLayout';

// Approximate paved envelope traced in SWISSIMAGE at the Griffon junction.
// Model coordinates are metres east and south from the LV95 origin.
const griffonPaving = [
 [-94.8, -145.3],
 [-90.3, -146.9],
 [-86, -148.4],
 [-81.5, -148.7],
 [-79.3, -148.05],
 [-76.9, -146.4],
 [-72.1, -144.1],
 [-65.8, -141.2],
 [-65.8, -135.25],
 [-72.25, -137.1],
 [-74.35, -136.0],
 [-76.65, -136.4],
 [-78.15, -138.45],
 [-81.45, -140.2],
 [-85.8, -140.0],
 [-89.25, -139.0],
 [-94.8, -141.4]
];
const griffonEdges = griffonPaving
 .map(([x, z], i) => {
  const [u, v] = griffonPaving[(i + 1) % griffonPaving.length];
  return `griffonSide(p,vec2(${x.toFixed(3)},${z.toFixed(3)}),vec2(${u.toFixed(3)},${v.toFixed(3)}),d,inside);`;
 })
 .join('\n');
const griffonFinish = `
void griffonSide(vec2 p,vec2 a,vec2 b,inout float d,inout bool inside){
 vec2 ab=b-a;
 d=min(d,length(p-a-ab*clamp(dot(p-a,ab)/dot(ab,ab),0.,1.)));
 if((a.y>p.y)!=(b.y>p.y)){
  if(p.x<a.x+(b.x-a.x)*(p.y-a.y)/(b.y-a.y))inside=!inside;
 }
}
float griffonEdge(vec2 p){
 if(p.x< -95.2||p.x> -65.5||p.y< -149.||p.y> -135.)return -99.;
 float d=99.;bool inside=false;
 ${griffonEdges}
 return inside?d:-d;
}
`;

// Opposing kerb lines at the Collégiale bend, simplified from the hill
// survey. Continue the lawn-side line past the top of the Château stairs.
const bendKerbs = [
 [
  [-139.0, -173.8],
  [-135.5, -167.72],
  [-132.48, -162.55],
  [-131.46, -160.12],
  [-130.99, -159.0],
  [-131.11, -156.25],
  [-131.16, -154.79],
  [-132.64, -151.03],
  [-135.2, -147.51],
  [-138.5, -145.28]
 ],
 [
  [-137.0, -179.02],
  [-133.5, -172.96],
  [-129.0, -165.25],
  [-127.0, -160.74],
  [-126.65, -159.3],
  [-126.68, -157.0],
  [-126.75, -154.54],
  [-127.0, -153.45],
  [-128.58, -149.52],
  [-129.55, -147.87],
  [-132.43, -144.12],
  [-136.0, -141.75]
 ]
];
const bendShader = `
void bendKerb(vec2 p,vec2 a,vec2 b,inout vec3 best,float side,float start) {
 vec2 d=b-a;
 vec2 axis=normalize(d);
 vec2 at=p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.);
 float distanceToKerb=length(at);
 if(distanceToKerb<best.x)best=vec3(distanceToKerb,dot(at,vec2(-axis.y,axis.x))*side,start+clamp(dot(p-a,axis),0.,length(d)));
}
vec3 bendEdge(vec2 p){
 vec3 best=vec3(99.,0.,0.);
 ${bendKerbs
  .map((line, side) => {
   const curve = new THREE.CatmullRomCurve3(line.map(([x, z]) => new THREE.Vector3(x, 0, z)));
   const samples = curve.getSpacedPoints(Math.ceil(curve.getLength() / 1.15));
   let station = 0;
   return samples
    .slice(1)
    .map((b, i) => {
     const a = samples[i];
     const length = a.distanceTo(b);
     const call = `bendKerb(p,vec2(${a.x.toFixed(3)},${a.z.toFixed(3)}),vec2(${b.x.toFixed(3)},${b.z.toFixed(3)}),best,${side ? '-1.' : '1.'},${station.toFixed(3)});`;
     station += length;
     return call;
    })
    .join('\n');
  })
  .join('\n')}
 return best;
}
`;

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
  // Bring the adjacent high and low rows inside the 35 cm surveyed shell.
  // Otherwise the diagonal of each half-metre cell protrudes through stone.
  const x = pos.getX(i),
   z = pos.getZ(i);
  pos.setY(i, stairCut(x, z, Math.min(t.heights[i] - 429, (stairCafeFloor(x, z) ?? Infinity) - 0.07)));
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
  const onLawnSidewalk = x < -128.3 && x > -136.8 && z < -162.1 && z > -177.6;
  const sidewalk = onLawnSidewalk ? terraceHeight(x, z) : undefined;
  const surface = sidewalk !== undefined ? Math.max(height, sidewalk - 0.025) : terraceSubgrade(x, z, height);
  xyz.push(x, edge ? height : stairCut(x, z, surface), z);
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
 ground.userData.seasonGrass = '(pavement&&id<24.&&griffon<-.18&&bendAmount<.05?1.:0.)';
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
   griffonFinish +
   bendShader +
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
    float griffon=griffonEdge(vHill.xz);
    vec2 bendPoint=vHill.xz;
    float bendFade=smoothstep(-178.8,-175.8,bendPoint.y)*(1.-smoothstep(-146.4,-143.7,bendPoint.y));
    vec3 bend=vec3(99.,0.,0.);
    if(bendFade>0. && bendPoint.x> -141. && bendPoint.x< -123.)bend=bendEdge(bendPoint);
    float bendAmount=bendFade*(1.-smoothstep(1.18,1.29,bend.y));
    if(bend.x>5.)bendAmount=0.;
    bool pavement=uShowRoads&&(id>=10.||griffon>0.||bendAmount>.04);
    if(!pavement&&!uShowTerrain)discard;
    vec2 p=vHill.xz;
    vec3 photo=texture2D(uPhoto,vec2((p.x+3000.)/6000.,1.-(p.y+2500.)/5000.)).rgb;
    vec2 d=min(p-vec2(-262.,-230.),vec2(-66.,-94.)-p);
    float blend=smoothstep(0.,9.,min(d.x,d.y));
    float green=smoothstep(.0,.038,photo.g-photo.r);
    float grain=fract(sin(dot(floor(p*15.),vec2(41.3,17.1)))*4537.);
    vec3 base=mix(vec3(.224,.204,.158),vec3(.084,.134,.047),green)*(.83+.30*grain);
    diffuseColor.rgb=mix(photo,base,blend*.88);
    if(!pavement&&griffon<-.18)diffuseColor.rgb=mix(diffuseColor.rgb,turf(diffuseColor.rgb,p,length(fwidth(p)),.4),green*blend);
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
    if(uShowRoads&&griffon> -.18){
     vec2 sett=vec2(.91*vHill.x+.414*vHill.z,-.414*vHill.x+.91*vHill.z)/vec2(.18,.124);
     sett.x+=floor(sett.y)*.5;
     vec2 f=fract(sett),w=max(fwidth(sett),vec2(.001));
     vec2 rounded=smoothstep(vec2(.018),vec2(.11)+w,min(f,1.-f));
     float stone=rounded.x*rounded.y;
     float face=stoneRand(floor(sett));
     vec3 setts=mix(vec3(.22,.193,.159),vec3(.405,.356,.285),face);
     vec3 track=mix(vec3(.155,.142,.119),setts*(.98+.15*fleck),stone);
     diffuseColor.rgb=mix(diffuseColor.rgb,track,smoothstep(-.18,.16,griffon));
    }
    // Keep the fan pattern on the Rue de la Collégiale approach and bend.
    vec2 street=min(vHill.xz-vec2(-175.,-184.),vec2(-125.,-144.)-vHill.xz);
    float fan=smoothstep(0.,3.,min(street.x,street.y));
    if(pavement&&road&&id>=50.&&fan>0.){
     vec3 setts=hochbergSetts(p);
     float cafeEdge=1.-smoothstep(1.2,5.4,distance(vHill.xz,vec2(-129.,-150.5)));
     // Muted warm granite matches the apron at the terrace entrance.
     setts=mix(setts,setts*vec3(.91,.94,.95),cafeEdge*.72);
     diffuseColor.rgb=mix(diffuseColor.rgb,setts,fan);
     // Recessed iron drain in the setts near the foot of the bend.
     vec2 drain=mat2(.529,.849,-.849,.529)*(vHill.xz-vec2(-131.92,-164.98));
     vec2 q=abs(drain);
     if(q.x<.235&&q.y<.32){
      vec2 slot=abs(fract(drain/vec2(.038,.103))-.5);
      float opening=step(slot.x,.28)*step(slot.y,.36)*step(q.x,.21)*step(q.y,.293);
      diffuseColor.rgb=mix(vec3(.155,.139,.115),vec3(.048,.041,.036),opening);
     }
    }
    if(uShowRoads&&bendAmount>.001){
     float foot=length(fwidth(vHill.xz));
     vec2 slab=vec2(bend.z,bend.y)/vec2(.61,.355);
     slab.x+=.5*floor(slab.y);
     vec2 seam=abs(fract(slab+.5)-.5);
     float mortar=1.-min(smoothstep(.024,.055+foot,seam.x),smoothstep(.026,.059+foot,seam.y));
     float tone=stoneRand(floor(slab))-.5;
     vec3 sidewalk=vec3(.44,.406,.349)*(1.+.073*tone-.20*mortar+.06*fleck);
     float curb=1.-smoothstep(.047,.091+foot,abs(bend.y));
     sidewalk=mix(sidewalk,vec3(.36,.322,.261)*(1.+.1*fleck),curb*.65);
     vec3 road=hochbergSetts(p);
     diffuseColor.rgb=mix(diffuseColor.rgb,mix(road,sidewalk,smoothstep(-.035,.048+foot,bend.y)),bendAmount);
    }
    if(pavement&&id<24.&&griffon<-.18&&bendAmount<.05){
     // Keep mown strips and grass flecks inside the surveyed lawn mask.
     float growth=.5+.27*sin(p.x*.72)*sin(p.y*1.25)+.18*sin(p.y*.64+p.x*.32);
     vec3 lawn=mix(vec3(.067,.132,.038),vec3(.162,.208,.054),growth);
     diffuseColor.rgb=turf(lawn,p,length(fwidth(p)),1.);
    }
    // Bring the turf to the foot of the west return and keep gravel inside the landing.
    float garden=step(id,30.)*smoothstep(-126.59,-126.43,vHill.x)*(1.-smoothstep(-121.7,-121.51,vHill.x))*
     smoothstep(-162.5,-162.22,vHill.z)*(1.-smoothstep(-157.88,-157.72,vHill.z));
    float gravelEdge=(1.-smoothstep(.32,.60,abs(vHill.z+160.37)))*
     smoothstep(-122.,-121.61,vHill.x)*(1.-smoothstep(-118.95,-117.95,vHill.x))*(1.-step(37.24,vHill.y));
    float corner=max(garden,gravelEdge);
    if(corner>0.){
     float pixel=length(fwidth(vHill.xz));
     vec3 turfColor=turf(vec3(.077,.14,.04),vHill.xz,pixel,0.);
     vec3 gravel=looseGround(vec3(.32,.289,.228),vHill.xz,pixel,1.);
     diffuseColor.rgb=mix(diffuseColor.rgb,mix(gravel,turfColor,smoothstep(0.,.25,garden)),corner);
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
