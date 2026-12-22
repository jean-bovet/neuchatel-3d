import * as THREE from 'three';
import {packColors,packNormals} from './vertexStorage';
import {trimTerrain} from './terrainRange';
import type {CameraGround} from './cameraGround';
import {cutPositions,cutting,eastCut,hiddenTunnel,railBeds,railCut,roadCuts,roadOffsets} from './rail';
import {railDetails} from './railDetails';
import {network,type Audit} from './places/network';
import {pathStyle} from './places/paths';
import {nearbyPavements} from './places/pavements';
import {streetFurniture} from './places/streetFurniture';
import {litGround} from './cityLight';
import {groundCover,rives,vegetatedGround} from './green';
import {greenMask,type Planting} from './greenMask';
import {asphaltFinish} from './places/ground';
import {crossingUniform,crossingPaint} from './places/crossings';
import {inside} from './geography';
import {centreImagery,cityImagery,cityPhoto} from './centreImagery';
import {sampleHeight,type Geography,type TerrainGrid} from './geography';
export function createTerrain(g:Geography,ground:CameraGround,plants:Planting){
 const group=new THREE.Group();
 const districts=new Map<TerrainGrid,THREE.BufferGeometry>();
 const texture=cityImagery();
 const material=new THREE.MeshStandardMaterial({map:texture,roughness:1});
 const centre=centreImagery();
 const evole=cityPhoto('/data/evole.webp');
 const rochette=cityPhoto('/data/rochette.webp');
 const gare=cityPhoto('/data/gare.jpg');
 const cover=greenMask(g,plants);
 // onBeforeCompile uniforms aren't enumerable on MeshStandardMaterial.
 group.userData.groundCover=cover;
 function finish(surface:THREE.MeshStandardMaterial,photos:string){
  surface.onBeforeCompile=s=>{
   s.uniforms.cover={value:cover};
   s.uniforms.gare={value:gare};
   s.uniforms.evole={value:evole};s.uniforms.rochette={value:rochette};
   s.uniforms.centre={value:centre};
   // District UVs are cropped. Use survey positions and normals for
   // continuous world-scale detail across all terrain tile boundaries.
   const varyings='varying float bank; varying vec2 metres;\n';
   s.vertexShader=varyings+s.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nmetres=position.xz;bank=1.-smoothstep(.72,.98,normal.y);');
   s.fragmentShader=groundCover+rives+varyings+'uniform sampler2D cover,centre,gare,evole,rochette;\n'+s.fragmentShader.replace('#include <map_fragment>',
    '#include <map_fragment>\n'+photos+vegetatedGround);
  };
  litGround(surface);
 }
 finish(material,`
   vec2 cityUV=(vMapUv*vec2(6000.,5000.)-vec2(2700.,2100.))/vec2(1400.,800.);
   vec2 edge=min(cityUV,1.-cityUV)*vec2(1400.,800.);
   diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(centre,cityUV).rgb,smoothstep(0.,28.,min(edge.x,edge.y)));
   vec2 railUV=(vMapUv*vec2(6000.,5000.)-vec2(3400.,3050.))/vec2(320.,300.);
   vec2 railEdge=min(railUV,1.-railUV);
   diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(gare,railUV).rgb,smoothstep(0.,.08,min(railEdge.x,railEdge.y)));
   vec2 local=vMapUv*vec2(6000.,5000.)-vec2(3000.,2500.);
   vec2 eu=(local-vec2(-920.,-310.))/110.,ru=(local-vec2(350.,510.))/vec2(120.,110.);
   vec2 ee=min(eu,1.-eu),re=min(ru,1.-ru);
   diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(evole,eu).rgb,smoothstep(0.,.08,min(ee.x,ee.y)));
   diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(rochette,ru).rgb,smoothstep(0.,.08,min(re.x,re.y)));
  `);
 material.customProgramCacheKey=()=>'central-ortho';
 function grid(t:TerrainGrid,core:boolean,surface=material){
  // Fill the final horizontal grid directly. Preserve the centred plane's
  // Float32 rounding before translation, including at shared district edges.
  const cuts=t===g.terrain?roadCuts:[];
  const geo=new THREE.BufferGeometry(),size=t.columns*t.rows;
  const count=cuts.reduce((n,c)=>n+c.columns*c.rows,size);
  const dx=t.width/(t.columns-1),dz=t.depth/(t.rows-1);
  const p=new THREE.BufferAttribute(new Float32Array(count*3),3);
  const uv=new THREE.BufferAttribute(new Float32Array(count*2),2);
  geo.setAttribute('position',p);
  geo.setAttribute('uv',uv);
  for(let i=0;i<size;i++){
   const x=Math.fround(i%t.columns*dx-t.width/2)+t.minX+t.width/2;
   const z=Math.fround(Math.floor(i/t.columns)*dz-t.depth/2)+t.minZ+t.depth/2;
   const height=core?sampleHeight(g,x,z,true):t.waterMask?.[i]?Math.min(t.heights[i]-429,-.7):t.heights[i]-429;
   p.setXYZ(i,x,height,z);uv.setXY(i,(x+3000)/6000,1-(z+2500)/5000);
  }
  ground.add(t,p.array);
  const inset=core?g.hill:t===g.terrain?g.coreTerrain:undefined;
  const Index=count>65535?Uint32Array:Uint16Array;
  const faces=new Index(6*((t.columns-1)*(t.rows-1)+count-size));
  let used=0;
  function triangle(a:number,b:number,d:number){
   if(inset){
    const x=(p.getX(a)+p.getX(b)+p.getX(d))/3,z=(p.getZ(a)+p.getZ(b)+p.getZ(d))/3;
    if(x>inset.minX&&x<inset.minX+inset.width&&z>inset.minZ&&z<inset.minZ+inset.depth)return;
    if(!core&&g.districts?.some(tile=>inside(tile,x,z)))return;
    if(!core&&(inside(cutting,x,z)||inside(eastCut,x,z)||cuts.some(c=>inside(c,x,z))))return;
   }
   faces[used++]=a;faces[used++]=b;faces[used++]=d;
  }
  for(let row=0;row<t.rows-1;row++)for(let col=0;col<t.columns-1;col++){
   const a=row*t.columns+col,b=a+t.columns;
   triangle(a,b,a+1);
   triangle(b,b+1,a+1);
  }
  // Append to the same buffers and draw tiles as the surrounding terrain.
  let first=size;
  for(const cut of cuts){
   const {columns,rows}=cut;
   p.array.set(cutPositions(cut,ground),first*3);
   for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
    const a=first+j*columns+i,b=a+columns;
    uv.setXY(a,(p.getX(a)+3000)/6000,1-(p.getZ(a)+2500)/5000);
    if(i+1<columns&&j+1<rows){
     faces.set([a,b,a+1,b,b+1,a+1],used);
     used+=6;
    }
   }
   const end=first+rows*columns;
   ground.add(cut,p.array.subarray(first*3,end*3));
   first=end;
  }
  geo.setIndex(new THREE.BufferAttribute(used===faces.length?faces:faces.slice(0,used),1));
  geo.computeVertexNormals();
  geo.setAttribute('normal',new THREE.BufferAttribute(packNormals(geo.attributes.normal.array as Float32Array),3,true));
  if(t!==g.terrain)districts.set(t,geo);
  if(t!==g.terrain&&t!==g.coreTerrain){
   const mesh=new THREE.Mesh(geo,surface);mesh.receiveShadow=true;trimTerrain(mesh);group.add(mesh);
   return;
  }
  // Preserve shared normals at every edge. Only index buffers and culling
  // bounds differ between tiles, including in reflection and contact passes.
  const index=geo.index!.array,columns=core?5:4,rows=4;
  const tiles=Array.from({length:columns*rows},()=>({indices:[] as number[],bounds:new THREE.Box3()}));
  const vertex=new THREE.Vector3();
  for(let i=0;i<index.length;i+=3){
   const a=index[i];
   const x=Math.max(0,Math.min(columns-1,Math.floor((p.getX(a)-t.minX)*columns/t.width)));
   const z=Math.max(0,Math.min(rows-1,Math.floor((p.getZ(a)-t.minZ)*rows/t.depth)));
   const tile=tiles[x+z*columns];
   tile.indices.push(a,index[i+1],index[i+2]);
   for(let j=i;j<i+3;j++)tile.bounds.expandByPoint(vertex.fromBufferAttribute(p,index[j]));
  }
  for(const {indices,bounds} of tiles){
   if(!indices.length)continue;
   const tile=new THREE.BufferGeometry();
   for(const [key,value] of Object.entries(geo.attributes))tile.setAttribute(key,value);
   tile.setIndex(indices);
   tile.boundingBox=bounds;
   tile.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere());
   const mesh=new THREE.Mesh(tile,surface);
   trimTerrain(mesh);
   mesh.name=core?'Central terrain':'Outer terrain';
   mesh.receiveShadow=true;group.add(mesh);
  }
 }
 for(const tile of g.districts??[]){
  const name=tile.name;
  const url='/data/'+name+'.webp';
  const map=cityPhoto(url);
  map.repeat.set(6000/(tile.width+20),5000/(tile.depth+20));
  map.offset.set(-(tile.minX+2990)/(tile.width+20),(tile.minZ+tile.depth-2490)/(tile.depth+20));
  const local=new THREE.MeshStandardMaterial({map,roughness:1});
  finish(local,'');local.customProgramCacheKey=()=>'district';
  grid(tile,true,local);
 }
 grid(g.terrain,false);
 for(const area of [cutting,eastCut])grid(railCut(g,ground,area),false);
 if(g.coreTerrain)grid(g.coreTerrain,true);
 return {group,districts};
}
export {roadOffsets};
export function createRoads(g:Geography,ground:CameraGround,audit?:Audit){
 g.surfaceAreaIds?.add(31144326); // Rue de l'Hôpital, filled by historicSurfaces.
 const positions:number[]=[],colors:number[]=[],edges:number[]=[],indices:number[]=[];
 const {ways,mesh,radii}=network(g,ground,{positions,colors,edges,indices},audit);
 const railway=railDetails(g,ground);
 railBeds(g,ground,{positions,colors,edges,indices},roadOffsets,railway.span);
 const showWires=railway.finish();
 for(const road of (g.roads||[])){
  if(road.id===31976953)continue; // Rue de la Treille has a full-width surface.
  if(road.id!==undefined&&(ways.has(road.id)||g.surfaceAreaIds?.has(road.id)))continue;
  if(hiddenTunnel(road)||(road.bridge&&road.bridge!=='no'))continue;
  if(road.points.length<2)continue;
  const path=pathStyle(road);
  const walking=path||road.kind==='steps';
  // The network and street sheets already own all motor pavements.
  const width=path?.width??(walking?1:2.1);
  const color=new THREE.Color(path?.color??(walking?0xa9a39a:0x646868));
  const offsets=roadOffsets(road.points,width);
  let chainage=0;
  for(let i=1;i<road.points.length;i++){
   // The terminal segments meet the mapped Halles polygon at existing nodes.
   if((road.id===27654532&&i===road.points.length-1)||(road.id===31976948&&i===1))continue;
   // The Vieux-Châtel steps end at the kerb before the centreline node.
   if(road.id===215311995&&i===road.points.length-1)continue;
   const from=road.points[i-1],to=road.points[i],length=Math.hypot(to[0]-from[0],to[1]-from[1]);
   const local=Math.abs(from[0])<1100&&Math.abs(from[1])<1000;
   const start=chainage;
   chainage+=length;
   // Keep the approach shorter than the three-metre overlap where a
   // road crosses a street sheet, including on steep slopes.
   const approach=g.districts?.some(t=>(t.name==='bellevaux'||g.streetApproaches?.has(road.id!))&&
    (inside(t,from[0],from[1],-12)||inside(t,to[0],to[1],-12)));
   // Sheet roads have no network node radius.
   const head=walking?radii.get(String(from))??(i===1?path?.setback??0:0):0;
   const tail=walking?radii.get(String(to))??0:0;
   if(length<=head+tail)continue;
   // The switchbacks and the approach to the footbridge cross sharp
   // changes in grade along AND across the path. Sample the actual ground
   // triangles every 35 cm along and ~40 cm across, sharing adjacent edges.
   const across=path?.fine?4:1;
   const steps=Math.ceil(length/(path?.fine ? .35 : path?.inset?1:approach?2:local||path?.cycle?3.1:10));
   let previous=-1;
   for(let step=0;step<steps;step++){
    const point=(s:number)=>{
     const t=(head+(length-head-tail)*s/steps)/length;
     return [THREE.MathUtils.lerp(from[0],to[0],t),THREE.MathUtils.lerp(from[1],to[1],t)];
    };
    const a=point(step),b=point(step+1),l=(length-head-tail)/steps;if(l<.01)continue;
    // This footway runs along Chemin de la Caille inside its existing
    // road footprint. A second strip would cut across the lower passage.
    if(road.id===1541238790&&Math.abs(a[0]+1407)<31)continue;
    if(!path?.inset&&g.districts?.some(tile=>inside(tile,a[0],a[1],3)))continue;
    // The mapped footway beside Rue du Plan crosses Charles-Knapp.
    // Keep its two approaches clear of the new asphalt.
    if(road.id===1396034731&&Math.hypot((a[0]+b[0])/2+104.08,(a[1]+b[1])/2+747)<3)continue;
    const edge=(s:number,axis:number)=>THREE.MathUtils.lerp(offsets[i-1][axis],offsets[i][axis],s/steps);
    const nx=edge(step,0),nz=edge(step,1),mx=edge(step+1,0),mz=edge(step+1,1);
    audit?.(road.id!,'legacy',l,start+head+step*l);
    // Share rows only within an uninterrupted span. Keep ordinary walks
    // below asphalt (+.115 m). Lift the separate inset trails and cycle
    // tracks a little higher over creases in the terrain.
    const reuse=path&&previous===step-1&&step>0;
    const stride=across+1,first=positions.length/3-(reuse?stride:0);
    for(let n=first;n<first+across;n++)indices.push(n,n+1,n+stride,n+stride,n+1,n+stride+1);
    previous=step;
    for(let row=reuse?1:0;row<2;row++)for(let k=0;k<=across;k++){
     const j=row*2+k/across,side=1-2*k/across;
     const x=row?b[0]+side*mx:a[0]+side*nx,z=row?b[1]+side*mz:a[1]+side*nz;
     const h=road.id===386334775?45.72:path?ground.height(x,z):sampleHeight(g,x,z);
     const lift=path?((path.cycle||path.inset) ? .16 : .08):.18;
     positions.push(x,h+lift,z);
     if(road.id===43141407&&i>=7&&i<=14)colors.push(.22,.095,.065);
     else colors.push(color.r,color.g,color.b);
     const s=step+(j>>1);
     edges.push(path?.paved ? .245+j%2*2*width : 0, start+(path?head:0)+l*s);
    }
   }
  }
 }
 const geo=new THREE.BufferGeometry();
 geo.setIndex(indices);
 geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geo.setAttribute('color',new THREE.BufferAttribute(packColors(new Float32Array(colors)),3,true));
 geo.computeVertexNormals();
 geo.setAttribute('normal',new THREE.BufferAttribute(packNormals(geo.attributes.normal.array as Float32Array),3,true));
 geo.setAttribute('edgeMetres',new THREE.Float32BufferAttribute(edges,2));
 const roads=streetMesh(geo);
 roads.add(mesh,railway.group);
 const pavements=nearbyPavements(mesh),furniture=streetFurniture(g,ground,roads);
 return Object.assign(roads,{updatePavements(eye:THREE.Vector3){
  pavements(eye);
  showWires(eye);
  furniture(eye);
 }});
}

export function streetMesh(geo:THREE.BufferGeometry){
 const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide}));
 mesh.material.customProgramCacheKey=()=>'street-surface';
 mesh.material.onBeforeCompile=s=>{
  s.vertexShader='attribute vec2 edgeMetres;varying vec4 vStreet;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vStreet=vec4(transformed.xz,edgeMetres);`);
  // Negative for paint, positive for paving, 30+ for inferred track detail.
  // Dither the ballast shoulders and ends into the underlying aerial image.
  s.fragmentShader='varying vec4 vStreet;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 roadXZ=vStreet.xy;
   float pixel=length(fwidth(roadXZ)),z=vStreet.z,w=vStreet.w;
   ${asphaltFinish}
   float detail=1.-smoothstep(.075,.42,pixel);
   if(z<0.){
    float aa=max(.01,pixel*.38);
    float stripe=max(abs(z+10.)-.085,abs(mod(w,7.)-3.5)-1.4);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.66,.59),detail*(1.-smoothstep(-aa,aa,stripe)));
   }
   if(z>29.){
    detail=1.-smoothstep(.11,.56,pixel);
    float x=abs(z-31.78),aa=max(.008,pixel*.32);
    float coverage=vColor.r*(1.-(1.-vColor.g)*smoothstep(1.39,1.78,x));
    if(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))>=coverage)discard;
    float tie=max(x-1.29,abs(mod(w,.72)-.36)-.109);
    float rail=abs(x-.7175);
    vec3 bed=vec3(.174,.157,.132)*(1.+grit*detail*.72);
    bed=mix(bed,vec3(.084,.066,.052),detail*(1.-smoothstep(-aa,aa,tie)));
    bed=mix(bed,vec3(.10,.056,.036),detail*(1.-smoothstep(.072-aa,.072+aa,rail)));
    diffuseColor.rgb=mix(bed,vec3(.61,.58,.52),detail*(1.-smoothstep(.037-aa,.037+aa,rail)));
   }else if(z<=0.){
    ${crossingPaint}
   }else{
    float kerb=1.-smoothstep(.205,.225+pixel,z);
    float joint=1.-smoothstep(.005,.028+pixel,abs(z-.245));
    float row=(z-.245)/.43;
    float along=row<0.?w/1.02:w/.64+.5*mod(floor(row),2.);
    vec2 gap=abs(fract(vec2(along,row)+.5)-.5)*vec2(.64,.43);
    float seam=1.-smoothstep(.003,.013+pixel,min(gap.x,gap.y+kerb));
    float tint=fract(dot(floor(vec2(along,row)),vec2(.618,.387)))-.5;
    diffuseColor.rgb*=1.+.26*kerb+detail*(.12*tint-.32*seam-.46*joint);
   }`);
 };
 crossingUniform(mesh.material);
 litGround(mesh.material);mesh.receiveShadow=true;return mesh;
}
