import * as T from 'three';
import {portRocks} from './portRocks';
import {type Kit,type XY,iron,cream} from './shared/kit';
import {front} from './shared/craft';

const {hypot,max,ceil}=Math;
const {lerp}=T.MathUtils;

// SWISSIMAGE, in local LV95 metres. Each section pairs the paving edge
// with the foot of the stone slope. The end turns south at the red light.
type Section=[number,number,number,number];
const south:Section[]=[
 [470,8,474,9],[468,33,473,33],[467,55,473,55],[468,60,475,58],
 [471,65,478,63],[477,69,481,65],[491,73,494,68],[521,76.7,523,72],
 [542,77.2,542,72],[567.8,76.2,571,72.8],[570.9,84,576,86],
 [567.3,85.4,565,90],[564.8,80.2,562,86.5],[542,81,542,86],
 [521,80.6,521,86],[491,77,489,82.5],[476,73,474,79],
 [469,69.5,465,75],[463,68,461,71],[462,60,461,60]
];
const east:Section[]=[
 [573,28.2,567,24],[571,29,565,27],[570.1,31,564,32],[571,32.8,566,36],
 [573,33.6,570,38.5],[587,36.3,586,41],[605,37.5,605,42],
 [618,36.8,619,41],[636,33.8,637,38],[655,28,657,33],[686,14,688,19]
];
const quay:XY[]=[[573,30.8],[586.3,33.5],[605.1,34.3],[619.8,28],[632.6,19.9],[644.1,11.5],[658.7,.4],[669.7,-12.4],[674.3,-29.1]];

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

const face:XY[]=[[573,28.2],[586,30.9],[604.6,31.8],[618.6,25.8],[631.2,17.8],
 [642.6,9.5],[657,-1.4],[667.5,-13.6],[672,-30]];

const lake=(water:number[][][])=>water.reduce((a,b)=>a.length>b.length?a:b);
const outlineOf=(path:number[][])=>new T.Shape(path.map(([x,z])=>new T.Vector2(x,-z)));
const node=(ring:number[][],[x,z]:XY)=>ring.findIndex(p=>p[0]===x&&p[1]===z);

// Only the reflector uses this correction. The OSM ring stops short of
// the marina wall. Follow its face behind the projecting stone footing.
export function lakeShape(water:number[][][]){
 const ring=lake(water).slice();
 const start=node(ring,[620.8,23.96]);
 if(start>=0&&ring[start+5]?.[0]===574.86)
  ring.splice(start,6,...face.slice(0,4).reverse());
 return outlineOf(ring);
}

function deck(k:Kit,path:XY[],level:number){
 const outline=outlineOf(path);
 const wall=new T.ExtrudeGeometry(outline,{depth:level+.55,bevelEnabled:false});
 // Grade the exposed concrete down to a damp olive foot at the lake.
 const p=wall.attributes.position,colors=new T.Float32BufferAttribute(new Float32Array(p.count*3),3);
 const dry=new T.Color(0xaaa292),wet=new T.Color(0x515741);
 for(let i=0;i<p.count;i++){
  const c=p.getZ(i)>0?dry:wet;
  colors.setXYZ(i,c.r,c.g,c.b);
 }
 wall.setAttribute('color',colors);
 k.pavement.add(wall.rotateX(-Math.PI/2),[0,-.55,0],0x9b9383);
 const top=new T.ShapeGeometry(outline).rotateX(-Math.PI/2);
 k.pavement.add(top,[0,level+.018,0],0x939290,'asphalt');
}

export function breakwaterGround(k:Kit){
 // Keep the sloping skirts in the permanent paving batch on phones.
 function bank(path:Section[],back:XY[],level:number){
  deck(k,[...path.map(([x,z]):XY=>[x,z]),...back],level);
  const strip=new T.PlaneGeometry(1,1,path.length-1,1);
  const p=strip.attributes.position;
  const colour=new T.Float32BufferAttribute(new Float32Array(p.count*3),3);
  path.forEach(([x,z,u,v],i)=>{
   p.setXYZ(i,x,level-.08,z);
   p.setXYZ(i+path.length,u,-.42,v);
   colour.setXYZ(i,.36,.33,.27);
   colour.setXYZ(i+path.length,.072,.086,.065);
  });
  strip.setAttribute('color',colour);
  strip.computeVertexNormals();
  k.pavement.add(strip,[0,0,0],0x938e82);
 }
 bank(south,[[463.5,34],[465,8]],2.78);
 bank(east,[[685,10],[654,24],[635,28],[618,31.5],[605,34.6],[587,33.8],[573,31]],3.38);
 // Lower marina walk. Use one outline so the landing stays continuous.
 deck(k,[...face,[676.5,-28],
  [672,-11],[660.4,2.2],[645.6,13.5],[634,22],[621,30.2],
  [605.6,36.8],[586,36],[572,33]],2.9);
 const paving=k.pavement;
 // Project the lowest course slightly beyond the face and below the lake.
 for(let i=1;i<face.length;i++)front(paving,face[i],face[i-1],L=>{
  paving.box([L/2,0,-.28],[L+.2,.82,.92],0x74735f);
  paving.box([L/2,-.06,-.29],[L+.21,.49,.94],0x464f39);
 });
 paving.at([613.3,0,31.72],.234,()=>{
  for(let i=0;i<3;i++)paving.box([0,3+i*.08,i*.38],[3.1,.16+i*.16,.4],0xb6ad9d);
 });
 paving.at([569,0,84.4],.37,()=>paving.box([0,2.95,0],[3.6,.32,.46],0xb4aa98));
}

export function breakwater(k:Kit,distant=false){
 const rocks=portRocks(distant?1100:3000);
 if(distant)rocks.name='Eastern bank';
 const spacing=distant?1.55:1;
 const rock=new T.Object3D(),tint=new T.Color();
 const moss=new T.Color(0x2a3925);
 const place=(x:number,y:number,z:number,yaw?:number,pitch=0)=>{
  rock.position.set(x,y,z);
  if(yaw===undefined){
   rock.rotation.set(k.random(),k.random()*6,k.random(),'XYZ');
   rock.scale.set(.72+k.random()*.56,.55+k.random()*.41,.74+k.random()*.49);
   tint.setHSL(.076+k.random()*.05,.058+k.random()*.092,.184+k.random()*.19);
  }else{
   rock.rotation.set(pitch+k.random()*.24-.12,yaw+k.random()*.5-.25,k.random()*.3-.15,'YXZ');
   rock.scale.set(.62+k.random()*.28,.24+k.random()*.17,.68+k.random()*.19);
   if(distant)rock.scale.multiplyScalar(1.37);
   tint.setHex([0x918878,0xa89f8f,0x777774,0x8a8073][Math.floor(k.random()*4)]);
  }
  tint.lerp(moss,max(0,.72-max(0,y)*.68)).multiplyScalar(.76+.24*Math.min(1,max(0,y+.15)));
  rock.updateMatrix();
  const n=rocks.count++;
  rocks.setMatrixAt(n,rock.matrix);
  rocks.setColorAt(n,tint);
 };
 if(!distant)breakwaterGround(k);
 // Stagger low, flattened stones over the continuous bank. Keep the
 // original fuller stones at the western entrance.
 for(const path of [south,east]){
  const level=path===south?2.78:3.38;
  for(let i=1;i<path.length;i++){
   const [x,z,u,v]=path[i-1], [a,b,c,d]=path[i];
   const length=hypot(a-x,b-z);
   const rows=max(1,Math.round((hypot(u-x,v-z)+hypot(c-a,d-b))/(2*spacing)));
   for(let r=0;r<rows;r++){
    const t=(r+.54)/rows;
    const n=ceil(lerp(length,hypot(c-u,d-v),t)/(1.14*spacing));
    for(let j=0;j<n;j++){
     const f=(j+.5+(k.random()-.5)*.54)/n;
     const px=lerp(x+(a-x)*f,u+(c-u)*f,t);
     const pz=lerp(z+(b-z)*f,v+(d-v)*f,t);
     // Seat the last row across lake level, clear of the coarse DEM slope.
     const y=r===rows-1?.25*f:max(level-.08-t*(level+.34),k.height(px,pz)-.08);
     const dx=lerp(u-x,c-a,f),dz=lerp(v-z,d-b,f);
     place(px,y,pz,Math.atan2(dx,dz),Math.atan2(level+.34,hypot(dx,dz)));
    }
   }
   if(!distant&&path===south&&i>=13&&i<=17){
    front(k,[a,b],[x,z],L=>{
     for(let j=1;j<L-1;j+=4.7)k.box([j,2.915,.18],[2.18,.26,.43],0xbeb59f);
    });
   }
  }
 }
 light(k,614.5,36,3.4,false);
 light(k,465,66,2.8,false);
 light(k,566.9,77.9,2.8,true);
 k.attach(rocks,[0,0,0]);
 if(distant)return;
 // Retain the ladders and mooring hardware along the marina.
 for(let i=1;i<quay.length;i++)front(k,quay[i],quay[i-1],L=>{
  const n=ceil(L/1.34);
  for(let j=0;j<n;j++){
   const u=(j+.5)*L/n;
   k.box([u,2.914,-2.125],[L/n-.008,.182,.712],0xc2bdb0);
   if(j%6===3&&u>2&&u<L-2){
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
 });
 for(const [x,z] of [[581,34],[599,36.7],[632,33.7],[658,25.6]])k.lamp(x,3.4,z,3.17);
 for(const [x,z] of [[591,35.2],[637,31.3]])k.bench(x,3.4,z,.12);
 for(const z of [24,32,40,48,55])k.bench(465.5-z*.044,2.8,z,Math.PI/2);
 for(const [x,z] of [[468,23],[466.5,54],[486,73.5],[519,78],[551,78]]){
  k.lamp(x,2.8,z,3.26);
 }
 westEntrance(k,place);
}

// Follow the lake outline, including the rounded ends. The four-metre
// elevation grid slopes into the water on these narrow walls. Use level
// decks, with heights and fittings estimated from the survey and photos.
function westEntrance(k:Kit,rock:(x:number,y:number,z:number)=>void){
 const shore=lake(k.g.water);
 const edge=(from:XY,to:XY)=>{
  const a=node(shore,from),b=node(shore,to);
  if(a<0||b<=a||b-a>40)throw Error('Check jetty endpoints');
  return shore.slice(a,b+1) as XY[];
 };
 const fork:XY=[397.8,78.85],join:XY=[401.37,75.89];
 const main=[...edge([331.97,74.27],fork),...edge(join,[342.22,76.53])];
 const arm=edge(fork,join);
 const spur:XY[]=[...edge([472.46,-9.27],[462.29,18.36]),[467,11],[470,4],[475,-5]];

 function rail(x:number,y:number,z:number,L:number){
  for(const h of [.47,.96])k.box([x+L/2,y+h,z],[L,.055,.058],0xa5a9a7);
  const n=ceil(L/2);
  for(let i=0;i<=n;i++)k.box([x+i*L/n,y+.47,z],[.065,.99,.065],iron);
 }
 function jetty(path:XY[],level:number,sides:number){
  deck(k,path,level);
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
    const n=ceil(L/1.55);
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
