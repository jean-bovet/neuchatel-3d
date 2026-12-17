import * as T from 'three';
import {type Kit,type XY,iron,cream,glass,oak} from './kit';
import {front} from './craft';

// Approximate rear thresholds and orientations traced on SWISSIMAGE in LV95.
// Half-metre samples from E2563840 N1206130. Dimensions interpreted from
// the 58 m² suites and 10 m² terraces described by Hôtel Palafitte.
const rows=[
 [[200,323,-.31],[210,310,-.15],[222,302,0],[232,296,.12],[241,291,.25],[251,284,.4],[259,277,.6],[266,271,.82]],
 [[332,216,-.05],[342,213,.09],[350,208,.26],[358,202,.42],[365,195,.58],[373,187,.77]],
 [[414,158,.19],[424,152,.34],[432,145,.49],[440,140,.59],[450,133,.7],[460,125,.94],[471,117,1.14],[484,110,1.37],[496,101,1.54],[509,95,1.77]],
 [[160,239,-.22],[169,229,0],[180,224,.22],[206,205,.67]],
 [[285,152,.32],[293,145,.45],[303,141,.65],[315,136,.86],[326,133,1.02],[338,131,1.22]],
 [[354,119,.61],[360,108,.91],[365,98,1.16],[371,88,1.37]]
];
const wood=0x82563e,deck=0xb4825a,roof=0x666862;
export function palafitte(k:Kit){
 function jetty(a:XY,b:XY,y:number){
  front(k,a,b,L=>{
   k.box([L/2,y-.17,0],[L+1.3,.32,1.86],deck);
   for(let i=0;i<L;i+=4)k.post([i,y/2-.25,0],.17,.17,y+.42,iron,6);
  });
 }
 for(const [index,row] of rows.entries()){
  const lake=index<3,y=lake?3.39:4.85;
  let previous:XY|undefined;
  for(const [i,[u,v,yaw]] of row.entries()){
   const x=2640+u/2,z=-1630+v/2;
   const end:XY=[x-.84*Math.sin(yaw),z-.84*Math.cos(yaw)];
   if(previous)jetty(previous,end,y);
   previous=end;
   if(lake&&i===Math.floor(row.length/2))jetty(end,[[2764,-1510],[2820,-1548],[2861,-1593]][index] as XY,y);
   k.at([x,y,z],yaw,()=>{
    k.box([0,-.17,6.86],[4.87,.35,14.34],deck);
    k.box([0,1.51,5.93],[4.76,3.05,11.86],wood);
    k.box([0,3.14,6.12],[5.01,.27,12.69],roof);
    k.box([0,1.48,11.94],[4.35,2.81,.11],glass,'pane');
    k.box([0,1.24,-.025],[1.14,2.51,.1],iron);
    for(const s of [-1,1]){
     k.box([s*.78,1.43,12.03],[.081,2.93,.1],cream);
     k.box([s*2.31,1.41,12.67],[.16,2.89,1.95],wood);
     k.box([s*2.39,1.8,6.31],[.075,1.21,4.47],glass);
     k.box([s*2.28,.96,13.61],[.07,.067,1.06],iron);
     for(const t of [1,7,13])k.post([s*1.78,-y/2-.34,t],.163,.163,y+.64,iron,6);
    }
    if(lake){
     for(const t of [1.17,1.8])k.box([t,-1.36,14.08],[.061,4.42,.072],cream);
     for(let j=0;j<8;j++)k.box([1.485,-j*.42,14.08],[.69,.065,.072],cream);
    }
   });
  }
 }
 k.at([2756,4.99,-1557],.59,()=>{
  for(const [w,h,d,z] of [[53,7,10,0],[20,6,19,15]]){
   k.box([0,h/2-2,z],[w,h+4,d],wood);
   k.box([0,h,z],[w+2,.45,d+2],roof);
   k.box([0,0,z+d/2],[w+1,.35,6],deck);
   const n=Math.round(w/2.5);
   for(let i=0;i<n;i++)k.box([(i+.5)*w/n-w/2,h*.45,z+d/2+.1],[w/n-.16,h*.77,.21],glass,'pane');
  }
 });
 for(let i=0;i<24;i++)k.trees.push([2703+i*6,-1541-i*3.33,2+k.random()*2]);
}

// Nid-du-Crô. Pool axes, hall and outdoor basins from the same imagery.
// Water is a static surface so the pools need no additional reflection pass.
export function piscines(k:Kit){
 const water=0x30adbf,metal=0x465967;
 k.at([2217,5.19,-884],-.316,()=>{
  k.box([5,-2.95,0],[48,5.88,59],0xd1c5ac);
  k.box([32,-2.95,-16],[14,5.87,26],0xd1c5ac);
  for(const x of [-10,0,10,20]){
   k.post([x,1.29,27.59],.076,.076,2.58,cream);
   k.post([x,2.58,27.59],1.91,.11,.63,x%20?cream:0x367998,10);
  }
  for(const [x,z,w,d] of [[0,0,20,50],[27,-17,15,20]]){
   k.box([x,.038,z],[w+1,.11,d+1],cream);
   k.box([x,.11,z],[w,.036,d],water);
  }
  for(let i=0;i<8;i++){
   const x=-8.75+i*2.5;
   k.box([x,.137,0],[.22,.019,46.4],0x23718b);
   for(const s of [-1,1]){
    k.box([x,.139,s*23.1],[1.12,.019,.23],0x23718b);
    k.box([x,.31,s*25.48],[.59,.59,.54],cream);
    k.box([x,.64,s*25.48],[.74,.12,.74],metal);
   }
   if(i<7)for(const [z,len] of [[0,40],[-22.5,5],[22.5,5]])
    k.box([x+1.25,.196,z],[.108,.098,len],z?0xaf4235:i%2?cream:0xf1d14b);
  }
  for(const [x,h] of [[23,1],[27,3],[31,5]]){
   k.box([x,h/2,-5.42],[.69,h,1.26],cream);
   k.box([x,h,-7.09],[1.1,.21,5.14],metal);
   for(const side of [-1,1])k.box([x+side*.49,h+.51,-5.76],[.06,.08,2.54],iron);
  }
  for(const [x,w,h] of [[-29,34,10],[-54,16,8]]){
   k.box([x,h/2-2,0],[w,h+4,49],metal);
   for(let i=0;i<17;i++)k.box([x+w/2,h*.47,(i-8)*2.87],[.17,h*.83,2.62],glass,'pane');
   k.box([x,h,0],[w+1,.49,50],0x637179);
   for(let i=-8;i<=8;i++)k.box([x,h+.31,i*3],[w+.97,.18,.15],0xabb8b9);
   for(let i=-2;i<=2;i++)k.box([x+i*w/5,h+.32,0],[.12,.19,49],0xabb8b9);
  }
 });
 k.post([2228,2,-1003],19,19,5,cream,40);
 k.post([2228,4.51,-1003],17.7,17.7,.07,water,40);
 const points=Array.from({length:35},(_,i)=>new T.Vector3(2216+6*Math.sin(i*.24),11-i*.18,-1004+6*Math.cos(i*.24)));
 k.add(new T.TubeGeometry(new T.CatmullRomCurve3(points),48,.73,8,false),[0,0,0],0xedb938);
 for(let i=0;i<30;i+=5){
  const p=points[i];
  k.post([p.x,(p.y+4)/2,p.z],.18,.18,p.y-4,metal);
 }
 for(let i=0;i<20;i++)k.trees.push([2198+i*1.56,-933-k.random()*36,2.45+k.random()*2.7]);
}
