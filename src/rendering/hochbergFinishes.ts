// Local procedural finishes based on the photographed masonry and fan setts.
// Input coordinates are in metres. Fade joints before they become subpixel.
export const hochbergRubble = `
vec3 hochbergRubble(vec3 base,vec2 uv,vec2 worldXZ){
 float px=length(fwidth(uv));
 float stain=clumps(uv*.74)+.45*clumps(uv*2.4);
 float weather=smoothstep(-.22,.36,stain);
 vec3 stone=base*mix(vec3(1.16,1.10,.99),vec3(.57,.64,.65),weather);
 if(px<.28){
  vec2 tile=(uv+vec2(clumps(worldXZ*5.+uv*3.4),clumps(uv*3.7+19.))*.11)/vec2(.38,.196);
  vec2 aa=max(fwidth(tile),vec2(.001));
  tile.x+=floor(tile.y)*.5;
  float tone=grain(floor(tile));
  vec2 f=abs(fract(tile)-.5)*2.;
  float joint=smoothstep(.78,1.02+length(aa),pow(f.x,4.)+pow(f.y,4.));
  float exposed=smoothstep(-.38,.25,clumps(uv*.43+31.)+.33*tone);
  float pore=grain(floor(uv*61.))*(1.-smoothstep(.005,.035,px));
  float detail=1.-smoothstep(.065,.28,px);
  stone*=1.+detail*(exposed*(.48*tone-.36*joint)+.49*pore+.27*clumps(uv*15.));
 }
 return stone;
}
`;

export const hochbergFanSetts = `
vec3 hochbergSetts(vec2 p){
 // Segmental fans overlap like the paving in the bend. Successive
 // 1.7 m bands interlock, with narrower wedge-shaped stones at the joins.
 vec2 band=vec2(1.76,.72);
 vec2 cell=floor(p/band);
 vec2 local=p-cell*band-vec2(.88,-.62);
 float radius=length(local);
 if(radius>1.51){
  local-=vec2(.88*sign(local.x),.72);
  radius=length(local);
 }
 float ring=floor(radius/.095);
 vec2 stone=vec2(atan(local.x,local.y)*max(ring,5.)*1.03+mod(ring,2.)*.48,radius/.095);
 vec2 uv=fract(stone), aa=clamp(fwidth(stone),vec2(.001),vec2(1.));
 vec2 bevel=smoothstep(vec2(.025),vec2(.113)+aa*.38,min(uv,1.-uv));
 float detail=1.-smoothstep(.03,.24,length(fwidth(p)));
 float chip=grain(floor(p*56.))*(1.-smoothstep(.014,.036,length(fwidth(p))));
 float tone=grain(floor(stone)+cell*vec2(7.,13.));
 return vec3(.299,.242,.211)*(1.+detail*(.43*tone-.49*(1.-bevel.x*bevel.y)+.095*uv.y)+.34*chip+.22*clumps(p*2.1));
}
`;

// Rough limestone with rounded, irregular stones and patches of grey lime mortar.
export const terraceWallLimestone = `
vec3 terraceWallStone(vec3 base,vec2 uv,float pixel){
 float wash=clumps(uv*.82)+.35*clumps(uv*2.7+8.);
 float spotted=clumps(uv*10.5)+.25*grain(floor(uv*47.));
 float patina=smoothstep(-.1,.43,wash+.53*spotted);
 float detail=1.-smoothstep(.065,.22,pixel);
 vec3 lime=base*mix(vec3(1.16,1.09,.96),vec3(.48,.53,.54),patina);
 if(pixel>.22)return lime;
 vec2 p=uv/vec2(.41,.26);
 vec2 q=p+vec2(clumps(uv*6.1),clumps(uv*7.4+13.))*.42;
 vec2 cell=floor(q);
 float first=10.,second=10.,tone=0.;
 for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
  vec2 k=cell+vec2(float(i),float(j));
  float seed=grain(k);
  vec2 centre=k+.5+vec2(seed,grain(k+vec2(39.,17.)))*.76;
  vec2 d=q-centre;
  float distance=dot(d,d);
  if(distance<first){second=first;first=distance;tone=seed;}
  else second=min(second,distance);
 }
 float mortar=1.-smoothstep(.04,.18+pixel,second-first);
 vec3 stone=lime*(1.+detail*(.39*tone+.39*spotted));
 vec3 joint=base*mix(vec3(.76,.78,.73),vec3(.46,.49,.50),patina);
 return mix(stone,joint,mortar*detail*(.56+.39*smoothstep(-.25,.23,wash)));
}
`;

export const castleStairLimestone = `
vec3 castleStairStone(vec3 base,vec3 slab,float pixel){
 float wear=1.-smoothstep(.23,1.24,abs(slab.x+.12*clumps(vec2(slab.z*.67,8.))));
 float detail=1.-smoothstep(.04,.18,pixel);
 float line=abs(slab.x-(.19+.38*grain(vec2(slab.z,4.)))*sign(grain(vec2(slab.z,2.)))
  +.015*clumps(vec2(slab.x*19.,slab.y)));
 float joint=(1.-smoothstep(.005,.025+pixel*.30,line))*(.7+.3*grain(vec2(slab.z,3.)));
 return base*(1.+.13*wear+detail*(.17*grain(vec2(slab.z,1.))-.35*joint
  +.27*clumps(slab.xy*12.+slab.z)+.21*grain(floor(slab.xy*53.)+slab.z)));
}
`;
