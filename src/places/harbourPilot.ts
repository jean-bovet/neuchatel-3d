import {
 Box3,
 BufferAttribute,
 Frustum,
 Group,
 InstancedMesh,
 Matrix4,
 Mesh,
 Quaternion,
 Vector3,
 type Object3D,
 type PerspectiveCamera
} from 'three';
import type {Geography} from '../data/geography';
import type {PreparedPlace} from './shared/architecture';
import {Kit, type PlaceFinishes} from './shared/kit';
import {harbourOverview} from './harbourOverview';
import {breakwater} from './breakwater';

// Attribute and index storage, including the capacity of the instanced rocks.
function meshBytes(...groups: Group[]) {
 // Uploaded size: a released array keeps its type and count, not its data.
 const attributes = new Set<BufferAttribute>();
 for (const group of groups)
  group.traverse(o => {
   if (!(o instanceof Mesh)) return;
   const instances = o instanceof InstancedMesh ? [o.instanceMatrix, o.instanceColor] : [];
   for (const attr of [...Object.values(o.geometry.attributes), o.geometry.index, ...instances]) {
    if (attr instanceof BufferAttribute) attributes.add(attr);
   }
  });
 let bytes = 0;
 for (const a of attributes) bytes += a.count * a.itemSize * a.array.BYTES_PER_ELEMENT;
 return bytes;
}

export function harbourPilot(
 g: Geography,
 parent: Object3D,
 night: {value: number},
 pool: PlaceFinishes,
 phone: boolean,
 refresh: () => void
) {
 const decks = new Kit(g);
 harbourOverview(decks);
 // The ordinary distant facade is empty in this build. Keep the same
 // coarse bank with the decks until the detailed rocks take over.
 breakwater(decks, true);
 const fallback = decks.build('Harbour decks', night, pool);
 // A stable reflection exclusion, even when the fittings come and go.
 const fittings = new Group();
 fittings.name = 'harbour fittings';
 parent.add(fallback, fittings);
 const box = new Box3(),
  bounds = new Box3().setFromObject(fallback);
 const frustum = new Frustum(),
  projection = new Matrix4();
 const eye = new Vector3(),
  rotation = new Quaternion();
 const pause =
  import.meta.env.VITE_PORT_PROBE === '1' ? Number(new URLSearchParams(location.search).get('portPause') ?? 150) : 150;
 let main: Group | undefined,
  worker: Worker | undefined,
  timer = 0,
  alarm = 0;
 let pending: PreparedPlace | undefined, kit: Kit | undefined;
 let near = false,
  failed = false,
  lastMove = 0,
  fov = 0;
 let cached: {body: Group; fine: Group; until: number} | undefined,
  expiry = 0;
 function expire() {
  if (!cached) return;
  clearTimeout(expiry);
  retire(cached.body);
  retire(cached.fine);
  cached = undefined;
  performance.mark('harbour-expired');
 }
 function release(body: Group) {
  const fine = fittings.children[0] as Group | undefined;
  if (fine) {
   const bytes = meshBytes(body, fine);
   if (bytes <= 21_000_000) {
    body.removeFromParent();
    fine.removeFromParent();
    cached = {body, fine, until: performance.now() + 8000};
    expiry = window.setTimeout(expire, 8000);
    performance.mark('harbour-cached', {detail: bytes});
    return;
   }
   retire(fine);
  }
  retire(body);
 }
 function stop() {
  worker?.terminate();
  worker = undefined;
  clearTimeout(timer);
  clearTimeout(alarm);
  pending = undefined;
  kit = undefined;
 }
 function retire(group: Object3D) {
  group.removeFromParent();
  group.traverse(object => {
   if (!(object instanceof Mesh)) return;
   object.geometry.dispose();
   // Only the riprap owns a private material. All finishes are shared.
   if (object instanceof InstancedMesh) {
    object.material.dispose();
    object.dispose();
   }
  });
 }
 function request() {
  const start = performance.now();
  function fail() {
   stop();
   failed = true;
   performance.measure('harbour-failed', {start});
  }
  try {
   const task = (worker = new Worker(new URL('./shared/architectureWorker.ts', import.meta.url), {
    type: 'module',
    name: 'harbour'
   }));
   timer = window.setTimeout(fail, 8000);
   task.onerror = e => {
    e.preventDefault();
    if (worker === task) fail();
   };
   task.onmessageerror = () => {
    if (worker === task) fail();
   };
   task.onmessage = ({data}) => {
    if (worker !== task) return;
    const detail: PreparedPlace | undefined = data?.places?.harbour;
    if (!detail?.batches.solid || !detail.close?.batches.solid || !detail.rocks) return fail();
    stop();
    pending = detail;
    refresh();
   };
  } catch {
   fail();
  }
 }
 let started = 0,
  approaching = false;
 return (camera: PerspectiveCamera, maximum: boolean, moving: boolean, destination: string | undefined) => {
  const now = performance.now();
  const scripted = destination !== undefined;
  const explicit =
   scripted &&
   ['harbour', 'port', 'pontons', 'portquay', 'portplace', 'portwater', 'portterrace'].includes(destination);
  const arrived = approaching && !scripted;
  approaching = explicit;
  // Accumulate sub-threshold damping. Shadow redraws can mask the moving flag.
  const changed =
   eye.distanceToSquared(camera.position) > 0.01 ||
   Math.abs(rotation.dot(camera.quaternion)) < 0.9999999 ||
   Math.abs(fov - camera.fov) > 0.03;
  if (scripted || changed) {
   eye.copy(camera.position);
   rotation.copy(camera.quaternion);
   fov = camera.fov;
   lastMove = now;
  }
  // Require a visible basin and a 7 m boat spanning roughly 2% of view height.
  const span = 2 * bounds.distanceToPoint(camera.position) * Math.tan((camera.fov * Math.PI) / 360);
  const visible =
   parent.visible &&
   span < (main ? 390 : 350) &&
   frustum
    .setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    .intersectsBox(bounds);
  if (!explicit && (scripted || !visible)) {
   failed = false;
   stop();
   if (main) {
    release(main);
    main = undefined;
    fallback.visible = true;
    refresh();
   }
   return;
  }
  // A small manual pan is still the same visit. Cancel speculative work
  // but keep the visible body (and any second stage awaiting settlement).
  // A failed request stays failed until the camera leaves the basin.
  if (!scripted && changed && !arrived && !main) {
   stop();
   if (!failed) alarm = window.setTimeout(refresh, pause);
   return;
  }
  // Scripted destinations have already settled. The debounce protects manual motion.
  if (arrived) lastMove = now - pause;
  const remaining = lastMove + pause - now;
  if (explicit || remaining <= 0) {
   if (cached && now >= cached.until) expire();
   if (!main && !pending && !worker && !failed && !cached) {
    started = now;
    request();
   }
  }
  if (scripted) return;
  if (remaining > 0) {
   clearTimeout(alarm);
   alarm = window.setTimeout(refresh, Math.ceil(remaining));
   return;
  }
  // Commit one group per actual city render, also when the viewer was asleep.
  if (cached) {
   clearTimeout(expiry);
   main = cached.body;
   parent.add(main);
   fittings.add(cached.fine);
   cached = undefined;
   fallback.visible = false;
   refresh();
   performance.mark('harbour-reused');
  } else if (pending) {
   kit = new Kit(g, pending);
   pending = undefined;
   main = kit.build('harbour', night, pool);
   parent.add(main);
   fallback.visible = false;
   refresh();
  } else if (kit) {
   const group = kit.close!.build('harbour fittings', night, pool);
   kit = undefined;
   fittings.add(group);
   box.setFromObject(group);
   near = true;
   refresh();
   performance.measure('harbour-attached', {start: started});
  }
  if (!phone && fittings.children.length) {
   const d = (box.distanceToPoint(camera.position) * Math.tan((camera.fov * Math.PI) / 360)) / 0.445;
   near = d < (near ? 240 : 215);
   fittings.visible = maximum || (moving ? d < (fittings.visible ? 135 : 115) : near);
  }
 };
}
