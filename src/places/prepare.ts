import type {PreparedPlace} from './architecture';

// Run alongside map loading. If the archive would hold up the first view,
// terminate the worker and use the same generators as the development build.
export function prepareArchitecture(){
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
