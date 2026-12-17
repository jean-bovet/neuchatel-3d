import {unpackArchitecture,type PreparedPlace} from './architecture';
import {phone} from '../phone';

async function loadGround(url:URL,compressed:boolean){
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),12000);
 try{
  const response=await fetch(url,{signal:controller.signal,cache:import.meta.env.PROD?'force-cache':'default'});
  if(!response.ok||!response.body)throw Error('Ground data unavailable');
  const data=compressed?new Response(response.body.pipeThrough(new DecompressionStream('gzip'))):response;
  return unpackArchitecture(await data.arrayBuffer(),[]);
 }catch{
  return undefined;
 }finally{clearTimeout(timeout);}
}

async function phoneGround(){
 if(typeof DecompressionStream==='function'){
  const packed=await loadGround(new URL('../../.generated/ground.pack',import.meta.url),true);
  if(packed)return packed;
 }
 // If both downloads fail, createPlaces generates ground locally.
 return loadGround(new URL('../../.generated/ground.bin',import.meta.url),false);
}

// Run alongside map loading. If the archive would hold up the first view,
// terminate the worker and use the same generators as the development build.
export function prepareArchitecture(){
 if(phone){
  const ground=phoneGround();
  return ()=>ground;
 }
 let worker:Worker|undefined;
 // A cancelled archive cannot be reused from the HTTP cache. On a slow
 // connection prefer local generation for an hour after losing the race.
 const archive=new URL('../../.generated/architecture.pack',import.meta.url);
 const key='city-architecture-timeout';
 function recentlyTimedOut(){
  try{
   const entry=JSON.parse(localStorage.getItem(key)??'null');
   return entry?.path===archive.pathname&&Date.now()<entry.until;
  }catch{return false;}
 }
 const start=performance.now();
 type Result={places:Record<string,PreparedPlace>;bytes:number};
 const task=new Promise<Result|null>(resolve=>{
  const liveEditing=import.meta.env.DEV&&new URLSearchParams(location.search).get('performance')!=='1';
  if(liveEditing||typeof DecompressionStream!=='function'||(import.meta.env.PROD&&recentlyTimedOut()))return resolve(null);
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
    timer=window.setTimeout(()=>{
     if(import.meta.env.PROD){
      try{localStorage.setItem(key,JSON.stringify({path:archive.pathname,until:Date.now()+3600000}));}
      catch{ /* Storage is optional. */ }
     }
     resolve(undefined);
    },budget);
   })]);
  }finally{clearTimeout(timer);worker?.terminate();}
 };
}
