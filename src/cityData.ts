/// <reference types="vite/client" />
import packed from './packed.json';

// Time parsing independently of network transfer and streaming decompression.
export async function cityJson<T>(path:string):Promise<T>{
 const response=await cityData(path);
 if(!response.ok)throw Error('Missing city data for '+path);
 const text=await response.text();
 const start=performance.now();
 const value=JSON.parse(text);
 performance.measure('city-json-decode',{start});
 return value;
}

// The development server reads the editable originals. Built copies work
// with plain static file hosting, including the local network preview.
export async function cityData(path:string){
 if(import.meta.env.PROD&&typeof DecompressionStream==='function'&&
    path.startsWith('/data/')&&packed.includes(path.slice(6))){
  try{
   const response=await fetch(path+'.pack');
   if(response.ok&&response.body&&!response.headers.get('content-type')?.includes('text/html')){
    // Gzip errors can surface only when the last chunk is read.
    const decoded=response.body.pipeThrough(new DecompressionStream('gzip'));
    return new Response(await new Response(decoded).blob());
   }
  }catch{
   // A failed transfer or damaged archive can still have a usable plain copy.
  }
 }
 return fetch(path);
}
