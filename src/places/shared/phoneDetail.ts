import type {PreparedPlace} from './architecture';

// Keep at most one extra set of buffers until the next nearby-place update.
// Only that update may schedule attachment, after rechecking the camera.
export function phoneDetail(refresh: () => void) {
 // Both generators use the same script. After a load or execution failure,
 // keep using local construction for this page instead of retrying it.
 let failed = false,
  job: string | undefined,
  worker: Worker | undefined,
  timer: number;
 let ready: PreparedPlace | undefined;
 function stop() {
  clearTimeout(timer);
  worker?.terminate();
  worker = ready = job = undefined;
 }
 // null means wait for the worker, undefined selects live construction.
 function take(id: string): PreparedPlace | null | undefined {
  if (failed || (id !== 'osterwald' && id !== 'esplanade')) return;
  if (job) {
   if (id !== job || !ready) return null;
   const place = ready;
   job = ready = undefined;
   return place;
  }
  try {
   const task = (worker = new Worker(new URL('./phoneWorker.ts', import.meta.url), {type: 'module', name: id}));
   job = id;
   function finish(place?: PreparedPlace) {
    if (worker !== task) return;
    stop();
    if (place?.batches) {
     ready = place;
     job = id;
    } else failed = true;
    refresh();
   }
   timer = window.setTimeout(() => finish(), 4000);
   task.onmessage = event => finish(event.data);
   task.onmessageerror = task.onerror = (event: Event) => {
    event.preventDefault();
    finish();
   };
   return null;
  } catch {
   failed = true;
   return;
  }
 }
 function retain(places: () => {id: string}[]) {
  if (job && !places().some(p => p.id === job)) stop();
 }
 return {take, retain};
}
