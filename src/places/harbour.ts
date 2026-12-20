import * as T from 'three';
import {type Kit,type XY,iron,cream,glass} from './kit';
import {front} from './craft';
import {landing} from './landing';
import {portStage,quayOffsets} from './portStages';
import {portQuay} from './portQuay';
import {breakwater} from './breakwater';

// OSM pier axes in the project's LV95 frame, plus an inferred middle finger in the east basin.
const axes:XY[][]=[
 [[340.5,3.9],[318.1,-29.9]],[[363.8,-12.3],[341.8,-45.6]],
 [[393.2,-31.6],[365.7,-73.2]],[[417.4,-46.7],[390,-87.7]],
 [[461.7,5.9],[443.7,-22.1]],[[483,-15.1],[522,42.7]],
 [[522,-14],[557,39]],[[548,-24.9],[586.3,33.5]],
 [[572.2,-44.7],[619.8,28]],[[597.2,-60.1],[644.1,11.5]],
 [[331.5,39.6],[349.3,66.1]],[[345.9,80.9],[387.7,51.7]],[[341.9,19.9],[359.8,47]]
];
function hull(k:Kit,length:number,beam:number){
 const shape=new T.Shape();
 shape.moveTo(-.36*beam,0);
 shape.bezierCurveTo(-.53*beam,.27*length,-.6*beam,.74*length,0,length);
 shape.bezierCurveTo(.6*beam,.74*length,.53*beam,.27*length,.36*beam,0);
 shape.closePath();
 const navy=[0x284960,0x486978,0x416564,0x812f27,0xede6d2][Math.floor(k.random()*5)];
 const white=0xf2efe4;
 for(const [base,depth,color] of [[-.31,.57,navy],[.26,.076,cream],[.336,.083,navy],[.419,.281,white]]){
  const shell=new T.ExtrudeGeometry(shape,{depth,curveSegments:5,bevelEnabled:false});
  k.add(shell.rotateX(Math.PI/2),[0,base+depth,0],color);
 }
 k.box([0,.725,length*.21],[beam*.63,.09,length*.28],0xa68a6b);
 k.box([0,.88,length*.51],[beam*.64,.41,length*.32],white);
 k.box([0,1.21,length*.5],[beam*.6,.35,length*.26],glass);
 k.box([0,1.42,length*.49],[beam*.67,.14,length*.31],k.random()<.61?white:navy);
 k.fine(k=>{for(const d of [-1,1]){
  for(const t of [.39,.5,.61])k.box([d*beam*.304,1.22,length*t],[.043,.36,.057],white);
  for(const t of [.32,.6]){
   k.post([d*beam*.456,.51,length*t],.108,.109,.52,cream,8);
   k.bar([d*beam*.456,.72,length*t],[d*beam*.37,1.02,length*t],.018,iron);
  }
  let last:[number,number,number]=[d*beam*.39,1.08,.18];
  for(const [t,r] of [[.3,.43],[.59,.398],[.78,.297],[.92,.14],[.986,0]]){
   const tip:[number,number,number]=[d*beam*r,1.07+t*.14,t*length];
   k.bar(last,tip,.023,cream,5);
   k.bar([tip[0],.679,tip[2]],tip,.019,iron,5);
   last=tip;
  }
  k.bar([d*beam*.31,.68,0],[d*beam*.46,.61,-.66],.024,cream);
 }});
 // Use length as a stable variation key so fittings never reseed the moorings.
 const variant=Math.floor(length*100)%10;
 const canvas=[0x16366c,0x275787,0x254565,0x476785,0xadafa6][variant%5];
 if(variant<7){
  const hood=new T.CylinderGeometry(1,1,.31*length,10,1,false,-Math.PI/2,Math.PI);
  hood.rotateX(Math.PI/2).scale(.36*beam,.83,1);
  k.add(hood,[0,.79,.195*length],canvas);
  for(const t of [.09,.27]){
   const hoop=new T.TorusGeometry(1,.021,4,10,Math.PI).scale(.36*beam,.84,1);
   k.fine(local=>local.add(hoop,[0,.79,t*length],0xa5b7be));
  }
 }else{
  for(const x of [-.24,.24])k.box([x*beam,.86,.18*length],[.34,.2,length*.24],cream);
  k.add(new T.TorusGeometry(.21,.057,5,14),[0,.89,-.06],0xd25928);
 }
 if(k.random()<.49){
  const h=length*1.29,z=length*.56;
  k.post([0,h/2+.7,z],.068,.039,h,0xdad9cf,7);
  k.bar([-beam*.54,h*.65,z],[beam*.54,h*.65,z],.038,white);
  k.post([0,h+.74,z],.064,.064,.12,cream,6,'pane');
  k.bar([0,2.02,z],[0,2.02,.49],.14,canvas);
  k.fine(local=>{
   local.bar([0,h+.67,z],[0,2.02,.49],.012,iron,4);
   for(const t of [.23,.35,.47])local.bar([0,2.02,length*t],[0,2.02,length*t+.045],.15,cream);
   for(const s of [-1,1])local.bar([0,h+.68,z],[s*beam*.38,.75,length*.35],.016,iron,4);
   local.bar([0,h+.66,z],[0,.7,length*.95],.017,iron,4);
  });
 }else if(variant>=7)k.box([0,1,length*.17],[beam*.37,.42,length*.13],navy);
}
function gangway(k:Kit){
 const top=3.064,low=.735,start=3.34,run=11.34;
 const grade=(top-low)/run,angle=-Math.atan(grade);
 const deck=new T.BoxGeometry(Math.hypot(run,top-low),.169,1.779).rotateZ(angle);
 k.box([1.65,top-.099,0],[3.5,.199,1.789],0xb2a383);
 k.add(deck,[start+run/2,(top+low)/2-.084,0],0xac9876);
 const level=(x:number)=>top-Math.max(0,x-start)*grade;
 for(const sign of [-1,1]){
  const z=sign*.844;
  for(const u of [.8,start])k.post([u,top+.5,z],.046,.046,1,iron,7);
  for(let i=1;i<=9;i++){
   const x=start+i*run/9;
   k.post([x,level(x)+.5,z],.039,.039,1,iron,6);
  }
  for(const h of [.079,.531,1]){
   const colour=h===1?cream:iron;
   k.bar([.8,top+h,z],[start,top+h,z],.039,colour);
   k.bar([start,top+h,z],[start+run,low+h,z],.039,colour);
  }
  k.bar([start,top-.117,z],[start+run,low-.117,z],.096,iron);
 }
 k.fine(local=>{
  for(let j=0;j<46;j++){
   const x=start+(j+.5)*run/46;
   local.add(new T.BoxGeometry(.027,.022,1.662).rotateZ(angle),[x,level(x)+.009,0],0xe0d9ca);
  }
 });
}

export function harbourDecks(k:Kit){
 marina(k,true);
}
export function harbour(k:Kit){
 landing(k);
 portQuay(k);
 marina(k,false);
 harbourTrees(k);
 breakwater(k);
}
export function harbourTrees(k:Kit){
 k.trees.push([464,61,3.4],[625,29,3.6],[640,24,4.1]);
 const inside=insideLake(k);
 for(const [x,z] of [[282,-1],[289,10],[296,21],[303,32],[310,43],[334.8,-48.3],[352,-60],[403,-91],[503,-73],[515,-81]])
  if(!inside(x,z))k.trees.push([x,z,3.6]);
}
function insideLake(k:Kit){
 const lake=k.g.water.reduce((a,b)=>a.length>b.length?a:b);
 return (x:number,z:number)=>{
  let yes=false;
  for(let i=0,j=lake.length-1;i<lake.length;j=i++){
   const a=lake[i],b=lake[j];
   if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes;
  }
  return yes;
 }
}
function marina(k:Kit,simple:boolean){
 const inside=insideLake(k),occupied:XY[]=[];
 for(const [i,[a,b]] of axes.entries())front(k,a,b,L=>{
  const dx=(a[0]-b[0])/L,dz=(a[1]-b[1])/L;
  const ramp=i>=7&&i<=9;
  const {width,offset}=deck(k,L,i);
  if(simple){
   // Approximate the paddle steamer at the same berth as portStage.
   if(i===2)k.at([offset+24,0,-8.1],0,()=>{
    k.box([1,.8,0],[44,1.7,6],cream);
    k.box([-1,2.8,0],[31,2.3,4.6],glass);
    k.box([-1,4,0],[33,.35,6],cream);
    k.box([-6,5,0],[21,2,5],cream);
    k.box([0,7,0],[2,6,2],0xdc9932);
    k.box([0,9.5,0],[2,2,2],iron);
    k.box([16,6,0],[.2,10,.2],iron);
   });
  }else{
   if(ramp)gangway(k);
   if(i<4)k.at([offset,0,0],0,()=>portStage(k,i,L-offset));
   k.fine(local=>{
    for(let u=.6+offset;u<L;u+=.44)local.box([u,.706,0],[.023,.016,width],0x837b68);
   });
   for(const s of [-1,1]){
    k.box([(L+offset)/2,.44,width*.5*s],[L-offset,.18,.113],iron);
    for(let u=ramp?16:i<4?offset+8.6:2.2;u<L;u+=4.2){
     k.post([u,.768,width*.413*s],.059,.052,.15,iron,6);
     k.box([u,.856,width*.413*s],[.33,.056,.082],iron);
    }
   }
   for(let u=1;u<L;u+=8.4){
    if(u<offset||(i<4&&u<offset+8))continue;
    for(const d of [-1,1])k.post([u,.15,d*width*.49],.15,.14,1.91,iron,8);
    if((u<2&&!ramp)||u>L-9){
     k.lamp(u,.7,0,2.6);
     k.add(new T.TorusGeometry(.29,.077,6,16),[u,1.43,.14],0xcf5325);
    }
   }
  }
  for(let u=3;u<L-2;u+=4.2)for(const side of [-1,1]){
   if(k.random()<(i<4?.69:.14))continue;
   const length=5.6+3.65*k.random(),beam=length*.31,off=width/2+.66;
   const footprint:XY[]=[];
   for(const v of [0,length*.5,length]){
    const x=b[0]+dx*u-dz*(off+v)*side,z=b[1]+dz*u+dx*(off+v)*side;
    for(const d of [-1,1])footprint.push([x+dx*d*beam/2,z+dz*d*beam/2]);
   }
   if(footprint.some(([x,z])=>!inside(x,z)||occupied.some(([a,b])=>Math.hypot(x-a,z-b)<.98)))continue;
   occupied.push(...footprint);
   // Keep the passenger berth and the approaches clear without reseeding
   // the rest of the marina. Each hull uses three palette/type draws.
   if(i===3||(i===2&&side<0)||(i<4&&u<offset+9)||(ramp&&u<14.7)){
    k.random();k.random();k.random();continue;
   }
   if(simple){
    k.random();k.random();
    k.box([u,.36,side*(off+length*.45)],[beam*.86,.78,length*.9],0xf2efe4);
    k.box([u,1.07,side*(off+length*.42)],[beam*.68,.65,length*.46],0x506781);
    if(k.random()<.49)k.box([u,length*.65,side*(off+length*.56)],[.1,length*1.29,.1],cream);
    continue;
   }
   k.at([u,0,side*off],side>0?0:Math.PI,()=>hull(k,length,beam));
   if(i<4)for(const d of [-1,1]){
    const x=u+d*1.52;
    k.post([x,.8,side*1.61],.084,.084,.23,iron,6);
    k.bar([u+d*beam*.31,.68,side*off],[x,.85,side*1.61],.029,cream,5);
   }
  }
 });
}
function deck(k:Kit,L:number,i:number){
 const width=i<4?3.5:1.8,offset=quayOffsets[i]??(i>=7&&i<=9?3:0);
 k.box([(L+offset)/2,.29,0],[L-offset,.58,width],0x6c726d);
 k.box([(L+offset)/2,.63,0],[L-offset,.14,width+.11],0xc4b69c);
 return {width,offset};
}
