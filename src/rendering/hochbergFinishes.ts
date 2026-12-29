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
