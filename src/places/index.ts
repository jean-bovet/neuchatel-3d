import type {Geography} from '../geography';
import {Box3,type Object3D,type PerspectiveCamera} from 'three';
import {Kit,type Maker} from './kit';
import type {PreparedPlace} from './architecture';
import {cloister} from './cloister';
import views from '../stages.json';

import {halles} from './halles';
import {pury} from './pury';
import {bank} from './bank';
import {latin} from './latin';
import {terreaux,nature,caves,gradeTerreaux} from './terreaux';
import {ruechateau,marketDetails,shopLettering} from './oldTown';
import {beaulac,casino} from './lakeside';
import {duerrenmatt,observatoire} from './science';
import {canons,cercle,union,passage,justice} from './historic';
import {diesseTower} from './diesseTower';
import {harbour} from './harbour';
import {restaurant,cafebain,restaurantGrade} from './restaurant';
import {galets} from './galets';
import {stopSigns} from './streets';
import {dupeyrou,levelDuPeyrou} from './dupeyrou';
import {prison,banneret} from './prison';
import {osterwald,levelQuay} from './osterwald';
import {mah} from './mah';
import {paintedDetails} from './paintedDetails';
import {numa} from './numa';
import {ville} from './ville';
import {temple} from './temple';
import {poste,portplace} from './poste';
import {seyon} from './seyon';
import {marche} from './marche';
import {pavillon} from './pavillon';
import {gare,quais,montee,stationGrade} from './gare';
import {rouge} from './rouge';
import {utopie,esplanade,gradeEsplanade} from './utopie';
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
import {evole,evoleGrade} from './evole';
import {vauseyon} from './vauseyon';
import {chavannes,shopSigns} from './chavannes';
import {hopital,faubourglac} from './faubourgs';
import {regional,clos} from './west';
import {coteau} from './vines';
import {borel,levelBorel} from './borel';
import {littorail} from './littorail';
import {godet} from './godet';

// Build-time placement and live construction must use the same ground levels.
export function gradePlaces(g:Geography){
 levelQuay(g);
 levelBorel(g);
 levelDuPeyrou(g);
 restaurantGrade(g);
 g.surfaceAreaIds!.add(50675603);
 gradeEsplanade(g);
 stationGrade(g);
 gradeTerreaux(g);
 evoleGrade(g);
}
const makers:Record<string,Maker>={cloister,halles,pury,harbour,dupeyrou,prison,banneret,osterwald,mah,numa,ville,temple,poste,portplace,seyon,marche,pavillon,gare,quais,rouge,utopie,esplanade,rivage,uni,ofs,stade,jardin,treille,giratoires,hotelrue,avenue,balcons,rochette,evole,vauseyon,chavannes};
Object.assign(makers,{montee,hopital,faubourglac,regional,clos,coteau,borel,littorail,godet,restaurant,galets,cafebain});
makers.ecluse=stopSigns;
makers.bcn=bank;
makers.latin=latin;
Object.assign(makers,{terreaux,nature,caves});
Object.assign(makers,{ruechateau,puryest:marketDetails});
Object.assign(makers,{beaulac,casino,duerrenmatt,observatoire});
Object.assign(makers,{canons,cercle,tourelle:union,passage,justice});
makers.cadran=diesseTower;
export const places=views;
export function makePlace(id:string,g:Geography){
 const kit=new Kit(g);
 makers[id](kit);
 return kit;
}
export function createPlaces(g:Geography,buildings:Object3D,roads:Object3D,trees:number[][],night:{value:number},prepared?:Record<string,PreparedPlace>){
 const fine:{group:Object3D;box:Box3;near:boolean}[]=[];
 for(const view of places){
  if(!makers[view.id])continue;
  const start=performance.now();
  const baked=prepared?.[view.id];
  const kit=baked?new Kit(g,baked):makePlace(view.id,g);
  if(view.id==='chavannes')buildings.add(shopSigns(kit));
  if(view.id==='puryest')buildings.add(shopLettering(kit));
  if(view.id==='mah'||view.id==='rivage'||view.id==='passage'||view.id==='justice'||view.id==='caves')
   buildings.add(paintedDetails(view.id));
  trees.push(...kit.trees);
  if(kit.ground)roads.add(kit.ground.build(view.id+' paving',night));
  buildings.add(kit.build(view.id,night));
  if(kit.close){
   const group=kit.close.build(view.id+' fittings',night);
   fine.push({group,box:new Box3().setFromObject(group),near:true});
   buildings.add(group);
  }
  if(view.id==='stade')buildings.add(playingSurface(night));
  if(view.id==='giratoires')roads.add(junction(kit));
  if(view.id==='avenue')roads.add(premierMars(kit));
  performance.measure('city-place-'+view.id,{start});
 }
 return (camera:PerspectiveCamera,maximum:boolean,moving:boolean)=>{
  const scale=Math.tan(camera.fov*Math.PI/360)/.445;
  for(const item of fine){
   const {group,box}=item;
   const distance=box.distanceToPoint(camera.position)*scale;
   item.near=distance<(item.near?240:215);
   group.visible=maximum||(moving?distance<(group.visible?135:115):item.near);
  }
 };
}
