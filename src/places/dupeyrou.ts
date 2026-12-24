import * as T from 'three';
import {type Kit,type XY,cream,stone,iron} from './shared/kit';
import {front,sash,basin} from './shared/craft';
import {fountainWater} from './shared/fountain';
import {strip,walk} from './shared/ground';
import type {Geography} from '../data/geography';

const gardenYaw=Math.atan2(.636,.772);
export function levelDuPeyrou(g:Geography){
 for(const id of [221351941,221351942,47800796,1036979086])g.surfaceAreaIds?.add(id);
 const t=g.coreTerrain;if(!t)return;
 for(let j=0;j<t.rows;j++){
  const z=t.minZ+j*t.depth/(t.rows-1);
  if(z< -408||z> -351)continue;
  for(let i=0;i<t.columns;i++){
   const x=t.minX+i*t.width/(t.columns-1),index=j*t.columns+i;
   const u=Math.abs(.772*(x-382)-.636*(z+383)),v=.636*(x-382)+.772*(z+383);
   if(u<12||u>27||v< -4||v>8||t.waterMask?.[index])continue;
   t.heights[index]=Math.min(t.heights[index],429+9.55);
  }
 }
}

function gardenSteps(k:Kit){
 k.at([382,0,-383],gardenYaw,()=>{
  for(const side of [-1,1]){
   const block=(u:number,v:number,y:number,w:number,d:number,h:number,c:number)=>
    k.box([side*u,y-h/2,v],[w,h,d],c);
   block(21.9,-4.1,14.28,14.4,8,5.6,0xb09b79);
   block(21.9,-4.1,14.37,14.4,8.1,.1,0xd4c8ad);
   for(let row=0;row<12;row++)for(let i=0;i<11;i++){
    block(15.3+i*1.21+row%2*.6,-.08,9.92+row*.39,1.195,.16,.377,
     [0xc6b08a,0xcbb891,0xd1bd97,0xc3ad89][(row*11+i*3)%4]);
   }
   block(21.9,0,14.44,14.4,.56,.24,cream);
   for(let i=0;i<=56;i++){
    const u=15+i*.24;
    if(i%14===0){
     block(u,0,15.36,.49,.49,5.9,stone);
     block(u,0,15.49,.65,.65,.14,cream);
    }else block(u,0,15.3,.034,.034,.87,iron);
   }
   for(const h of [14.58,15.26,15.35])block(21.72,0,h,13.5,.083,.063,iron);
   // Two flights with a square landing at the change in direction.
   block(26,1.54,11.81,2,2,3.2,stone);
   block(26,1.54,11.91,2,2,.12,cream);
   for(let flight=0;flight<2;flight++)for(let i=0;i<13;i++){
    const u=flight?26:21.25+i*.3,v=flight?2.69+i*.3:1.54;
    const h=flight?11.91+(i+1)*.09:9.87+(i+1)*2.04/13;
    block(u,v,h-.08,flight?2:.3,flight?.3:2,h-9.1,stone);
    block(u,v,h,flight?2.04:.33,flight?.33:2.04,.09,cream);
    for(const s of [-1,1]){
     const x=side*(u+(flight?s*.91:0)),z=v+(flight?0:s*.91);
     block(side*x,z,h+.86,.043,.043,.9,iron);
     const rise=flight?.045:.0785;
     k.bar([x-(flight?0:side*.15),h+.86-rise,z-(flight?.15:0)],[x+(flight?0:side*.15),h+.86+rise,z+(flight?.15:0)],.045,iron);
    }
   }
   block(28.2,4,13.08,2.4,8,4.6,stone);
   block(26,7.22,13.08,2,1.56,4.6,stone);
   block(28.2,4,13.1,2.44,8,.1,0xd4c8ad);
   block(27.1,3.26,13.25,.41,6.52,.21,cream);
   block(27.1,3.26,14.06,.08,6.52,.07,iron);
   for(let i=0;i<26;i++)block(27.1,.16+i*.25,14.05,.04,.04,.82,iron);
   for(let i=0;i<19;i++){
    const v=8.16+i*.32,h=13.08-i*.166;
    block(27.2,v,h,4.4,.32,h-8.67,stone);
    block(27.2,v,h+.04,4.46,.34,.08,cream);
    block(25.1,v,h+.91,.06,.06,.91,iron);
    k.bar([side*25.1,h+.99,v-.16],[side*25.1,h+.824,v+.16],.045,iron);
   }
   block(17.96,.57,10.29,5.44,1.1,1.1,stone);
   block(17.96,.57,10.39,5.55,1.21,.12,cream);
   for(let i=0;i<7;i++)k.post([side*(15.7+i*.75),10.89,.55],.46,.33,1,0x435d32,9,'leaves');
  }
 });
}

// Generalised OSM garden ways 1151956541–48. Last vertex closes each bed.
const beds:XY[][]=[
[[379.7,-349.8],[388.9,-357.3],[390.7,-357.5],[393.2,-356.2],[393.7,-354.7],[392.2,-339.2],[391.7,-338.3],[389.4,-337.9],[379.7,-349.8]],
[[385.5,-365.3],[370.9,-366.8],[367.8,-364.3],[377.2,-352.8],[386.8,-361.1],[386.5,-364.5],[385.5,-365.3]],
[[384.4,-376.9],[388.5,-371.5],[388.5,-370.6],[387.3,-368.5],[385.9,-367.9],[375.0,-369.3],[375.0,-370.1],[383.5,-377.1],[384.4,-376.9]],
[[387.1,-380.1],[396.3,-387.6],[397.0,-387.3],[396.2,-376.9],[395.5,-375.4],[392.2,-374.6],[387.1,-380.1]],
[[400.1,-390.6],[403.2,-393.2],[412.5,-381.8],[403.0,-374.2],[399.5,-375.1],[398.7,-376.5],[400.1,-390.6]],
[[414.9,-378.7],[424.4,-367.1],[424.6,-366.2],[423.8,-365.0],[422.9,-364.7],[407.2,-366.2],[405.9,-367.2],[405.5,-369.8],[406.2,-371.4],[414.9,-378.7]],
[[405.2,-362.9],[407.1,-363.6],[422.6,-362.2],[423.4,-361.9],[424.2,-360.4],[423.6,-359.2],[418.4,-355.0],[413.8,-354.1],[409.9,-352.7],[404.4,-359.2],[404.1,-361.2],[405.2,-362.9]],
[[396.4,-355.3],[396.8,-356.4],[398.2,-357.1],[401.1,-356.5],[406.5,-349.9],[404.2,-346.2],[402.8,-342.2],[396.8,-337.4],[395.5,-337.9],[394.9,-339.3],[396.4,-355.3]],
];
function garden(k:Kit){
 gardenSteps(k);
 const gravel=0xd8cbb4;
 strip(k,[383,-381],[410,-348],49,gravel,.24);
 // Follow the two garden flanks and bend around the southern gate.
 const west:XY[]=[[357,-373],[360,-364],[383,-335],[389,-329],[394,-328],[399,-331],[409,-339]];
 const east:XY[]=[[405,-399],[411,-393],[430,-369],[431,-363],[429,-358],[419,-350]];
 for(const path of [west,east]){
  walk(k,path,3.5,0xb5aa94,.28);
  walk(k,path,2.92,0xcfc3aa,.303);
 }
 for(const [a,b,c,d] of [[361,-365,386,-334],[405,-397,428,-369]]){
  const length=Math.hypot(c-a,d-b),n=Math.ceil(length/.94);
  for(let i=0;i<n;i++){
   const x=a+(c-a)*(i+.5)/n,z=b+(d-b)*(i+.5)/n;
   k.at([x,k.height(x,z),z],Math.atan2(b-d,c-a),()=>{
    k.box([0,.04,0],[length/n+.01,.66,.48],0xa48f76);
    k.box([0,.4,0],[length/n-.013,.093,.57],cream);
   });
  }
 }
 for(const [a,b,c,d] of [[362.3,-364.8,387.7,-332.8],[404.2,-398.2,428,-368.6],[394.5,-331,409.4,-341.5],[418.1,-349,428.6,-358]]){
  const length=Math.hypot(c-a,d-b),n=Math.ceil(length/2);
  for(let i=0;i<n;i++){
   const x=a+(c-a)*(i+.5)/n,z=b+(d-b)*(i+.5)/n;
   k.at([x,k.height(x,z),z],Math.atan2(b-d,c-a),()=>{
    k.box([0,.32,0],[length/n+.03,1.68,.53],stone);
    k.box([0,1.21,0],[length/n+.036,.19,.72],cream);
    k.box([0,1.55,0],[length/n+.055,.65,.47],0x415d32,'leaves');
   });
  }
 }
 for(const [x,z] of [[363,-376],[360,-369],[375,-338],[382,-330],[414,-393],[426,-382],[435,-373],[436,-352],[431,-346]])k.trees.push([x,z,3.2]);
 for(const bed of beds){
  const pts=bed.slice(1).map(([x,z])=>new T.Vector2(x,z));
  const mid=pts.reduce((a,p)=>a.add(p),new T.Vector2()).divideScalar(pts.length);
  for(let i=0;i<pts.length;i++){
   const a=pts[i],b=pts[(i+1)%pts.length];
   const len=a.distanceTo(b),count=Math.ceil(len/.85);
   for(let j=0;j<count;j++){
    const p=a.clone().lerp(b,(j+.5)/count),x=p.x,z=p.y;
    k.at([x,k.height(x,z)+.46,z],Math.atan2(a.y-b.y,b.x-a.x),()=>{
     k.box([0,0,0],[len/count+.1,.56,.49],k.random()>.5?0x4e672d:0x516b31,'leaves');
    });
    if(j%2===0){
     const q=p.clone().lerp(mid,.17+.09*k.random());
     const bloom=k.random()>.45?0xab364b:0xf4b646;
     for(let t=0;t<6;t++){
      const dx=q.x+.37*Math.cos(t),dz=q.y+.37*Math.sin(t);
      const h=k.height(dx,dz);
      k.add(new T.IcosahedronGeometry(.247),[dx,h+.46,dz],0x405e33,'leaves');
      k.add(new T.IcosahedronGeometry(.115+k.random()*.055),[dx,h+.66,dz],t===2?cream:bloom,'leaves');
     }
    }
   }
  }
  const shape=new T.ShapeGeometry(new T.Shape(pts)).rotateX(Math.PI/2);
  const p=shape.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,k.height(p.getX(i),p.getZ(i))+.34);
  shape.computeVertexNormals();k.add(shape,[0,0,0],0x678139,'leaves');
  const closest=pts.reduce((a,b)=>a.distanceTo(new T.Vector2(396,-366))<b.distanceTo(new T.Vector2(396,-366))?a:b);
  const {x,y:z}=closest.clone().lerp(mid,.29);
  const base=k.height(x,z);
  for(let tier=0;tier<3;tier++){
   const r=1-.23*tier;
   k.add(new T.SphereGeometry(r,12,7).scale(1,.72,1),[x,base+.88+tier*.74,z],0x36552f,'leaves');
  }
 }
 const x=396,z=-366,y=k.height(x,z)+.33;
 basin(k,x,z,y,4.45,48);
 k.post([x,y+1,z],.84,.68,.86,stone);
 k.post([x,y+1.44,z],.779,.778,.117,0xd1bd94,32);
 k.post([x,y+1.548,z],.495,.452,.11,0x46594b,24);
 for(let i=0;i<8;i++)k.at([x,y,z],i*Math.PI/4,()=>{
  k.bar([.56,1.26,0],[.84,1.386,0],.062,0x496157);
  k.bar([.777,1.36,0],[.829,1.382,0],.081,0x918361);
 });
 for(let i=0;i<48;i++)k.at([x,y,z],(i+.5)*Math.PI/24,()=>{
  k.box([0,.707,4.409],[.564,.131,.225],i%3?cream:0xdec79e);
  k.box([0,.377,4.445],[.565,.46,.074],i%3?0xb59e78:0xae966f);
 });
 k.details.push(fountainWater({origin:[x,y+.716,z],radius:4.321,sides:48,count:8,yaw:0,
  start:.836,reach:3,height:.67,lift:.467,thickness:.037}));
 k.at([x,y+1.593,z],.661,()=>bather(k));
 strip(k,[400.9,-360.5],[415.5,-342.3],3.2,gravel,.32);
 walk(k,[[422.9,-347.5],[414.1,-344.3],[410.6,-335.5]],3.7,gravel,.34);
 front(k,[419.4,-343.3],[413.3,-339],L=>k.at([L/2,7.39,0],0,()=>gardenGate(k)));
}

function gardenGate(k:Kit){
 const pale=0xe6decc,shadow=0xc4b9a5;
 // Flagstones give way to a short run of steps down to the crossing.
 for(let i=0;i<13;i++){
  const h=-.132*Math.max(0,i-8);
  k.box([0,h-.54,-2.86+i*.61],[11.6,1,.615],0xb4a78d);
  for(let j=0;j<10;j++)k.box([(j-4.5)*1.16,h,-2.86+i*.61],[1.148,.082,.603],
   [0xd2c7b3,0xded4c0,0xd8cebd][(j*5+i)%3]);
 }
 for(const s of [-1,1]){
  k.box([s*5.1,.5,0],[3.1,1.64,.52],stone);
  k.box([s*5.1,1.36,0],[3.13,.15,.64],cream);
  for(let i=0;i<5;i++)k.box([s*5.68,.08-.132*i,2.02+i*.61],[.35,.36,.613],stone);
  k.at([s*3.24,0,.74],-s*.55,()=>{
   k.box([0,.71,0],[1.15,1.53,2.49],stone);
   k.box([0,.23,0],[1.31,.35,2.65],0xbda47f);
   for(const h of [.44,1.39,1.55])k.box([0,h,0],[1.29,.124,2.64],cream);
   k.box([0,.92,1.26],[.91,.7,.05],0xb79d77);
   k.box([0,.92,1.3],[.79,.59,.05],0xdcc498);
   k.box([0,1.67,0],[1.16,.15,2.54],shadow);
   const sculpt=(x:number,y:number,z:number,w:number,h:number,d:number,color=pale)=>
    k.add(new T.SphereGeometry(1,10,7),[x,1.73+y,z],color,'solid',[w,h,d]);
   sculpt(0,.37,-.27,.412,.32,.852);
   sculpt(0,.54,.356,.375,.492,.356);
   for(const sign of [-1,1]){
    sculpt(sign*.288,.254,-.683,.22,.265,.406);
    sculpt(sign*.318,.138,-.417,.146,.138,.418);
    sculpt(sign*.22,.207,.616,.132,.157,.496);
    sculpt(sign*.22,.124,1.018,.169,.115,.179);
    for(let toe=-1;toe<=1;toe++)sculpt(sign*.22+toe*.086,.091,1.138,.053,.071,.088);
   }
   k.post([0,2.69,.38],.203,.142,.442,pale);
   k.at([0,2.96,.4],s*.25,()=>{
    k.add(new T.SphereGeometry(1,12,9),[0,0,0],pale,'solid',[.223,.301,.238]);
    k.add(new T.SphereGeometry(1,12,8),[0,.098,-.078],shadow,'solid',[.258,.272,.245]);
    for(const side of [-1,1])for(let i=0;i<5;i++)
     k.add(new T.SphereGeometry(.104,7,5),[side*(.196+.019*i),.127-i*.104,-.075],shadow);
    k.post([0,.31,-.04],.22,.16,.135,pale,10);
    k.bar([0,.05,.216],[0,-.067,.269],.038,pale);
    for(const side of [-1,1])k.bar([side*.05,.037,.227],[side*.135,.05,.19],.022,shadow);
   });
  });
  // Open leaves on the garden side leave the fountain on axis.
  k.at([s*2.313,0,.61],-s*1.15,()=>{
   for(let i=0;i<=12;i++){
    const x=-s*i*.19,h=2.49+.31*(1-Math.cos(i*Math.PI/12));
    k.post([x,h/2+.09,0],i%12?.021:.047,.023,h,iron,6);
    k.post([x,h+.18,0],.055,.001,.17,0xb89552,6);
    if(i<12)k.add(new T.TorusGeometry(.088,.013,4,10),[x-s*.095,.51,0],iron);
   }
   for(const h of [.18,.392,.62,2.35,2.49])k.box([-s*1.14,h,0],[2.32,.058,.078],iron);
  });
 }
}
function diningTable(k:Kit,u:number){
 k.at([u,10.14,2.5],0,()=>{
  const fabric=0xf4e9d4,wood=0x795137;
  k.post([0,1.48,0],.042,.035,3.08,wood);
  k.post([0,2.63,0],1.93,.075,.63,fabric,12);
  k.post([0,2.254,0],1.93,1.93,.13,cream,12);
  k.post([0,2.997,0],.078,.057,.16,wood);
  for(let i=0;i<12;i++)k.at([0,0,0],Math.PI*i/6,()=>{
   k.bar([0,2.901,0],[0,2.311,1.926],.018,0xbfa888);
   k.bar([0,1.973,0],[0,2.567,1.07],.015,wood);
  });
  k.post([0,.046,0],.32,.287,.092,iron);
  k.post([0,.43,0],.095,.066,.68,iron);
  k.post([0,.756,0],.62,.62,.078,fabric,20);
  for(let i=0;i<4;i++)k.at([0,0,.001],i*Math.PI/2+.43,()=>{
   k.post([0,.81,.41],.124,.143,.03,0xffffff);
   k.post([.155,.872,.266],.039,.051,.15,0x9faeab,7);
   k.box([0,.453,.91],[.48,.084,.455],0x687665);
   for(const x of [-.2,.2]){
    k.bar([x,0,.664],[x,.453,.736],.023,wood);
    k.bar([x,0,1.148],[x,.46,1.077],.023,wood);
    k.bar([x,.46,1.077],[x,.932,1.167],.024,wood);
   }
   for(let j=0;j<3;j++)k.box([0,.697+j*.091,1.124+j*.017],[.441,.074,.038],wood);
  });
 });
}

function terraceDoors(k:Kit,u:number){
 const frame=0x405550;
 k.box([u,11.64,.234],[2.18,3.05,.28],stone);
 k.box([u,11.61,.38],[1.88,2.94,.08],frame);
 for(const s of [-1,1]){
  k.box([u+s*1.021,11.53,.387],[.149,2.78,.151],cream);
  k.box([u+s*.451,11.793,.435],[.815,2.304,.053],0x31404b,'pane');
  k.box([u+s*.451,10.382,.449],[.71,.265,.054],0x56695e);
  k.box([u+s*.451,11.793,.48],[.033,2.306,.049],cream);
  for(let i=1;i<=4;i++)k.box([u+s*.451,10.64+.46*i,.48],[.814,.044,.054],cream);
  k.bar([u+s*.099,11.09,.518],[u+s*.099,11.391,.518],.024,0xdab46d);
 }
 k.box([u,13.019,.438],[2.32,.171,.293],cream);
}

export function dupeyrou(k:Kit){
 garden(k);
 for(const [a,b,c,d,central] of [[377.5,-380.1,369.9,-373.7,0],[386.1,-386.6,377.8,-379.8,1],[393.5,-393.2,385.8,-386.9,0]]){
  front(k,[a,b],[c,d],L=>{
   k.box([L/2,9.727,2.07],[L,.797,4.86],0xb7a587);
   for(let i=0;i<10;i++)for(let j=0;j<7;j++)
    k.box([(i+.5)*L/10,10.121,.32+.64*j],[L/10-.01,.038,.631],
     [0xddcfb5,0xe3d5bb,0xd8cbb5][(i+j*2)%3]);
   for(let i=0;i<2;i++)
    k.box([L/2,9.794-.144*i,4.646+.349*i],[L,.397,.351],cream);
   k.box([L/2,17,0],[L,14.55,.2],0xf1dfbd);
   for(const h of [10.3,13.3,19.56,20,23.91,24.38])k.box([L/2,h,.19],[L+.15,.26,.58],stone);
   for(const u of [.36,L-.36]){
    k.box([u,16.46,.25],[.62,6.14,.54],stone);
    for(const h of [13.54,19.18])k.box([u,h,.33],[.88,.49,.71],cream);
    k.box([u,22,.19],[.54,3.7,.36],stone);
    for(let h=20.4;h<24;h+=.47)k.box([u,h,.39],[.61,.42,.13],cream);
   }
   for(let i=0;i<3;i++){
    const u=L/2+(i-1)*(L-3.54)/2;
    sash(k,u,21.93,.16,1.31,1.97);
    k.box([u,23.14,.32],[1.85,.17,.33],cream);
    k.box([u,23.03,.36],[.32,.43,.37],stone);
    if(central){
     k.arch(u,13.47,.27,2.04,5.18);
     k.box([u,15.6,.33],[.088,4.23,.12],cream);
     for(const h of [15.46,17.52])k.box([u,h,.34],[2,.13,.17],cream);
     for(let j=-2;j<=2;j++){
      const t=j*Math.PI/6;
      k.bar([u,17.52,.48],[u+.94*Math.sin(t),17.52+.94*Math.cos(t),.48],.032,cream);
     }
     k.box([u,18.79,.49],[.41,.59,.33],stone);
    }else{
     sash(k,u,16.19,.16,1.48,4.02);
     k.add(new T.TorusGeometry(.88,.113,6,18,Math.PI).scale(1,.39,1),[u,18.19,.33],stone);
     k.box([u,18.52,.39],[.34,.51,.28],stone);
    }
    for(const side of [-1,1]){
     k.box([u+side*.34,16,.48],[.033,3.83,.049],cream);
     for(const y of [14.77,16.41])k.box([u,y,.49],[central?2:1.47,.039,.052],cream);
    }
    if(central)terraceDoors(k,u);
    else sash(k,u,11.62,.19,1.41,2.39);
   }
   if(central){
    for(const s of [-1,1])for(const r of [1.73,4.78]){
     const x=L/2+s*r;
     k.post([x,10.489,1.11],.279,.386,.698,0xa87350);
     k.post([x,10.803,1.11],.413,.413,.122,0xd29a70);
     k.post([x,11.053,1.11],.063,.059,.45,0x694a35);
     k.add(new T.SphereGeometry(.433,12,8),[x,11.54,1.11],0x405b31,'leaves');
     k.post([x,12.043,.622],.135,.176,.39,0xffe7bb,6,'lamp');
     k.post([x,12.294,.622],.236,.065,.134,iron,6);
     k.bar([x,12.42,.622],[x,12.42,.18],.032,iron);
    }
    k.box([L/2,13.35,.72],[L,.34,1.77],cream);
    for(let i=.2;i<L;i+=.24)k.post([i,13.99,1.55],.033,.03,1,iron,6);
    k.box([L/2,14.48,1.55],[L,.07,.08],iron);
    for(let u=.56;u<L-.3;u+=.72)k.add(new T.TorusGeometry(.29,.027,5,12),[u,14,1.6],iron);
    const m=L/2;
    for(let j=-11;j<=11;j++)k.post([m+j*.423,24.93,.28],.117,.079,1,stone,8);
    k.box([m,25.43,.3],[10.15,.19,.45],cream);
    k.box([m,25,.26],[2.66,1.16,.54],stone);
    for(const s of [-1,1]){
     for(const u of [m+s*4.96,m+s*1.47]){
      k.box([u,25,.32],[.51,1.14,.57],stone);
      k.add(new T.SphereGeometry(.34,9,6),[u,25.64,.35],cream);
     }
     k.post([m+s*1.7,16.53,.47],.256,.215,5.77,stone,12);
     k.add(new T.SphereGeometry(.67,10,7).scale(1,1.31,.46),[m+s*.58,25.51,.45],stone);
     for(let j=0;j<5;j++)
      k.add(new T.SphereGeometry(.22,8,6).scale(1,1.6,.72),[m+s*(.7+j*.31),25.4-j*.12,.3],cream);
    }
    k.add(new T.TorusGeometry(.62,.13,8,24).scale(.83,1,1),[m,25.51,.47],cream);
    k.add(new T.SphereGeometry(.54,14,8).scale(.86,1,.4),[m,25.51,.34],0xad9063);
   }else{
    k.box([L/2,26.51,-3.33],[.91,4.54,1.04],cream);
    k.box([L/2,28.79,-3.33],[1.12,.23,1.26],stone);
    for(const s of [-1,1])k.post([L/2+s*.234,29.09,-3.33],.164,.155,.51,iron,8);
    for(const u of [2.4,L-2.4])diningTable(k,u);
    k.add(new T.TorusGeometry(.69,.18,8,24),[L/2,25.37,-.37],stone);
    k.add(new T.CircleGeometry(.63,20),[L/2,25.37,-.38],iron);
   }
  });
 }
 for(const [x,z] of [[370,-366],[404,-392],[393,-335],[425,-361]])k.lamp(x,k.height(x,z)+.25,z);
}

// An original, simplified bronze figure. The weight rests on the back leg.
function bather(k:Kit){
 const bronze=0x3f5b50,dark=0x30463f,light=0x577368;
 function oval(x:number,y:number,z:number,w:number,h:number,d:number,c=bronze,roll=0){
  k.add(new T.SphereGeometry(1,14,10).scale(w,h,d).rotateZ(roll),[x,y,z],c);
 }
 function limb(a:[number,number,number],b:[number,number,number],r:number,s:number){
  k.bar(a,b,r,bronze,12,s);
 }
 for(const side of [-1,1]){
  const x=side*.108,z=side<0?.127:-.067;
  oval(x,.052,z+.051,.073,.061,.148);
  limb([x,.072,z],[x,.308,z+.032],.051,.085);
  limb([x,.308,z+.032],[x,.539,z+.091],.085,.078);
  oval(x,.537,z+.091,.084,.103,.087);
  limb([x,.54,z+.091],[x+.039,.938,-.023],.083,.139);
 }
 oval(.044,.95,-.015,.241,.225,.187);
 oval(.017,1.143,.003,.188,.29,.148,bronze,-.112);
 oval(-.027,1.354,.023,.247,.237,.172,bronze,.162);
 limb([-.028,1.459,.023],[-.077,1.634,.089],.092,.081);
 oval(-.092,1.715,.112,.126,.164,.144,light,-.24);
 oval(-.083,1.78,.059,.137,.142,.141,dark);
 oval(-.045,1.776,-.067,.089,.083,.072,dark);
 oval(-.141,1.692,.234,.026,.04,.025,light);
 for(const side of [-1,1]){
  const x=-.032+side*.204,elbow=side*.365;
  const h=side===1?1.31:1.193;
  oval(x,1.424,.024,.096,.108,.104);
  limb([x,1.429,.024],[elbow,h,.191],.079,.057);
  oval(elbow,h,.191,.061,.065,.061);
  limb([elbow,h,.191],[side*.076,1.328,.271],.058,.039);
  oval(side*.051,1.337,.268,.079,.041,.049,light,side*.22);
 }
}
