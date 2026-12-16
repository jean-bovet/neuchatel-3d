import * as T from 'three';
import {Kit,cream,stone,iron,glass} from './kit';
import type {Geography} from '../geography';
import {front} from './craft';
import {strip,walk} from './ground';
import {clockHands} from './poste';
import type {XY} from './kit';

const slate=0x495157,metal=0x817e74,white=0xeee9db;
const stationYaw=Math.atan2(22.5,44.9);
const clockOffset=6.82;
export function stationClock(){
 const clock=clockHands();
 clock.dial.name='Gare · clock hands';
 clock.dial.rotation.y=stationYaw;
 clock.dial.scale.setScalar(.45);
 clock.dial.position.set(clockOffset,54.08,8.42).applyQuaternion(clock.dial.quaternion)
  .add(new T.Vector3(561.25,0,-668.15));
 return clock;
}
function windowBay(k:Kit,x:number,y:number,w:number,h:number){
 k.box([x,y,.296],[w+.25,h+.19,.21],stone);
 k.box([x,y,.429],[w,h,.11],0x384d5b,k.random()<.44?'pane':'solid');
 for(const dx of [-w/2,0,w/2])k.box([x+dx,y,.51],[.064,h,.072],white);
 for(const dy of [-h/2,h*.16,h/2])k.box([x,y+dy,.51],[w,.062,.081],cream);
 k.box([x,y-h/2-.126,.46],[w+.42,.155,.346],cream);
}
export function gare(k:Kit){
 for(const [a,b,c,d,n,entry] of [
  [583.7,-679.4,538.8,-656.9,13,1],[535.2,-664.2,524.3,-686.2,7,0],
  [569.1,-708.5,583.7,-679.4,9,0],[524.3,-686.2,568.8,-708.4,13,0]
 ]){
  front(k,[a,b],[c,d],L=>{
   const m=L/2;
   k.box([m,56,.032],[L,11.77,.235],0xc3a579);
   for(let j=0;j<23;j++){
    const h=50.56+j*.493;
    k.box([m,h,.153],[L,.021,.034],0x9e8566);
    for(let x=j%2?.8:1.61;x<L;x+=1.68)k.box([x,h+.245,.16],[.022,.489,.027],0xb49974);
   }
   for(const y of [50.84,58.96,61.71])k.box([m,y,.237],[L,.258,.76],y<51?0xd3cfc5:stone);
   for(let j=0;j<n;j++){
    const x=(j+.5)*L/n;
    windowBay(k,x,57.07,1.55,1.93);
    windowBay(k,x,60.27,1.47,1.65);
    if(entry){
     for(const y of [57.07,60.27]){
      const h=[.18,.28,1.29,.13,.68,.21,.14][(j+(y>59?3:0))%7];
      k.box([x,y+(y>59?.83:.96)-h/2,.58],[y>59?1.47:1.55,h,.073],0xe2d6b8);
     }
     if(j%2===1){
      k.box([x,62.64,-.29],[1.39,.67,.82],slate);
      for(const s of [-1,1])k.bar([x+s*.91,62.86,.18],[x,63.23,.18],.093,metal);
      for(let i=0;i<4;i++)k.box([x,62.4+.142*i,.151],[1.25,.052,.064],metal);
     }
    }
    if(entry&&Math.abs(x-m)<10.5)continue;
    windowBay(k,x,52.96,2.03,3.46);
    if(entry){
     k.box([x,53.98,.584],[2.04,1.42,.086],0x817d77);
     k.box([x,53.21,.592],[2.06,.28,.106],0x982e32);
     for(let j=0;j<4;j++)k.box([x,53.75+j*.24,.644],[1.96,.023,.026],metal);
    }
   }
   if(!entry)return;
   k.box([m,52.58,.385],[21.4,4.72,.55],slate);
   for(let j=-6;j<=6;j++){
    const x=m+j*1.588;
    k.box([x,52.7,.724],[1.475,3.97,.132],glass,Math.abs(j)<3?'pane':'solid');
    k.box([x,53.83,.822],[1.57,.108,.071],cream);
    if(Math.abs(j)<3)k.box([x,51.82,.855],[.057,.67,.06],white);
   }
   k.box([m,54.93,4.18],[24.3,.31,8.6],cream);
   k.box([m,54.93,8.52],[24.51,.316,.137],0x846b4f);
   k.box([m,55.13,8.54],[24.54,.082,.176],0xc8b192);
   for(let j=-6;j<=6;j++)k.box([m+j*1.588-.784,52.66,.841],[.082,4.04,.1],metal);
   for(let i=-6;i<=6;i++){
    k.box([m+i*1.91,54.64,4.15],[.125,.394,8.64],white);
    k.box([m+i*1.91,54.421,4.11],[.091,.039,3.14],cream,'lamp');
   }
   for(const s of [-1,1])for(const u of [4.1,11.1])k.box([m+s*u,52.51,6.44],[.29,4.47,.29],cream);
   k.box([m,55.24,8.51],[11.2,.94,.221],0x263a50);
   const cx=m+clockOffset;
   k.box([cx,54.69,8.46],[.14,.4,.2],iron);
   k.add(new T.CylinderGeometry(.655,.655,.26,36).rotateX(Math.PI/2),[cx,54.08,8.53],iron);
   k.add(new T.CircleGeometry(.598,40),[cx,54.08,8.671],white,'pane');
   for(let i=0;i<60;i++){
    const a=i*Math.PI/30,r=i%5?.51:.4;
    k.bar([cx+r*Math.cos(a),54.08+r*Math.sin(a),8.694],
     [cx+.56*Math.cos(a),54.08+.56*Math.sin(a),8.694],i%5?.009:.027,0x17191a,5);
   }
   for(const s of [-1,1]){
    for(const x of [m+s*4.1,m+s*11.1]){
     k.box([x,50.74,6.44],[.43,.88,.43],metal);
     k.bar([x,53.61,6.44],[x,54.8,8.14],.071,slate);
     k.bar([x,53.61,6.44],[x,54.8,4.4],.071,slate);
    }
    const x=m+s*7.96;
    k.box([x,52.22,.94],[2.19,1.48,.2],0x203954);
    for(const dx of [-.5,.5]){
     k.box([x+dx,52.16,1.06],[.92,1.14,.05],0xf3e8c6);
     for(let i=0;i<8;i++)k.box([x+dx,52.6-i*.116,1.093],[.8,i===0?.075:.031,.019],i===0?0xb6382f:metal);
    }
   }
   for(let i=-2;i<=2;i++){
    const x=m+i*1.588;
    for(const h of [50.86,53.28])k.box([x,h,.846],[1.578,.095,.1],metal);
    k.box([x,52.02,.84],[1.55,.098,.065],white);
    k.box([x,53.52,.893],[1.53,.37,.12],0x223958);
    k.box([x,53.52,.961],[.49,.089,.031],white,'lamp');
   }
   for(let i=0;i<3;i++){
    k.box([m-14.1+i*.87,51.46,1.07],[.839,1.79,1.03],0xe7b12b);
    k.box([m-14.1+i*.87,51.86,1.607],[.472,.1,.065],iron);
   }
   for(const u of [m-15,m+15])for(const s of [-1,1]){
    const x=u+s*1.5;
    k.post([x,50.93,5.75],.09,.084,1.1,metal,8);
   }
  });
 }
 strip(k,[515,-647],[616,-696],19.9,0xb3a998,.23);
 strip(k,[519,-631],[612,-674],10.9,0xb3ab9a,.224);
 strip(k,[519,-638],[616,-683],7.12,0x737373,.28);
 strip(k,[521,-639],[614,-682],.193,0xc7bead,.32);
 for(let i=0;i<10;i++){
  const x=557+i*.83,z=-659-i*.386;
  strip(k,[x,z],[x+3.05,z+6.57],.444,0xd6b558,.35);
 }
 for(const [x,z] of [[538,-652],[552,-656],[575,-666],[586,-674]])k.lamp(x,k.height(x,z)+.22,z,4.23);
}

// Use actual text on a single sign, with a locally rendered system font.
export function stationSign(){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=88;
 const ctx=canvas.getContext('2d')!;
 ctx.fillStyle='#213953';ctx.fillRect(0,0,1024,88);
 ctx.font='600 64px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff';
 ctx.fillText('Neuchâtel',553,66);
 ctx.fillStyle='#bd282e';ctx.fillRect(283,14,62,60);
 ctx.fillStyle='#fff';ctx.fillRect(295,39,38,10);ctx.fillRect(309,25,10,38);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
 const sign=new T.Mesh(new T.PlaneGeometry(11.19,.94),new T.MeshBasicMaterial({map:texture}));
 sign.name='Gare de Neuchâtel';
 sign.rotation.y=stationYaw;
 sign.position.set(561.25,55.24,-668.15).add(new T.Vector3(0,0,8.65).applyQuaternion(sign.quaternion));
 return sign;
}

const angle=Math.atan2(67.3,135.7);
// OSM 1455328104 and 1455328103. Crossfall is kept separate from the
// railway embankment, which is up to six metres above this ramp.
const pitch=Math.atan2(40.56,109.82),cos=Math.cos(pitch),sin=Math.sin(pitch);
function ramp(u:number,d:number):XY{return [345.49+u*cos+d*sin,-603-u*sin+d*cos];}
function level(u:number){return 43.54+u*.042;}
export function stationGrade(g:Geography){
 for(const id of [1455328104,1455328103,1169604179,1178747456])g.surfaceAreaIds?.add(id);
 for(const id of [1166198765,1169604164,1169604184,1222102214])g.surfaceAreaIds?.add(id);
 const t=g.coreTerrain!;
 for(let i=0;i<t.heights.length;i++){
  const x=t.minX+(i%t.columns)*t.width/(t.columns-1)-540;
  const z=t.minZ+Math.floor(i/t.columns)*t.depth/(t.rows-1)+694;
  const along=x*Math.cos(angle)-z*Math.sin(angle),side=x*Math.sin(angle)+z*Math.cos(angle);
  const blend=Math.min(1,(112-Math.abs(along))/9,(-side-2)/4,(53+side)/5);
  if(blend>0)t.heights[i]=T.MathUtils.lerp(t.heights[i],479.03,blend);
  const u=(x+194.51)*cos-(z-91)*sin,d=(x+194.51)*sin+(z-91)*cos;
  const weight=Math.min(1,(u+4)/10,(123-u)/9,(d+15.5)/3,(13-d)/3);
  if(weight>0)t.heights[i]=T.MathUtils.lerp(t.heights[i],429+level(u),weight);
 }
}

export function montee(k:Kit){
 const lane=(d:number,a:number,b:number,w:number,color:number,h:number)=>{
  walk(k,[ramp(a,d),ramp(b,d)],w,color,h,'asphalt',.85);
 };
 lane(0,0,117,8.2,0x5d6163,.29);
 lane(-6.38,7,117,4.65,0xada697,.34);
 lane(-6.92,22,60,2.72,0xada697,.41);
 lane(5,5,117,1.93,0xbfb5a6,.34);
 lane(-4.66,22,60,1.85,0x696866,.36);
 lane(4.11,7,117,.19,0xd7cbb9,.395);
 lane(-4.11,7,22,.19,0xd7cbb9,.395);
 lane(-4.11,60,117,.19,0xd7cbb9,.395);
 lane(-5.58,22,60,.19,0xd7cbb9,.435);
 for(const u of [17,88]){
  for(let i=-4;i<=4;i++)strip(k,ramp(u+i*.82,-4),ramp(u+i*.82,4),.45,0xe6b957,.42);
 }
 for(const u of [23,35,47]){
  strip(k,ramp(u,-5.35),ramp(u+6,-3.38),.13,0xe3b452,.43);
  strip(k,ramp(u+6,-3.38),ramp(u+12,-5.35),.13,0xe3b452,.43);
 }
 // Retain the rail bed. Stepped coping and open rails follow the top edge.
 for(let u=7;u<117;u+=2){
  const [x,z]=ramp(u,-8.64),top=50.52,bottom=level(u)-.36;
  k.at([x,0,z],pitch,()=>{
   k.box([0,(top+bottom)/2,0],[2.01,top-bottom,1.12],u%4===1?0xa59d8e:0xaca494);
   k.box([0,49.82,-4.66],[2.02,.57,8.26],0x857d70);
   k.box([0,top,.01],[1.99,.28,1.38],0xc8bdae);
   k.box([0,top+.65,0],[.062,1.12,.07],iron);
   for(const h of [.54,1.18])k.box([0,top+h,0],[2.01,.055,.068],iron);
   for(let y=top-.63;y>bottom;y-=.55)k.box([0,y,.57],[2,.028,.025],0x837968);
  });
 }
 for(let u=11;u<116;u+=21){
  const [x,z]=ramp(u,-6.96);
  k.lamp(x,k.height(x,z)+.33,z,4.65);
 }
 for(const u of [37,103]){
  const [x,z]=ramp(u,-5.97);
  k.at([x,k.height(x,z)+.32,z],pitch,()=>{
   k.post([0,1.45,0],.064,.058,2.9,iron);
   k.box([0,2.69,0],[.72,.72,.15],0xc23a32);
   k.box([0,2.69,.085],[.56,.55,.04],white);
   k.box([0,2.69,.114],[.39,.22,.04],0x263850);
   k.box([0,1.43,.11],[.45,.74,.09],white);
  });
 }
 for(let u=18;u<116;u+=1.5){
  const [x,z]=ramp(u,6.13),y=k.height(x,z);
  k.at([x,y,z],pitch,()=>{
   k.box([0,.38,0],[1.51,1.55,.47],0xada18b);
   k.box([0,1.18,0],[1.52,.16,.6],cream);
   if(u>=55)k.box([0,1.46,.44],[1.54,.87,.69],0x526635,'leaves');
   else{
    k.box([0,1.5,0],[.056,.6,.056],iron);
    k.bar([-.758,1.76,0],[.758,1.824,0],.041,iron);
   }
  });
 }
}
export function quais(k:Kit){
 strip(k,[461,-719],[612,-795],8.11,0xa99e8c,.295);
 strip(k,[462,-725],[614,-801],8.08,0x777676,.441);
 for(let j=0;j<22;j++)strip(k,[463+j*6.8,-725-j*3.4],[466+j*6.8,-726.5-j*3.4],.178,cream,.49);
 k.at([540,0,-694],angle,()=>{
  k.box([0,49.86,-26.55],[210,.55,46.83],0x68635e);
  // Rail pairs follow OSM track axes and extend over the straight platform section.
  for(const z of [-6.54,-11.35,-21.19,-26.38,-36.38,-40.79]){
   k.box([0,50.13,z],[210,.137,3.51],0x77736b);
   for(let i=-104;i<105;i+=.72)k.box([i,50.24,z],[.218,.12,2.58],0x574d41);
   for(const d of [-.7175,.7175])k.box([0,50.365,z+d],[210,.142,.11],0xaba59b);
  }
  for(const [x,z,length] of [[0,-16.4,202],[0,-31.24,202],[13,-45.24,174]]){
   k.box([x,50.42,z],[length,.99,6.28],0xa8a49b);
   for(const d of [-1,1]){
    k.box([x,50.936,z+d*2.59],[length,.036,.191],cream);
    k.box([x,50.94,z+d*3.045],[length,.051,.16],0xd8ccab);
   }
   const from=z< -40?-25:-72,to=z< -40?75:73;
   for(let u=from;u<to;u+=9.5){
    k.post([u,52.62,z],.129,.13,3.58,iron,8);
    for(const s of [-1,1])k.bar([u,53.15,z],[u,54.34,z+s*3.13],.089,metal);
    k.box([u,54.18,z],[.174,.215,7.34],metal);
    k.box([u,54.05,z+1.3],[3.72,.07,.16],cream,'lamp');
   }
   for(let u=-54;u<72;u+=27)k.bench(u,50.92,z+.54,0);
  }
  for(let u=-94;u<103;u+=31.5){
   for(const z of [-3.68,-49.7])k.post([u,54.12,z],.163,.134,8.3,iron,8);
   for(const h of [57.41,58.09])k.box([u,h,-26.69],[.169,.133,46.2],slate);
   for(let j=0;j<23;j++)k.bar([u,57.41,-3.68-j*2],[u,58.09,-5.68-j*2],.049,slate,5);
  }
  for(const z of [-6.54,-11.35,-21.19,-26.38,-36.38,-40.79])k.box([0,56.84,z],[210,.031,.037],iron);
 });
}

// Static illustrative consist, removable with the Activity layer.
export function stationTrain(g:Geography,night:{value:number}){
 const k=new Kit(g);
 k.at([540,50.435,-694],angle,()=>{
  const z=-6.54;
  for(let i=0;i<5;i++){
   const x=(i-2)*22.1+18;
   k.box([x,.69,z],[21.75,.85,2.62],slate);
   k.box([x,1.95,z],[21.81,2.6,2.83],white);
   k.box([x,2.12,z],[21.89,1.12,2.876],0x223036);
   k.box([x,3.34,z],[21.74,.24,2.48],0xb9b9b5);
   for(const s of [-1,1]){
    k.box([x,1.33,z+s*1.43],[21.7,.13,.041],0xad3232);
    for(let j=-4;j<=4;j++)k.box([x+j*1.78,2.12,z+s*1.45],[1.57,.856,.057],glass,'pane');
    for(const u of [-9.27,9.27]){
     k.box([x+u,1.74,z+s*1.45],[1.44,2.56,.07],0xc7342c);
     k.box([x+u,2.14,z+s*1.49],[1.12,.79,.048],glass);
     k.add(new T.CylinderGeometry(.44,.44,.26,14).rotateX(Math.PI/2),[x+u,.44,z+s*1.13],iron);
    }
   }
   if(i===0||i===4){
    const sign=i===0?-1:1;
    for(let j=0;j<7;j++){
     const h=3.19-j*.283;
     k.box([x+sign*(10.96+j*.41),.34+h/2,z],[.44,h,2.8-j*.125],j<4?slate:white);
    }
    for(const d of [-.61,.61])k.box([x+sign*13.64,1.08,z+d],[.095,.18,.33],cream,'lamp');
   }
  }
 });
 return k.build('Station train',night);
}
