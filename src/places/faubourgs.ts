import {Kit,type XY,stone,cream,iron,oak,glass} from './shared/kit';
import {front,sash} from './shared/craft';
import {surface} from './jardin';
import {walk} from './shared/ground';
import {hopitalAxis as axis} from '../roads/centralRoads';

const lime=[0xe4c794,0xdcc3a4,0xcaba93,0xf0d9b0,0xbec3ac];
const shutters=[0x40594a,0x6a4740,0x364b55,0x495844,0x55463d];
type Wall=[number,number,number,number,number,number,number,number];
// Individual wall planes, street level, eaves, number of bays and colour.
function residence(k:Kit,[a,b,c,d,base,top,n,id]:Wall,garden=false){
 front(k,[a,b],[c,d],L=>{
  const width=L/n,step=(top-base)/4;
  k.box([L/2,(base+top)/2-.41,.05],[L,top-base+.82,.16],lime[id]);
  for(const h of [base+.28,base+step,top-.33])k.box([L/2,h,.19],[L,.18,.37],cream);
  for(const x of [.22,L-.22])for(let i=0;i<Math.floor((top-base)/.58);i++){
   k.box([x,base+.29+i*.58,.17],[i%2===0?.43:.32,.552,.14],stone);
  }
  for(let j=0;j<n;j++){
   const x=width*(j+.5);
   const entrance=j===Math.floor((n-1)/2)&&width>2.49;
   for(let i=0;i<4;i++){
    const h=base+i*step;
    if(i===0&&entrance){
     k.arch(x,h,.27,1.91,step-.19,false,oak);
     for(const s of [-1,1]){
      k.box([x+s*.455,h+1.23,.32],[.85,2.4,.095],0x59382a);
      for(const v of [.59,1.74])k.box([x+s*.455,h+v,.39],[.64,.85,.063],v<1?oak:glass);
      k.box([x+s*.13,h+1.11,.47],[.055,.39,.072],0xb38c4c);
     }
     k.box([x,h+.02,.51],[2.12,.17,.83],cream);
     continue;
    }
    const shutter=i>0&&width>2.54?shutters[id]:0;
    const w=width<2.6?.94:1.08;
    sash(k,x,h+step*.515,.15,w,step*.58,shutter);
    k.box([x,h+step*.84,.25],[w+.4,.137,.25],cream);
    if(i===1&&entrance){
     k.box([x,h+.34,.62],[2.08,.19,1.08],stone);
     for(const s of [-1,1]){
      k.bar([x+s*.89,h-.19,.27],[x+s*.89,h+.27,1],.085,stone);
      k.box([x+s*.966,h+1.32,.69],[.063,.069,.96],iron);
     }
     k.box([x,h+1.32,1.15],[2,.068,.075],iron);
     for(let r=-6;r<=6;r++)k.box([x+r*.16,h+.86,1.15],[.03,.92,.04],iron);
    }
    if(!i&&!garden){
     for(let r=-2;r<=2;r++)k.box([x+r*.19,h+step*.4,.43],[.028,step*.39,.031],iron);
     for(const v of [.24,.58])k.box([x,h+step*v,.426],[w+.09,.042,.071],iron);
    }
   }
  }
 });
}
export function hopital(k:Kit){
 const walls:Wall[]=[
  [272.14,-217.8,255.85,-208.86,6.87,21.4,6,0],
  [283.69,-224.28,272.14,-217.8,6.67,21.51,4,3],
  [293.29,-229.7,283.69,-224.28,6.58,21.22,4,1],
  [298.93,-233.03,293.29,-229.7,6.49,21.24,2,1],
  [308.43,-238.88,300.03,-233.72,6.43,21.26,3,1],
  [273.12,-207.01,279.57,-210.7,6.78,19.57,3,4],
  [279.57,-210.7,284.53,-213.53,6.66,19.67,2,2],
  [284.38,-213.79,292.32,-218.38,6.62,19.45,3,2],
  [292.48,-218.12,297.61,-221.03,6.52,19.73,2,2],
  [301.98,-223.4,312.89,-229.96,6.44,20.89,4,3],
  [320.94,-234.44,334.56,-242.21,6.13,21.14,5,0]
 ];
 for(const wall of walls)residence(k,wall);
 // The service loop meets this short approach at both ends. Keep the
 // mouths open, including the mapped crossing at the Hôtel-de-Ville end.
 walk(k,[[178.02,-171.91],[184.98,-172.67],[187.24,-173.46],axis[0]],5.32,0x686868,.32,'asphalt');
 walk(k,axis,11.4,0xbfb29d,.25,'asphalt');
 // Continue the three mapped access roads across the wide paving.
 walk(k,[axis[0],[206.13,-173.95]],3.67,0x646668,.31,'asphalt');
 walk(k,[axis[4],[337.7,-242.42]],5.9,0x646668,.31,'asphalt');
 walk(k,[axis[5],[340.01,-259.12]],3.4,0x646668,.31,'asphalt');
 walk(k,axis,5.75,0xe3d5b9,.29,'asphalt');
 walk(k,axis,5.32,0x686868,.32,'asphalt');
 for(const [x,z] of [[245,-201],[264,-211.6],[282,-222],[302,-233.3],[323,-246],[340,-256]]){
  k.lamp(x,k.height(x,z)+.23,z,3.5);
 }
}

function fence(k:Kit,a:XY,b:XY){
 front(k,a,b,L=>{
  const count=Math.ceil(L/2.45),w=L/count;
  for(let i=0;i<count;i++){
   const t=(i+.5)/count,x=t*L,y=k.height(b[0]+t*(a[0]-b[0]),b[1]+t*(a[1]-b[1]));
   k.box([x,y+.24,0],[w+.01,.73,.39],stone);
   k.box([x,y+.63,0],[w,.11,.5],cream);
   k.box([x-w/2,y+.97,0],[.22,1.35,.31],stone);
   for(const h of [.78,1.53])k.box([x,y+h,0],[w,.058,.054],iron);
   for(let j=1;j<11;j++)k.box([x+(j/11-.5)*w,y+1.17,0],[.033,.94,.033],iron);
  }
 });
}

export function faubourglac(k:Kit){
 residence(k,[284.18,-189.99,267.98,-180.89,6.71,19.29,5,3],true);
 residence(k,[306.58,-205.31,289.73,-195.54,6.72,19.93,6,0],true);
 surface(k,[[279,-149],[305,-164],[328,-178],[311,-208],[306,-205],[289,-195],[290,-194],[284,-190],[286,-186],[271,-177],[265,-174]],.12,0x778d46,false,true);
 walk(k,[[293,-156],[293,-157],[289,-164],[280,-179],[276,-186]],1.96,0xc7b993,.23,'asphalt');
 walk(k,[[289,-164],[297,-168],[288,-184],[280,-179],[271,-174],[280,-159],[289,-164]],1.26,0xc5b48e,.24,'asphalt');
 walk(k,[[308,-166],[295,-193],[308,-201]],1.65,0xcdbea0,.25,'asphalt');
 walk(k,[[308,-201],[321,-178],[306,-170]],1.24,0xc5b48e,.24,'asphalt');
 for(const [a,b] of [[[310,-168],[325,-176]],[[298,-191],[306,-196]],[[267,-172],[275,-158]]] as [XY,XY][]){
  front(k,a,b,L=>{
   const count=Math.ceil(L/.63);
   for(let i=0;i<count;i++){
    const t=(i+.5)/count,y=k.height(b[0]+t*(a[0]-b[0]),b[1]+t*(a[1]-b[1]));
    k.box([L*t,y+.47,0],[L/count+.01,.74+.08*k.random(),.78],i%3?0x50652d:0x536a34,'leaves');
   }
  });
 }
 for(const [x,z] of [[314,-175],[316,-176.3],[318,-177.6]]){
  surface(k,[[x-.93,z-.12],[x+.18,z-.84],[x+.88,z+.1],[x-.17,z+.86]],.19,0xa53949,true);
 }
 for(const [a,b] of [[[279,-149],[291.5,-156.2]],[[294,-157.6],[305,-164]],[[305,-164],[328,-178]],[[305,-164],[290,-194]]] as [XY,XY][])fence(k,a,b);
 for(const [x,z,r] of [[273,-167,3.7],[300,-165,3.25],[307,-175,4.37],[318,-181,2.38],[306,-198,2.92],[292,-180,1.94]]){
  k.trees.push([x,z,r]);
 }
 for(const [x,z] of [[281,-173],[286,-176],[302,-187],[305,-188]]){
  k.bench(x,k.height(x,z)+.12,z,.51);
 }
}
