import {unpackArchitecture,type PreparedPlace} from './architecture';
import {phone} from '../phone';

async function phoneGround(){
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),12000);
 try{
  const response=await fetch(new URL('../../.generated/ground.bin',import.meta.url),{signal:controller.signal});
  if(!response.ok)throw Error('Ground data unavailable');
  return unpackArchitecture(await response.arrayBuffer(),[]);
 }catch{
  // createPlaces can also generate the ground locally.
  return undefined;
 }finally{clearTimeout(timeout);}
}

// Run alongside map loading. If the archive would hold up the first view,
// terminate the worker and use the same generators as the development build.
export function prepareArchitecture(){
 if(phone){
  const ground=phoneGround();
  return ()=>ground;
 }
 let worker:Worker|undefined;
 const start=performance.now();
 type Result={places:Record<string,PreparedPlace>;bytes:number};
 const task=new Promise<Result|null>(resolve=>{
  const liveEditing=import.meta.env.DEV&&new URLSearchParams(location.search).get('performance')!=='1';
  if(liveEditing||typeof DecompressionStream!=='function')return resolve(null);
  try{
   worker=new Worker(new URL('./architectureWorker.ts',import.meta.url),{type:'module'});
   worker.onmessage=({data})=>resolve(data);
   worker.onmessageerror=()=>resolve(null);
   worker.onerror=event=>{event.preventDefault();resolve(null);};
  }catch{resolve(null);}
 }).then(result=>{
  worker?.terminate();
  if(result)performance.measure('city-architecture',{start,detail:{bytes:result.bytes,count:Object.keys(result.places).length}});
  return result?.places;
 });
 return async()=>{
  let timer:number|undefined;
  try{
   // Allow a slower CPU more time, bounded even on a stalled connection.
   const budget=Math.min(1200,Math.max(250,(performance.now()-start)*.15));
   return await Promise.race([task,new Promise<undefined>(resolve=>{
    timer=window.setTimeout(()=>resolve(undefined),budget);
   })]);
  }finally{clearTimeout(timer);worker?.terminate();}
 };
}
