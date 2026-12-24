// Use the device's short edge, not the window width. Resizing a desktop
// browser or rotating a phone must not switch the scene under the viewer.
export const phone =
 typeof window !== 'undefined' &&
 matchMedia('(pointer: coarse)').matches &&
 Math.min(screen.width, screen.height) <= 600;

// Draw road markings directly at their upload resolution.
export function roadCanvas(width: number, height: number, pixels: number, x: number, z: number) {
 const canvas = document.createElement('canvas'),
  scale = phone ? 0.5 : 1;
 canvas.width = width * scale;
 canvas.height = height * scale;
 const ctx = canvas.getContext('2d')!;
 ctx.setTransform(pixels * scale, 0, 0, pixels * scale, x * scale, z * scale);
 return {canvas, ctx};
}
