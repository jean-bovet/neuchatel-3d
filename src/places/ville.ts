import * as T from 'three';
import {type Kit,iron,stone,cream,glass} from './shared/kit';
import {front,sash} from './shared/craft';
import {concert} from './concert';
import {banner} from './shared/flags';

export function ville(k:Kit){
 concert(k);
 const limestone=0xd0c5af,ochre=0xd1ac74;
 function elevation(L:number,east:boolean,gable:boolean){
  const bays=gable?7:5,spacing=(L-2.2)/bays;
  k.box([L/2,10.04,.053],[L,6.48,.27],limestone);
  k.box([L/2,19,.061],[L,11.67,.28],ochre);
  if(east)k.box([L/2,18.41,.22],[L-1.27,9.41,.079],0xb28d58);
  for(let j=0;j<11;j++)k.box([L/2,7.79+.47*j,.204],[L,.04,.056],0xa19683);
  for(let j=0;j<19;j++)k.box([L/2,13.64+.546*j,.208],[L,.031,.041],0xb49367);
  for(const h of [8.2,12.99,13.4,23.27,24.71])k.box([L/2,h,.37],[L+.13,.27,.85],h<14?limestone:stone);
  for(let i=0;i<bays;i++){
   const x=1.1+spacing*(i+.5);
   if(east){
    const radius=i%2?1.29:1.52;
    for(let j=0;j<=12;j++){
     const a=j*Math.PI/12;
     k.add(new T.BoxGeometry(j===6?.68:.41,.29,.26).rotateZ(a),
      [x+radius*Math.cos(a),11.2+radius*Math.sin(a),.358],j%2?limestone:0xe1d9c9);
    }
    for(const s of [-1,1])for(let j=0;j<6;j++)
     k.box([x+s*radius,8.53+j*.46,.29],[.41,.425,.28],limestone);
   }
   if(i%2===1){
    k.arch(x,8.21,.26,2.1,4.2,false,0x302923);
    for(let j=0;j<9;j++)k.box([x+(j-4)*.21,9.84,.42],[.044,3.22,.045],iron);
   }else{
    k.box([x,9.5,.32],[1.65,2.54,.16],glass);
    k.add(new T.CircleGeometry(.462,24),[x,11.8,.38],glass);
    k.add(new T.TorusGeometry(.51,.083,7,24),[x,11.8,.4],cream);
    k.add(new T.TorusGeometry(1.38,.155,7,28,Math.PI),[x,11.16,.38],cream);
    for(let j=0;j<7;j++)k.box([x+(j-3)*.224,9.5,.43],[.051,2.56,.06],iron);
   }
   sash(k,x,16.27,.22,1.53,3.84);
   sash(k,x,21.15,.22,1.41,1.96);
   if(east){
    for(let j=-6;j<=6;j++)k.box([x+j*.245,14.04,1.49],[.042,1.19,.061],iron);
    k.box([x,14.62,1.49],[spacing,.067,.085],iron);
   }
  }
  for(let i=0;i<=bays;i++){
   const x=1.1+spacing*i;
   if(east){
    k.post([x,18.96,1.04],.54,.468,8.86,ochre,20);
    for(let j=0;j<10;j++)k.post([x,14.78+j*.87,1.04],.55-j*.007,.55-j*.007,.025,0xad8d5e,20);
    k.box([x,13.89,.93],[1.3,1.35,1.52],stone);
    k.post([x,23,1.04],.57,.67,.4,stone);
    k.fine(d=>{
     for(let j=0;j<12;j++){
      const a=j*Math.PI/6;
      d.add(new T.SphereGeometry(.127,6,5).scale(1,2.22,1),
       [x+.51*Math.sin(a),22.85,1.04+.51*Math.cos(a)],cream);
     }
     for(const s of [-1,1])d.add(new T.TorusGeometry(.178,.057,6,14),[x+s*.51,23.07,1.61],cream);
     for(const h of [14.64,22.42])d.post([x,h,1.04],.61,.61,.155,cream,18);
    });
   }else k.box([x,18.48,.31],[.8,9.87,.35],stone);
   k.box([x,23.36,east?.95:.33],[1.35,.36,east?1.56:.64],cream);
  }
  if(gable){
   const m=L/2,tri=new T.Shape();
   tri.moveTo(0,0);tri.lineTo(m,4.64);tri.lineTo(L,0);tri.closePath();
   k.add(new T.ExtrudeGeometry(tri,{depth:1.5,bevelEnabled:false}),[0,24.74,.17],stone);
   for(const s of [-1,1])k.bar([m+s*m,24.77,1.77],[m,29.48,1.77],.26,cream);
   for(let u=.41;u<L;u+=.47)k.box([u,24.39,1.17],[.26,.37,.84],cream);
   k.box([m,24.78,.89],[L+.75,.34,2.11],stone);
   // Shallow paired allegories with drapery, a wreath and a fluted frieze.
   k.add(new T.CircleGeometry(1.18,32),[m,26.61,1.714],0xb29362);
   k.add(new T.TorusGeometry(1.05,.12,8,32),[m,26.61,1.87],cream);
   const shield=new T.Shape();
   shield.moveTo(-.59,.59);shield.lineTo(.59,.59);
   shield.quadraticCurveTo(.65,-.51,0,-.81);
   shield.quadraticCurveTo(-.65,-.51,-.59,.59);
   k.add(new T.ExtrudeGeometry(shield,{depth:.148,bevelEnabled:false}),[m,26.61,1.84],stone);
   for(const dx of [-.23,0,.23])k.box([m+dx,26.61,2.02],[.138,1.06,.12],cream);
   for(let i=-2;i<=2;i++)k.post([m+i*.24,27.99,1.92],.139,.044,.39,cream,6);
   k.box([m,27.81,1.92],[1.27,.19,.29],cream);
   for(let j=0;j<24;j++){
    const a=j*Math.PI/12;
    k.add(new T.SphereGeometry(.157,7,5).scale(1,1.51,.64).rotateZ(a+.35),
     [m+1.1*Math.cos(a),26.61+1.1*Math.sin(a),1.99],cream);
   }
   for(const s of [-1,1]){
    const relief=(x:number,y:number,w:number,h:number,r:number,z=1.87)=>{
     k.add(new T.SphereGeometry(1,12,8).scale(w,h,.24).rotateZ(s*r),[m+s*x,y,z],cream);
    };
    relief(2.52,27.16,.295,.367,.24);
    relief(2.635,27.42,.344,.217,.18);
    relief(2.687,26.859,.168,.252,.46);
    relief(2.242,27.13,.091,.072,-.49,1.965);
    for(let j=0;j<7;j++)relief(2.697+.17*Math.sin(j*.78),27.44-j*.069,.126,.101,.44,2.049);
    relief(2.95,26.32,.512,.871,.582);
    relief(2.244,26.502,.656,.166,-.081);
    relief(1.701,26.79,.184,.435,-.44);
    relief(3.591,26.41,.182,.56,.764);
    relief(4.21,26.142,.573,.165,-.118);
    relief(3.885,25.753,1.184,.411,.113);
    relief(5.624,25.77,.918,.263,-.191);
    relief(6.569,25.58,.307,.166,.252);
    for(let j=0;j<9;j++)relief(3.04+j*.214,25.76+.128*Math.cos(j*.71),.127,.445-j*.019,.691-j*.067,2.036);
    for(let j=0;j<7;j++){
     relief(6.935+j*.376,25.51,.111,.413-j*.037,-.929);
     relief(6.935+j*.376,25.41,.099,.351-j*.037,.939);
    }
    relief(8.528,25.47,1.899,.049,-.067);
    const x=m+s*1.624;
    k.add(new T.TorusGeometry(.279,.049,6,17,Math.PI).rotateZ(Math.PI),[x,26.135,2.126],cream);
    for(let j=-2;j<=2;j++)k.box([x+j*.139,26.317,2.129],[j%2?.021:.031,.713,.055],cream);
    k.box([x,26.688,2.129],[.717,.068,.083],cream);
   }
   for(let j=0;j<=14;j++){
    const x=1.1+spacing*j/2;
    k.box([x,23.946,.667],[.62,.76,1.14],stone);
    for(const dx of [-.202,0,.202])k.box([x+dx,23.94,1.254],[.093,.652,.116],cream);
   }
  }
  if(east){
   for(let i=0;i<5;i++)k.box([L/2,7.46+i*.163,2.24-i*.37],[L+.38,.29,1.02],limestone);
   for(const x of [1.1+spacing*3,1.1+spacing*4]){
    k.bar([x,14.67,.27],[x,14.67,1.49],.071,iron);
    k.bar([x,14.67,1.49],[x,17.77,3.86],.046,iron);
    k.add(new T.SphereGeometry(.094,10,8),[x,17.77,3.86],0xc29b4e);
    k.bar([x,17.66,3.81],[x,16.43,3.81],.018,0xd2b277);
    k.bar([x,16.43,3.81],[x,15.91,2.44],.011,0xc8b697);
    k.attach(banner(1.23,1.16),[x,17.04,3.81]);
   }
  }
 }
 front(k,[172.9,-162.1],[181.3,-137],L=>elevation(L,true,true));
 front(k,[159.3,-129.5],[150.8,-155],L=>elevation(L,false,true));
 front(k,[181.3,-132.2],[162.4,-126],L=>elevation(L,false,false));
 front(k,[151.2,-159.7],[170.1,-166],L=>elevation(L,false,false));
 // Short returns on either side of the columned front.
 for(const [a,b,c,d] of [[181.3,-137,181.3,-132.2],[170.1,-166,171.5,-161.7]]){
  front(k,[a,b],[c,d],L=>{
   k.box([L/2,10.1,.12],[L,6.15,.38],limestone);
   k.box([L/2,18.98,.12],[L,11.59,.38],ochre);
   for(const h of [8.2,13.36,23.26,24.77])k.box([L/2,h,.34],[L+.08,.34,.62],cream);
   for(let i=0;i<11;i++)k.box([L/2,7.84+i*.47,.332],[L,.034,.044],0xa19683);
   for(const h of [10.34,16.49,21.32])sash(k,L/2,h,.31,1.37,h===16.49?3.37:1.85);
  });
 }
}
