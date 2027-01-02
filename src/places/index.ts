import type {Geography} from '../data/geography';
import {gradeUnderpasses} from '../roads/rail';
// The finer ground beside the walls of the centre answers sampleHeight once
// this is loaded: every build of the centre ground starts with gradePlaces.
import '../ground/centreInserts';
import {Box3, Group, InstancedMesh, Mesh, type Object3D, type PerspectiveCamera} from 'three';
import {Kit, limestonePlaces, type Place, type PlaceFinishes} from './shared/kit';
import {gradeStreets} from './bellevaux';
import type {PreparedPlace} from './shared/architecture';
import views from '../stages.json';
import near from './near.json';

import {harbourTrees} from './harbour-place';
import {harbourPilot} from './harbourPilot';
import {harbourOverview, harbourRange} from './harbourOverview';
import {phoneDetail} from './shared/phoneDetail';
import {batchFacades} from './shared/facades';
import {showsLight} from './shared/light';
import {breakwater, breakwaterGround} from './breakwater';
import {depot} from './depot';

// Build-time placement and live construction must use the same ground levels.
// The places level their ground in the order of their file names.
export function gradePlaces(g: Geography) {
 g.surfaceAreaIds!.add(50675603);
 for (const id in own) own[id].grade?.(g);
 gradeUnderpasses(g.coreTerrain!);
 return gradeStreets(g);
}
export const places = views;
export const nearbyRadius = 185;

// A place is one file, <id>-place.ts, and needs no line here. Its options
// say the rest: see Place in shared/kit.ts. The files are read sorted by name.
export const own: Record<string, Place> = {};
// The places whose shapes the build prepares. The others are built on the device.
export const preparedPlaces: string[] = [];
// Every place to build: those with a view, then those without.
export const sites: {id: string; target: number[]}[] = [...places];
const files = import.meta.glob<Place>('./*-place.ts', {eager: true, import: 'place'});
// In production the archive provides all startup geometry for these sites.
// Keep a placeholder in the same order so the packs and phone selection agree.
const fronts: Record<string, Pick<Place, 'limestone' | 'target'>> = import.meta.env.DEFERRED_FRONTS ?? {};
const deferred = [...near, ...Object.keys(fronts)];
function missing() {}
for (const id of deferred) {
 const path = './' + id + '-place.ts';
 if (import.meta.env.SSR && (!files[path] || Object.keys(files[path]).join() !== 'draw'))
  throw Error(path + ': only a place with draw alone can load on approach');
 files[path] ??= {draw: missing, facade: id in fronts, ...fronts[id]};
}
for (const file of Object.keys(files).sort()) {
 const id = file.slice(2, -9),
  place = (own[id] = files[file]);
 // Only the build runs this check.
 if (import.meta.env.SSR && !place?.draw) throw Error(file + ': export a place with draw()');
 if (!place.live) preparedPlaces.push(id);
 if (place.target) sites.push({id, target: place.target});
 if (place.limestone) limestonePlaces.push(id);
}
// One request per visit, including on failure. The surveyed buildings stand
// independently of this overlay. A stale tab can still offer the usual reload.
let loading: Promise<void> | undefined,
 failed = false;
async function loadNearby() {
 // Bound the wait for desktop recovery and guided flights even on a stalled link.
 let timer: number | undefined;
 try {
  const timeout = new Promise<never>((_, reject) => {
   timer = window.setTimeout(reject, 4000);
  });
  const {files} = await Promise.race([import('./nearPlaces'), timeout]);
  for (const id of deferred) own[id] = files['./' + id + '-place.ts'];
 } catch {
  failed = true;
  // Already bundled with the viewer. Keep browser-only translations out of SSR.
  void import('../app/newVersion').then(m => m.newVersion());
 } finally {
  clearTimeout(timer);
 }
}
/** `light` adds the version computers show from afar. Phones have no use for it. */
export function makePlace(id: string, g: Geography, light = true) {
 const kit = new Kit(g);
 own[id].draw(kit);
 if (light && own[id].light) own[id].light((kit.light = new Kit(g)));
 return kit;
}
function signs(parent: Object3D, id: string, kit: Kit, night: {value: number}) {
 const custom = own[id].signs;
 if (custom) parent.add(custom(kit, night));
}

// Each generated place owns its merged meshes and sign textures. Keep the
// measured city in the scene and retire only the decorative overlays.
type Flight = () => PerspectiveCamera['position'] | undefined;
function nearbyPlaces(
 g: Geography,
 buildings: Object3D,
 night: {value: number},
 refresh: () => void,
 pool: PlaceFinishes,
 destination: Flight,
 groups: Group[],
 prepared: Record<string, PreparedPlace> | undefined,
 overview?: Group,
 route?: Route
) {
 const candidates = sites.filter(site => preparedPlaces.includes(site.id));
 const pending = candidates.filter(site => own[site.id].draw === missing);
 // An overview can sit outside the normal radius, and dense streets can
 // lose their shops to groups retained from the previous camera position.
 const anchors = places
  .filter(p => p.id === 'harbour' || p.id === 'puryseyon')
  .map(p => ({
   eye: p.eye,
   groups: p.id === 'harbour' ? ['harbour'] : ['seyon', 'puryest']
  }));
 const active = new Map<string, Group>();
 const detail = import.meta.env.VITE_PHONE_DETAIL === '1' ? phoneDetail(refresh) : undefined;
 const distant = new Map<string, Group>();
 for (const [id, place] of Object.entries(own)) {
  // Rebuild with the real far generator if both ground downloads failed.
  const baked = id in fronts ? prepared?.[id] : undefined;
  if (!baked && !place.far) continue;
  const kit = new Kit(g, baked && {batches: baked.batches, trees: [], lamps: []});
  if (!baked) place.far!(kit);
  const group = kit.build(id + ' distant', night, pool);
  if (place.facade) groups.push(group);
  distant.set(id, group);
  buildings.add(group);
 }
 function select({x, y, z}: PerspectiveCamera['position']) {
  const focus = anchors.find(({eye: [a, b, c]}) => Math.hypot(x - a, y - b, z - c) < 15);
  return candidates
   .map(({id, target: [u, h, v]}) => {
    if (focus?.groups.includes(id)) return {id, distance: -Infinity};
    const distance = Math.hypot(x - u, y - h, z - v);
    return {id, distance: distance - (active.has(id) ? 18 : 0)};
   })
   .filter(p => p.distance < nearbyRadius)
   .sort((a, b) => a.distance - b.distance)
   .slice(0, 6);
 }
 // A guided flight never stops for the streets to arrive. It names the part it
 // flies next, and the places along it stand before it gets there.
 let along: Route['ahead'],
  cast: {id: string; distance: number}[] = [];
 function routed() {
  if (route && along !== route.ahead) {
   along = route.ahead;
   // The ones it reaches first come first.
   cast = candidates
    .map(({id, target: [u, h, v]}) => ({
     id,
     distance: (along ?? []).findIndex(p => Math.hypot(p.x - u, p.y - h, p.z - v) < 120)
    }))
    .filter(p => p.distance >= 0)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 6);
  }
  return along && cast;
 }
 let queued = 0,
  built = 0;
 let fittings: Group | undefined;
 let cached: {group: Group; fine: Group} | undefined,
  expiry = 0;
 function dispose(group: Group) {
  const retained = new Set(pool.values());
  group.traverse(object => {
   if (!(object instanceof Mesh)) return;
   object.geometry.dispose();
   if (!retained.has(object.material)) {
    object.material.map?.dispose();
    object.material.dispose();
   }
   if (object instanceof InstancedMesh) object.dispose();
  });
 }
 const basin = new Box3();
 let flight: PerspectiveCamera['position'] | undefined;
 return (camera: PerspectiveCamera, moving: boolean, manual: boolean, maximum: boolean) => {
  // The eastern entrance is beyond the ferry basin's detail radius.
  const range = harbourRange(camera);
  const bank = distant.get('harbour');
  const nearBank = range < (bank?.visible ? 540 : 480);
  const showDecks = range < (overview?.visible ? 1800 : 1600);
  if (bank) bank.visible = !active.has('harbour') && nearBank;
  if (overview) overview.visible = !active.has('harbour') && showDecks;
  const to = destination();
  // Keep the decks and boats throughout departure. Only the small fittings
  // use the desktop moving threshold. Always restore them at rest.
  if (fittings)
   fittings.visible =
    maximum ||
    !(moving || manual || to) ||
    (basin.distanceToPoint(camera.position) * Math.tan((camera.fov * Math.PI) / 360)) / 0.445 <
     (fittings.visible ? 135 : 115);
  // Shadow redraws can request full detail mid-flight. Only admit places
  // near both the present camera and its destination. Manual movement has
  // no known endpoint, so wait for the first stationary frame.
  const fixed = routed();
  // Begin at departure, before the first stationary frame at the destination.
  if (!loading && pending.length) {
   const eye = to ?? camera.position;
   if (
    fixed
     ? fixed.some(p => own[p.id].draw === missing)
     : pending.some(({target: [x, y, z]}) => Math.hypot(eye.x - x, eye.y - y, eye.z - z) < nearbyRadius)
   )
    // Even a direct link visits this code during the first draw. Let that
    // frame finish before starting the request for its destination.
    loading = new Promise<number>(resolve => requestAnimationFrame(resolve)).then(loadNearby).then(refresh);
  }
  if (!fixed && (manual || (to && flight !== to))) {
   // A pan (or the last damping frame after arrival) can leave the same
   // site in range. Keep its pending buffers, but never attach in motion.
   detail?.retain(() => (manual ? select(camera.position) : []));
   cancelAnimationFrame(queued);
   queued = 0;
   if (manual) return;
  }
  flight = to;
  if (moving && !fixed) return;
  const nearest = fixed ?? select(camera.position);
  if (fixed) route!.ready = fixed.every(p => active.has(p.id) || (failed && own[p.id].draw === missing));
  for (const [id, group] of active) {
   if (nearest.some(p => p.id === id)) continue;
   buildings.remove(group);
   active.delete(id);
   if (id === 'harbour' && fittings) {
    // One detached set for a quick reversal. Expiry needs no city frame.
    cached = {group, fine: fittings};
    expiry = window.setTimeout(() => {
     if (cached) dispose(cached.group);
     cached = undefined;
    }, 8000);
    fittings = undefined;
    if (overview) overview.visible = showDecks;
   } else dispose(group);
   const fallback = distant.get(id);
   if (fallback) fallback.visible = fallback !== bank || nearBank;
   refresh();
  }
  const arrival = to && select(to);
  const wanted = arrival ? nearest.filter(p => arrival.some(q => q.id === p.id)) : nearest;
  detail?.retain(() => (fixed ? [] : wanted));
  if (queued) return;
  let prepared: PreparedPlace | null | undefined;
  const next = wanted.find(p => {
   if (own[p.id].draw === missing) return false;
   if (active.has(p.id) || (import.meta.env.VITE_PORT_PILOT === '1' && p.id === 'harbour')) return false;
   prepared = fixed ? undefined : detail?.take(p.id);
   return prepared !== null;
  });
  if (!next) return;
  // In flight, one at a time: each costs a late frame.
  if (fixed && !route!.hurry && performance.now() - built < 700) return;
  built = performance.now();
  // Give the browser a chance to present each frame between generators.
  queued = requestAnimationFrame(() => {
   queued = 0;
   if (destination() !== to) return;
   if (next.id === 'harbour' && cached) {
    clearTimeout(expiry);
    fittings = cached.fine;
    buildings.add(cached.group);
    active.set(next.id, cached.group);
    cached = undefined;
    if (bank) bank.visible = false;
    if (overview) overview.visible = false;
    refresh();
    return;
   }
   const kit = prepared ? new Kit(g, prepared) : makePlace(next.id, g, false),
    group = new Group();
   signs(group, next.id, kit, night);
   const body = kit.build(next.id, night, pool);
   group.add(body);
   if (kit.close) {
    const fine = kit.close.build(next.id + ' fittings', night, pool);
    if (next.id === 'harbour') {
     if (overview) overview.visible = false;
     fittings = fine;
     basin.setFromObject(fine);
    }
    group.add(fine);
    if (own[next.id].facade) batchFacades(group, [body, fine]);
   }
   buildings.add(group);
   active.set(next.id, group);
   const fallback = distant.get(next.id);
   if (fallback) fallback.visible = false;
   refresh();
  });
 };
}

// The part of a guided flight that comes next, and whether its places stand.
export type Route = {ahead?: {x: number; y: number; z: number}[]; ready: boolean; hurry: boolean};

export async function createPlaces(
 g: Geography,
 buildings: Object3D,
 roads: Object3D,
 trees: number[][],
 night: {value: number},
 prepared: Record<string, PreparedPlace> | undefined,
 refresh: () => void,
 phone: boolean,
 destination: Flight,
 route?: Route,
 // Told the share of places built, from 0 to 1, before each one. It may
 // hold the work for a moment, to let the page show its progress.
 progress?: (built: number) => Promise<void>
) {
 const pool: PlaceFinishes = new Map();
 // Recovery when neither the desktop archive nor the phone ground is available.
 if (!prepared && deferred.some(id => own[id].draw === missing)) await (loading ??= loadNearby());
 let overview: Group | undefined, port: Group | undefined, portFine: Group | undefined;
 if (import.meta.env.VITE_PORT_PILOT !== '1') {
  const kit = new Kit(g);
  harbourOverview(kit);
  if (!phone) breakwater(kit, true);
  overview = kit.build('Harbour decks', night, pool);
  buildings.add(overview);
 }
 const fronts: Group[] = [];
 const update =
  phone && nearbyPlaces(g, buildings, night, refresh, pool, destination, fronts, prepared, overview, route);
 let pilot: ReturnType<typeof harbourPilot> | undefined;
 const fine: {group: Object3D; box: Box3; near: boolean}[] = [];
 const afar: {body: Group; light: Group; box: Box3}[] = [];
 const shed = new Kit(g);
 depot(shed);
 const yard = shed.build('Évole depot', night, pool);
 buildings.add(yard);
 fine.push({group: yard, box: new Box3().setFromObject(yard), near: true});
 const owned = sites.filter(view => own[view.id]);
 for (const [built, view] of owned.entries()) {
  await progress?.(built / owned.length);
  const start = performance.now();
  const baked = prepared?.[view.id];
  if (import.meta.env.VITE_PORT_PILOT === '1' && view.id === 'harbour') {
   pilot = harbourPilot(g, buildings, night, pool, phone, refresh);
   const base = new Kit(g, baked);
   if (!base.ground) {
    harbourTrees(base);
    breakwaterGround(base);
   }
   roads.add(base.ground!.build('harbour paving', night, pool));
   trees.push(...base.trees);
   performance.measure('city-place-harbour', {start});
   continue;
  }
  const kit = baked ? new Kit(g, baked) : makePlace(view.id, g, !phone);
  const deferred = update && preparedPlaces.includes(view.id);
  if (!deferred) signs(buildings, view.id, kit, night);
  trees.push(...kit.trees);
  (g.furniture ??= []).push(...kit.seats, ...kit.lamps, ...(kit.close?.seats ?? []));
  if (kit.ground) roads.add(kit.ground.build(view.id + ' paving', night, pool));
  if (!deferred) {
   const body = kit.build(view.id, night, pool);
   if (own[view.id].facade) fronts.push(body);
   if (view.id === 'harbour') port = body;
   buildings.add(body);
   if (kit.light) {
    const light = kit.light.build(view.id + ' afar', night, pool);
    light.visible = false;
    fronts.push(light);
    buildings.add(light);
    afar.push({body, light, box: new Box3().setFromObject(body)});
   }
  }
  if (!deferred && kit.close) {
   const group = kit.close.build(view.id + ' fittings', night, pool);
   // Live landmarks keep independent fittings. Their near-only geometry
   // need not be uploaded with the static fronts in a distant view.
   if (own[view.id].facade && !own[view.id].live) fronts.push(group);
   if (view.id === 'harbour') portFine = group;
   fine.push({group, box: new Box3().setFromObject(group), near: true});
   buildings.add(group);
  }
  const sheet = own[view.id].sheet;
  if (sheet) roads.add(sheet(kit));
  performance.measure('city-place-' + view.id, {start});
 }
 // Keep the groups for distance, reflection and phone replacement decisions.
 // Phone arrivals are short-lived and dispose their own buffers separately.
 batchFacades(buildings, fronts);
 return (camera: PerspectiveCamera, maximum: boolean, moving: boolean, destination?: string, inMotion = false) => {
  if (update) update(camera, moving, inMotion && destination === undefined, maximum);
  pilot?.(camera, maximum, moving, destination);
  if (port && overview) {
   const range = harbourRange(camera);
   port.visible = maximum || range < (port.visible ? 340 : 300);
   overview.visible = !port.visible && range < (overview.visible ? 1800 : 1600);
  }
  const scale = Math.tan((camera.fov * Math.PI) / 360) / 0.445;
  for (const {body, light, box} of afar) {
   light.visible = showsLight(box.distanceToPoint(camera.position) * scale, light.visible, maximum);
   body.visible = !light.visible;
  }
  for (const item of fine) {
   const {group, box} = item;
   const distance = box.distanceToPoint(camera.position) * scale;
   item.near = distance < (item.near ? 240 : 215);
   group.visible = maximum || (moving ? distance < (group.visible ? 135 : 115) : item.near);
   if (group === portFine && !port?.visible) group.visible = false;
  }
 };
}
