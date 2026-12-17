import {Box3,PerspectiveCamera,Raycaster,Vector2,Vector3} from 'three';
import type {BuildingManifest,BuildingRecord} from './buildingTypes';
import type {Stop} from './stories';

type View={position:number[],target:number[],fov?:number};
export function storyPicker({data,buffer}:{data:BuildingManifest,buffer:ArrayBuffer},
 views:Record<string,View>,stops:Stop[],groundDistance:(origin:Vector3,direction:Vector3)=>number|undefined){
 // Use the same surveyed shells as the renderer. Reject whole buildings before
 // testing triangles, including non-featured buildings that can block a pick.
 const positions=(key:'walls'|'roofs')=>{
  const {offset,count}=data.meshes[key].positions;
  return new Float32Array(buffer,offset,count);
 };
 const vertices={walls:positions('walls'),roofs:positions('roofs')};
 const caster=new Raycaster(),box=new Box3(),a=new Vector3(),b=a.clone(),c=a.clone(),hit=a.clone();
 function nearest(camera:PerspectiveCamera,x:number,y:number,limit:number){
  caster.setFromCamera(new Vector2(x,y),camera);
  const ray=caster.ray;
  let result:BuildingRecord|undefined;
  for(const building of data.buildings){
   box.min.fromArray(building.bounds);box.max.fromArray(building.bounds,3);
   if(!ray.intersectsBox(box))continue;
   for(const key of ['walls','roofs'] as const){
    const {firstVertex,vertexCount}=building.meshes[key],v=vertices[key];
    for(let i=3*firstVertex;i<3*(firstVertex+vertexCount);i+=9){
     if(!ray.intersectTriangle(a.fromArray(v,i),b.fromArray(v,i+3),c.fromArray(v,i+6),false,hit))continue;
     const distance=ray.origin.distanceTo(hit);
     if(distance<limit){limit=distance;result=building;}
    }
   }
  }
  return result&&limit<(groundDistance(ray.origin,ray.direction)??Infinity)?result:undefined;
 }
 // Street views look between façades. Sample both sides in a square
 // projection so that the featured shells are independent of screen width.
 const featured=new Map<BuildingRecord,Stop>();
 for(const id of stops){
  const view=views[id],camera=new PerspectiveCamera(view.fov,1);
  camera.position.fromArray(view.position);camera.lookAt(new Vector3().fromArray(view.target));camera.updateMatrixWorld();
  for(const x of [0,-.6,.6]){
   const building=nearest(camera,x,0,Math.max(25,camera.position.distanceTo(new Vector3().fromArray(view.target))*1.5));
   if(building)featured.set(building,id);
  }
 }
 return (camera:PerspectiveCamera,x:number,y:number)=>{
  const building=nearest(camera,x,y,Infinity);
  return building&&featured.get(building);
 };
}

export function onStoryTap(canvas:HTMLCanvasElement,enabled:()=>boolean,pick:(x:number,y:number)=>void){
 let start:PointerEvent|undefined,timer:number;
 function cancel(){start=undefined;clearTimeout(timer);}
 canvas.addEventListener('pointerdown',e=>{
  cancel();
  if(enabled()&&e.isPrimary&&!e.button&&!e.altKey&&!e.ctrlKey&&!e.metaKey)start=e;
 });
 function check(e:PointerEvent){
  if(start&&(start.pointerId!==e.pointerId||Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>=(e.pointerType==='touch'?5:2)))cancel();
 }
 canvas.addEventListener('pointermove',check);
 canvas.addEventListener('pointercancel',cancel);
 canvas.addEventListener('lostpointercapture',()=>{if(start)cancel();});
 canvas.addEventListener('wheel',cancel);
 canvas.addEventListener('dblclick',cancel);
 canvas.addEventListener('pointerup',e=>{
  check(e);
  if(start&&e.timeStamp-start.timeStamp<500){
   const rect=canvas.getBoundingClientRect();
   timer=window.setTimeout(()=>{
    if(enabled())pick(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
   },340);
  }
  start=undefined;
 });
 return cancel;
}
