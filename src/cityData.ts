/// <reference types="vite/client" />
import packed from './packed.json';

// The development server reads the editable originals. Built copies work
// with plain static file hosting, including the local network preview.
export async function cityData(path:string){
 if(import.meta.env.PROD&&typeof DecompressionStream==='function'&&
    path.startsWith('/data/')&&packed.includes(path.slice(6))){
  const response=await fetch(path+'.pack');
  if(response.ok&&response.body&&!response.headers.get('content-type')?.includes('text/html')){
   return new Response(response.body.pipeThrough(new DecompressionStream('gzip')));
  }
 }
 return fetch(path);
}
