import * as THREE from 'three';
import {lessMemory} from './switches';

// Static vertex data is read once, by its upload to the graphics chip. Free
// the page's copy then. Bounds are computed first because culling and boxes
// read them later. Dynamic attributes (bus doors) keep their arrays, and so
// does anything already drawn when it is marked. A lost graphics context
// reloads the page, so nothing is uploaded twice. An empty array of the same
// type stays, so the format and count remain readable.
const marked=new WeakSet<THREE.BufferGeometry>(),kept=new WeakSet<object>();
// Arrays that other code reads itself (the ground heights) stay: freeing
// the attribute's reference would save nothing.
export function keepArray(array:object){kept.add(array);}
function release(this:THREE.BufferAttribute){
 this.array=new (this.array.constructor as new(length:number)=>THREE.TypedArray)(0);
}
export function releaseArraysAfterUpload(root:THREE.Object3D){
 if(!lessMemory)return;
 root.traverse(object=>{
  const geometry=(object as THREE.Mesh).geometry;
  if(!geometry?.isBufferGeometry||marked.has(geometry)||!geometry.attributes.position)return;
  marked.add(geometry);
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  if(!geometry.boundingSphere)geometry.computeBoundingSphere();
  for(const attribute of [geometry.index,...Object.values(geometry.attributes)])
   if(attribute instanceof THREE.BufferAttribute&&attribute.usage===THREE.StaticDrawUsage&&!kept.has(attribute.array))
    attribute.onUpload(release);
 });
}

// Once uploaded, the graphics chip holds the picture: free the decoded photo
// or the canvas. Nothing redraws these textures after their first upload.
// Only the size stays, for reports.
export function releaseImageAfterUpload<T extends THREE.Texture>(texture:T){
 if(lessMemory)texture.onUpdate=()=>{
  const image=texture.image as {width:number;height:number;close?():void};
  texture.image={width:image.width,height:image.height};
  // A canvas frees its pixels at size zero, a bitmap when closed.
  if(image instanceof HTMLCanvasElement)image.width=image.height=0;
  else image.close?.();
 };
 return texture;
}
