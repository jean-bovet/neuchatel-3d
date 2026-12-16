import * as THREE from 'three';
import {glazing} from './glazing';
import {centreImagery,cityPhoto} from './centreImagery';

// Original procedural material study. Geometry remains the measured source mesh.
// The loader supplies building-level attributes so adjoining triangles agree.
const vertexDeclarations = `
attribute float aBuildingBase;
attribute float aBuildingHeight;
attribute float aBuildingSeed;
varying vec2 vFacade;
varying vec3 vArchitecturePosition;
varying vec3 vArchitectureNormal;
varying vec3 vBuilding;
`;

const fragmentDeclarations = `
uniform float uCityNight;
varying vec2 vFacade;
varying vec3 vArchitecturePosition;
varying vec3 vArchitectureNormal;
varying vec3 vBuilding;

float architectureHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float reflectedCloud(vec2 p){
 vec2 cell=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(architectureHash(cell),architectureHash(cell+vec2(1.,0.)),f.x),
            mix(architectureHash(cell+vec2(0.,1.)),architectureHash(cell+1.),f.x),f.y);
}
float architectureBox(vec2 p, vec2 halfSize, vec2 aa) {
  vec2 q = 1. - smoothstep(halfSize - aa, halfSize + aa, abs(p));
  return q.x * q.y;
}

// Local coordinates parallel to the stadium touchline and end line.
vec2 stadiumPlane(){
 return mat2(.9165,.4,-.4,.9165)*(vArchitecturePosition.xz-vec2(1188.1,-520.4));
}


// x glass, y limestone surround, z shutters, w their fine-detail visibility.
vec4 architectureMasks(vec2 cell, float seed) {
  vec2 aa = max(fwidth(cell) * .8, vec2(.001));
  float detail = 1. - smoothstep(.13, .48, max(aa.x, aa.y));
  vec2 p = fract(cell) - vec2(.5, .53);
  float w=.132+.049*fract(seed*91.13);
  float glass = architectureBox(p, vec2(w, .235), aa);
  float surround = architectureBox(p, vec2(w+.042, .277), aa);
  float left = architectureBox(p + vec2(w+.11, 0.), vec2(.064, .245), aa);
  float right = architectureBox(p - vec2(w+.11, 0.), vec2(.064, .245), aa);
  float shutters = (left + right) * step(.28, fract(seed * 43.7));
  return vec4(glass, max(0., surround - glass), shutters, detail);
}
`;

const wallColor = `
float skyAccess=1.;
float paneAccess=1.;
vec3 architectureN = normalize(vArchitectureNormal);
if(vBuilding.z< -1.5){
 if(vBuilding.z== -2.25)diffuseColor.rgb=vArchitecturePosition.y>22.8&&distance(vArchitecturePosition.xz,vec2(267.1,-54.6))>6.6?vec3(.09,.104,.11):vec3(.65,.425,.211);
 if(vBuilding.z< -2.5)diffuseColor.rgb=vec3(.84,.748,.57);
 if(vBuilding.z< -4.5)diffuseColor.rgb=vec3(.12,.18,.17);
 if(vBuilding.z< -6.5)diffuseColor.rgb=vec3(.55,.131,.077);
 if(vBuilding.z< -7.5)diffuseColor.rgb=vec3(.107,.112,.115);
 if(vBuilding.z== -3.25){
  vec2 p=stadiumPlane();
  float y=vArchitecturePosition.y;
  bool side=abs(p.y)>54.;
  vec2 q=vec2((side?p.x:p.y)/3.68,y/5.);
  float panel=architectureBox(fract(q)-.5,vec2(.477,.487),max(fwidth(q),vec2(.001)));
  vec3 skin=vec3(.048,.059,.081);
  if(side&&abs(p.x-2.)<63.&&y>10.+.039*(p.x+40.)&&y<25.+.062*p.x)
   skin=mix(vec3(.061,.048,.055),vec3(.38,.026,.032),step(.32,fract((y+.5)/4.)));
  if(y<10.)skin=vec3(.036,.077,.091);
  vec2 fins=q*vec2(4.,3.);
  float grid=architectureBox(fract(fins)-.5,vec2(.454,.475),min(fwidth(fins),vec2(.39)));
  diffuseColor.rgb=mix(vec3(.092,.112,.126),skin*(.56+.44*grid),panel);
 }
 if(vBuilding.z< -3.5&&vArchitecturePosition.y>25.&&distance(vArchitecturePosition.xz,vec2(109.25,-70.19))<1.94)diffuseColor.rgb=vec3(.1,.28,.25);
 vec2 wall=vec2(dot(vArchitecturePosition.xz,vec2(-architectureN.z,architectureN.x)),vArchitecturePosition.y);
 float fleck=architectureHash(floor(wall*3.));
 float grain=architectureHash(floor(wall*42.));
 diffuseColor.rgb*=.936+.044*fleck+.084*grain;
}else if (abs(architectureN.y) < .35) {
  vec2 cell = vec2(vFacade.x,max(0.,vFacade.y));
  vec4 masks = architectureMasks(cell, vBuilding.z);
  float localY = vArchitecturePosition.y - vBuilding.x;
  // Plinth staining stays faint and vertical weathering has metre-scale variation.
  float exposure=fract(vBuilding.z*63.7);
  float strip=cell.x*4.5;
  float lime=mix(architectureHash(vec2(floor(strip),vBuilding.z)),
                 architectureHash(vec2(floor(strip)+1.,vBuilding.z)),smoothstep(0.,1.,fract(strip)));
  float plinth=1.-smoothstep(.07,.63+lime*1.19,localY);
  float plaster=architectureHash(floor(vec2(cell.x*14.,localY*5.)))-.5;
  float finish=1.-smoothstep(.014,.085,max(fwidth(cell.x),fwidth(cell.y)));
  diffuseColor.rgb*=1.-plinth*(.14+.12*exposure)+finish*(plaster*.052+(lime-.5)*.071);
  float tint=fract(vBuilding.z*83.91);
  diffuseColor.rgb*=mix(vec3(.84,.91,.97),vec3(1.06,.86,.71),tint);
  vec3 stone = mix(diffuseColor.rgb,vec3(.85,.72,.51),.37);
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
   float block=architectureHash(floor(course)+vBuilding.z);
   float relief=1.+(block-.5)*.092-.23*max(mortar.x*.69,mortar.y);
   float trimBand=1.-smoothstep(.011,.028+fwidth(vFacade.y),abs(vFacade.y-1.));
   float drip=1.-smoothstep(.009,.033+fwidth(vFacade.y),abs(vFacade.y-.957));
   vec3 ashlar=mix(stone,vec3(.525,.461,.369),.38);
   diffuseColor.rgb=mix(diffuseColor.rgb,ashlar*relief,max(corner,baseLevel*.91)*nearWall);
   diffuseColor.rgb*=1.-.31*drip*nearWall;
   diffuseColor.rgb=mix(diffuseColor.rgb,stone*1.21,trimBand*nearWall);
   float eave=vExtent.y-vFacade.y;
   float overhang=1.-smoothstep(-.045,.143,eave);
   diffuseColor.rgb*=1.-.18*overhang*nearWall;
   skyAccess-=.52*overhang*nearWall;
   // Rolled metal lip below the reserved eave strip.
   float gutter=1.-smoothstep(.014,.018+fwidth(cell.y),abs(eave+.089));
   vec3 zinc=mix(vec3(.071,.083,.08),vec3(.32,.35,.34),smoothstep(-.099,-.075,eave));
   diffuseColor.rgb=mix(diffuseColor.rgb,zinc,gutter*nearWall);
  }
  diffuseColor.rgb = mix(diffuseColor.rgb, stone, masks.y * masks.w);
  float paint=fract(vBuilding.z*23.);
  vec3 shutterColor=paint<.33?vec3(.049,.111,.079):paint<.61?vec3(.077,.126,.157):
                    paint<.87?vec3(.238,.064,.048):vec3(.44,.394,.295);
  vec2 bay=fract(cell)-vec2(.5,.53);
  float width=.132+.049*fract(vBuilding.z*91.13);
  float shutterX=abs(abs(bay.x)-width-.11);
  float stile=smoothstep(.048,.053+fwidth(cell.x),shutterX);
  float brace=smoothstep(.206,.213+fwidth(cell.y),abs(bay.y));
  float room=architectureHash(floor(cell)+vBuilding.z*79.);
  shutterColor*=.81+.32*fract(room*7.);
  float spacing=mix(133.,176.,fract(vBuilding.z*47.));
  float slats=1.+.29*cos(cell.y*spacing)*(1.-smoothstep(.006,.024,fwidth(cell.y)));
  slats=mix(slats,1.53,max(stile,brace));
  float hinge=1.-smoothstep(.005,.009+fwidth(cell.y),abs(abs(bay.y)-.181));
  slats*=1.-.62*hinge;
  vec2 inset=vec2(width,.235)-abs(bay);
  // Less sky reaches the top and sides of a recessed bay. Fade the
  // profile once the stone surround becomes smaller than a pixel.
  float jamb=min(inset.x,.235-bay.y);
  float recess=1.-smoothstep(-.015,.083,jamb);
  float resolved=1.-smoothstep(.018,.085,max(fwidth(cell.x),fwidth(cell.y)));
  skyAccess*=1.-resolved*(.55*recess*masks.x+.24*masks.y);
  // Project a recessed pane onto the opening. The bay axis can run
  // either way along a wall, so recover its sign from screen derivatives.
  vec3 sight=normalize(cameraPosition-vArchitecturePosition);
  vec2 tangent=vec2(architectureN.z,-architectureN.x);
  float along=dot(vArchitecturePosition.xz,tangent);
  float axis=sign(dFdx(along)*dFdx(cell.x)+dFdy(along)*dFdy(cell.x));
  vec2 shift=vec2(axis*dot(sight.xz,tangent),sight.y)*(.046*resolved/max(.36,abs(dot(sight,architectureN))));
  vec2 depth=vec2(width,.235)-abs(bay-shift);
  paneAccess=smoothstep(-.003,.012+fwidth(cell.y),min(depth.x,depth.y));
  float reveal=smoothstep(.001,.029+fwidth(cell.y),min(inset.x,inset.y));
  float edgeShade=architectureBox(vec2(shutterX,bay.y+.013),vec2(.072,.261),max(fwidth(cell),vec2(.001)));
  diffuseColor.rgb*=1.-.26*edgeShade*masks.w*step(.28,fract(vBuilding.z*43.7));
  diffuseColor.rgb = mix(diffuseColor.rgb, shutterColor * slats, masks.z * masks.w);
  vec3 glass = mix(vec3(.032, .052, .058), vec3(.09, .12, .13), room);
  vec2 fabric=bay-shift*1.35;
  float curtain=step(.68,room)*smoothstep(.25,.39,abs(fabric.x)+.17*fract(room*19.)+.14);
  float fold=.79+.21*cos(fabric.x*126.)*(1.-smoothstep(.01,.04,fwidth(cell.x)));
  float blind=step(room,.29)*smoothstep(-.015,.015,fabric.y+.15-.31*fract(room*23.));
  float ribs=.86+.14*cos(fabric.y*177.)*(1.-smoothstep(.006,.026,fwidth(cell.y)));
  vec3 linen=mix(vec3(.48,.36,.24),vec3(.49,.53,.52),fract(room*37.));
  glass=mix(glass,linen*fold,curtain*.72);
  glass=mix(glass,linen*ribs,blind*.88);
  glass*=.36+.64*reveal;
  glass=mix(stone*mix(.36,.64,step(0.,shift.y)),glass,paneAccess);
  paneAccess*=1.-.56*blind-.24*curtain;
  // A soft dark reveal and the brighter stone sill suggest recessed openings.
  diffuseColor.rgb *= 1. - masks.y * masks.w * .13;
  diffuseColor.rgb = mix(diffuseColor.rgb, glass, masks.x * masks.w);
  vec2 p = fract(cell) - vec2(.5, .53);
  vec2 aa = max(fwidth(cell), vec2(.001));
  float mullion = (1. - smoothstep(.009, .009 + aa.x, abs(p.x))) * masks.x;
  float transom = (1. - smoothstep(.008, .008 + aa.y, abs(p.y + .055))) * masks.x;
  diffuseColor.rgb = mix(diffuseColor.rgb, stone * .9, max(mullion, transom) * masks.w);
  float sash=architectureBox(p,vec2(width-.009,.223),aa)-
             architectureBox(p,vec2(width-.022,.207),aa);
  float divider=architectureBox(vec2(abs(p.x)-width*.49,p.y),vec2(.003,.204),aa);
  float smallPane=architectureBox(vec2(p.x,p.y-.083),vec2(width-.021,.003),aa);
  float lattice=max(divider,smallPane)*step(.36,fract(vBuilding.z*3.41));
  diffuseColor.rgb=mix(diffuseColor.rgb,stone*1.22,max(sash,lattice)*masks.w);
  float lintel=architectureBox(p-vec2(0.,.29),vec2(.207,.023),aa);
  float shade=architectureBox(p-vec2(.009,.243),vec2(.2,.03),aa);
  diffuseColor.rgb*=1.-.38*shade*masks.w;
  diffuseColor.rgb=mix(diffuseColor.rgb,stone*1.14,lintel*masks.w);
  float sill = architectureBox(p - vec2(0., -.283), vec2(.205, .014), aa);
  diffuseColor.rgb = mix(diffuseColor.rgb, stone * 1.06, sill * masks.w);
  // Cast a shallow sill shadow and pick out selected upper bays with a
  // wrought-iron guard. Filter the pickets out before they alias.
  float below=architectureBox(p+vec2(0.,.319),vec2(.211,.028),aa);
  // Rain collects below the sill ends. Follow each bay across floor seams.
  float runoff=fract(-cell.y+.228);
  float drip=1.-smoothstep(.006,.039+aa.x,abs(abs(p.x)-.188));
  diffuseColor.rgb*=1.-drip*(1.-smoothstep(.0,.25,runoff))*finish*(.09+.19*exposure);
  diffuseColor.rgb*=1.-.32*below*masks.w;
  float guard=step(1.,cell.y)*step(.46,fract(vBuilding.z*5.29))*step(.37,fract(floor(cell.x)*.51+vBuilding.z*17.));
  vec2 rail=abs(p+vec2(0.,.184));
  float posts=1.-smoothstep(.045,.055+aa.x*24.,abs(fract(p.x*24.+.5)-.5));
  float band=1.-smoothstep(.008,.008+aa.y,abs(rail.y-.106));
  float ironwork=architectureBox(rail,vec2(.24,.116),aa)*guard*masks.w;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.037,.043,.039),ironwork*max(band,posts*(1.-smoothstep(.013,.045,aa.x))));
  // Modest cornices follow the building's vertical rhythm, not a global city grid.
  float cornice = 1. - smoothstep(.015, .015 + aa.y, abs(fract(cell.y) - .985));
  float upperFloors = step(1., cell.y);
  diffuseColor.rgb *= 1. - cornice * upperFloors * masks.w * .19;
}
`;

const roofColor = `
if(vBuilding.z< -3.5)diffuseColor.rgb=vArchitecturePosition.y>26.&&distance(vArchitecturePosition.xz,vec2(109.25,-70.19))<1.94?vec3(.1,.28,.25):vec3(.27,.113,.067);
if(vBuilding.z< -4.5)diffuseColor.rgb=vArchitecturePosition.y<8.75?vec3(.107,.142,.133):vec3(.135,.227,.197);
if(vBuilding.z< -5.5)diffuseColor.rgb=vArchitecturePosition.y<56.?vec3(.152,.138,.116):vec3(.086,.089,.099);
if(vBuilding.z< -6.5)diffuseColor.rgb=vArchitecturePosition.y>34.?vec3(.36,.086,.049):vec3(.107,.112,.115);
vec3 roofN = normalize(vArchitectureNormal);
vec3 rowAxis = cross(vec3(0., 1., 0.), roofN);
rowAxis = length(rowAxis) < .01 ? vec3(1., 0., 0.) : normalize(rowAxis);
vec3 slopeAxis = normalize(cross(roofN, rowAxis));
float clay=smoothstep(.015,.079,diffuseColor.r-diffuseColor.b);
vec2 tile = vec2(dot(vArchitecturePosition, rowAxis),dot(vArchitecturePosition, slopeAxis))/
            mix(vec2(.308,.24),vec2(.217,.312),clay);
vec2 aa = max(fwidth(tile), vec2(.001));
tile.x += mod(floor(tile.y), 2.) * .5;
float detail = 1. - smoothstep(.25, 1.4, max(aa.x, aa.y));
vec2 f = fract(tile);
float joint = (1. - smoothstep(.025, .025 + aa.x, min(f.x, 1. - f.x)))
            + (1. - smoothstep(.035, .035 + aa.y, min(f.y, 1. - f.y)));
float variation = architectureHash(floor(tile) + vBuilding.z * 31.);
float overlap=(.058*cos(f.x*6.283)-.12*(1.-smoothstep(.0,.18,f.y)))*(1.-smoothstep(.94,.995,abs(roofN.y)));
float pitch=1.-smoothstep(.95,.995,abs(roofN.y));
float lip=1.-smoothstep(.014,.035+aa.y,abs(f.y-.096));
diffuseColor.rgb *= 1. + ((variation - .5) * .238 - min(1., joint) * .234 + overlap*clay+.125*lip) * detail*pitch;
if(vBuilding.z>=0.){
 float wash=fract(vBuilding.z*59.7);
 // Broad runs follow the fall of the roof, independent of tile staggering.
 float run=dot(vArchitecturePosition,rowAxis)*1.26+wash*31.;
 float stain=mix(architectureHash(vec2(floor(run),wash)),architectureHash(vec2(floor(run)+1.,wash)),smoothstep(0.,1.,fract(run)));
 diffuseColor.rgb*=1.+(stain-.5)*.27*pitch*(1.-smoothstep(.6,2.,aa.x));
 diffuseColor.rgb*=mix(vec3(.92,.956,1.04),vec3(1.08,.958,.854),wash);
 diffuseColor.rgb*=mix(vec3(1.),vec3(1.088,.94,.84),clay*pitch);
}
// Extract local roof contrast without baking the photograph's sun direction
// into the scene. Blend down near the image boundary and on steep faces.
vec2 roofUV=(vec2(300.,400.)+vArchitecturePosition.xz*vec2(1.,-1.))/vec2(1400.,800.);
vec2 border=min(roofUV,1.-roofUV)*vec2(1400.,800.);
float coverage=smoothstep(0.,24.,min(border.x,border.y))*smoothstep(.21,.55,abs(roofN.y));
if(vBuilding.z>=0.&&coverage>0.){
 vec3 sampleColor=texture2D(uRoofPhoto,roofUV).rgb;
 vec3 neighborhood=textureLod(uRoofPhoto,roofUV,4.).rgb;
 vec2 coreUV=(vec2(250.,80.)+vArchitecturePosition.xz*vec2(1.,-1.))/vec2(400.,360.);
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
if(vBuilding.z== -3.25){
 vec2 p=stadiumPlane();
 vec2 d=abs(p+vec2(0.,.7));
 bool south=d.x<59.5&&abs(d.y-48.4)<7.82;
 bool ends=abs(d.x-69.)<7.75&&d.y<39.8;
 bool east=abs(p.x-94.)<10.9&&d.y<54.&&d.y>2.;
 vec2 cells=p/vec2(1.17,2.04);
 vec2 w=max(fwidth(cells),vec2(.001));
 float pv=architectureBox(fract(cells)-.5,vec2(.466,.45),w);
 float jointLine=1.-smoothstep(.0,.034+w.x*.125,abs(fract(cells.x*.125)-.5));
 float strip=1.-smoothstep(.03,.075+w.y*.2,abs(fract(cells.y*.5)-.5));
 vec3 panelColor=vec3(.045,.113,.213)*(.81+.28*architectureHash(floor(cells))+.21*fract(cells.y));
 panelColor=mix(panelColor,vec3(.47,.53,.57),strip);
 diffuseColor.rgb=mix(vec3(.61,.63,.65),panelColor,(south||ends||east)?pv*(1.-jointLine):0.);
 if(!gl_FrontFacing)diffuseColor.rgb=vec3(.155,.164,.173);
}
`;

/** Swiss residential materials; hero monuments use their own architectural model. */
export function createCityMaterial(
  roof: boolean,
  night: { value: number },
): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: roof ? .84 : .94,
    side: THREE.DoubleSide,
  });
  const oldTown=roof?cityPhoto('/data/toits.webp'):null;
  material.customProgramCacheKey = () => `swiss-city-${roof ? 'roof' : 'wall'}-v2`;
  material.onBeforeCompile = shader => {
    shader.uniforms.uCityNight = night;
    if(roof){
      shader.uniforms.uRoofPhoto={value:centreImagery()};
      shader.uniforms.uOldTown={value:oldTown};
      shader.fragmentShader='uniform sampler2D uRoofPhoto, uOldTown;\n'+shader.fragmentShader;
    }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${vertexDeclarations}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vArchitecturePosition = position;
vFacade = uv;
vArchitectureNormal = normal;
vBuilding = vec3(aBuildingBase, aBuildingHeight, aBuildingSeed);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${fragmentDeclarations}\n${glazing}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${roof ? roofColor : wallColor}`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
if(vBuilding.z<0.&&vBuilding.z> -1.5){
 vec3 p=vArchitecturePosition,n=normalize(vArchitectureNormal);
 vec2 q=abs(n.y)>.6?p.xz:vec2(dot(p.xz,normalize(vec2(-n.z,n.x)+.00001)),p.y);
 q/=vec2(.71,.34);
 vec2 aa=fwidth(q);
 q.x+=floor(q.y)*.5;
 vec2 edge=smoothstep(vec2(.012),.026+aa,min(fract(q),1.-fract(q)));
 float detail=1.-smoothstep(.4,1.2,max(aa.x,aa.y));
 float tone=architectureHash(floor(q))-.5;
 diffuseColor.rgb=vec3(.35,.288,.197)*(.91+detail*(tone*.39-.32*(1.-edge.x*edge.y))+.085*architectureHash(floor(q*10.)));
}
#include <roughnessmap_fragment>`);
    if(roof){
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
       #include <normal_fragment_maps>
       if(vBuilding.z>=0.){
        vec3 ripple=.112*rowAxis*sin(f.x*6.283)*clay+.092*slopeAxis*(lip-.14);
        normal=normalize(normal+mat3(viewMatrix)*ripple*pitch*detail);
       }`);
    }
    if (!roof) {
      shader.vertexShader='attribute vec2 facadeExtent;varying vec2 vExtent;\n'+shader.vertexShader.replace('vFacade = uv;','vFacade = uv; vExtent=facadeExtent;');
      shader.fragmentShader='varying vec2 vExtent;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
#include <aomap_fragment>
reflectedLight.indirectDiffuse*=skyAccess;`);
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
vec3 nightN = normalize(vArchitectureNormal);
// The OFS double skin sits on the surveyed wall planes. The view-dependent
// sky and horizon are an approximation, with blinds grouped by office bay.
if(vBuilding.z< -8.5){
 vec3 ray=normalize(vArchitecturePosition-cameraPosition);
 vec3 reflected=reflect(ray,nightN);
 float sky=smoothstep(-.22,.21,reflected.y+.047*sin(reflected.x*17.));
 vec2 panel=vec2(dot(vArchitecturePosition.xz,vec2(-nightN.z,nightN.x))/1.44,(vArchitecturePosition.y-50.4)/3.3);
 vec2 room=floor(panel*vec2(.5,1.));
 float shade=architectureHash(room);
 float blind=step(.51,shade)*step(1.29-shade,fract(panel.y));
 float pane=architectureBox(fract(panel)-.5,vec2(.488,.48),max(fwidth(panel),vec2(.002)));
 float fresnel=pow(1.-abs(dot(ray,nightN)),3.);
 // A small change of slope at each pane breaks the reflected cloud edges.
 vec2 uv=vec2(dot(reflected.xz,vec2(-nightN.z,nightN.x)),reflected.y)*5.+.082*shade;
 float cloud=smoothstep(.43,.78,.66*reflectedCloud(uv)+.24*reflectedCloud(uv*2.7)+.1*reflectedCloud(uv*8.));
 vec3 reflection=mix(vec3(.023,.063,.089),mix(vec3(.059,.224,.405),vec3(.67,.79,.86),cloud),sky);
 reflection+=vec3(.24,.23,.21)*fresnel;
 diffuseColor.rgb=mix(vec3(.032,.062,.078),reflection*(.59+.31*shade)+vec3(.072,.08,.08)*blind,pane);
 totalEmissiveRadiance+=reflection*(.24-.19*uCityNight)*pane;
 totalEmissiveRadiance+=vec3(.73,.51,.27)*uCityNight*pane*step(.79,architectureHash(room+23.))*(1.-.76*blind);
}
if(vBuilding.z< -6.5&&vBuilding.z> -7.5){
 float tower=1.-smoothstep(5.,10.,length(vArchitecturePosition.xz-vec2(957.2,-456.3)));
 float uplight=exp(-max(0.,vArchitecturePosition.y-6.)*.079);
 totalEmissiveRadiance+=vec3(.31,.069,.027)*uCityNight*(uplight+.39*tower);
}
if (abs(nightN.y) < .35 && vBuilding.z>=0.) {
  vec2 cell = vec2(vFacade.x,max(0.,vFacade.y));
  vec4 masks = architectureMasks(cell, vBuilding.z);
  float room = architectureHash(floor(cell) + vBuilding.z * 97.);
  // Neighbouring panes share a colour and light up according to solar elevation.
  float suite=architectureHash(floor(cell*vec2(.5,1.))+vBuilding.z*43.);
  float occupied=step(.57,room)*smoothstep(.025+.32*suite,.49+.38*suite,uCityNight);
  vec3 lightColor=mix(vec3(1.,.445,.138),vec3(.96,.78,.56),suite);
  vec2 pane=abs(fract(cell)-vec2(.5,.475));
  vec2 bar=smoothstep(vec2(.009),vec2(.017)+fwidth(cell)*.75,pane);
  float w=.132+.049*fract(vBuilding.z*91.13);
  vec2 aa=max(fwidth(cell),vec2(.001));
  float clearPane=architectureBox(fract(cell)-vec2(.5,.53),vec2(w-.021,.205),aa);
  float frame=bar.x*bar.y*clearPane*masks.w;
  vec3 reflection=windowSky(vArchitecturePosition,nightN,uCityNight);
  float silver=1.05+.54*fract(room*13.+step(.5,fract(cell.x))*.21);
  totalEmissiveRadiance += masks.x*frame*paneAccess*(
    reflection*silver*masks.w+lightColor*occupied*(.72+room*.48));
}`,
      );
    }
  };
  return material;
}
