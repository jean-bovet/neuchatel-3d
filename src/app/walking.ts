import type {Aim, Spot} from './streetView';
import {inModel} from './location';
import type {CameraGround} from '../ground/cameraGround';

export type Walker = {
 point: Spot;
 current: Aim;
 wanted: Aim;
 offset: Aim;
 destination?: Spot;
};

// Keep the chosen destination fixed in world space as the visitor looks around.
// Keyboard steps instead use the horizontal heading, even when looking up.
export function advance(w: Walker, keys: Set<string>, ground: CameraGround, dt: number) {
 const down = (key: string, arrow: string) => Number(keys.has(key) || keys.has(arrow));
 const forward = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown');
 const right = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft');
 const {
  point,
  current: {heading}
 } = w;
 let dx = 0,
  dz = 0;
 if (forward || right) {
  w.destination = undefined;
  dx = forward * Math.sin(heading) + right * Math.cos(heading);
  dz = -forward * Math.cos(heading) + right * Math.sin(heading);
 } else if (w.destination) {
  dx = w.destination.x - point.x;
  dz = w.destination.z - point.z;
 }
 const distance = Math.hypot(dx, dz);
 if (!distance) return false;
 // At the frame loop's 50 ms cap, sample at most every 15 cm.
 const step = Math.min(3 * dt, distance);
 const x = point.x + (dx * step) / distance,
  z = point.z + (dz * step) / distance;
 const y = ground.height(x, z);
 if (
  !inModel(x, z) ||
  y <= 0.1 ||
  Math.abs(y - ground.height(point.x, point.z)) > 0.35 ||
  ground.roofs?.floor(x, z) !== -Infinity
 ) {
  w.destination = undefined;
  return false;
 }
 if (step === distance) w.destination = undefined;
 point.x = x;
 point.z = z;
 return true;
}

export function walkingInput(
 canvas: HTMLCanvasElement,
 walker: () => Walker | undefined,
 pick: (x: number, y: number) => Spot | undefined,
 zoom: (factor: number) => void,
 wake: () => void
) {
 const touches = new Map<number, PointerEvent>();
 let tap: PointerEvent | undefined;
 const span = () => {
  const [a, b] = touches.values();
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
 };
 canvas.addEventListener('pointerdown', e => {
  if (!walker() || e.button || touches.size >= 2) return;
  canvas.focus({preventScroll: true});
  canvas.setPointerCapture(e.pointerId);
  touches.set(e.pointerId, e);
  tap = touches.size === 1 ? e : undefined;
 });
 canvas.addEventListener('pointermove', e => {
  const w = walker(),
   last = touches.get(e.pointerId);
  if (!last || !w) return;
  const before = touches.size === 2 ? span() : 0;
  touches.set(e.pointerId, e);
  if (touches.size === 2) {
   if (before && span()) zoom(before / span());
   return;
  }
  if (tap && Math.hypot(tap.clientX - e.clientX, tap.clientY - e.clientY) < 6) return;
  const start = tap ?? last;
  tap = undefined;
  const yaw = (start.clientX - e.clientX) * 0.006;
  const pitch = Math.max(-1.3, Math.min(1.48, w.wanted.pitch + (e.clientY - start.clientY) * 0.006));
  w.offset.heading += yaw;
  w.offset.pitch += pitch - w.wanted.pitch;
  w.wanted.heading += yaw;
  w.wanted.pitch = pitch;
  wake();
 });
 for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
  canvas.addEventListener(type, e => {
   if (!touches.delete(e.pointerId)) return;
   const w = walker();
   if (
    type === 'pointerup' &&
    w &&
    tap?.pointerId === e.pointerId &&
    Math.hypot(tap.clientX - e.clientX, tap.clientY - e.clientY) < 6
   ) {
    w.destination = pick(e.clientX, e.clientY);
    wake();
   }
   tap = undefined;
  });
 return () => {
  touches.clear();
  tap = undefined;
 };
}
