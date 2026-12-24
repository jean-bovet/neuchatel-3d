import * as T from 'three';
import {type Kit,iron,cream,stone,oak,glass} from './shared/kit';
import {front,sash,cafe} from './shared/craft';
import {walk} from './shared/ground';

// Survey 0D193F, western theatre wall. The two street segments meet at the
// opening onto Rue Saint-Maurice. Leave the cross street and doorways clear.
export function concert(k:Kit){
 const bronze=0x414b47;
 for(const [a,b,c,d,w] of [[141,-162,156,-118,16.4],[164,-121,174,-96,10.45],[174,-96,184,-84,10.45]]){
  walk(k,[[a,b],[c,d]],w,0xbcae99,.37);
  const angle=Math.atan2(d-b,c-a);
  for(const side of [-1,1]){
   const dx=side*2.14*Math.sin(angle),dz=-side*2.14*Math.cos(angle);
   walk(k,[[a+dx,b+dz],[c+dx,d+dz]],.38,0x756f65,.394);
  }
 }
 front(k,[178,-95.1],[167.8,-122.6],L=>{
  const n=9,spacing=L/n;
  k.box([L/2,11.22,.031],[L,11.38,.22],0xdec79e);
  for(const y of [10.25,10.49,15.75,16.71,17.02])k.box([L/2,y,.233],[L+.16,.167,.51],stone);
  for(let i=0;i<72;i++)k.box([L*(i+.5)/72,16.81,.406],[.169,.231,.23],cream);
  for(let j=0;j<n;j++){
   const x=(j+.5)*spacing;
   const base=k.height(167.8+x*10.2/L,-122.6+x*27.5/L)+.334;
   const door=j===1||j===4||j===7;
   const h=10.11-base;
   k.box([x,base+h/2-.31,.132],[spacing,h+.62,.095],0xc4aa83);
   k.arch(x,base,.284,2.171,h-.054,false,door?oak:glass);
   const start=door?base+.23:base+.7;
   k.box([x,(start+8.96)/2,.331],[1.87,8.96-start,.07],glass,'pane');
   k.box([x,(start+8.96)/2,.402],[.082,8.96-start,.08],bronze);
   k.box([x,8.98,.399],[2.12,.098,.086],bronze);
   for(let i=-2;i<=2;i++){
    const t=i*Math.PI/6;
    k.bar([x,8.98,.399],[x+1.05*Math.sin(t),8.98+1.05*Math.cos(t),.4],.025,bronze,5);
   }
   if(door){
    k.box([x,base+.053,.42],[2.24,.214,.76],stone);
    k.box([x,9.41,.852],[2.55,.113,1.24],bronze);
    // Framed double doors under the glass marquee.
    for(const side of [-1,1]){
     const u=x+side*.47;
     k.box([u,base+.48,.46],[.89,.89,.11],oak);
     k.box([u,base+.49,.53],[.69,.65,.056],0x50372b);
     k.box([u,base+.95,.49],[.89,.083,.12],bronze);
     k.box([x+side*.91,(base+8.98)/2,.47],[.074,8.98-base,.11],bronze);
    }
    k.box([x,9.34,1.46],[2.59,.19,.11],0x802e32);
    for(let i=-4;i<=4;i++)k.post([x+i*.275,9.22,1.44],.044,.063,.085,0xffdb99,6,'lamp');
    for(const d of [-1,1]){
     k.box([x+d*.124,base+1.12,.461],[.048,.41,.055],0xc2a058);
     k.bar([x+d*1.14,9.42,1.4],[x+d*1.14,10.13,.287],.026,iron);
    }
   }else k.box([x,start-.09,.41],[2.213,.198,.47],cream);
   if(!door){
    for(const s of [-1,1]){
     k.box([x+s*.72,(start+8.96)/2,.41],[.39,8.96-start,.06],0x843b38);
     k.box([x+s*.72,start+.76,.46],[.41,.084,.035],0xcba456);
    }
   }
   sash(k,x,12.92,.183,1.48,3.21);
   for(const s of [-1,1]){
    k.box([x+s*.91,12.98,.36],[.15,3.44,.24],stone);
    k.box([x+s*.91,11.28,.43],[.26,.21,.33],cream);
   }
   k.box([x,14.84,.316],[2.054,.195,.478],cream);
   for(const d of [-1,1])k.box([x+d*.691,14.63,.351],[.183,.32,.293],stone);
   if(j%3===2){
    k.box([x,11.1,.412],[2.22,.193,.747],stone);
    k.box([x,11.97,.767],[2.14,.082,.062],iron);
    for(let i=-6;i<=6;i++)k.box([x+i*.169,11.57,.766],[.027,.838,.036],iron);
   }
  }
  for(const x of [.179,L-.179])k.bar([x,5.89,.38],[x,16.91,.38],.076,bronze);
  for(const j of [2,4,6]){
   const x=j*spacing,base=k.height(167.8+x*10.2/L,-122.6+x*27.5/L);
   k.box([x,base+1.98,.358],[.927,1.63,.113],bronze);
   k.box([x,base+1.98,.429],[.827,1.51,.034],j===2?0x8f3840:j===4?0x394a60:0xb6873f);
   k.add(new T.CircleGeometry(.302,24),[x,base+2.19,.454],cream);
   for(let i=0;i<4;i++)k.box([x,base+1.721-i*.106,.46],[i===3?.46:.66,.04,.023],cream);
  }
 });
 for(const [x,z] of [[172.6,-100],[171.1,-104],[167.6,-113]])cafe(k,x,z,1.23,0x873e39,.38);
 // Opposite front and west side of the upper street.
 for(const [a,b,c,d,top,n] of [[160.5,-114.9,169.4,-93.9,22.8,7],[140.2,-134.6,145.1,-119.4,21.2,5],[133.3,-155,138.5,-139.5,21.1,5]]){
  front(k,[a,b],[c,d],L=>{
   const h=k.height((a+c)/2,(b+d)/2)+.34;
   k.box([L/2,(top+h)/2-.59,.018],[L,top-h+1.18,.221],n===7?0xcfc7ad:0xd7b693);
   for(const y of [h+3.31,top-.48,top-.13])k.box([L/2,y,.192],[L,.162,.444],stone);
   for(let j=0;j<n;j++){
    const x=(j+.5)*L/n;
    if(j===Math.floor(n/2))k.arch(x,h,.266,1.86,3.05,false,oak);
    else sash(k,x,h+1.75,.171,1.47,2.12);
    const count=n===7?4:3;
    for(let f=0;f<count;f++)sash(k,x,h+3.35+(top-h-3.74)*(f+.5)/count,.178,1.19,1.937,j%3===0?0x526760:0);
   }
  });
 }
 for(const [x,z] of [[169.9,-98],[164,-114],[145,-131],[151,-123]])k.lamp(x,k.height(x,z)+.37,z,3.74);
}
