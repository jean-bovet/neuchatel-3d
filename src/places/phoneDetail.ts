import type {PreparedPlace} from './architecture';

// Keep at most one extra set of buffers until the next nearby-place update.
// Only that update may schedule attachment, after rechecking the camera.
export function phoneDetail(refresh:()=>void){
 const failed=new Set<string>();
 let pending:{id:string;worker:Worker;timer:number;place?:PreparedPlace}|undefined;
 function stop(){
  if(!pending)return;
  clearTimeout(pending.timer);
  pending.worker.terminate();
  pending=undefined;
 }
 function retain(nearest:{id:string}[]){
  if(pending&&!nearest.some(p=>p.id===pending?.id))stop();
 }
 // null means wait for the worker, undefined selects live construction.
 function take(id:string):PreparedPlace|null|undefined{
  if((id!=='osterwald'&&id!=='esplanade')||failed.has(id))return;
  if(pending){
   if(pending.id!==id||!pending.place)return null;
   const place=pending.place;
   stop();
   return place;
  }
  try{
   const worker=new Worker(new URL('./architectureWorker.ts',import.meta.url),{type:'module',name:id});
   function finish(place?:PreparedPlace){
    if(pending?.worker!==worker)return;
    if(place){
     clearTimeout(pending.timer);
     worker.terminate();
     pending.place=place;
    }else{
     failed.add(id);
     stop();
    }
    refresh();
   }
   pending={id,worker,timer:window.setTimeout(()=>finish(),4000)};
   worker.onmessage=event=>finish(event.data?.places?.[id]);
   worker.onmessageerror=()=>finish();
   worker.onerror=event=>{event.preventDefault();finish();};
   return null;
  }catch{
   failed.add(id);
   return;
  }
 }
 return {retain,take};
}
