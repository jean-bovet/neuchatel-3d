import {Box3,Frustum,Group,InstancedMesh,Matrix4,Mesh,Quaternion,Vector3,type Object3D,type PerspectiveCamera} from 'three';
import type {Geography} from '../geography';
import type {PreparedPlace} from './architecture';
import {Kit,type PlaceFinishes} from './kit';
import {harbourDecks} from './harbour';

// No inactive mesh cache. The HTTP cache can reuse the hashed transfer.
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
 let near=false,failed=false,lastMove=0,fov=0;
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
    if(!detail?.batches.solid||!detail.close?.batches.solid||!detail.rocks)return fail();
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
    retire(main);
    main=undefined;
    if(fittings.children.length)retire(fittings.children[0]);
    fallback.visible=true;
    refresh();
   }
   return;
  }
  const remaining=lastMove+pause-now;
  if(explicit||remaining<=0){
   if(!main&&!pending&&!worker&&!failed){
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
  // Commit one group per actual city render, also when the viewer was asleep.
  if(pending){
   kit=new Kit(g,pending);
   pending=undefined;
   main=kit.build('harbour',night,pool);
   parent.add(main);
   fallback.visible=false;
   refresh();
  }else if(kit){
   const group=kit.close!.build('harbour fittings',night,pool);
   kit=undefined;
   fittings.add(group);
   box.setFromObject(group);
   near=true;
   refresh();
   performance.measure('harbour-attached',{start:started});
  }
  if(!phone&&fittings.children.length){
   const d=box.distanceToPoint(camera.position)*Math.tan(camera.fov*Math.PI/360)/.445;
   near=d<(near?240:215);
   fittings.visible=maximum||(moving?d<(fittings.visible?135:115):near);
  }
 };
}
