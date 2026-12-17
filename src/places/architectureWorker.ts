import {unpackArchitecture} from './architecture';

async function prepare(){
 const url=import.meta.env.VITE_PHONE_DETAIL==='1'&&self.name==='osterwald'
  ?new URL('../../.generated/osterwald.pack',import.meta.url)
  :import.meta.env.VITE_PHONE_DETAIL==='1'&&self.name==='esplanade'
  ?new URL('../../.generated/esplanade.pack',import.meta.url)
  :import.meta.env.VITE_PORT_PILOT==='1'&&self.name==='harbour'
  ?new URL('../../.generated/harbour.pack',import.meta.url)
  :new URL('../../.generated/architecture.pack',import.meta.url);
 const response=await fetch(url,{cache:'force-cache'});
 if(!response.ok||!response.body)throw Error('Missing architecture');
 const raw=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const transfer:ArrayBuffer[]=[];
 const places=unpackArchitecture(raw,transfer);
 if(import.meta.env.VITE_PORT_PILOT==='1'&&self.name==='harbour'&&
    transfer.reduce((sum,b)=>sum+b.byteLength,0)>20_000_000)throw Error('Harbour buffer limit');
 const request=performance.getEntriesByName(response.url,'resource')[0] as PerformanceResourceTiming|undefined;
 self.postMessage({places,bytes:request?.transferSize??0},{transfer});
}
prepare().catch(()=>self.postMessage(null));
