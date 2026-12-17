import {Box3,Frustum,Group,InstancedMesh,Matrix4,Mesh,Quaternion,Vector3,type Object3D,type PerspectiveCamera} from 'three';
import type {Geography} from '../geography';
import type {PreparedPlace} from './architecture';
import {Kit,type PlaceFinishes} from './kit';
import {harbourDecks} from './harbour';

// Each primitive references only its own vertices. Retain the same arrays
// and colour encoding. Rebase the second index view exactly once.
function split(place:PreparedPlace){
 const [v,i]=place.split!;
 const {position,normal,color,index}=place.batches.solid;
 const tail={position:position.subarray(v*3),normal:normal.subarray(v*3),
  color:color.subarray(v*3),index:index.subarray(i)};
 for(let j=0;j<tail.index.length;j++)tail.index[j]-=v;
 place.batches.solid={position:position.subarray(0,v*3),normal:normal.subarray(0,v*3),
  color:color.subarray(0,v*3),index:index.subarray(0,i)};
 return {batches:{solid:tail},trees:[],lamps:[]};
}

// Attribute and index storage, including the capacity of the instanced rocks.
function meshBytes(...groups:Group[]){
 const buffers=new Set<ArrayBufferLike>();
 for(const group of groups)group.traverse(o=>{
  if(!(o instanceof Mesh))return;
  const instances=o instanceof InstancedMesh?[o.instanceMatrix,o.instanceColor]:[];
  for(const attr of [...Object.values(o.geometry.attributes),o.geometry.index,...instances]){
   if(attr?.array)buffers.add(attr.array.buffer);
  }
 });
 let bytes=0;
 for(const buffer of buffers)bytes+=buffer.byteLength;
 return bytes;
}

export function harbourPilot(g:Geography,parent:Object3D,night:{value:number},pool:PlaceFinishes,phone:boolean,refresh:()=>void){
 const decks=new Kit(g);
 harbourDecks(decks);
 const fallback=decks.build('Harbour decks',night,pool);
 // A stable reflection exclusion, even when the fittings come and go.
 const fittings=new Group();
 fittings.name='harbour fittings';
 parent.add(fallback,fittings);
 const box=new Box3(),bounds=new Box3().setFromObject(fallback);
 const frustum=new Frustum(),projection=new Matrix4();
 const eye=new Vector3(),rotation=new Quaternion();
 const pause=Number(new URLSearchParams(location.search).get('portPause')??150);
 let main:Group|undefined,worker:Worker|undefined,timer=0,alarm=0;
 let pending:PreparedPlace|undefined,kit:Kit|undefined;
 let bodyTail:PreparedPlace|undefined,fineTail:PreparedPlace|undefined;
 let near=false,failed=false,lastMove=0,fov=0;
 let cached:{body:Group;fine:Group;until:number}|undefined,expiry=0;
 function expire(){
  if(!cached)return;
  clearTimeout(expiry);
  retire(cached.body);
  retire(cached.fine);
  cached=undefined;
  performance.mark('harbour-expired');
 }
 function release(body:Group){
  const fine=fittings.children[0] as Group|undefined;
  if(fine&&!fineTail){
   const bytes=meshBytes(body,fine);
   if(bytes<=21_000_000){
    body.removeFromParent();
    fine.removeFromParent();
    cached={body,fine,until:performance.now()+8000};
    expiry=window.setTimeout(expire,8000);
    performance.mark('harbour-cached',{detail:bytes});
    return;
   }
   retire(fine);
  }
  if(fine&&fineTail)retire(fine);
  bodyTail=fineTail=undefined;
  retire(body);
 }
 function stop(){
  worker?.terminate();
  worker=undefined;
  clearTimeout(timer);
  clearTimeout(alarm);
  pending=undefined;
  kit=undefined;
 }
 function retire(group:Object3D){
  group.removeFromParent();
  group.traverse(object=>{
   if(!(object instanceof Mesh))return;
   object.geometry.dispose();
   // Only the riprap owns a private material. All finishes are shared.
   if(object instanceof InstancedMesh){object.material.dispose();object.dispose();}
  });
 }
 function request(){
  const start=performance.now();
  function fail(){
   stop();
   failed=true;
   performance.measure('harbour-failed',{start});
  }
  try{
   const task=worker=new Worker(new URL('./architectureWorker.ts',import.meta.url),{type:'module',name:'harbour'});
   timer=window.setTimeout(fail,8000);
   task.onerror=e=>{e.preventDefault();if(worker===task)fail();};
   task.onmessageerror=()=>{if(worker===task)fail();};
   task.onmessage=({data})=>{
    if(worker!==task)return;
    const detail:PreparedPlace|undefined=data?.places?.harbour;
    if(!detail?.split||!detail.close?.split||!detail.rocks)return fail();
    stop();
    pending=detail;
    refresh();
   };
  }catch{fail();}
 }
 let started=0;
 return (camera:PerspectiveCamera,maximum:boolean,moving:boolean,destination:string|undefined,navigating:boolean)=>{
  const now=performance.now();
  const scripted=destination!==undefined;
  const explicit=scripted&&['harbour','port','pontons','portquay','portplace','portwater','portterrace'].includes(destination);
  // Accumulate sub-threshold damping. Shadow redraws can mask the moving flag.
  const changed=eye.distanceToSquared(camera.position)>.01||
   Math.abs(rotation.dot(camera.quaternion))<.9999999||Math.abs(fov-camera.fov)>.03;
  if(scripted||changed){
   eye.copy(camera.position);
   rotation.copy(camera.quaternion);
   fov=camera.fov;
   lastMove=now;
  }
  // Require a visible basin and a 7 m boat spanning roughly 2% of view height.
  const span=2*bounds.distanceToPoint(camera.position)*Math.tan(camera.fov*Math.PI/360);
  const visible=parent.visible&&span<(main?390:350)&&
   frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)).intersectsBox(bounds);
  if(!explicit&&(scripted||!visible||changed&&(moving||navigating))){
   failed=false;
   stop();
   if(visible&&!scripted)alarm=window.setTimeout(refresh,pause);
   if(main){
    release(main);
    main=undefined;
    fallback.visible=true;
    refresh();
   }
   return;
  }
  const remaining=lastMove+pause-now;
  if(explicit||remaining<=0){
   if(cached&&now>=cached.until)expire();
   if(!main&&!pending&&!worker&&!failed&&!cached){
    started=now;
    request();
   }
  }
  if(scripted)return;
  if(remaining>0){
   clearTimeout(alarm);
   alarm=window.setTimeout(refresh,Math.ceil(remaining));
   return;
  }
  // Commit at most half of a solid per actual city render.
  if(cached){
   clearTimeout(expiry);
   main=cached.body;
   parent.add(main);
   fittings.add(cached.fine);
   cached=undefined;
   fallback.visible=false;
   refresh();
   performance.mark('harbour-reused');
  }else if(pending){
   bodyTail=split(pending);
   fineTail=split(pending.close!);
   kit=new Kit(g,pending);
   pending=undefined;
   main=kit.build('harbour',night,pool);
   parent.add(main);
   fallback.visible=false;
   refresh();
  }else if(bodyTail){
   const tail=new Kit(g,bodyTail).build('harbour second',night,pool);
   main!.add(...tail.children);
   bodyTail=undefined;
   refresh();
  }else if(kit){
   const group=kit.close!.build('harbour fittings first',night,pool);
   kit=undefined;
   fittings.add(group);
   refresh();
  }else if(fineTail){
   const group=fittings.children[0];
   const tail=new Kit(g,fineTail).build('harbour fittings',night,pool);
   group.add(...tail.children);
   group.name='harbour fittings';
   fineTail=undefined;
   box.setFromObject(group);
   near=true;
   refresh();
   performance.measure('harbour-attached',{start:started});
  }
  if(!phone&&fittings.children.length&&!fineTail){
   const d=box.distanceToPoint(camera.position)*Math.tan(camera.fov*Math.PI/360)/.445;
   near=d<(near?240:215);
   fittings.visible=maximum||(moving?d<(fittings.visible?135:115):near);
  }
 };
}
