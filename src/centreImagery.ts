import * as THREE from 'three';

// The hill and terrain share one 4K texture. Ground and roofs also share
// the centre image. Decode before WebGL upload, including the Y flip.
const photos=new Map<string,THREE.Texture>();
export function cityPhoto(url:string){
 const cached=photos.get(url);
 if(cached)return cached;
 const texture=new THREE.Texture();
 texture.name=url;
 texture.colorSpace=THREE.SRGBColorSpace;
 texture.anisotropy=8;
 photos.set(url,texture);
 const assign=(image:ImageBitmap|HTMLImageElement)=>{
  texture.image=image;
  texture.needsUpdate=true;
 };
 const fallback=()=>new THREE.ImageLoader().load(url,assign);
 if(typeof createImageBitmap==='function'){
  new THREE.ImageBitmapLoader().setOptions({imageOrientation:'flipY',premultiplyAlpha:'none'})
   .load(url,assign,undefined,fallback);
 }else fallback();
 return texture;
}
export const centreImagery=()=>cityPhoto('/data/centre.jpg');
export const cityImagery=()=>cityPhoto('/data/orthophoto-4k.jpg');
