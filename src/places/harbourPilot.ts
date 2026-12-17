import {Box3,Group,InstancedMesh,Mesh,type Object3D,type PerspectiveCamera} from 'three';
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
 const box=new Box3();
 let main:Group|undefined,worker:Worker|undefined,frame=0,timer=0;
 let near=false,wanted=false,failed=false;
 function stop(){
  worker?.terminate();
  worker=undefined;
  clearTimeout(timer);
  cancelAnimationFrame(frame);
  frame=0;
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
    // One merged group per animation frame. The next render uploads its
    // buffers before the second group is attached.
    frame=requestAnimationFrame(()=>{
     const kit=new Kit(g,detail);
     main=kit.build('harbour',night,pool);
     parent.add(main);
     fallback.visible=false;
     refresh();
     frame=requestAnimationFrame(()=>{
      frame=0;
      const group=kit.close!.build('harbour fittings',night,pool);
      fittings.add(group);
      box.setFromObject(group);
      near=true;
      refresh();
      performance.measure('harbour-attached',{start});
     });
    });
   };
  }catch{fail();}
 }
 return (camera:PerspectiveCamera,maximum:boolean,moving:boolean)=>{
  const {x,y,z}=camera.position;
  const distance=Math.hypot(x-405,y,z+30);
  const enter=phone?215:520;
  if(distance>enter+(wanted?55:0)){
   if(!wanted)return;
   wanted=failed=false;
   stop();
   if(main){
    retire(main);
    main=undefined;
    if(fittings.children.length)retire(fittings.children[0]);
    fallback.visible=true;
    refresh();
   }
   return;
  }
  wanted=true;
  if(!main&&!worker&&!frame&&!failed)request();
  if(!phone&&fittings.children.length){
   const d=box.distanceToPoint(camera.position)*Math.tan(camera.fov*Math.PI/360)/.445;
   near=d<(near?240:215);
   fittings.visible=maximum||(moving?d<(fittings.visible?135:115):near);
  }
 };
}
