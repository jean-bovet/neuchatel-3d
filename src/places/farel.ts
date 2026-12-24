import * as THREE from 'three';
import {lampsOn} from '../rendering/hillLight';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {sampleHeight,type Geography} from '../data/geography';

// Wikimedia Commons object point converted to LV95, relative to the city origin.
const x=-207.65,z=-153.51;
type Point=[number,number,number];
type Section=[number,number,number,number,number];

/** Original interpretation of the parvis monument. Local +Z faces the church. */
export function createFarel(geography:Geography){
 const group=new THREE.Group();
 group.name='Guillaume Farel';
 group.position.set(x,sampleHeight(geography,x,z,true)+.1,z);
 group.rotation.y=Math.atan2(15.3,-8.5);
 const parts:THREE.BufferGeometry[]=[];
 const limestone=0xd4c6af,marble=0xe1dccd,shade=0x847968;
 function add(g:THREE.BufferGeometry,p:Point,color=marble,rotation:Point=[0,0,0]){
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)));
  g.translate(...p);
  const tint=new THREE.Color(color),rgb=[];
  for(let i=0;i<g.attributes.position.count;i++)rgb.push(tint.r,tint.g,tint.b);
  g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));g.deleteAttribute('uv');
  parts.push(g.index?g.toNonIndexed():g);
 }
 function block(size:Point,p:Point,color=limestone,rotation?:Point){
  add(new THREE.BoxGeometry(...size),p,color,rotation);
 }
 function oval(p:Point,size:Point,color=marble,rotation?:Point){
  add(new THREE.SphereGeometry(1,16,12).scale(...size),p,color,rotation);
 }
 function cord(path:Point[],radius:number,color=marble){
  const curve=new THREE.CatmullRomCurve3(path.map(p=>new THREE.Vector3(...p)));
  add(new THREE.TubeGeometry(curve,14,radius,7),[0,0,0],color);
 }
 // Drapery sections vary in width, depth and centre. The folds turn with
 // the torso and separate around the forward knee.
 function drape(rows:Section[],folds:number){
  const v:number[]=[],indices:number[]=[],n=64;
  rows.forEach(([cx,y,cz,w,d],j)=>{
   for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n,b=a*folds+j*.42;
    const r=1+.083*Math.cos(b)+.036*Math.sin(2*b+.6);
    v.push(cx+w*r*Math.cos(a),y,cz+d*r*Math.sin(a));
    const k=j*n+i,l=j*n+(i+1)%n;
    if(j)indices.push(k-n,k,l,l,l-n,k-n);
   }
  });
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(indices);g.computeVertexNormals();
  add(g,[0,0,0]);
 }
 for(const [radius,top,h] of [[3.08,.17,.56],[2.62,.34,.17]]){
  add(new THREE.CylinderGeometry(radius,radius,h,8),[0,top-h/2,0],0xa48c75,[0,Math.PI/8,0]);
 }
 for(const [width,top,h] of [[2.55,.57,.23],[2.35,.68,.11],[1.33,1.05,.37],[1.44,1.15,.1],
  [1.23,1.47,.32],[1.31,1.54,.07],[1.17,2.73,1.19],[1.25,2.83,.1],[1.4,2.91,.08],
  [1.22,3.02,.11],[1.05,3.14,.12]]){
  block([width,h,width],[0,top-h/2,0]);
 }
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2,s=Math.sin(a),c=Math.cos(a);
  const cornerX=c+s,cornerZ=c-s;
  const profile=new THREE.Shape();
  profile.moveTo(.8,.5);profile.lineTo(1.87,.5);profile.lineTo(1.87,.63);
  profile.lineTo(.8,1.17);profile.closePath();
  const support=new THREE.ExtrudeGeometry(profile,{depth:.15,bevelEnabled:false});
  support.translate(0,0,-.075);
  add(support,[0,0,0],limestone,[0,a-Math.PI/4,0]);
  cord([[cornerX*.59,1.16,cornerZ*.59],[cornerX*.97,.87,cornerZ*.97],[cornerX*1.32,.63,cornerZ*1.32]],.088,limestone);
  const pos:Point=[cornerX*1.32,.53,cornerZ*1.32];
  add(new THREE.CylinderGeometry(.085,.16,.56,8),pos);
  oval([pos[0],.81,pos[2]],[.09,.12,.09]);
  add(new THREE.CylinderGeometry(.065,.078,1.21,12),[.55*(c+s),2.13,.55*(c-s)],marble);
  for(let j=-2;j<=2;j++){
   const arc:Point[]=[];
   for(let t=0;t<=8;t++){
    const u=.19*j+.095*Math.cos(t*Math.PI/8);
    arc.push([u*c+.6*s,2.52+.105*Math.sin(t*Math.PI/8),.6*c-u*s]);
   }
   cord(arc,.029,limestone);
  }
 }
 // Robe and shoes, gathered at the waist under a split mantle.
 for(const side of [-1,1])oval([side*.19,3.21,side*.105+.17],[.114,.085,.225],0xb5ac9c);
 drape([[0,3.15,0,.41,.29],[-.01,3.34,.01,.39,.28],[.02,3.72,.04,.34,.28],
  [0,4.09,0,.307,.216],[0,4.3,0,.27,.2],[0,4.6,0,.307,.209],
  [0,4.76,0,.36,.186],[0,4.84,0,.18,.133],[0,4.89,0,.1,.08]],15);
 oval([0,4.29,0],[.287,.048,.216],0xb7afa1);
 for(const side of [-1,1]){
  const s=side;
  cord([[s*.42,3.23,.1],[s*.34,3.83,.16],[s*.22,4.38,.18],[s*.21,4.74,.18],[s*.11,4.83,.06]],.055);
  cord([[s*.3,3.28,.2],[s*.24,3.95,.23],[s*.16,4.37,.19],[s*.14,4.78,.16]],.031);
  const elbow=s<0?5.03:5.15;
  drape([[s*.38,4.36,0,.035,.04],[s*.419,4.46,.01,.115,.124],
   [s*.39,4.68,.01,.185,.166],[s*.374,4.89,.076,.17,.157],
   [s*.369,elbow,.122,.129,.129],[s*.36,elbow+.09,.126,.045,.05]],8);
  cord([[s*.27,4.73,.03],[s*.39,elbow,.132],[s*.224,elbow+.206,.234]],.104);
  cord([[s*.52,4.61,.07],[s*.438,4.87,.244],[s*.215,elbow+.2,.277]],.034);
  oval([s*.215,elbow+.208,.24],[.126,.068,.124],0xcac2b2,[0,0,s*.45]);
 }
 // Cap, brows, nose and the tapered beard.
 oval([0,4.91,0],[.11,.18,.11]);
 oval([0,5.015,.058],[.136,.182,.152]);
 oval([0,5.156,.035],[.186,.041,.19]);
 oval([0,5.19,.01],[.163,.069,.14],0xc6bead);
 oval([0,5.016,.207],[.024,.047,.042]);
 for(const s of [-1,1]){
  oval([s*.058,5.046,.195],[.034,.014,.011],shade);
  oval([s*.059,5.066,.192],[.058,.015,.022],marble,[0,0,s*.16]);
  oval([s*.041,4.966,.203],[.056,.019,.02],0xc5bdad,[0,0,-s*.27]);
  oval([s*.132,5.016,.063],[.031,.055,.027]);
 }
 drape([[0,4.73,.172,.012,.014],[0,4.82,.154,.067,.063],[0,4.935,.132,.105,.084],[0,4.97,.118,.106,.061]],10);
 // Raised open Bible. Fingers of one hand curl over the spine.
 cord([[-.218,5.24,.25],[-.119,5.334,.278],[.012,5.383,.28]],.057);
 cord([[.218,5.36,.25],[.18,5.497,.307],[.11,5.648,.34]],.063);
 for(const s of [-1,1]){
  const rot:Point=[-.126,-s*.34,-.045];
  block([.229,.389,.056],[s*.109,5.585,.22],0xe5dfcd,rot);
  block([.244,.413,.024],[s*.112,5.59,.263],0xa59a87,rot);
 }
 cord([[0,5.38,.261],[.017,5.793,.21]],.027,limestone);
 for(let j=0;j<4;j++){
  const y=5.718-j*.039;
  cord([[.157,y-.033,.319],[.079,y,.351],[.005+j*.008,y-.008,.325]],.019);
  cord([[-.097,5.337+j*.019,.315],[-.032,5.392+j*.013,.326],[.021,5.39+j*.011,.32]],.014);
 }
 const stone=new THREE.MeshStandardMaterial({
  vertexColors:true,roughness:.82,side:THREE.DoubleSide
 });
 stone.shadowSide=THREE.BackSide;
 stone.onBeforeCompile=shader=>{
  shader.uniforms.uLanterns=lampsOn;
  shader.fragmentShader='uniform float uLanterns;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
   '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.22,.147,.078)*uLanterns;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
    float fleck=fract(sin(dot(floor(p*85.),vec3(43.7,17.3,11.1)))*17892.);
    float stain=sin(p.y*18.+sin(p.z*24.))*sin(p.x*13.+sin(p.z*17.));
    diffuseColor.rgb*=.97+.12*(fleck-.5)*(1.-smoothstep(.01,.03,length(fwidth(p))))+.04*stain;
  `);
 };
 const mesh=new THREE.Mesh(mergeGeometries(parts),stone);
 mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=384;
 const ctx=canvas.getContext('2d')!;ctx.textAlign='center';ctx.fillStyle='#514941';
 ctx.font='52px Georgia, serif';ctx.fillText('À',384,70);
 ctx.font='bold 62px Georgia, serif';ctx.fillText('GUILLAUME FAREL',384,174);
 ctx.font='46px Georgia, serif';ctx.fillText('RÉFORMATEUR',384,268);
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
 const text=new THREE.Mesh(new THREE.PlaneGeometry(.97,.485),new THREE.MeshStandardMaterial({map,transparent:true,depthWrite:false}));
 text.position.set(0,2.108,.591);text.receiveShadow=true;group.add(text);
 return group;
}
