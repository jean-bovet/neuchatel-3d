import * as THREE from 'three';
import {packColors,packNormals} from './vertexStorage';
import {trimTerrain} from './terrainRange';
import type {CameraGround} from './cameraGround';
import {network,type Audit} from './places/network';
import {nearbyPavements} from './places/pavements';
import {partialCentre} from './places/centralRoads';
import {litGround} from './cityLight';
import {asphaltFinish} from './places/ground';
import {inside} from './geography';
import {centreImagery,cityImagery,cityPhoto} from './centreImagery';
import {sampleHeight,type Geography,type TerrainGrid} from './geography';
export function createTerrain(g:Geography,ground:CameraGround){
 const group=new THREE.Group();
 const districts=new Map<TerrainGrid,THREE.BufferGeometry>();
 const texture=cityImagery();
 const material=new THREE.MeshStandardMaterial({map:texture,roughness:1});
 const centre=centreImagery();
 const evole=cityPhoto('/data/evole.webp');
 const rochette=cityPhoto('/data/rochette.webp');
 const gare=cityPhoto('/data/gare.jpg');
 material.onBeforeCompile=s=>{
  s.uniforms.gare={value:gare};
  s.uniforms.evole={value:evole};s.uniforms.rochette={value:rochette};
  s.uniforms.centre={value:centre};
  // The terrain is in world coordinates. Interpolate grade from the shared
  // survey normals to keep the treatment continuous across tile edges.
  s.vertexShader='varying float bank;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nbank=1.-smoothstep(.72,.98,normal.y);');
  s.fragmentShader='varying float bank;uniform sampler2D centre,gare,evole,rochette;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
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
   // Blend aerial greens into fine ground cover at pedestrian distances.
   // Limit the effect to resolved detail so it cannot shimmer in panoramas.
   vec3 ground=diffuseColor.rgb;
   float leaf=smoothstep(.009,.065,ground.g-max(ground.r,ground.b));
   float closeUp=1.-smoothstep(.04,.46,length(fwidth(local)));
   vec2 patchCell=floor(local*8.);
   float fleck=fract(52.982*fract(dot(patchCell,vec2(.06711,.00584))));
   float lit=.82+.27*fleck+.065*sin(local.x*.81+sin(local.y*1.3));
   vec3 grass=mix(vec3(.133,.205,.067),vec3(.096,.133,.049),bank)*lit*(.8+ground.g);
   diffuseColor.rgb=mix(ground,grass,(.57+.19*bank)*leaf*closeUp);
  `);
 };
 material.customProgramCacheKey=()=>'central-ortho';
 litGround(material);
 function grid(t:TerrainGrid,core:boolean,surface=material){
  const geo=new THREE.PlaneGeometry(t.width,t.depth,t.columns-1,t.rows-1);geo.rotateX(-Math.PI/2);
  const p=geo.attributes.position,uv=geo.attributes.uv;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)+t.minX+t.width/2,z=p.getZ(i)+t.minZ+t.depth/2;
   const height=core?sampleHeight(g,x,z,true):t.waterMask?.[i]?Math.min(t.heights[i]-429,-.7):t.heights[i]-429;
   p.setXYZ(i,x,height,z);uv.setXY(i,(x+3000)/6000,1-(z+2500)/5000);
  }
  ground.add(t,p.array);
  const inset=core?g.hill:g.coreTerrain;
  if(inset){
   const old=geo.index!,index:number[]=[];
   for(let i=0;i<old.count;i+=3){
    const a=old.getX(i),b=old.getX(i+1),d=old.getX(i+2);
    const x=(p.getX(a)+p.getX(b)+p.getX(d))/3,z=(p.getZ(a)+p.getZ(b)+p.getZ(d))/3;
    if(x>inset.minX&&x<inset.minX+inset.width&&z>inset.minZ&&z<inset.minZ+inset.depth)continue;
    if(!core&&g.districts?.some(tile=>inside(tile,x,z)))continue;
    index.push(a,b,d);
   }
   geo.setIndex(index);
  }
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
  litGround(local);local.customProgramCacheKey=()=>'district';
  grid(tile,true,local);
 }
 grid(g.terrain,false);if(g.coreTerrain)grid(g.coreTerrain,true);return {group,districts};
}
// Intersect the two offset edges once per vertex. A bounded mitre keeps
// short switchbacks from developing spikes at acute turns.
export function roadOffsets(points:number[][],width:number){
 const normals=points.slice(1).map(([x,z],i)=>{
  const [a,b]=points[i],l=Math.hypot(x-a,z-b)||1;
  return [(b-z)/l,(x-a)/l];
 });
 return points.map((_,i)=>{
  const a=normals[i-1]??normals[0],b=normals[i]??a;
  const dot=a[0]*b[0]+a[1]*b[1];
  if(dot<-.88)return [a[0]*width,a[1]*width];
  const scale=width/Math.max(1+dot,.59);
  return [(a[0]+b[0])*scale,(a[1]+b[1])*scale];
 });
}
export function createRoads(g:Geography,ground:CameraGround,audit?:Audit){
 const positions:number[]=[],colors:number[]=[],edges:number[]=[],indices:number[]=[];
 const {ways,mesh,radii}=network(g,ground,{positions,colors,edges,indices},audit);
 // Share just the diagonal of each quad. Keep independent normals and
 // paving coordinates across road edges, bends and changes of material.
 function quad(){
  const i=positions.length/3;
  indices.push(i,i+1,i+2,i+2,i+1,i+3);
 }
 for(const road of g.roads||[]){
  if(road.id===31976953)continue; // Rue de la Treille has a full-width surface.
  if(road.id!==undefined&&g.surfaceAreaIds?.has(road.id))continue;
  if((road.tunnel&&road.tunnel!=='no')||(road.bridge&&road.bridge!=='no'))continue;
  if(road.points.length<2)continue;
  const walking=/foot|path|pedestrian|steps/.test(road.kind);
  const width=walking?1:/primary|secondary/.test(road.kind)?3.5:road.kind==='tertiary'?3:road.kind==='residential'?2.63:2.1;
  const color=new THREE.Color(walking?0xa9a39a:0x646868);
  const offsets=roadOffsets(road.points,width);
  const mouths=g.streetMouths?.get(road.id!);
  let chainage=0;
  const pavement=/^(primary|secondary|tertiary|residential|living_street)$/.test(road.kind);
  for(let i=1;i<road.points.length;i++){
   // The painted junction sheet takes over at the service lane.
   if((road.id===35431604&&i>3)||(road.id===32795527&&i<=2))continue;
   // Keep the eastern connection to the district inset. The rest follows
   // the vineyard's terrain sheet in places/vines.
   if(road.id===156799908&&road.points[i-1][0]<-2340)continue;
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
   const head=walking?radii.get(String(from))??0:0,tail=walking?radii.get(String(to))??0:0;
   if(length<=head+tail)continue;
   const steps=Math.max(1,Math.ceil(length/(approach?2:local?3.1:10)));
   for(let step=0;step<steps;step++){
    const point=(s:number)=>{
     const t=(head+(length-head-tail)*s/steps)/length;
     return [THREE.MathUtils.lerp(from[0],to[0],t),THREE.MathUtils.lerp(from[1],to[1],t)];
    };
    const a=point(step),b=point(step+1),dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.01)continue;
    if(g.districts?.some(tile=>inside(tile,a[0],a[1],3)))continue;
    if(ways.has(road.id!)&&!partialCentre(road.id!,(a[0]+b[0])/2,(a[1]+b[1])/2))continue;
    // The mapped footway beside Rue du Plan crosses Charles-Knapp.
    // Keep its two approaches clear of the new asphalt.
    if(road.id===1396034731&&Math.hypot((a[0]+b[0])/2+104.08,(a[1]+b[1])/2+747)<3)continue;
    const edge=(s:number,axis:number)=>THREE.MathUtils.lerp(offsets[i-1][axis],offsets[i][axis],s/steps);
    const nx=edge(step,0),nz=edge(step,1),mx=edge(step+1,0),mz=edge(step+1,1);
    const pts=[[a[0]+nx,a[1]+nz],[a[0]-nx,a[1]-nz],[b[0]+mx,b[1]+mz],[b[0]-mx,b[1]-mz]];
    audit?.(road.id!,'legacy',l);
    quad();
    for(let j=0;j<4;j++){
     const [x,z]=pts[j];positions.push(x,sampleHeight(g,x,z)+.18,z);
     colors.push(color.r,color.g,color.b);edges.push(0,0);
    }
    if(pavement&&local)for(const sign of [1,-1]){
     if(mouths?.some(([x,z])=>Math.hypot((a[0]+b[0]+sign*(nx+mx))/2-x,
      (a[1]+b[1]+sign*(nz+mz))/2-z)<3.2))continue;
     const depth=road.kind==='residential'?1.26:1.53;
     quad();
     for(let j=0;j<4;j++){
      const s=sign*(1+(j%2?depth:-.055)/width);
      const x=j<2?a[0]+nx*s:b[0]+mx*s,z=j<2?a[1]+nz*s:b[1]+mz*s;
      positions.push(x,sampleHeight(g,x,z)+.14,z);
      colors.push(.425,.398,.347);
      edges.push(j%2?depth+.055:.001,start+length*(step+(j<2?0:1))/steps);
     }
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
 roads.add(mesh);
 return Object.assign(roads,{updatePavements:nearbyPavements(mesh)});
}

export function streetMesh(geo:THREE.BufferGeometry){
 const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide}));
 mesh.material.customProgramCacheKey=()=>'street-surface';
 mesh.material.onBeforeCompile=s=>{
  s.vertexShader='attribute vec2 edgeMetres;varying vec4 vStreet;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vStreet=vec4(transformed.xz,edgeMetres);`);
  s.fragmentShader='varying vec4 vStreet;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 st=vStreet.xy;
   float pixel=length(fwidth(st));
   vec2 roadXZ=st;
   ${asphaltFinish}
   float detail=1.-smoothstep(.075,.42,pixel);
   // Negative transverse coordinates flag a divided paintable ribbon.
   if(vStreet.z<0.){
    float aa=max(.01,pixel*.38);
    float stripe=max(abs(vStreet.z+10.)-.085,abs(mod(vStreet.w,7.)-3.5)-1.4);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.66,.59),detail*(1.-smoothstep(-aa,aa,stripe)));
   }
   if(vStreet.z>0.){
    float kerb=1.-smoothstep(.205,.225+pixel,vStreet.z);
    float joint=1.-smoothstep(.005,.028+pixel,abs(vStreet.z-.245));
    // Lay stone courses parallel to each road, including around bends.
    float row=(vStreet.z-.245)/.43;
    float along=row<0.?vStreet.w/1.02:vStreet.w/.64+.5*mod(floor(row),2.);
    vec2 gap=abs(fract(vec2(along,row)+.5)-.5)*vec2(.64,.43);
    float seam=1.-smoothstep(.003,.013+pixel,min(gap.x,gap.y+kerb));
    float tint=fract(dot(floor(vec2(along,row)),vec2(.618,.387)))-.5;
    diffuseColor.rgb*=1.+.26*kerb+detail*(.12*tint-.32*seam-.46*joint);
   }`);
 };
 litGround(mesh.material);mesh.receiveShadow=true;return mesh;
}
