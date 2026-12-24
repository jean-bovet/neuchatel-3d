import * as T from 'three';
import {type Kit,type XY,iron,glass} from './shared/kit';
import {front} from './shared/craft';
import {walk} from './shared/ground';
import {evolution,shrub} from './botanique';

const metal=0xdde1db,navy=0x2e4655;

// Low planting breaks up the coarse surface around the pedestrian paths.
function bed(k:Kit,a:XY,b:XY,n:number){
 for(let i=0;i<n;i++){
  const t=i/n,x=a[0]+(b[0]-a[0])*t+k.random()*.63,z=a[1]+(b[1]-a[1])*t+k.random()*.81;
  const y=k.height(x,z),r=.58+k.random()*.53;
  k.add(new T.IcosahedronGeometry(1,1),[x,y+.41,z],i%3?0x466439:0x687937,'leaves',[r,r*.81,r]);
 }
}

// B84787. Follow the curved survey wall in short chords. Spandrel depth
// and the arrangement of blinds are illustrative.
export function pourtales(k:Kit){
 const arc:XY[]=[[1081.12,-679.45],[1087.29,-683.83],[1093.64,-688.55],[1099.74,-693.64],
  [1106.27,-699.79],[1111.68,-705.57],[1117.37,-712.43],[1122.05,-718.83],[1127.52,-727.43],
  [1131.45,-734.63],[1135.98,-744.51],[1138.84,-752.06],[1141.26,-759.79],[1143.06,-766.86],[1145.03,-777.46]];
 walk(k,arc,9.4,0xb2ab9d,.24);
 bed(k,[1108,-690],[1122,-705],23);
 bed(k,[1126,-710],[1136,-724],20);
 walk(k,[[1100,-665],[1124,-687],[1137,-705],[1151,-730],[1160,-758]],6,0x918d84,.22);
 for(let i=1;i<arc.length;i++)front(k,arc[i],arc[i-1],L=>{
  k.box([L/2,20.98,.04],[L+.11,25.48,.35],navy);
  for(let j=1;j<7;j++){
   const y=10.22+j*3.61;
   k.box([L/2,y+1.62,.37],[L+.117,1.16,.57],0xd8d3bc);
   k.box([L/2,y-1.13,.42],[L+.13,.153,.69],metal);
   const w=L/5;
   for(let p=0;p<5;p++){
    const x=w*(p+.5);
    k.box([x,y,.263],[w-.063,2.15,.069],0x365668,'pane');
    k.box([x,y+.57,.37],[w,.051,.079],metal);
    if((i*3+j+p*5)%9<2)k.box([x,y+.37,.46],[w-.12,1.29,.063],0xabb7ab);
   }
  }
  k.box([L/2,33.74,.33],[L+.15,.25,1.09],metal);
  k.box([L/2,13.64,.45],[L+.13,2.78,.81],0xb9b49f);
  if(i%2===0){
   const [x,z]=arc[i-1],[a,b]=arc[i],y=k.height(x-(b-z)*5/L,z+(a-x)*5/L);
   k.post([0,y+1,5],.09,.074,2.45,iron);
   k.box([0,y+2.34,5],[.55,.19,.54],metal);
  }
 });
 front(k,[1111.32,-651.86],[1071.2,-626.99],L=>{
  k.box([L/2,14.28,.06],[L,12.84,.23],0xd8d3bc);
  for(const y of [10.6,14.2,17.8])for(let i=0;i<20;i++)
   k.box([L*(i+.5)/20,y,.27],[L/20-.11,2.19,.2],navy,'pane');
 });
}

// BE4451 and 6EA468. Central entry and continuous ribbon windows from
// Architecture Suisse 85, Patinoires du Littoral neuchâtelois (1988).
export function patinoires(k:Kit){
 const red=0xac3633;
 for(const [a,b,c,d,base,top,n] of [[1243.2,-380.82,1194.24,-360.12,2.1,5.8,16],
  [1220.89,-380.06,1205.93,-373.81,5.78,9,6],[1228.66,-397.97,1195.16,-383.96,8.2,14,12],
  [1182.75,-379.58,1169.78,-384.83,4,14.4,5],[1256.86,-386.71,1246.34,-382.14,3,10.4,4],
  [1195.16,-383.96,1183.06,-379.59,5.8,14.2,4],[1240.49,-403.43,1228.66,-397.97,5.8,14.3,4],
  [1243.2,-380.82,1236.95,-395.76,3,10.4,5],
  [1301.94,-405.25,1264.76,-389.54,2.1,14.8,13],[1264.76,-389.54,1239.24,-449.93,2.1,14.8,21]]){
  front(k,[a,b],[c,d],L=>{
   const w=L/n,entry=n===16;
   k.box([L/2,(base+top)/2,.07],[L,top-base,.26],0xb9c2c3);
   for(let i=0;i<n;i++){
    const x=(i+.5)*w;
    k.box([x,top-1.71,.24],[w-.085,2.16,.21],navy,'pane');
    k.box([x,top-1.71,.38],[.09,2.18,.13],iron);
    k.box([i*w,(base+top)/2,.32],[.24,top-base,.59],metal);
    if(entry&&i>=5&&i<=10){
     k.box([x,3.67,.44],[w-.3,3.08,.16],red);
     for(const s of [-1,1])k.box([x+s*w*.214,3.77,.57],[w*.38,2.48,.11],glass,'pane');
    }
   }
   k.box([L/2,top-.22,.32],[L+.14,.45,.86],navy);
   if(entry){
    k.box([L/2,5.69,1.68],[21,.84,3.78],red);
    for(const s of [-1,1])k.post([L/2+s*9.91,3.84,3.13],.16,.16,3.61,navy);
   }
  });
 }
 walk(k,[[1194,-359],[1221,-370],[1246,-381]],14,0xaca99e,.23);
 walk(k,[[1220,-370],[1227,-354],[1234,-338]],6.6,0xb8b6ac,.25);
 bed(k,[1201,-352],[1217,-359],18);
 bed(k,[1229,-364],[1247,-371],19);
}

// A737FE. Two survey slopes separated by a vertical clerestory at 7.2 m.
export function botanique(k:Kit){
 k.fine(evolution);
 const frame=0x336458;
 // Cover the generic shuttered wall of the survey mesh at the east return.
 front(k,[451.8,-1052.5],[440.66,-1047.77],L=>{
  k.box([L/2,118.12,.16],[L,5.15,.39],0x345154,'pane');
  for(let j=0;j<=12;j++)k.box([j*L/12,118.12,.41],[.096,5.15,.1],frame);
  for(const y of [117.24,119,120.68])k.box([L/2,y,.46],[L,.109,.12],frame);
 });
 for(const [a,b,c,d,y,h,step,ridge] of [[431.18,-1041.62,422.86,-1038.09,115.3,118.5,120.2,123.5],
  [440.5,-1042.9,432.06,-1039.54,115.8,118.95,120.2,123.7],
  [452.04,-1045.55,441.28,-1040.98,115.8,119,120.8,124.15]]){
  front(k,[a,b],[c,d],L=>{
   const n=Math.round(L/.93);
   for(const [v,start,u,end] of [[0,110,0,y],[0,y,7.2,h],[7.2,h,7.2,step],[7.2,step,14.5,ridge]]){
    const length=Math.hypot(end-start,u-v),angle=Math.atan2(end-start,u-v);
    // Local +z faces downhill. Tilt each panel around its width axis.
    const roof=u>v;
    const offset=!roof&&v>0 ? .42 : .19;
    const z=offset-(v+u)/2,mid=(start+end)/2+.25;
    k.add(new T.BoxGeometry(L,roof ? .12 : offset,length).rotateX(angle),[L/2,mid,z],roof?0x92a6ab:0x345154,'pane');
    for(let j=0;j<=n;j++){
     const x=j*L/n;
     const face=roof ? .27 : offset*1.5;
     k.bar([x,start+.34,face-v],[x,end+.34,face-u],.05,roof?metal:frame,5);
    }
    for(let j=0;j<(roof||!v?4:0);j++)
     k.box([L/2,start+.345+(end-start)*j/4,.27-v-(u-v)*j/4],[L+.13,.08,.095],roof?metal:frame);
    if(!roof)continue;
    k.box([L/2,start+.26,.3-v],[L+.17,.32,.19],frame);
    k.box([L/2,end+.26,.19-u],[L+.17,.31,.19],frame);
    for(const x of [0,L]){
     k.bar([x,start+.32,.19-v],[x,end+.32,.19-u],.16,frame,6);
     const side=new T.BufferGeometry();
     side.setAttribute('position',new T.Float32BufferAttribute([
      x,110,.18-v,x,start+.25,.18-v,x,end+.25,.18-u,x,110,.18-u],3));
     side.setIndex(x===0?[0,1,2,0,2,3]:[2,1,0,3,2,0]);side.computeVertexNormals();
     k.add(side,[0,0,0],0x364e47,'pane');
     for(let j=0;j<=6;j++){
      const top=start+(end-start)*j/6+.26;
      k.box([x,(110+top)/2,.18-v-(u-v)*j/6],[.14,top-110,.12],frame);
     }
    }
    if(v>0)k.fine(f=>{
     for(const x of [L*.27,L*.73]){
      f.add(new T.BoxGeometry(1.56,.1,1.32).rotateX(.93),[x,end+.11,1.1-u],0x617773);
      for(const s of [-.68,.68])f.bar([x+s,end-.55,1.47-u],[x+s,end+.64,.71-u],.04,iron);
     }
    });
   }
   k.box([L/2,111.03,.31],[L,2.43,.34],0x928b76);
  });
  for(let i=0;i<13;i++){
   const t=(i+.5)/13;
   shrub(k,c+(a-c)*t+.45,d+(b-d)*t+1,.55+k.random()*.46,.86+k.random()*1.72,i%3?0x487047:0x779044);
  }
 }
}
