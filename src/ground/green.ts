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
// Intersect the viewing ray with two crossing families of tapered blades.
// Each row is a leaning plane. Solve its height above the local surface,
// then test the bent profile of the nearest blade in that row. Dimensions
// are metres. Only visible turf fragments pay for these intersections.
vec2 shoots(vec2 p,vec2 ray,float height,float aa){
 float slope=ray.y-.23;
 if(abs(slope)<.04)return vec2(0.);
 float row=floor(p.y*48.);
 float dir=sign(slope);
 float first=row+step(0.,slope);
 vec2 hit=vec2(0.);
 for(int i=0;i<6;i++){
  float line=first+float(i)*dir;
  float h=(line-p.y*48.)/(48.*slope);
  if(h>height)break;
  float x=(p.x+ray.x*h)*69.+grain(vec2(line,17.));
  float seed=grain(vec2(floor(x),line));
  float t=h/(height*(.78+.44*seed));
  if(t>=1.)continue;
  float offset=fract(x)-.5-seed*(.35+.54*t*t);
  float w=.23*(1.-t);
  float coverage=(1.-smoothstep(max(0.,w-aa),w+aa,abs(offset)))*clamp(w/aa,0.,1.);
  if(coverage>.01)hit=vec2(h,mix(hit.y,(-.32+.78*t+.32*seed),coverage));
 }
 return hit;
}
vec3 lawnColour(vec3 base,vec2 p,float pixel,float mown,vec3 eye){
 mat2 turn=mat2(.8,.6,-.6,.8);
 vec2 q=turn*p;
 float patchiness=clumps(q*.35);
 float tuft=clumps(p*3.7)*(1.-smoothstep(.09,.32,pixel));
 float swath=sin(q.y*1.24+patchiness)*mown;
 vec3 grass=base*vec3(.69,.81,.91)*(1.+.34*patchiness+.33*tuft+.025*swath);
 // When individual blades fall below a pixel, shade overlapping fans
 // instead. The broad colour remains after the last detail fades at 100 m.
 float reach=dot(eye,eye);
 if(reach>=10000.||pixel>=.55)return grass;
 float fade=1.-smoothstep(7225.,10000.,reach);
 float fans=fade*smoothstep(.018,.085,pixel)*(1.-smoothstep(.22,.55,pixel));
 if(fans>0.){
  vec2 bent=q+vec2(.23,-.12)*patchiness;
  float growth=clumps(bent*vec2(.91,1.45));
  float fibre=clumps(bent*vec2(7.2,3.4)+growth*.65);
  float tips=clumps(p*vec2(5.3,8.7))*(1.-smoothstep(.16,.32,pixel));
  float light=.23*growth+.43*fibre+.36*tips;
  grass*=1.+fans*(vec3(-.03,-.025,-.11)+light+vec3(.29,.07,-.10)*growth);
 }
 if(pixel>=.1)return grass;
 float fine=1.-smoothstep(.008,.10,pixel);
 float fleck=clumps(q*28.)*.18;
 vec3 ray=eye*mat3(viewMatrix);
 vec3 n=cross(dFdx(ray),dFdy(ray));
 vec2 slope=turn*ray.xz*abs(n.y)/max(abs(dot(n,ray)),max(.00000001,.13*length(n)*sqrt(reach)));
 float height=mix(.096,.075,mown)*(1.+.51*tuft);
 float aa=clamp(pixel*6.,.035,.29);
 vec2 a=shoots(q,slope,height,aa);
 vec2 b=shoots(vec2(-q.y,q.x),vec2(-slope.y,slope.x),height,aa);
 float light=a.x>b.x?a.y:b.y;
 return grass*(1.+(fleck+light)*fine*fade);
}
#define turf(base,p,pixel,mown) lawnColour(base,p,pixel,mown,vViewPosition)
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
