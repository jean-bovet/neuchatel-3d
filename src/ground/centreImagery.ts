import * as THREE from 'three';
import {phone} from '../app/phone';
import {releaseImageAfterUpload} from '../rendering/releaseCopies';
import {lessMemory} from '../app/switches';

// The hill and terrain share one 4K texture. Ground and roofs also share
// the centre image. Decode before WebGL upload, including the Y flip.
const photos = new Map<string, THREE.Texture>();
export function cityPhoto(url: string) {
 const cached = photos.get(url);
 if (cached) return cached;
 const texture = new THREE.Texture();
 texture.name = url;
 texture.colorSpace = THREE.SRGBColorSpace;
 texture.anisotropy = 8;
 // Aerial photos (and the Hochberg façade photo) are seldom drawn much smaller
 // than their own pixels, and anisotropic filtering covers the slanted views.
 // Without mipmaps they look the same on screenshots, a little crisper at most,
 // and the graphics chip keeps a quarter less memory for them.
 // Road canvases keep theirs: their painted lines flicker at grazing angles.
 if (lessMemory) {
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
 }
 releaseImageAfterUpload(texture);
 photos.set(url, texture);
 const assign = (image: ImageBitmap | HTMLImageElement | HTMLCanvasElement) => {
  texture.image = image;
  texture.needsUpdate = true;
 };
 const fallback = () => new THREE.ImageLoader().load(url, assign);
 if (phone) {
  // Decode one photo at a time. Only dev and recovery need a full-size decode.
  pending = pending
   .then(async () => {
    const image = new Image();
    if (import.meta.env.PROD) {
     image.src = '/phone' + url.replace(/\.jpg$/, '.webp');
     try {
      await image.decode();
      assign(image);
      return;
     } catch {
      /* Retry the original below. */
     }
    }
    image.src = url;
    await image.decode();
    const ratio = Math.min(1, 1024 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * ratio);
    canvas.height = Math.round(image.height * ratio);
    const context = canvas.getContext('2d');
    if (!context) throw Error('Cannot resize aerial imagery');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.removeAttribute('src');
    assign(canvas);
   })
   .then(() => {
    window.dispatchEvent(new Event('city-photo'));
   })
   .catch(error => console.warn('Aerial unavailable', url, error));
 } else if (typeof createImageBitmap === 'function') {
  new THREE.ImageBitmapLoader()
   .setOptions({imageOrientation: 'flipY', premultiplyAlpha: 'none'})
   .load(url, assign, undefined, fallback);
 } else fallback();
 return texture;
}
let pending = Promise.resolve();
export const centreImagery = () => cityPhoto('/data/centre.jpg');
export const cityImagery = () => cityPhoto('/data/orthophoto-4k.jpg');
