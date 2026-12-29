// Metre-scale surface detail. No per-building texture allocation or new geometry.
const patinaNoise = `
float mineral(vec2 p){
 vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));
 a+=dot(a,a.yzx+19.19);
 return fract((a.x+a.y)*a.z)-.5;
}
float washNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(mineral(i),mineral(i+vec2(1,0)),f.x),
            mix(mineral(i+vec2(0,1)),mineral(i+1.),f.x),f.y);
}
`;

const patinaStone = `
 float bloom=washNoise(q*.68);
 float run=washNoise(q*vec2(6.,.47)+bloom);
 float fleck=washNoise(q*13.+run)*fine;
 float grit=mineral(floor(q*97.))*(1.-smoothstep(.004,.019,px));
 float pits=smoothstep(.19,.49,fleck+grit*.42);
 float stain=smoothstep(.08,.48,run*.68+bloom*.71);
 vec3 base=diffuseColor.rgb;
 vec3 muted=mix(base,vec3(dot(base,vec3(.24,.65,.11))),.096);
 vec3 coat=muted*(.968+.21*bloom+.16*run+.29*fleck+.33*grit-.22*pits);
 coat*=1.-vec3(.18,.22,.26)*stain;
 diffuseColor.rgb=mix(base,coat,amount);
 roughnessFactor=clamp(roughnessFactor+amount*(.19*run-.12*stain+.14*fleck),.28,1.);
 float relief=.0021*fleck+.00064*grit-.001*pits+.003*run;
`;

// Break up the outline at grazing angles. Keep the interior opaque at distance.
const patinaLeaf = `
 vec2 uv=vec2(p.x+.57*p.z,p.y-.63*p.z);
 float tuft=washNoise(uv*8.);
 vec2 cell=mat2(.84,-.54,.54,.84)*uv*vec2(20.,29.)+tuft*1.6;
 cell.x+=mineral(vec2(floor(cell.y),1.));
 cell.y+=mineral(vec2(2.,floor(cell.x)));
 float tint=mineral(floor(cell));
 vec2 f=fract(cell)-.5+vec2(.33*tint,.21*tint);
 f.y+=f.x*tint*1.4;
 float blade=1.-smoothstep(.08,.26,dot(f,f));
 float facing=abs(dot(normal,normalize(vViewPosition)));
 float cutout=amount*(.34+.52*tuft+.58*fine*(tint-.53*blade));
 diffuseColor.rgb*=1.+amount*(.94*tuft+fine*(.86*tint+.65*blade-.38));
 diffuseColor.rgb*=vec3(.87,.92,.96)+vec3(.29,.12,-.08)*tuft;
 float relief=.019*tuft+.004*blade*fine;
`;

const woodGrain = `
 float bend=washNoise(q*vec2(7.,2.));
 float rind=washNoise(q*vec2(38.,4.)+bend*1.73);
 float split=smoothstep(.13,.39,rind)*fine;
 diffuseColor.rgb*=1.+amount*(.38*bend-.51*split+.23*rind*fine);
 float relief=.003*bend-.004*split;
`;

export function timber(shader: {fragmentShader: string}) {
 patina(shader, 'cameraPosition-vViewPosition*mat3(viewMatrix)', '1.', false, true);
}

export function patina(shader: {fragmentShader: string}, position: string, mask = '1.', leaves = false, wood = false) {
 shader.fragmentShader =
  patinaNoise +
  shader.fragmentShader.replace(
   '#include <normal_fragment_maps>',
   `
 #include <normal_fragment_maps>
 {
 vec3 p=${position};
 vec3 dx=dFdx(p),dy=dFdy(p);
 float px=max(length(dx),length(dy));
 float amount=(1.-smoothstep(.12,.72,px))*(${mask});
 vec3 axis=abs(cross(dx,dy));
 vec2 q=axis.y>max(axis.x,axis.z)?p.xz:vec2(axis.x>axis.z?p.z:p.x,p.y);
 float fine=1.-smoothstep(.018,.091,px);
 ${wood ? woodGrain : leaves ? patinaLeaf : patinaStone}
 // Screen derivatives of the height field in the existing view-space tangent plane.
 vec3 a=cross(mat3(viewMatrix)*dy,normal),b=cross(normal,mat3(viewMatrix)*dx);
 float det=dot(mat3(viewMatrix)*dx,a);
 normal=normalize(normal-amount*sign(det)*(a*dFdx(relief)+b*dFdy(relief))/max(abs(det),.0000001));
 ${leaves ? 'if(facing<cutout)discard;' : ''}
 }
 `
  );
}
