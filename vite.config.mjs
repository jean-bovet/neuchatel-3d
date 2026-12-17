import {defineConfig} from 'vite';
import sharp from 'sharp';

// Three embeds the SMAA area lookup table in the pass. Keep it inline so
// antialiasing never needs another request. Every channel is shader data.
export default defineConfig({
 plugins:[{
  name:'lossless-smaa',
  apply:'build',
  async transform(code,id){
   if(!id.endsWith('/postprocessing/SMAAPass.js'))return;
   const png=code.match(/data:image\/png;base64,([A-Za-z0-9+/=]+)/);
   if(!png)return;
   try{
    const original=sharp(Buffer.from(png[1],'base64'));
    const webp=await original.clone().webp({lossless:true,effort:6}).toBuffer();
    const decoded=sharp(webp);
    const a=await original.raw().toBuffer({resolveWithObject:true});
    const b=await decoded.raw().toBuffer({resolveWithObject:true});
    if(a.info.width!==b.info.width||a.info.height!==b.info.height||!a.data.equals(b.data))
     throw Error('SMAA pixel mismatch');
    const uri='data:image/webp;base64,'+webp.toString('base64');
    if(uri.length<png[0].length)return {code:code.replace(png[0],uri),map:null};
   }catch(error){
    this.warn('Keeping original SMAA texture: '+error.message);
   }
  }
 }]
});
