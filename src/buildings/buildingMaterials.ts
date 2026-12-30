import {groundCover} from '../ground/green';
import {hochbergRubble, terraceWallLimestone} from '../rendering/hochbergFinishes';
import {patina} from '../rendering/patina';
import * as THREE from 'three';
import {litGround} from '../rendering/cityLight';
import {glazing} from './glazing';
import {centreImagery, cityPhoto} from '../ground/centreImagery';
import {donjonOpening} from '../roads/donjonPass';
import {collegialeOpening} from '../roads/collegialePass';
import {hallesPassOpening} from '../roads/hallesPass';
import {usinesPassOpening} from '../roads/usinesPass';
import {marvalDoorways} from '../roads/marvalPass';
import {meuronOpening} from '../roads/meuronPass';
import {perrierOpening} from '../roads/perrierPass';
import {poteauxOpening} from '../roads/poteauxPass';

// Bays that are open to the street in a surveyed wall, one per passage.
const wallOpenings =
 marvalDoorways +
 meuronOpening +
 poteauxOpening +
 hallesPassOpening +
 usinesPassOpening +
 perrierOpening +
 collegialeOpening +
 donjonOpening;

// Original procedural material study. Geometry remains the measured source mesh.
// The loader supplies building-level attributes so adjoining triangles agree.
const vertexDeclarations = `
attribute float aBuildingSeed;
varying vec2 vFacade;
varying vec3 vCityPos;
varying vec3 vCityNormal;
varying vec3 vBuilding;
`;

const fragmentDeclarations = `
uniform float uCityNight;
varying vec2 vFacade;
varying vec3 vCityPos;
varying vec3 vCityNormal;
varying vec3 vBuilding;

float cityHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float reflectedCloud(vec2 p){
 vec2 cell=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(cityHash(cell),cityHash(cell+vec2(1.,0.)),f.x),
            mix(cityHash(cell+vec2(0.,1.)),cityHash(cell+1.),f.x),f.y);
}
float cityBox(vec2 p, vec2 halfSize, vec2 aa) {
  vec2 q = 1. - smoothstep(halfSize - aa, halfSize + aa, abs(p));
  return q.x * q.y;
}

// Local coordinates parallel to the stadium touchline and end line.
vec2 stadiumPlane(){
 return mat2(.9165,.4,-.4,.9165)*(vCityPos.xz-vec2(1188.1,-520.4));
}


// x glass, y limestone surround, z shutters, w their fine-detail visibility.
vec4 cityMasks(vec2 cell, float seed) {
  vec2 aa = max(fwidth(cell) * .8, vec2(.001));
  float detail = 1. - smoothstep(.13, .48, max(aa.x, aa.y));
  vec2 p = fract(cell) - vec2(.5, .53);
  float w=.132+.049*fract(seed*91.13);
  float glass = cityBox(p, vec2(w, .235), aa);
  float surround = cityBox(p, vec2(w+.042, .277), aa);
  float left = cityBox(p + vec2(w+.11, 0.), vec2(.064, .245), aa);
  float right = cityBox(p - vec2(w+.11, 0.), vec2(.064, .245), aa);
  float shutters = (left + right) * step(.28, fract(seed * 43.7));
  return vec4(glass, max(0., surround - glass), shutters, detail);
}
`;

const wallColor = `
vec3 glow=vec3(0.);
float coating=1.;
float skyAccess=1.;
float paneAccess=1.;
vec3 wallN = normalize(vCityNormal);
if(vBuilding.z< -1.5){
 if(vBuilding.z== -2.25)diffuseColor.rgb=vCityPos.y>22.8&&distance(vCityPos.xz,vec2(267.1,-54.6))>6.6?vec3(.09,.104,.11):vec3(.65,.425,.211);
 if(vBuilding.z< -2.5)diffuseColor.rgb=vec3(.84,.748,.57);
 if(vBuilding.z< -4.5)diffuseColor.rgb=vec3(.12,.18,.17);
 if(vBuilding.z< -6.5)diffuseColor.rgb=vec3(.55,.131,.077);
 if(vBuilding.z< -7.5)diffuseColor.rgb=vec3(.107,.112,.115);
 if(vBuilding.z== -3.25){
  vec2 p=stadiumPlane();
  float y=vCityPos.y;
  bool side=abs(p.y)>54.;
  vec2 q=vec2((side?p.x:p.y)/3.68,y/5.);
  float panel=cityBox(fract(q)-.5,vec2(.477,.487),max(fwidth(q),vec2(.001)));
  vec3 skin=vec3(.048,.059,.081);
  if(side&&abs(p.x-2.)<63.&&y>10.+.039*(p.x+40.)&&y<25.+.062*p.x)
   skin=mix(vec3(.061,.048,.055),vec3(.38,.026,.032),step(.32,fract((y+.5)/4.)));
  if(y<10.)skin=vec3(.036,.077,.091);
  vec2 fins=q*vec2(4.,3.);
  float grid=cityBox(fract(fins)-.5,vec2(.454,.475),min(fwidth(fins),vec2(.39)));
  diffuseColor.rgb=mix(vec3(.092,.112,.126),skin*(.56+.44*grid),panel);
 }
 if(vBuilding.z< -3.5&&vCityPos.y>25.&&distance(vCityPos.xz,vec2(109.25,-70.19))<1.94)diffuseColor.rgb=vec3(.1,.28,.25);
 vec2 wall=vec2(dot(vCityPos.xz,vec2(-wallN.z,wallN.x)),vCityPos.y);
 float fleck=cityHash(floor(wall*3.));
 float grain=cityHash(floor(wall*42.));
 diffuseColor.rgb*=.936+.044*fleck+.084*grain;
}else if (abs(wallN.y) < .35) {
  float id=vBuilding.z;
  vec3 rgb=diffuseColor.rgb;
  vec2 cell = vec2(vFacade.x,max(0.,vFacade.y));
  vec2 aa=max(fwidth(cell),vec2(.001));
  float pixel=max(aa.x,aa.y);
  vec4 masks = cityMasks(cell, id);
  float localY = vCityPos.y - vBuilding.x;
  // Plinth stains and metre-scale weathering.
  float exposure=fract(id*63.7);
  float strip=cell.x*4.5;
  float lime=mix(cityHash(vec2(floor(strip),id)),
                 cityHash(vec2(floor(strip)+1.,id)),smoothstep(0.,1.,fract(strip)));
  float plinth=1.-smoothstep(.07,.63+lime*1.19,localY);
  float plaster=cityHash(floor(vec2(cell.x*14.,localY*5.)))-.5;
  float finish=1.-smoothstep(.014,.085,pixel);
  rgb*=1.-plinth*(.14+.12*exposure)+finish*(plaster*.052+(lime-.5)*.071);
  float tint=fract(id*83.91);
  rgb*=mix(vec3(.84,.91,.97),vec3(1.06,.86,.71),tint);
  vec3 stone = mix(rgb,vec3(.85,.72,.51),.37);
  if(vExtent.x>.5){
   float endBay=min(cell.x,vExtent.x-cell.x);
   float baseLevel=1.-smoothstep(.995,1.009,vFacade.y);
   float nearWall=1.-smoothstep(.035,.126,max(fwidth(vFacade.x),fwidth(vFacade.y)));
   float row=vFacade.y*8.;
   float stagger=mod(floor(row),2.);
   float corner=1.-smoothstep(.126,.141,endBay+.039*stagger);
   vec2 course=vec2(cell.x*3.37+stagger*.5,row);
   vec2 seam=abs(fract(course+.5)-.5);
   vec2 mortar=1.-smoothstep(vec2(.008),vec2(.028)+fwidth(course)*.58,seam);
   float block=cityHash(floor(course)+id);
   float relief=1.+(block-.5)*.147-.28*max(mortar.x*.69,mortar.y);
   relief+=.062*sin(38.*course.y+block*8.+sin(5.*course.x))*(1.-smoothstep(.03,.1,fwidth(row)));
   float trimBand=1.-smoothstep(.011,.028+fwidth(vFacade.y),abs(vFacade.y-1.));
   float drip=1.-smoothstep(.009,.033+fwidth(vFacade.y),abs(vFacade.y-.957));
   vec3 ashlar=mix(stone,vec3(.525,.461,.369),.38);
   rgb=mix(rgb,ashlar*relief,max(corner,baseLevel*.91)*nearWall);
   rgb*=1.-.31*drip*nearWall;
   rgb=mix(rgb,stone*1.21,trimBand*nearWall);
   float eave=vExtent.y-vFacade.y;
   float overhang=1.-smoothstep(-.045,.143,eave);
   rgb*=1.-.18*overhang*nearWall;
   skyAccess-=.52*overhang*nearWall;
   // Rolled lip below the eave.
   float gutter=1.-smoothstep(.014,.018+aa.y,abs(eave+.089));
   vec3 zinc=mix(vec3(.071,.083,.08),vec3(.32,.35,.34),smoothstep(-.099,-.075,eave));
   rgb=mix(rgb,zinc,gutter*nearWall);
  }
  rgb = mix(rgb, stone, masks.y * masks.w);
  float paint=fract(id*23.);
  vec3 shutterColor=paint<.33?vec3(.049,.111,.079):paint<.61?vec3(.077,.126,.157):
                    paint<.87?vec3(.238,.064,.048):vec3(.44,.394,.295);
  vec2 p=fract(cell)-vec2(.5,.53);
  float width=.132+.049*fract(id*91.13);
  float shutterX=abs(abs(p.x)-width-.11);
  float stile=smoothstep(.048,.053+aa.x,shutterX);
  float brace=smoothstep(.206,.213+aa.y,abs(p.y));
  float room=cityHash(floor(cell)+id*79.);
  shutterColor*=.81+.32*fract(room*7.);
  float spacing=mix(133.,176.,fract(id*47.));
  float slats=1.+.29*cos(cell.y*spacing)*(1.-smoothstep(.006,.024,aa.y));
  slats=mix(slats,1.53,max(stile,brace));
  float hinge=1.-smoothstep(.005,.009+aa.y,abs(abs(p.y)-.181));
  slats*=1.-.62*hinge;
  vec2 inset=vec2(width,.235)-abs(p);
  // Fade subpixel recesses.
  float jamb=min(inset.x,.235-p.y);
  float recess=1.-smoothstep(-.015,.083,jamb);
  float resolved=1.-smoothstep(.018,.085,pixel);
  skyAccess*=1.-resolved*(.55*recess*masks.x+.24*masks.y);
  // Recover bay orientation for parallax.
  vec3 sight=normalize(cameraPosition-vCityPos);
  vec2 tangent=vec2(wallN.z,-wallN.x);
  float along=dot(vCityPos.xz,tangent);
  float axis=sign(dFdx(along)*dFdx(cell.x)+dFdy(along)*dFdy(cell.x));
  vec2 shift=vec2(axis*dot(sight.xz,tangent),sight.y)*(.046*resolved/max(.36,abs(dot(sight,wallN))));
  vec2 depth=vec2(width,.235)-abs(p-shift);
  paneAccess=smoothstep(-.003,.012+aa.y,min(depth.x,depth.y));
  float reveal=smoothstep(.001,.029+aa.y,min(inset.x,inset.y));
  float edgeShade=cityBox(vec2(shutterX,p.y+.013),vec2(.072,.261),aa);
  rgb*=1.-.26*edgeShade*masks.w*step(.28,fract(id*43.7));
  rgb = mix(rgb, shutterColor * slats, masks.z * masks.w);
  vec3 glass = mix(vec3(.032, .052, .058), vec3(.09, .12, .13), room);
  vec2 fabric=p-shift*1.35;
  float curtain=step(.68,room)*smoothstep(.25,.39,abs(fabric.x)+.17*fract(room*19.)+.14);
  float fold=.79+.21*cos(fabric.x*126.)*(1.-smoothstep(.01,.04,aa.x));
  float blind=step(room,.29)*smoothstep(-.015,.015,fabric.y+.15-.31*fract(room*23.));
  float ribs=.86+.14*cos(fabric.y*177.)*(1.-smoothstep(.006,.026,aa.y));
  vec3 linen=mix(vec3(.48,.36,.24),vec3(.49,.53,.52),fract(room*37.));
  glass=mix(glass,linen*fold,curtain*.72);
  glass=mix(glass,linen*ribs,blind*.88);
  glass*=.36+.64*reveal;
  glass=mix(stone*mix(.36,.64,step(0.,shift.y)),glass,paneAccess);
  paneAccess*=1.-.56*blind-.24*curtain;
  // Reveal and sill.
  // A bevel catches light on the sill and leaves the head in shade.
  float bevel=cityBox(p,vec2(width+.031,.264),aa);
  rgb *= 1. - masks.y * masks.w * (.13+resolved*bevel*(.08+.25*sign(p.y)*step(abs(p.x),abs(p.y))));
  rgb = mix(rgb, glass, masks.x * masks.w);
  float mullion = (1. - smoothstep(.009, .009 + aa.x, abs(p.x))) * masks.x;
  float transom = (1. - smoothstep(.008, .008 + aa.y, abs(p.y + .055))) * masks.x;
  rgb = mix(rgb, stone * .9, max(mullion, transom) * masks.w);
  float sash=cityBox(p,vec2(width-.009,.223),aa)-
             cityBox(p,vec2(width-.022,.207),aa);
  float divider=cityBox(vec2(abs(p.x)-width*.49,p.y),vec2(.003,.204),aa);
  float smallPane=cityBox(vec2(p.x,p.y-.083),vec2(width-.021,.003),aa);
  float lattice=max(divider,smallPane)*step(.36,fract(id*3.41));
  float joinery=max(sash,lattice)*masks.w;
  rgb=mix(rgb,stone*1.22,joinery);
  paneAccess*=1.-joinery;
  // Projecting Hauterive stone caps, sized to the opening.
  float cap=width+.063;
  float lintel=cityBox(p-vec2(0.,.29),vec2(cap,.023),aa);
  float shade=cityBox(p-vec2(.009,.243),vec2(cap,.03),aa);
  rgb*=1.-.38*shade*masks.w;
  rgb=mix(rgb,stone*1.14,lintel*masks.w);
  float sill = cityBox(p - vec2(0., -.283), vec2(cap, .014), aa);
  rgb = mix(rgb, stone * 1.06, sill * masks.w);
  // Sill shadow and filtered ironwork.
  float below=cityBox(p+vec2(0.,.319),vec2(cap,.028),aa);
  // Rain below sill ends.
  float runoff=fract(-cell.y+.228);
  float drip=1.-smoothstep(.006,.039+aa.x,abs(abs(p.x)-cap+.017));
  rgb*=1.-drip*(1.-smoothstep(.0,.25,runoff))*finish*(.09+.19*exposure);
  rgb*=1.-.32*below*masks.w;
  float guard=step(1.,cell.y)*step(.46,fract(id*5.29))*step(.37,fract(floor(cell.x)*.51+id*17.));
  if(guard>0. && masks.w>0.){
   // A shallow French balcony stands forward of the glass. Keep the
   // stone shelf anchored to the wall as the eye moves past the rail.
   vec2 rail=p+vec2(0.,.162)+shift*.78;
   float shelf=cityBox(p+vec2(0.,.298),vec2(.285,.021),aa);
   float shadow=cityBox(p+vec2(0.,.347),vec2(.274,.039),aa);
   float brackets=cityBox(vec2(abs(p.x)-.19,p.y+.353),vec2(.025,.045),aa);
   rgb*=1.-.39*shadow*masks.w;
   rgb=mix(rgb,stone*(.67+.53*shelf),max(shelf,brackets)*masks.w);
   float bars=abs(fract(rail.x*24.+.5)-.5);
   float posts=1.-smoothstep(.042,.064+aa.x*18.,bars);
   float band=1.-smoothstep(.006,.009+aa.y,abs(abs(rail.y)-.112));
   float collar=1.-smoothstep(.007,.011+aa.y,abs(abs(rail.y)-.073));
   float iron=max(band,(posts+collar*.52)*(1.-smoothstep(.009,.037,aa.x)));
   iron=min(1.,iron)*cityBox(rail,vec2(.255,.124),aa)*masks.w;
   rgb=mix(rgb,vec3(.029,.037,.034)*(1.+1.8*band*step(.112,rail.y)),iron);
   paneAccess*=1.-iron;
  }
  if(id>=0. && masks.w>0.){
    float lamp=cityHash(floor(cell)+id*97.);
    float suite=cityHash(floor(cell*vec2(.5,1.))+id*43.);
    float occupied=step(.57,lamp)*smoothstep(.025+.32*suite,.49+.38*suite,uCityNight);
    vec3 lightColor=mix(vec3(1.,.445,.138),vec3(.96,.78,.56),suite);
    vec3 reflection=windowSky(vCityPos,wallN,uCityNight);
    float silver=1.05+.54*fract(lamp*13.+step(0.,p.x)*.21);
    float frame=cityBox(p,vec2(width-.021,.205),aa)*(1.-max(mullion,transom));
    glow=masks.x*masks.w*frame*paneAccess*(reflection*silver*masks.w+lightColor*occupied*(.72+lamp*.48));
  }
  // Cornices follow local floors.
  float cornice = 1. - smoothstep(.015, .015 + aa.y, abs(fract(cell.y) - .985));
  float upperFloors = step(1., cell.y);
  rgb *= 1. - cornice * upperFloors * masks.w * .19;
  coating=1.-masks.x*masks.w;
  diffuseColor.rgb=rgb;
}
// Limewashed façades around the café and the houses below the stairs.
float cafeWallArea=1.-smoothstep(26.,48.,length(vCityPos.xz-vec2(-121.,-151.)));
if(cafeWallArea>0. && vBuilding.z>=-2. && abs(wallN.y)<.35){
 vec2 render=vec2(dot(vCityPos.xz,normalize(vec2(-wallN.z,wallN.x))),vCityPos.y);
 vec2 footprint=fwidth(render);
 float gritFade=1.-smoothstep(.015,.065,max(footprint.x,footprint.y));
 float grain=reflectedCloud(render*48.)-.5;
 float aggregate=reflectedCloud(render*14.)-.5;
 float lime=reflectedCloud(render*2.3)-.5;
 float repair=reflectedCloud(render*vec2(.78,.96))-.5;
 float runoff=reflectedCloud(render*vec2(10.,.62));
 float rain=smoothstep(.65,.9,runoff)*reflectedCloud(render*vec2(1.4,2.9));
 float tint=reflectedCloud(floor(vCityPos.xz/6.)+3.);
 if(vBuilding.z>=0.)tint=fract(vBuilding.z*19.31);
 vec3 limeTint=mix(vec3(.952,.976,1.012),vec3(1.075,1.026,.921),tint);
 float amount=cafeWallArea*coating;
 diffuseColor.rgb*=mix(vec3(1.),limeTint,amount);
 diffuseColor.rgb*=1.+amount*(gritFade*(.21*grain+.14*aggregate)+.19*lime+.115*repair-.13*rain);
}
vec2 turret=vCityPos.xz-vec2(-81.438,-177.983);
if(dot(turret,turret)<1.40&&vCityPos.y>30.&&vCityPos.y<37.64){
 vec3 n=normalize(vCityNormal);
 vec2 ashlar=vec2(dot(turret,vec2(-n.z,n.x))/.48,vCityPos.y/.265);
 ashlar.x+=mod(floor(ashlar.y),2.)*.5;
 vec2 f=fract(ashlar), aa=fwidth(ashlar);
 float seam=1.-min(smoothstep(.012,.036+aa.x,min(f.x,1.-f.x)),smoothstep(.016,.046+aa.y,min(f.y,1.-f.y)));
 float tone=cityHash(floor(ashlar))-.5;
 diffuseColor.rgb=vec3(.47,.354,.198)*(1.+(tone*.18-seam*.21)*(1.-smoothstep(.3,1.2,length(aa))));
}

`;

const roofColor = `
if(vBuilding.z< -3.5)diffuseColor.rgb=vCityPos.y>26.&&distance(vCityPos.xz,vec2(109.25,-70.19))<1.94?vec3(.1,.28,.25):vec3(.27,.113,.067);
if(vBuilding.z< -4.5)diffuseColor.rgb=vCityPos.y<8.75?vec3(.107,.142,.133):vec3(.135,.227,.197);
if(vBuilding.z< -5.5)diffuseColor.rgb=vCityPos.y<56.?vec3(.152,.138,.116):vec3(.086,.089,.099);
if(vBuilding.z< -6.5)diffuseColor.rgb=vCityPos.y>34.?vec3(.36,.086,.049):vec3(.107,.112,.115);
vec3 roofN = normalize(vCityNormal);
vec3 rowAxis = cross(vec3(0., 1., 0.), roofN);
rowAxis = length(rowAxis) < .01 ? vec3(1., 0., 0.) : normalize(rowAxis);
vec3 slopeAxis = normalize(cross(roofN, rowAxis));
float clay=smoothstep(.015,.079,diffuseColor.r-diffuseColor.b);
bool hochbergEaves=vCityPos.x> -139.&&vCityPos.x< -73.&&vCityPos.z> -182.&&vCityPos.z< -142.;
vec2 tileSize=mix(vec2(.308,.24),vec2(.217,.312),clay);
if(hochbergEaves&&clay>.4)tileSize*=vec2(.79,.78);
vec2 tile = vec2(dot(vCityPos, rowAxis),dot(vCityPos, slopeAxis))/tileSize;
vec2 aa = max(fwidth(tile), vec2(.001));
tile.x += mod(floor(tile.y), 2.) * .5;
float detail = 1. - smoothstep(.25, 1.4, max(aa.x, aa.y));
vec2 f = fract(tile);
float joint = (1. - smoothstep(.025, .025 + aa.x, min(f.x, 1. - f.x)))
            + (1. - smoothstep(.035, .035 + aa.y, min(f.y, 1. - f.y)));
float variation = cityHash(floor(tile) + vBuilding.z * 31.);
float overlap=(.058*cos(f.x*6.283)-.12*(1.-smoothstep(.0,.18,f.y)))*(1.-smoothstep(.94,.995,abs(roofN.y)));
float pitch=1.-smoothstep(.95,.995,abs(roofN.y));
// Round the exposed clay edge on selected roofs, inside each course.
float tail=0.;
if(vBuilding.z>=0. && (hochbergEaves || fract(vBuilding.z*21.)>.46)){
 float across=2.*f.x-1.;
 tail=.14*across*across*clay*(1.-smoothstep(.08,.42,max(aa.x,aa.y)));
}
float lip=1.-smoothstep(.014,.035+aa.y,abs(f.y-.096-tail));
diffuseColor.rgb *= 1. + ((variation - .5) * .327 - min(1., joint) * .314 + overlap*clay+.125*lip) * detail*pitch;
// Café zinc uses the same strip direction and spacing as the fitted roof.
if(vBuilding.z == -10.){
 float strip=(dot(vCityPos.xz+vec2(122.91,150.61),vec2(-.1189,.9929))+2.75)/.32;
 float aaStrip=fwidth(strip);
 float seam=1.-smoothstep(.024,.024+aaStrip,abs(fract(strip+.5)-.5));
 float grain=cityHash(floor(vCityPos.xz*24.))-.5;
 diffuseColor.rgb=vec3(.095,.114,.105)*(1.-.31*seam+.11*grain);
}
if(vBuilding.z>=0.){
 float wash=fract(vBuilding.z*59.7);
 // Flat roofs have broad strips of membrane with overlapping seams.
 // Use a stable world axis across nearly horizontal survey triangles.
 if(pitch<1.){
  vec2 sheet=vCityPos.xz+wash*13.;
  vec2 footprint=max(fwidth(vCityPos.xz),vec2(.001));
  float visible=(1.-pitch)*(1.-smoothstep(.055,.42,max(footprint.x,footprint.y)));
  float seam=1.-smoothstep(.009,.021+footprint.x,abs(fract(sheet.x)-.5));
  float tone=cityHash(floor(vec2(sheet.x+.5,sheet.y*.17)));
  diffuseColor.rgb*=1.+visible*(.106*(tone-.5)-.19*seam);
 }
 // Runs follow roof slope.
 float run=dot(vCityPos,rowAxis)*1.26+wash*31.;
 float stain=mix(cityHash(vec2(floor(run),wash)),cityHash(vec2(floor(run)+1.,wash)),smoothstep(0.,1.,fract(run)));
 float weather=pitch*(1.-smoothstep(.6,2.,aa.x));
 diffuseColor.rgb*=1.+(stain-.5)*.32*weather;
 float moss=smoothstep(.61,.92,stain+.18*(variation-.5)*detail);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.64,.88,.65),weather*moss*clay);
 diffuseColor.rgb*=mix(vec3(.92,.956,1.04),vec3(1.08,.958,.854),wash);
 diffuseColor.rgb*=mix(vec3(1.),vec3(1.088,.94,.84),clay*pitch);
}
// Local contrast removes baked sunlight. Fade near edges and on steep roofs.
vec2 roofUV=(vec2(300.,400.)+vCityPos.xz*vec2(1.,-1.))/vec2(1400.,800.);
vec2 border=min(roofUV,1.-roofUV)*vec2(1400.,800.);
float coverage=smoothstep(0.,24.,min(border.x,border.y))*smoothstep(.21,.55,abs(roofN.y));
if(vBuilding.z>=0.&&coverage>0.){
 vec3 sampleColor=texture2D(uRoofPhoto,roofUV).rgb;
 vec3 neighborhood=textureLod(uRoofPhoto,roofUV,4.).rgb;
 vec2 coreUV=(vec2(250.,80.)+vCityPos.xz*vec2(1.,-1.))/vec2(400.,360.);
 vec2 limits=min(coreUV,1.-coreUV)*vec2(400.,360.);
 float core=smoothstep(0.,17.,min(limits.x,limits.y));
 sampleColor=mix(sampleColor,texture2D(uOldTown,coreUV).rgb,core);
 neighborhood=mix(neighborhood,textureLod(uOldTown,coreUV,5.).rgb,core);
 vec3 weights=vec3(.213,.715,.072);
 float luma=dot(sampleColor,weights);
 float mean=dot(neighborhood,weights);
 float relief=clamp((luma+.041)/(mean+.041),.73,1.31);
 vec3 tone=(sampleColor+.032)/(luma+.032);
 vec3 base=diffuseColor.rgb;
 vec3 result=mix(base,dot(base,weights)*clamp(tone,.52,1.54),.48);
 diffuseColor.rgb=mix(base,result*mix(1.,relief,.47+.09*core),coverage);
}
// Clay roofs near the café have small iron-rich tiles, with a paler
// rounded lip and occasional weather-darkened pieces between the courses.
float cafeRoofArea=1.-smoothstep(26.,48.,length(vCityPos.xz-vec2(-121.,-151.)));
if(vBuilding.z>=0. && cafeRoofArea>0.){
 float ceramic=cafeRoofArea*clay*pitch;
 float slopeWear=reflectedCloud(vec2(dot(vCityPos,rowAxis)*.85,dot(vCityPos,slopeAxis)*.35));
 float moss=cafeRoofArea*smoothstep(.65,.86,slopeWear)*pitch;
 float kiln=cityHash(floor(tile)+vec2(7.,21.));
 vec3 terracotta=mix(vec3(.155,.076,.045),vec3(.335,.185,.115),kiln);
 float rounded=1.-smoothstep(.58,.97,length(vec2((f.x-.5)*1.93,(f.y-.42)*1.35)));
 float rim=lip*(.45+.55*rounded);
 float freckle=(cityHash(floor(tile*17.))-.5)*(1.-smoothstep(.08,.28,max(aa.x,aa.y)));
 vec3 aged=terracotta*(1.+detail*(.17*rim-.19*min(joint,1.)+.12*freckle));
 aged*=mix(vec3(1.),vec3(.73,.81,.65),moss*.24);
 diffuseColor.rgb=mix(diffuseColor.rgb,aged,ceramic*.63);
 // Low roofs and flashing show folded sheets rather than a clay pattern.
 float metal=cafeRoofArea*(1.-clay)*(1.-smoothstep(.25,.69,pitch));
 float strip=dot(vCityPos.xz,vec2(.733,.68))/.49;
 float fold=1.-smoothstep(.016,.016+fwidth(strip),abs(fract(strip+.5)-.5));
 float zincWash=reflectedCloud(vCityPos.xz*vec2(.39,1.09));
 vec3 zincColor=vec3(.131,.148,.145)*(.89+.26*zincWash-.22*fold);
 diffuseColor.rgb=mix(diffuseColor.rgb,zincColor,metal*.76);
}
if(vBuilding.z == -10.){
 vec2 sheet=vCityPos.xz+vec2(122.91,150.61);
 float weather=sin(dot(sheet,vec2(.83,.11))) * sin(dot(sheet,vec2(.16,1.12)));
 diffuseColor.rgb*=1.+.065*weather;
}
// The freestanding Hochberg tourelle has six glazed faces on the measured
// roof. Fit a chevron to each facet, narrowing the panels towards the apex.
vec2 turret=vCityPos.xz-vec2(-81.438,-177.983);
bool hochbergGlaze=dot(turret,turret)<2.15&&vCityPos.y>=37.155&&vCityPos.y<40.59&&abs(roofN.y)<.87;
if(hochbergGlaze){
 float h=vCityPos.y-37.727;
 float span=max(.15,1.-h/2.853);
 float u=dot(vCityPos.xz-vec2(-81.438,-177.983),rowAxis.xz);
 float cheek=abs(u)/span;
 float zig=abs(fract((h+.83*cheek)/.39)-.5)*.39;
 vec3 green=mix(vec3(.126,.183,.029),vec3(.224,.273,.053),variation);
 vec3 rust=vec3(.43,.128,.026), ivory=vec3(.67,.55,.31);
 float weave=(1.-smoothstep(.036,.074,zig))*(1.-smoothstep(.95,1.24,h))*smoothstep(.07,.18,cheek);
 green=mix(green,rust,(1.-smoothstep(.046,.11,zig))*(1.-smoothstep(.97,1.3,h))*.9);
 green=mix(green,ivory,max(weave,smoothstep(.469,.52,cheek)*.8));
 if(h<0.)green=mix(vec3(.085,.12,.029),green,.63);
 if(h>2.12)green=vec3(.082,.126,.106);
 vec2 scale=vec2(u/.116,vCityPos.y/.115);
 scale.x+=mod(floor(scale.y),2.)*.5;
 vec2 bit=fract(scale), foot=fwidth(scale);
 float gap=1.-smoothstep(.026,.088+max(foot.x,foot.y),min(min(bit.x,1.-bit.x),bit.y));
 diffuseColor.rgb=green*(1.+(.28*(cityHash(floor(scale))-.5)-.29*gap+.13*bit.y)*(1.-smoothstep(.42,1.4,length(foot))));
}

if(vBuilding.z== -3.25){
 vec2 p=stadiumPlane();
 vec2 d=abs(p+vec2(0.,.7));
 bool south=d.x<59.5&&abs(d.y-48.4)<7.82;
 bool ends=abs(d.x-69.)<7.75&&d.y<39.8;
 bool east=abs(p.x-94.)<10.9&&d.y<54.&&d.y>2.;
 vec2 cells=p/vec2(1.17,2.04);
 vec2 w=max(fwidth(cells),vec2(.001));
 float pv=cityBox(fract(cells)-.5,vec2(.466,.45),w);
 float jointLine=1.-smoothstep(.0,.034+w.x*.125,abs(fract(cells.x*.125)-.5));
 float strip=1.-smoothstep(.03,.075+w.y*.2,abs(fract(cells.y*.5)-.5));
 vec3 panelColor=vec3(.045,.113,.213)*(.81+.28*cityHash(floor(cells))+.21*fract(cells.y));
 panelColor=mix(panelColor,vec3(.47,.53,.57),strip);
 diffuseColor.rgb=mix(vec3(.61,.63,.65),panelColor,(south||ends||east)?pv*(1.-jointLine):0.);
 if(!gl_FrontFacing)diffuseColor.rgb=vec3(.155,.164,.173);
}
`;

/** For the contact shading pass, which would otherwise keep the opened walls as a lid across each passage. */
export function wallContact() {
 const contact = new THREE.MeshNormalMaterial({blending: THREE.NoBlending});
 contact.allowOverride = false;
 contact.onBeforeCompile = s => {
  const position = 'varying vec3 vCityPos;\n';
  s.vertexShader =
   position + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCityPos=position;');
  s.fragmentShader =
   position +
   s.fragmentShader.replace(
    '#include <clipping_planes_fragment>',
    wallOpenings + '#include <clipping_planes_fragment>'
   );
 };
 return contact;
}

/** Swiss residential materials; hero monuments use their own architectural model. */
export function createCityMaterial(roof: boolean, night: {value: number}): THREE.MeshStandardMaterial {
 const material = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  vertexColors: true,
  roughness: roof ? 0.84 : 0.94,
  side: THREE.DoubleSide
 });
 const oldTown = roof ? cityPhoto('/data/toits.webp') : null;
 material.customProgramCacheKey = () => `swiss-city-${roof ? 'roof' : 'wall'}-v3`;
 material.onBeforeCompile = shader => {
  shader.uniforms.uCityNight = night;
  if (roof) {
   shader.uniforms.uRoofPhoto = {value: centreImagery()};
   shader.uniforms.uOldTown = {value: oldTown};
   shader.fragmentShader = 'uniform sampler2D uRoofPhoto, uOldTown;\n' + shader.fragmentShader;
  }
  shader.vertexShader = shader.vertexShader
   .replace(
    '#include <common>',
    `#include <common>\n${vertexDeclarations}${roof ? '' : 'attribute float aBuildingBase;'}`
   )
   .replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
vCityPos = position;
vFacade = uv;
vCityNormal = normal;
vBuilding = vec3(${roof ? '0.0' : 'aBuildingBase'}, 0.0, aBuildingSeed);`
   );
  shader.fragmentShader = shader.fragmentShader
   .replace('#include <common>', `#include <common>\n${fragmentDeclarations}\n${glazing}`)
   .replace('#include <color_fragment>', `#include <color_fragment>\n${roof ? roofColor : wallColor}`);
  if (!roof) shader.fragmentShader = groundCover + hochbergRubble + terraceWallLimestone + shader.fragmentShader;
  shader.fragmentShader = shader.fragmentShader.replace(
   '#include <roughnessmap_fragment>',
   `
${
 roof
  ? `if(vBuilding.z== -1.375){
 vec2 p=vCityPos.xz;
 float fleck=cityHash(floor(p*51.))-.5;
 float mottling=cityHash(floor(p*3.2))-.5;
 diffuseColor.rgb=vec3(.455,.388,.29)*(1.+.22*mottling+.18*fleck);
}else`
  : `if(vBuilding.z== -1.375){
 vec3 p=vCityPos,n=normalize(vCityNormal);
 vec2 uv=abs(n.y)>.6?p.xz:vec2(dot(p.xz,normalize(vec2(-n.z,n.x)+.00001)),p.y);
 diffuseColor.rgb=terraceWallStone(vec3(.467,.396,.294),uv,length(fwidth(uv)));
}else if(vBuilding.z== -1.25){
 vec3 p=vCityPos,n=normalize(vCityNormal);
 vec2 uv=vec2(dot(p.xz,normalize(vec2(-n.z,n.x)+.00001)),p.y);
 float damp=1.-smoothstep(.05,.49,p.y-vBuilding.x);
 diffuseColor.rgb=hochbergRubble(vec3(.51,.423,.285),uv,p.xz)*(1.-.22*damp);
}else`
}
if(vBuilding.z<0.&&vBuilding.z> -1.5){
 vec3 p=vCityPos,n=normalize(vCityNormal);
 vec2 q=abs(n.y)>.6?p.xz:vec2(dot(p.xz,normalize(vec2(-n.z,n.x)+.00001)),p.y);
 q/=vec2(.71,.34);
 vec2 aa=fwidth(q);
 q.x+=floor(q.y)*.5;
 vec2 edge=smoothstep(vec2(.012),.026+aa,min(fract(q),1.-fract(q)));
 float detail=1.-smoothstep(.4,1.2,max(aa.x,aa.y));
 float tone=cityHash(floor(q))-.5;
 diffuseColor.rgb=vec3(.35,.288,.197)*(.91+detail*(tone*.39-.32*(1.-edge.x*edge.y))+.085*cityHash(floor(q*10.)));
}
#include <roughnessmap_fragment>`
  );
  if (roof) {
   shader.fragmentShader = shader.fragmentShader.replace(
    '#include <roughnessmap_fragment>',
    '#include <roughnessmap_fragment>\nif(hochbergGlaze)roughnessFactor=vCityPos.y<39.85?.36:.57;'
   );
   shader.fragmentShader = shader.fragmentShader.replace(
    '#include <normal_fragment_maps>',
    `
       #include <normal_fragment_maps>
       if(vBuilding.z>=0.){
        vec3 ripple=.164*rowAxis*sin(f.x*6.283)*clay+.128*slopeAxis*(lip-.14);
        normal=normalize(normal+mat3(viewMatrix)*ripple*pitch*detail);
       }`
   );
  }
  if (!roof) {
   shader.fragmentShader = shader.fragmentShader.replace(
    '#include <clipping_planes_fragment>',
    wallOpenings + '#include <clipping_planes_fragment>'
   );
   shader.vertexShader =
    'attribute vec2 facadeExtent;varying vec2 vExtent;\n' +
    shader.vertexShader.replace('vFacade = uv;', 'vFacade = uv; vExtent=facadeExtent;');
   shader.fragmentShader = 'varying vec2 vExtent;\n' + shader.fragmentShader;
   shader.fragmentShader = shader.fragmentShader.replace(
    '#include <aomap_fragment>',
    `
#include <aomap_fragment>
reflectedLight.indirectDiffuse*=skyAccess;`
   );
   shader.fragmentShader = shader.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    `#include <emissivemap_fragment>
vec3 nightN = normalize(vCityNormal);
// OFS glazing approximates horizon and sky on surveyed walls.
if(vBuilding.z< -8.5){
 vec3 ray=normalize(vCityPos-cameraPosition);
 vec3 reflected=reflect(ray,nightN);
 float sky=smoothstep(-.22,.21,reflected.y+.047*sin(reflected.x*17.));
 vec2 panel=vec2(dot(vCityPos.xz,vec2(-nightN.z,nightN.x))/1.44,(vCityPos.y-50.4)/3.3);
 vec2 room=floor(panel*vec2(.5,1.));
 float shade=cityHash(room);
 float blind=step(.51,shade)*step(1.29-shade,fract(panel.y));
 float pane=cityBox(fract(panel)-.5,vec2(.488,.48),max(fwidth(panel),vec2(.002)));
 float fresnel=pow(1.-abs(dot(ray,nightN)),3.);
 // Vary pane slope.
 vec2 uv=vec2(dot(reflected.xz,vec2(-nightN.z,nightN.x)),reflected.y)*5.+.082*shade;
 float cloud=smoothstep(.43,.78,.66*reflectedCloud(uv)+.24*reflectedCloud(uv*2.7)+.1*reflectedCloud(uv*8.));
 vec3 reflection=mix(vec3(.023,.063,.089),mix(vec3(.059,.224,.405),vec3(.67,.79,.86),cloud),sky);
 reflection+=vec3(.24,.23,.21)*fresnel;
 diffuseColor.rgb=mix(vec3(.032,.062,.078),reflection*(.59+.31*shade)+vec3(.072,.08,.08)*blind,pane);
 totalEmissiveRadiance+=reflection*(.24-.19*uCityNight)*pane;
 totalEmissiveRadiance+=vec3(.73,.51,.27)*uCityNight*pane*step(.79,cityHash(room+23.))*(1.-.76*blind);
}
if(vBuilding.z< -6.5&&vBuilding.z> -7.5){
 float tower=1.-smoothstep(5.,10.,length(vCityPos.xz-vec2(957.2,-456.3)));
 float uplight=exp(-max(0.,vCityPos.y-6.)*.079);
 totalEmissiveRadiance+=vec3(.31,.069,.027)*uCityNight*(uplight+.39*tower);
}
totalEmissiveRadiance+=glow;`
   );
  }
  patina(shader, 'vCityPos', roof ? '1.' : 'coating');
 };
 if (!roof) litGround(material, 'wall');
 return material;
}
