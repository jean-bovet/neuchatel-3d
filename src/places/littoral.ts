import * as T from 'three';
import {type Kit,type XY,iron,glass} from './kit';
import {front} from './craft';
import {walk} from './ground';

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
 walk(k,[[422,-1030],[436,-1033],[445,-1037],[458,-1046]],2.45,0xc3b08f,.29);
 bed(k,[424,-1033],[437,-1036],17);
 bed(k,[441,-1038],[451,-1042],14);
 front(k,[451.8,-1052.5],[440.66,-1047.77],L=>{
  k.box([L/2,118.12,.16],[L,5.15,.39],0x497c79,'pane');
  for(let j=0;j<=12;j++)k.box([j*L/12,118.12,.41],[.096,5.15,.1],metal);
  for(const y of [117.24,119,120.68])k.box([L/2,y,.46],[L,.109,.12],metal);
 });
 for(const [a,b,c,d,y,h,step,ridge] of [[431.18,-1041.62,422.86,-1038.09,115.3,118.5,120.2,123.5],
  [440.5,-1042.9,432.06,-1039.54,115.8,118.95,120.2,123.7],
  [452.04,-1045.55,441.28,-1040.98,115.8,119,120.8,124.15]]){
  front(k,[a,b],[c,d],L=>{
   const n=Math.round(L/.93);
   for(const [v,start,u,end] of [[0,110,0,y],[0,y,7.2,h],[7.2,h,7.2,step],[7.2,step,14.5,ridge]]){
    const length=Math.hypot(end-start,u-v),angle=Math.atan2(end-start,u-v);
    // Local +z faces downhill. Tilt each panel around its width axis.
    const z=.19-(v+u)/2,mid=(start+end)/2+.25;
    k.add(new T.BoxGeometry(L,.12,length).rotateX(angle),[L/2,mid,z],0x508885,'pane');
    for(let j=0;j<=n;j++){
     const x=j*L/n;
     k.bar([x,start+.34,.27-v],[x,end+.34,.27-u],.055,metal,5);
    }
    for(let j=0;j<4;j++)
     k.box([L/2,start+.345+(end-start)*j/4,.27-v-(u-v)*j/4],[L+.13,.093,.095],metal);
   }
   k.box([L/2,111.03,.31],[L,2.43,.34],0x928b76);
   for(let i=0;i<10;i++){
    const x=(i+.5)*L/10;
    const y=k.height(c+(a-c)*x/L-(b-d)*1.23/L,d+(b-d)*x/L+(a-c)*1.23/L);
    k.add(new T.IcosahedronGeometry(.55+k.random()*.31,1),[x,y+.43,1.23],i%3?0x487047:0x779044,'leaves');
    for(let j=0;j<3;j++)k.add(new T.IcosahedronGeometry(.161),[x+k.random()*.52,y+.86,1.51+k.random()*.32],i%3?0xd3a142:0xc46066);
   }
  });
 }
}
