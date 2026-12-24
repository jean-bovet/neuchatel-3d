import * as T from 'three';
import {Kit,type XY,cream} from './shared/kit';
import {walk,strip} from './shared/ground';
import {lawn,paths,trees,rows,benches,beds,pond} from './jardinData';
import {fountainWater} from './shared/fountain';

export function surface(k:Kit,ring:XY[],lift:number,tone:number,flowers=false,grass=ring===lawn){
 const points=ring.map(([x,z])=>new T.Vector2(x,z));
 const coords:number[]=[],colors:number[]=[];
 const base=new T.Color(tone);
 function triangle(a:T.Vector2,b:T.Vector2,c:T.Vector2){
  const ab=a.distanceToSquared(b),bc=b.distanceToSquared(c),ca=c.distanceToSquared(a);
  if(Math.max(ab,bc,ca)>16){
   if(bc>ab&&bc>=ca)return triangle(b,c,a);
   if(ca>ab&&ca>bc)return triangle(c,a,b);
   const m=a.clone().lerp(b,.5);
   triangle(a,m,c);triangle(m,b,c);return;
  }
  for(const p of [a,b,c]){
   coords.push(p.x,k.height(p.x,p.y)+lift,p.y);
   if(grass){
    const band=Math.sin(p.x*.63-p.y*1.07);
    const v=.85+.081*band+.078*Math.cos(p.x*.24-p.y*.18)+.05*Math.sin(p.y*2);
    colors.push(base.r*v,base.g*v,base.b*v);
   }
  }
  if(!flowers)return;
  const area=Math.abs(b.clone().sub(a).cross(c.clone().sub(a)))/2;
  for(let i=Math.floor(area*2.7+k.random());i>0;i--){
   const p=a.clone().lerp(b,k.random()).lerp(c,1-Math.sqrt(k.random()));
   const color=k.random()<.7?tone:0xffc46d;
   const y=k.height(p.x,p.y)+lift;
   k.add(new T.IcosahedronGeometry(.36).scale(1,.68,1),[p.x,y+.1,p.y],0x526b32,'leaves');
   for(let n=0;n<3;n++){
    const a=p.x+p.y+n*2.094;
    k.add(new T.IcosahedronGeometry(.137).scale(1,.81,1),
     [p.x+.16*Math.cos(a),y+.306+.058*Math.sin(a*2),p.y+.16*Math.sin(a)],color,'leaves');
   }
  }
 }
 for(const [i,j,m] of T.ShapeUtils.triangulateShape(points,[]))triangle(points[i],points[m],points[j]);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.computeVertexNormals();
 if(colors.length)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 k.pavement.add(geo,[0,0,0],flowers?0x66573d:tone,'asphalt');
}

export function jardin(k:Kit){
 surface(k,lawn,.144,0x758f45);
 for(const [i,path] of paths.entries())walk(k,path,i===0?4.65:3.25,0xc7bda8,.245+i*.003);
 for(const [i,bed] of beds.entries())surface(k,bed,.32,[0xc93b55,0xea6940,0xe7b487,0xb5517a][i%4],true);
 for(const [x,z] of benches)k.bench(x,k.height(x,z)+.22,z,.72);
 for(const [x,z] of trees)k.trees.push([x,z,3.35+k.random()*1.4]);
 for(const [i,[a,b]] of rows.entries()){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const clipped=i>=5;
  const n=Math.ceil(len/(clipped?5.4:10.5));
  if(clipped)strip(k,a,b,1.42,0x516435,.31);
  for(let j=0;j<n;j++){
   const t=(j+.5+(clipped?0:(k.random()-.5)*.33))/n,x=a[0]+t*(b[0]-a[0]),z=a[1]+t*(b[1]-a[1]);
   if(benches.some(([u,v])=>Math.hypot(x-u,z-v)<1.4))continue;
   k.trees.push([x,z,clipped?1.77+k.random()*.16:3.25+k.random()*1.65]);
  }
 }
 for(const [x,z] of [[455,-236],[486,-259],[508,-274],[529,-290],[552,-306],[579,-323],[603,-354],[640,-382],[675,-391]])k.lamp(x,k.height(x,z)+.24,z,3.96);
 // Gravel clearing and tree crowns follow the local overhead image. The
 // surveyed ground slopes through the basin, but the water stays horizontal.
 const x=602.8,z=-390.1;
 const edge=pond.map(([u,v])=>[x+(u-x)*2.06,z+(v-z)*2.06] as XY);
 surface(k,edge,.263,0xbdae93);
 walk(k,[[592,-382],[599,-387],[606,-394],[615,-411]],3.6,0xc7b99d,.302,'asphalt');
 const y=Math.max(...pond.map(([u,v])=>k.height(u,v)))+.414;
 k.post([x,y-.547,z],3.87,3.87,1.07,0xa49782,40);
 k.post([x,y,z],3.68,3.68,.042,0x48787b,40);
 for(let i=0;i<40;i++){
  const a=i*Math.PI/20;
  k.at([x,y,z],a,()=>k.box([0,.041,3.775],[.586,.223,.394],i%3?cream:0xd6c7a8));
 }
 k.post([x,y+.111,z],.36,.263,.256,0x486357,14);
 k.post([x,y+.286,z],.224,.137,.137,0x647665,18);
 for(let j=0;j<9;j++)k.at([x,y,z],j*2*Math.PI/9,()=>{
  k.bar([0,.188,0],[.37,.39,0],.039,0x465648);
  k.bar([.295,.347,0],[.36,.381,0],.057,0xb59a64);
 });
 k.details.push(fountainWater({origin:[x,y+.026,z],radius:3.637,sides:40,count:9,yaw:0,
  start:.362,reach:1.82,height:.361,lift:.58,thickness:.03}));
 for(const [u,v,r] of [[599,-396,3.6],[610,-395,4.4],[611,-390,3.45],[596,-389,3.3],[603,-380,3.7],[589,-394,4.1],[608,-407,3.8],[621,-398,4.2]])
  k.trees.push([u,v,r]);
 for(const [u,v] of [[596,-393],[609,-388],[601,-383],[612,-398]]){
  for(let j=0;j<14;j++){
   const a=j*2.4,s=Math.sqrt(j)*.5,X=u+s*Math.cos(a),Z=v+s*Math.sin(a);
   k.add(new T.IcosahedronGeometry(.531,1).scale(1,.71,1),[X,k.height(X,Z)+.48,Z],j%2?0x536c34:0x496133,'leaves');
  }
 }
}
