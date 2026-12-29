import {Color} from 'three';

// Coordinates in metres (east, south). Fade each frequency before its
// footprint falls below a pixel, including in oblique views.
export const groundCover = `
float grain(vec2 cell){
 vec3 h=fract(cell.xyx*vec3(.1031,.1030,.0973));
 h+=dot(h,h.yzx+33.33);
 return fract((h.x+h.y)*h.z)-.5;
}
float clumps(vec2 p){
 vec2 a=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(grain(a),grain(a+vec2(1,0)),f.x),
            mix(grain(a+vec2(0,1)),grain(a+1.),f.x),f.y);
}
vec3 turf(vec3 base,vec2 p,float pixel,float mown){
 vec2 q=mat2(.8,.6,-.6,.8)*p;
 float patchiness=clumps(q*.35);
 float tuft=clumps(p*3.7)*(1.-smoothstep(.09,.32,pixel));
 float blade=grain(floor(q*vec2(27.,13.)))*(1.-smoothstep(.02,.082,pixel));
 float swath=sin(q.y*1.24+patchiness)*mown;
 vec2 shoot=q*vec2(34.,11.);
 float seed=grain(floor(shoot));
 vec2 stem=fract(shoot);
 float tips=(1.-smoothstep(.045,.18,abs(stem.x-.48-stem.y*seed*.6)))
  *smoothstep(.05,.4,stem.y)*(1.-smoothstep(.65,.98,stem.y))*(1.-smoothstep(.014,.065,pixel));
 tips*=.42+seed*.7;
 float dry=smoothstep(.11,.47,patchiness+tuft*.6+blade*.18);
 return base*(vec3(.91,.94,.97)+vec3(.45,.15,-.09)*dry+(.46*patchiness+.57*tuft+.63*blade+.68*tips+.035*swath)
  *(1.-smoothstep(.42,1.7,pixel))+vec3(.18,.03,-.07)*patchiness);
}
vec3 looseGround(vec3 base,vec2 p,float pixel,float gravel){
 float chips=grain(floor(p*mix(32.,19.,gravel)));
 float dust=clumps(p*1.7);
 return base*(1.+chips*.59*(1.-smoothstep(.024,.09,pixel))
  +dust*.21*(1.-smoothstep(.15,.62,pixel)));
}
`;

// Jeunes-Rives. Inset convex outlines estimated from the bundled swisstopo
// centre.jpg (3 pixels/m, upper left at 300,-400). Exclude the temporary
// structures, shore, paths and car park. These are approximate interiors,
// not surveyed boundaries. Feather inward and retain the photo's shadows.
const lawns = [
 [
  [805, -187],
  [829, -209],
  [865, -171],
  [824, -132]
 ],
 [
  [937, -276],
  [985, -296],
  [1008, -293],
  [1021, -266],
  [954, -237]
 ]
];
function interior(ring: number[][]) {
 return ring
  .map(([x, z], i) => {
   const [u, v] = ring[(i + 1) % ring.length],
    d = Math.hypot(u - x, v - z);
   return `dot(p-vec2(${x}.,${z}.),vec2(${((z - v) / d).toFixed(5)},${((u - x) / d).toFixed(5)}))`;
  })
  .reduce((a, b) => `min(${a},${b})`);
}
export const rives = `
float lawnCoverage(vec2 p){
 if(p.x<805.||p.x>1021.||p.y< -296.||p.y> -132.)return 0.;
 return smoothstep(0.,5.,max(${lawns.map(interior).join(',')}));
}
`;
// Reject neutral paving, roofs and blue-green water even inside mapped
// outlines. Light clearings retain grass, shaded woods get leaf litter.
// Slopes and rough meadow clumps break up the mowing pattern.
export const vegetatedGround = `
 vec3 ground=diffuseColor.rgb;
 float pixel=length(fwidth(metres));
 // Steep cut faces would stretch a single aerial pixel across the
 // entire wall. Blend in scrub and gravel only behind the approaches.
 vec2 yard=metres-vec2(1618.,-1244.);
 float gravel=(1.-smoothstep(60.,100.,abs(yard.x)))*(1.-smoothstep(32.,48.,abs(yard.y+.4*yard.x)));
 if(bank>.01||gravel>0.){
  float west=min(distance(metres,vec2(-1545.,114.)),distance(metres,vec2(-1006.,141.)));
  float east=min(distance(metres,vec2(1618.,-1244.)),distance(metres,vec2(1895.,-1331.)));
  float weight=1.-smoothstep(26.,57.,min(west,east));
  if(weight+gravel>0.){
   float grain=clumps(metres*.64)+.34*clumps(metres*3.7);
   vec3 soil=mix(vec3(.14,.18,.086),vec3(.18,.15,.107),smoothstep(.35,.93,bank));
   ground=mix(ground,soil*(.87+.4*grain),weight*smoothstep(.06,.62,bank));
   ground=mix(ground,vec3(.15,.141,.114)*(.91+.34*grain),gravel*smoothstep(.08,.24,ground.r));
   diffuseColor.rgb=ground;
  }
 }
 float field=texture2D(cover,(metres+vec2(3000.,2500.))/vec2(6000.,4020.)).r*255.-128.;
 float park=smoothstep(30.,118.,field),wood=smoothstep(30.,118.,-field);
 float mapped=max(park,wood);
 float greenDelta=ground.g-max(ground.r,ground.b);
 float leaf=mix(smoothstep(.009,.065,greenDelta),smoothstep(.002,.023,greenDelta),mapped);
 float pilot=lawnCoverage(metres);
 float closeUp=1.-smoothstep(.04,.46+.64*max(pilot,mapped),pixel);
 if(closeUp*leaf>0.){
  float grove=wood*(1.-smoothstep(.065,.19,ground.g));
  float lawn=max(pilot,park*(1.-bank)*smoothstep(.04,.15,ground.g));
  vec3 grass=mix(vec3(.133,.205,.067),vec3(.096,.133,.049),bank)*(.76+ground.g);
  grass=mix(grass,vec3(.135,.215,.061)*(.46+2.2*ground.g),lawn);
  grass=mix(grass,ground*.68+vec3(.047,.067,.021),mapped*(1.-lawn));
  vec3 finish=turf(grass,metres,pixel,lawn);
  if(grove>0.){
   float litter=smoothstep(-.34,.36,clumps(metres*.58));
   vec3 floorTint=mix(vec3(.052,.075,.023),vec3(.094,.061,.032),litter)*(.48+5.*ground.g);
   finish=mix(finish,looseGround(floorTint,metres,pixel,0.),grove*.8);
  }
  diffuseColor.rgb=mix(ground,finish,(.57+.19*bank+.2*max(lawn,mapped))*leaf*closeUp);
 }
 // Reuse the neutral band of the park mask and retain aerial colour.
 if(metres.y< -1700.&&abs(abs(field)-20.)<1.&&pixel<3.){
  float crossRow=dot(metres,field>0.?vec2(.39,.92):vec2(.92,-.39));
  float straw=clumps(metres*1.6)*(1.-smoothstep(.12,.65,pixel));
  float swath=.11*sin(crossRow*1.12)+.32*straw;
  diffuseColor.rgb*=1.+swath*(1.-smoothstep(1.,3.,pixel))*smoothstep(.006,.036,ground.g-ground.b);
 }
`;
// Match existing batch colours within Uint16 packing error. Jardin and
// Faubourgs modulate brightness per vertex, so compare chromaticity there.
export function tint(hex: number, variable = false) {
 const rgb = new Color(hex).toArray();
 const value = variable ? rgb.map(v => v / rgb[1]) : rgb;
 return `distance(${variable ? 'vColor.rgb/max(vColor.g,.001)' : 'vColor.rgb'},vec3(${value.map(v => v.toFixed(6))}))<.0003`;
}
