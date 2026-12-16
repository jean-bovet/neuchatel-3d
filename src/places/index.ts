import type {Geography} from '../geography';
import {Box3,type Object3D,type PerspectiveCamera} from 'three';
import {Kit,type Maker} from './kit';
import {cloister} from './cloister';
import views from '../stages.json';

import {halles} from './halles';
import {pury} from './pury';
import {harbour} from './harbour';
import {restaurant,cafebain} from './restaurant';
import {galets} from './galets';
import {stopSigns} from './streets';
import {dupeyrou} from './dupeyrou';
import {prison,banneret} from './prison';
import {osterwald} from './osterwald';
import {mah} from './mah';
import {numa} from './numa';
import {ville} from './ville';
import {temple} from './temple';
import {poste,portplace} from './poste';
import {seyon} from './seyon';
import {marche} from './marche';
import {pavillon} from './pavillon';
import {gare,quais,montee} from './gare';
import {rouge} from './rouge';
import {utopie,esplanade} from './utopie';
import {rivage} from './rivage';
import {uni} from './uni';
import {ofs} from './ofs';
import {stade,playingSurface} from './stade';
import {jardin} from './jardin';
import {treille} from './treille';
import {giratoires,junction} from './giratoires';
import {hotelrue} from './hotelrue';
import {avenue,premierMars} from './avenue';
import {balcons} from './balcons';
import {rochette} from './rochette';
import {evole} from './evole';
import {vauseyon} from './vauseyon';
import {chavannes,shopSigns} from './chavannes';
import {hopital,faubourglac} from './faubourgs';
import {regional,clos} from './west';
import {coteau} from './vines';
import {borel} from './borel';
import {littorail} from './littorail';
import {godet} from './godet';
const makers:Record<string,Maker>={cloister,halles,pury,harbour,dupeyrou,prison,banneret,osterwald,mah,numa,ville,temple,poste,portplace,seyon,marche,pavillon,gare,quais,rouge,utopie,esplanade,rivage,uni,ofs,stade,jardin,treille,giratoires,hotelrue,avenue,balcons,rochette,evole,vauseyon,chavannes};
Object.assign(makers,{montee,hopital,faubourglac,regional,clos,coteau,borel,littorail,godet,restaurant,galets,cafebain});
makers.ecluse=stopSigns;
export const places=views;
export function createPlaces(g:Geography,buildings:Object3D,roads:Object3D,trees:number[][],night:{value:number}){
 const fine:{group:Object3D;box:Box3}[]=[];
 for(const view of places){
  if(!makers[view.id])continue;
  const start=performance.now();
  const kit=new Kit(g);
  makers[view.id](kit);
  if(view.id==='chavannes')buildings.add(shopSigns(kit));
  trees.push(...kit.trees);
  if(kit.ground)roads.add(kit.ground.build(view.id+' paving',night));
  buildings.add(kit.build(view.id,night));
  if(kit.close){
   const group=kit.close.build(view.id+' fittings',night);
   fine.push({group,box:new Box3().setFromObject(group)});
   buildings.add(group);
  }
  if(view.id==='stade')buildings.add(playingSurface(night));
  if(view.id==='giratoires')roads.add(junction(kit));
  if(view.id==='avenue')roads.add(premierMars(kit));
  performance.measure('city-place-'+view.id,{start});
 }
 return (camera:PerspectiveCamera,maximum:boolean)=>{
  const scale=Math.tan(camera.fov*Math.PI/360)/.445;
  for(const {group,box} of fine){
   const distance=box.distanceToPoint(camera.position)*scale;
   group.visible=maximum||distance<(group.visible?240:215);
  }
 };
}
