import type {Geography} from '../data/geography';
import {gradeUnderpasses} from '../roads/rail';
import {Box3, Group, InstancedMesh, Mesh, type Object3D, type PerspectiveCamera} from 'three';
import {Kit, limestonePlaces, type Place, type PlaceFinishes, type Maker} from './shared/kit';
import {gradeStreets} from './bellevaux';
import {staticPlaces, type PreparedPlace} from './shared/architecture';
import {cloister} from './cloister';
import views from '../stages.json';

import {halles} from './halles';
import {pury} from './pury';
import {pury13} from './purySouth';
import {dames, ethno, funiculaire} from './pavilions';
import {promenade, denis, piaget, conservatoire} from './schools';
import {pourtales, patinoires, botanique} from './littoral';
import {suchard, vallon, minaret, viaduc} from './serrieres';
import {funichaumont, tourchaumont, coudre, pierrebot} from './chaumont';
import {palafitte, piscines} from './eastShore';
import {nidDuCroPort} from './nidDuCro';
import {tresor, croix, moulins, coq} from './marketLanes';
import {bank} from './bank';
import {latin} from './latin';
import {parcs, paintedClock, valangines} from './parcs';
import {lemail} from './lemail';
import {distantFacades} from './distantFacades';
import {terreaux, nature, caves, gradeTerreaux} from './terreaux';
import {ruechateau, marketDetails, shopLettering} from './oldTown';
import {beaulac, casino} from './lakeside';
import {duerrenmatt, observatoire} from './science';
import {canons, cercle, union, passage, justice} from './historic';
import {diesseTower} from './diesseTower';
import {harbour, harbourTrees} from './harbour';
import {harbourPilot} from './harbourPilot';
import {harbourOverview, harbourRange} from './harbourOverview';
import {phoneDetail} from './shared/phoneDetail';
import {breakwater, breakwaterGround} from './breakwater';
import {restaurant, cafebain, restaurantGrade} from './restaurant';
import {galets} from './galets';
import {stopSigns} from '../roads/streets';
import {dupeyrou, levelDuPeyrou} from './dupeyrou';
import {prison, banneret} from './prison';
import {osterwald, levelQuay} from './osterwald';
import {mah} from './mah';
import {paintedDetails} from './paintedDetails';
import {numa} from './numa';
import {ville} from './ville';
import {temple} from './temple';
import {poste, portplace} from './poste';
import {seyon} from './seyon';
import {marche} from './marche';
import {pavillon} from './pavillon';
import {gare, quais, montee, stationGrade} from './gare';
import {rouge} from './rouge';
import {utopie, esplanade, gradeEsplanade} from './utopie';
import {rivage} from './rivage';
import {uni} from './uni';
import {ofs} from './ofs';
import {stade, playingSurface} from './stade';
import {jardin} from './jardin';
import {treille} from './treille';
import {giratoires, junction} from './giratoires';
import {hotelrue} from './hotelrue';
import {avenue, premierMars} from './avenue';
import {balcons} from './balcons';
import {rochette} from './rochette';
import {evole, evoleGrade} from './evole';
import {vauseyon} from './vauseyon';
import {chavannes, shopSigns} from './chavannes';
import {hopital, faubourglac} from './faubourgs';
import {regional, clos} from './west';
import {coteau} from './vines';
import {borel, levelBorel} from './borel';
import {littorail} from './littorail';
import {gradeLittorail} from '../moving/littorailRoute';
import {depot} from './depot';
import {godet} from './godet';

// Build-time placement and live construction must use the same ground levels.
export function gradePlaces(g: Geography) {
 levelQuay(g);
 levelBorel(g);
 levelDuPeyrou(g);
 restaurantGrade(g);
 g.surfaceAreaIds!.add(50675603);
 gradeEsplanade(g);
 stationGrade(g);
 gradeUnderpasses(g.coreTerrain!);
 gradeTerreaux(g);
 evoleGrade(g);
 gradeLittorail(g.terrain);
 for (const id in own) own[id].grade?.(g);
 return gradeStreets(g);
}
const makers: Record<string, Maker> = {
 cloister,
 halles,
 pury,
 harbour,
 dupeyrou,
 prison,
 banneret,
 osterwald,
 mah,
 numa,
 ville,
 temple,
 poste,
 portplace,
 seyon,
 marche,
 pavillon,
 gare,
 quais,
 rouge,
 utopie,
 esplanade,
 rivage,
 uni,
 ofs,
 stade,
 jardin,
 treille,
 giratoires,
 hotelrue,
 avenue,
 balcons,
 rochette,
 evole,
 vauseyon,
 chavannes
};
Object.assign(makers, {
 montee,
 hopital,
 faubourglac,
 regional,
 clos,
 coteau,
 borel,
 littorail,
 godet,
 restaurant,
 galets,
 cafebain
});
makers.ecluse = stopSigns;
makers.bcn = bank;
makers.latin = latin;
makers.lemail = lemail;
Object.assign(makers, {parcs, valangines});
Object.assign(makers, {terreaux, nature, caves});
Object.assign(makers, {ruechateau, puryest: marketDetails});
Object.assign(makers, {pury13, tresor, croix, moulins, coq});
Object.assign(makers, {
 dames,
 promenade,
 ethno,
 denis,
 piaget,
 pourtales,
 botanique,
 conservatoire,
 patinoires,
 funiculaire
});
Object.assign(makers, {
 suchard,
 vallon,
 minaret,
 viaduc,
 funichaumont,
 tourchaumont,
 palafitte,
 piscines,
 pierrebot,
 coudre
});
makers.portnid = nidDuCroPort;
Object.assign(makers, {beaulac, casino, duerrenmatt, observatoire});
Object.assign(makers, {canons, cercle, tourelle: union, passage, justice});
makers.cadran = diesseTower;
export const places = views;

// A new place is one file, <id>-place.ts, and needs no line here. The places
// above keep their order, which the prepared shapes depend on. The files
// follow, sorted by name.
export const own: Record<string, Place> = {};
export const preparedPlaces = [...staticPlaces];
// Every place to build: those with a view, then those without.
export const sites: {id: string; target: number[]}[] = [...places];
const files = import.meta.glob<Place>('./*-place.ts', {eager: true, import: 'place'});
for (const file in files) {
 const id = file.slice(2, -9),
  place = (own[id] = files[file]);
 // Only the build runs this check.
 if (import.meta.env.SSR && (!place?.draw || makers[id]))
  throw Error(file + (makers[id] ? ': this id is taken' : ': export a place with draw()'));
 makers[id] = place.draw;
 if (!place.live) preparedPlaces.push(id);
 if (place.target) sites.push({id, target: place.target});
 if (place.far) distantFacades[id] = place.far;
 if (place.limestone) limestonePlaces.push(id);
}
export function makePlace(id: string, g: Geography) {
 const kit = new Kit(g);
 makers[id](kit);
 return kit;
}
function signs(parent: Object3D, id: string, kit: Kit) {
 if (id === 'parcs') parent.add(paintedClock());
 if (id === 'chavannes') parent.add(shopSigns(kit));
 if (id === 'puryest' || id === 'halles') parent.add(shopLettering(kit, id));
 if (
  id === 'mah' ||
  id === 'rivage' ||
  id === 'passage' ||
  id === 'justice' ||
  id === 'caves' ||
  id === 'denis' ||
  id === 'funiculaire' ||
  id === 'patinoires' ||
  id === 'suchard' ||
  id === 'funichaumont' ||
  id === 'coudre'
 )
  parent.add(paintedDetails(id));
 const custom = own[id]?.signs;
 if (custom) parent.add(custom(kit));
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
 overview?: Group
) {
 const candidates = sites.filter(site => preparedPlaces.includes(site.id));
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
 for (const [id, draw] of Object.entries(distantFacades)) {
  const kit = new Kit(g);
  draw(kit);
  const group = kit.build(id + ' distant', night, pool);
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
   .filter(p => p.distance < 185)
   .sort((a, b) => a.distance - b.distance)
   .slice(0, 6);
 }
 let queued = 0;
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
  if (manual || (to && flight !== to)) {
   // A pan (or the last damping frame after arrival) can leave the same
   // site in range. Keep its pending buffers, but never attach in motion.
   detail?.retain(() => (manual ? select(camera.position) : []));
   cancelAnimationFrame(queued);
   queued = 0;
   if (manual) return;
  }
  flight = to;
  if (moving) return;
  const nearest = select(camera.position);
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
  detail?.retain(() => wanted);
  if (queued) return;
  let prepared: PreparedPlace | null | undefined;
  const next = wanted.find(p => {
   if (active.has(p.id) || (import.meta.env.VITE_PORT_PILOT === '1' && p.id === 'harbour')) return false;
   prepared = detail?.take(p.id);
   return prepared !== null;
  });
  if (!next) return;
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
   const kit = prepared ? new Kit(g, prepared) : makePlace(next.id, g),
    group = new Group();
   signs(group, next.id, kit);
   group.add(kit.build(next.id, night, pool));
   if (kit.close) {
    const fine = kit.close.build(next.id + ' fittings', night, pool);
    if (next.id === 'harbour') {
     if (overview) overview.visible = false;
     fittings = fine;
     basin.setFromObject(fine);
    }
    group.add(fine);
   }
   buildings.add(group);
   active.set(next.id, group);
   const fallback = distant.get(next.id);
   if (fallback) fallback.visible = false;
   refresh();
  });
 };
}

export function createPlaces(
 g: Geography,
 buildings: Object3D,
 roads: Object3D,
 trees: number[][],
 night: {value: number},
 prepared: Record<string, PreparedPlace> | undefined,
 refresh: () => void,
 phone: boolean,
 destination: Flight
) {
 const pool: PlaceFinishes = new Map();
 let overview: Group | undefined, port: Group | undefined, portFine: Group | undefined;
 if (import.meta.env.VITE_PORT_PILOT !== '1') {
  const kit = new Kit(g);
  harbourOverview(kit);
  if (!phone) breakwater(kit, true);
  overview = kit.build('Harbour decks', night, pool);
  buildings.add(overview);
 }
 const update = phone && nearbyPlaces(g, buildings, night, refresh, pool, destination, overview);
 let pilot: ReturnType<typeof harbourPilot> | undefined;
 const fine: {group: Object3D; box: Box3; near: boolean}[] = [];
 const shed = new Kit(g);
 depot(shed);
 const yard = shed.build('Évole depot', night, pool);
 buildings.add(yard);
 fine.push({group: yard, box: new Box3().setFromObject(yard), near: true});
 for (const view of sites) {
  if (!makers[view.id]) continue;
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
  const kit = baked ? new Kit(g, baked) : makePlace(view.id, g);
  const deferred = update && preparedPlaces.includes(view.id);
  if (!deferred) signs(buildings, view.id, kit);
  trees.push(...kit.trees);
  if (kit.ground) roads.add(kit.ground.build(view.id + ' paving', night, pool));
  if (!deferred) {
   const body = kit.build(view.id, night, pool);
   if (view.id === 'harbour') port = body;
   buildings.add(body);
  }
  if (!deferred && kit.close) {
   const group = kit.close.build(view.id + ' fittings', night, pool);
   if (view.id === 'harbour') portFine = group;
   fine.push({group, box: new Box3().setFromObject(group), near: true});
   buildings.add(group);
  }
  if (view.id === 'stade') buildings.add(playingSurface(night));
  if (view.id === 'giratoires') roads.add(junction(kit));
  if (view.id === 'avenue') roads.add(premierMars(kit));
  performance.measure('city-place-' + view.id, {start});
 }
 return (camera: PerspectiveCamera, maximum: boolean, moving: boolean, destination?: string, inMotion = false) => {
  if (update) update(camera, moving, inMotion && destination === undefined, maximum);
  pilot?.(camera, maximum, moving, destination);
  if (port && overview) {
   const range = harbourRange(camera);
   port.visible = maximum || range < (port.visible ? 340 : 300);
   overview.visible = !port.visible && range < (overview.visible ? 1800 : 1600);
  }
  const scale = Math.tan((camera.fov * Math.PI) / 360) / 0.445;
  for (const item of fine) {
   const {group, box} = item;
   const distance = box.distanceToPoint(camera.position) * scale;
   item.near = distance < (item.near ? 240 : 215);
   group.visible = maximum || (moving ? distance < (group.visible ? 135 : 115) : item.near);
   if (group === portFine && !port?.visible) group.visible = false;
  }
 };
}
