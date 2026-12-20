import * as T from 'three';
import {portRocks} from './portRocks';
import {type Kit,type XY,iron,cream} from './kit';
import {walk} from './ground';
import {front} from './craft';

const south:XY[]=[[468.6,2.1],[467.3,9.1],[464.5,56.8],[465.5,61.8],[467.8,65.5],[470.3,68],[472.9,70.2],[477.2,72.5],[481.1,73.4],[500.3,76.9],[523.8,78.7],[543.4,78.9],[566.8,78.4]];
const east:XY[]=[[573.4,30.8],[586.3,33.5],[605.1,34.3],[614.2,34.6],[651.6,26.9],[686.3,12.3]];
const quay:XY[]=[[605.1,34.3],[619.8,28],[632.6,19.9],[644.1,11.5],[658.7,.4],[669.7,-12.4],[674.3,-29.1]];

function light(k:Kit,x:number,z:number,base:number,red:boolean){
 const tint=red?0xb63125:0x146746;
 k.at([x,base,z],0,()=>{
  k.post([0,.064,0],.83,.812,.25,0xb4afa1,16);
  k.post([0,.251,0],.497,.497,.143,iron);
  k.post([0,1.81,0],.336,.209,3.05,cream);
  for(let i=0;i<2;i++)k.post([0,1.25+i*1.41,0],.326-.059*i,.302-.059*i,.578,tint);
  k.post([0,3.34,0],.643,.643,.119,tint,16);
  k.post([0,3.759,0],.264,.264,.759,red?0xff1608:0x04ed55,16,'lamp');
  for(let i=0;i<8;i++)k.at([0,0,0],i*Math.PI/4,()=>{
   k.post([0,3.771,.389],.022,.022,.8,iron,5);
   k.post([0,.349,.433],.033,.033,.075,cream,5);
  });
  k.post([0,4.24,0],.517,.108,.265,tint,16);
  k.post([0,4.454,0],.057,.045,.21,iron);
 });
}

export function breakwaterGround(k:Kit){
 walk(k,south,6.5,0xbab3a6,.382);
 walk(k,south,3.42,0x878888,.413,'asphalt');
 for(const path of [east,quay]){
  walk(k,path,4.57,0xc7bcaa,.36);
  walk(k,path,3.94,0x938f87,.384,'asphalt');
 }
}

export function breakwater(k:Kit){
 const rocks=portRocks();
 const rock=new T.Object3D(),tint=new T.Color();
 const place=(x:number,y:number,z:number)=>{
  rock.position.set(x,y,z);
  rock.rotation.set(k.random(),k.random()*6,k.random());
  rock.scale.set(.72+k.random()*.56,.55+k.random()*.41,.74+k.random()*.49);
  rock.updateMatrix();
  const n=rocks.count++;
  rocks.setMatrixAt(n,rock.matrix);
  const wet=y<.8;
  rocks.setColorAt(n,tint.setHSL(.076+k.random()*.05,.058+k.random()*.092,(wet?.104:.184)+k.random()*.19));
 };
 breakwaterGround(k);
 for(let i=1;i<south.length;i++){
  const a=south[i],b=south[i-1],length=Math.hypot(a[0]-b[0],a[1]-b[1]);
  const dx=(a[0]-b[0])/length,dz=(a[1]-b[1])/length;
  const steps=Math.ceil(length/1.31);
  for(let j=0;j<steps;j++)for(const side of [-1,1]){
   const u=length*(j+.5)/steps;
   const x=b[0]+dx*u,z=b[1]+dz*u;
   const v=side*2.76;
   const h=k.height(x-v*dz,z+v*dx)+.414;
   k.at([x-v*dz,h,z+v*dx],Math.atan2(-dz,dx),()=>{
    k.box([0,-.67,0],[length/steps+.035,1.29,.62],0x8e8b81);
    k.box([0,.024,0],[length/steps-.012,.171,.747],0xd2c9b4);
   });
   for(let row=0;row<6;row++){
    const offset=side*(3.68+row*1.128+k.random()*.39),shift=k.random()*.67;
    place(x-offset*dz+dx*shift,Math.min(2.19,h-.67)-row*.459+k.random()*.26,z+offset*dx+dz*shift);
   }
  }
 }
 for(let i=0;i<39;i++)for(let j=0;j<5;j++){
  const a=i*Math.PI*2/39,r=4.33+j*1.046+k.random()*.45;
  place(569+Math.sin(a)*r,1.88-.456*j+k.random()*.29,80+Math.cos(a)*r);
 }
 for(const path of [east,quay]){
  for(let i=1;i<path.length;i++)front(k,path[i],path[i-1],L=>{
   const n=Math.ceil(L/1.34);
   for(let j=0;j<n;j++){
    const u=(j+.5)*L/n;
    if(path===east){
     for(let r=0;r<6;r++)placeLocal(u+(k.random()-.5)*.48,2.23-r*.451,2.96+1.18*r+k.random()*.4);
     k.box([u,1.104,2.226],[L/n+.04,3.49,.71],0x98948a);
     k.box([u,2.92,2.226],[L/n-.008,.197,.77],cream);
    }
    if(path===quay||i<3){
     k.box([u,1.962,0],[L/n+.018,1.902,4.06],0x8b8881);
     k.box([u,1.104,-2.125],[L/n+.038,3.45,.62],0x807d78);
     k.box([u,2.914,-2.125],[L/n-.008,.182,.712],0xc2bdb0);
     for(let row=0;row<6;row++)
      k.box([u,.395+row*.438,-2.445],[L/n-.019,.425,.064],
       [0x938e83,0x989486,0x8a867f,0xa19b8f][(row+j*3)%4]);
     if(j%6===3){
      k.box([u,1.549,-2.537],[.23,2.51,.186],0x393c3b);
      k.post([u,3.14,-2.082],.099,.085,.33,iron);
      k.post([u,3.306,-2.082],.159,.158,.07,iron);
     }
     if(j===6&&n>=12){
      for(const sign of [-1,1]){
       k.post([u+sign*.32,1.796,-2.666],.034,.034,3.366,cream,7);
       k.bar([u+sign*.32,3.47,-2.666],[u+sign*.32,3.004,-2.189],.034,cream);
      }
      for(let r=0;r<10;r++)k.bar([u-.32,.19+r*.299,-2.666],[u+.32,.19+r*.299,-2.666],.029,cream);
     }
    }
   }
   function placeLocal(u:number,y:number,v:number){
    const [x,z]=path[i-1],dx=(path[i][0]-x)/L,dz=(path[i][1]-z)/L;
    place(x+u*dx-v*dz,y,z+u*dz+v*dx);
   }
  });
 }
 for(let i=0;i<30;i++){
  const a=2*Math.PI*i/30;
  place(573+6.27*Math.cos(a),.61,31+5.8*Math.sin(a));
  place(573+5.1*Math.cos(a),1.527,31+4.7*Math.sin(a));
 }
 k.post([573.4,1.21,30.8],4.46,4.36,3.13,0x958e80,24);
 k.post([573.4,2.844,30.8],4.41,4.41,.18,0xbdb4a6,24);
 k.post([614.5,1.1,37.8],2.611,2.47,3.48,0x978e80,18);
 k.post([614.5,2.884,37.8],2.581,2.581,.21,0xc3bbaa,18);
 light(k,614.5,37.8,2.993,false);
 k.post([463.9,.82,70.9],2.397,2.04,2.85,0x908a81,16);
 k.post([463.9,2.322,70.9],2.13,2.13,.177,0xc9bfae,16);
 light(k,463.9,70.9,2.414,false);
 for(const [x,z] of [[581,34.1],[599,35.7],[632,32.4],[658,25.6]])k.lamp(x,2.881,z,3.17);
 for(const [x,z] of [[591,32.6],[609,33],[638,27.9]])k.bench(x,Math.max(2.91,k.height(x,z)+.39),z,0);
 k.attach(rocks,[0,0,0]);
 k.post([569,1.28,80],5.19,4.97,3.05,0x868177,24);
 k.post([569,2.862,80],5.068,5.068,.193,0xc7bfad,24);
 light(k,570.9,81.1,2.963,true);
 for(const [x,z] of [[465,22],[463.7,54],[486,76.3],[519,80.3],[551,81.1]]){
  k.lamp(x,k.height(x,z)+.38,z,3.26);
 }
 for(const [x,z] of [[505,75.2],[538,76.9],[559,76.6]])k.bench(x,k.height(x,z)+.397,z,Math.PI);
 front(k,[567.8,78.4],[562.1,78.4],L=>{
  k.box([L*.5,2.778,0],[L,.292,3.21],0x898884);
 });
 westEntrance(k,place);
}

// Follow the lake outline, including the rounded ends. The four-metre
// elevation grid slopes into the water on these narrow walls. Use level
// decks, with heights and fittings estimated from the survey and photos.
function westEntrance(k:Kit,rock:(x:number,y:number,z:number)=>void){
 const shore=k.g.water.reduce((a,b)=>a.length>b.length?a:b);
 const node=([x,z]:XY)=>shore.findIndex(p=>p[0]===x&&p[1]===z);
 const edge=(from:XY,to:XY)=>{
  const a=node(from),b=node(to);
  if(a<0||b<=a||b-a>40)throw Error('Check jetty endpoints against the updated lake outline');
  return shore.slice(a,b+1) as XY[];
 };
 const fork:XY=[397.8,78.85],join:XY=[401.37,75.89];
 const main=[...edge([331.97,74.27],fork),...edge(join,[342.22,76.53])];
 const arm=edge(fork,join);
 const spur:XY[]=[...edge([472.46,-9.27],[462.29,18.36]),[467,11],[470,4],[475,-5]];

 function rail(x:number,y:number,z:number,L:number){
  for(const h of [.47,.96])k.box([x+L/2,y+h,z],[L,.055,.058],0xa5a9a7);
  const n=Math.ceil(L/2);
  for(let i=0;i<=n;i++)k.box([x+i*L/n,y+.47,z],[.065,.99,.065],iron);
 }
 function jetty(path:XY[],level:number,sides:number){
  const outline=new T.Shape(path.map(([x,z])=>new T.Vector2(x,-z)));
  const wall=new T.ExtrudeGeometry(outline,{depth:level+.55,bevelEnabled:false});
  k.pavement.add(wall.rotateX(-Math.PI/2),[0,-.55,0],0x9b9383);
  const deck=new T.ShapeGeometry(outline).rotateX(-Math.PI/2);
  k.pavement.add(deck,[0,level+.018,0],0x939290,'asphalt');
  for(let i=1;i<=sides;i++){
   const [x,z]=path[i-1],dx=path[i][0]-x,dz=path[i][1]-z;
   front(k,path[i],path[i-1],L=>{
    const high=path===main&&i<10||path===spur&&i>1&&i<14;
    const h=high?.5:.105;
    // Split the parapet at the open landward end of the metal platform.
    const start=path===main&&i===9?5.8:0,end=L;
    k.box([(start+end)/2,level+h/2-.1,-.12],[end-start+.15,h+.2,.46],0xb5a994);
    k.box([(start+end)/2,level+h,-.12],[end-start+.14,.12,.535],0xdad0bd);
    if(L>6&&path!==arm&&!high)rail(0,level+.1,-.15,L);
    if(path===arm&&L>10&&dz<0)rail(0,level+.1,-.15,L);
    const n=Math.ceil(L/1.55);
    for(let j=0;j<n;j++)for(let row=0;row<2;row++){
     const t=(j+.5)/n,d=(.59+row*1.23)/L;
     rock(x+t*dx-d*dz,.16-row*.72,z+t*dz+d*dx);
    }
   });
  }
 }
 jetty(main,3.18,main.length-1);
 jetty(arm,1.52,arm.length-1);
 jetty(spur,2.47,spur.length-2);
 // Retain the surveyed platform (swissBUILDINGS3D AE690DB2) as the
 // deck. Fit the frame to its measured edges and descend from the quay.
 k.at([367.209,2.164,89.758],.391,()=>{
  k.box([0,-.125,3.13],[5.86,.24,6.26],0x788186);
  for(let i=0;i<6;i++)k.box([0,.95-i*.172,1.18+i*.297],[5.55,.17,.304],0xbcb8a9);
  for(const s of [-1,1]){
   for(const z of [2.84,6.08])k.post([s*2.77,-1.26,z],.131,.131,2.52,iron,8);
   k.at([s*2.78,0,2.85],-Math.PI/2,()=>rail(0,0,0,3.27));
   k.post([s*2.78,1.48,1.06],.041,.041,1.04,iron,6);
   k.bar([s*2.78,2,1.06],[s*2.78,.96,2.85],.039,cream,6);
  }
  rail(-2.78,0,6.12,5.56);
 });
 for(const x of [370,377,384,391])k.bench(x,3.2,86.5-(x-364)*.385,.37);
 for(const [x,z] of [[358,84.7],[388,74.2],[457,11.9]])k.lamp(x,x<400?3.2:2.49,z,3.7);
 k.post([399,3.46,71],.58,.51,.54,cream);
 k.post([399,8.32,71],.094,.044,9.62,0xaaaeb0);
 k.box([398.46,12.56,71],[1.08,.69,.023],0xe9b740);
 // Slim unstriped entrance light on the low outer arm.
 k.post([427.2,1.85,94.6],1.28,.97,.64,0xb0a998,16);
 k.post([427.2,3.46,94.6],.242,.121,2.67,cream);
 k.post([427.2,4.84,94.6],.41,.41,.14,iron);
 k.post([427.2,5.17,94.6],.174,.174,.57,0xfff7d3,8,'lamp');
 k.post([427.2,5.55,94.6],.28,.08,.22,iron);
}
