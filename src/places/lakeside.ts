import * as T from 'three';
import {type Kit,iron,cream,stone,glass} from './shared/kit';
import {front,sash} from './shared/craft';

const white=0xebece5,steel=0x46555b;
export function beaulac(k:Kit){
 // The 2.5 m step between the two survey planes is visible from the harbour.
 for(const [a,b,c,d,n] of [[528.33,-47.67,502.34,-30.57,10],[550.54,-65.28,526.94,-49.8,9],[499.1,-29.51,489.8,-43.65,5]]){
  front(k,[a,b],[c,d],L=>{
   const w=L/n;
   k.box([L/2,14.21,.13],[L,24.03,.37],steel);
   for(let i=0;i<n;i++){
    const x=w*(i+.5);
    for(let j=0;j<7;j++){
     const y=4.17+j*3.4;
     k.box([x,y,.41],[w-.14,3.17,.162],j?0x436478:glass,'pane');
     k.box([x,y,.54],[.065,3.17,.113],steel);
     if(j>0&&j<6){
      k.box([x,y-1.13,.59],[w-.09,.81,.18],0xa8b9c0);
      k.box([x,y+.73,.56],[w,.069,.1],white);
      if((2*i+j)%5===1)k.box([x,y+.897,.66],[w-.23,1.31,.053],0xc7c9bf);
     }
    }
   }
   for(let i=0;i<=n;i++){
    k.box([i*w,14.82,.63],[.219,16.94,.72],white);
    k.box([i*w,4.44,.69],[.31,4.14,.48],steel);
    k.box([i*w,24.65,.55],[.095,2.81,.24],white);
   }
   for(let i=0;i<=5;i++)k.box([L/2,6.29+3.37*i,.54],[L,.174,.88],white);
   k.box([L/2,6.19,1.19],[L,.31,2.56],steel);
  k.box([L/2,3.47,1.52],[L,.25,3.88],0x999484);
  // Continuous quay below the glazing, across the coarse shoreline mesh.
  if(n>5){
   k.box([L/2,1.04,2.65],[L+.12,3.97,5.88],0x958b7c);
   k.box([L/2,3.12,2.65],[L+.24,.24,6.12],0xcabda7);
   for(let i=0;i<n;i++){
    const x=w*(i+.5);
    k.box([x,3.74,5.49],[w,.059,.061],steel);
    k.box([x,3.46,5.49],[.059,.63,.061],steel);
    k.box([x,1.86,5.67],[.24,1.47,.21],0x48423b);
   }
  }
  for(let i=0;i<n;i++){
   const x=w*(i+.5);
   k.box([x,4.86,.72],[.063,2.72,.071],white);
   k.box([x,5.34,.73],[w,.072,.074],white);
  }
   k.box([L/2,26.26,.44],[L+.38,.24,1.53],steel);
   if(n===10){
    k.box([-.77,15.94,.35],[1.91,20.46,1.49],white);
    k.box([-.77,19.86,1.12],[1.52,1.52,.067],0xbe2e34);
    for(const [w,h] of [[1.03,.319],[.319,1.03]])k.box([-.77,19.86,1.18],[w,h,.036],white);
   }
  });
 }
 front(k,[502.34,-30.57],[499.1,-29.51],L=>k.box([L/2,15.69,.14],[L,21.1,.48],white));
}
export function casino(k:Kit){
 // Park terrace, stepped gallery and the two rows of café tables.
 front(k,[658.76,-402.35],[627.68,-394.84],L=>{
  const m=L/2;
  k.box([m,6.64,.33],[L,4.91,.67],0xb39b7c);
  for(let i=0;i<10;i++){
   const x=L*(i+.5)/10;
   k.box([x,6.78,.721],[L/10-.28,3.48,.16],glass,'pane');
   k.box([x,6.79,.867],[.079,3.55,.104],steel);
   k.box([x,8.01,.89],[L/10,.094,.12],steel);
  }
  k.box([m,10.19,-3.11],[L+.47,.28,8.32],0xb9ac96);
  k.box([m,9.56,.53],[L+.2,1.01,.81],0x473c34);
  for(const s of [-1,1]){
   const centre=m+s*9.14;
   k.box([centre,11.21,.81],[13.09,.08,.09],iron);
   for(let j=-26;j<=26;j++)k.box([centre+j*.25,10.73,.81],[.033,.94,.045],iron);
   for(const dx of [-4.47,0,4.47]){
    const x=centre+dx;
    k.post([x,11.77,-2.66],.053,.039,2.99,steel);
    k.add(new T.CylinderGeometry(.12,3.02,.92,4).rotateY(Math.PI/4),[x,13.52,-2.66],white);
    for(const z of [-1.34,-3.91]){
     k.post([x,10.76,z],.061,.059,.82,iron);
     k.post([x,11.19,z],.57,.57,.095,cream);
     for(const d of [-1,1]){
      k.box([x+d*.84,10.71,z],[.45,.15,.47],0x704630);
      k.box([x+d*1.02,10.97,z],[.059,.52,.46],0x704630);
     }
    }
   }
  }
  for(let j=0;j<13;j++){
   const y=7.28-j*.192,z=1.31+j*.326;
   k.box([m,y,z],[5.31,.23,.47],stone);
   k.box([m,y+.134,z],[2.32,.054,.443],0x99322d);
  }
  k.box([m,7.31,1.32],[5.31,.21,2.13],0x8b392e);
  k.add(new T.BoxGeometry(5.69,.17,2.32).rotateX(.11),[m,9.68,1.56],0x63382c);
 });
 for(const [a,b,c,d,n] of [[635.76,-403.29,628.62,-401.58,3],[661.3,-410.92,643.55,-406.67,7]])
  front(k,[a,b],[c,d],L=>{
   for(let j=0;j<n;j++)sash(k,L*(j+.5)/n,11.69,.15,1.38,2.27,0x686050);
  });
 k.post([640.4,24.39,-406.7],.063,.037,1.95,iron,7);
 k.add(new T.SphereGeometry(.224,8,6),[640.4,24.81,-406.7],0xd4a25e);
}
