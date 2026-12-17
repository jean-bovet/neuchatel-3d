import {unpackArchitecture} from './architecture';

async function prepare(){
 const response=await fetch(new URL('../../.generated/architecture.pack',import.meta.url),{cache:'force-cache'});
 if(!response.ok||!response.body)throw Error('Missing architecture');
 const raw=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const transfer:ArrayBuffer[]=[];
 const places=unpackArchitecture(raw,transfer);
 const request=performance.getEntriesByName(response.url,'resource')[0] as PerformanceResourceTiming|undefined;
 self.postMessage({places,bytes:request?.transferSize??0},{transfer});
}
prepare().catch(()=>self.postMessage(null));
