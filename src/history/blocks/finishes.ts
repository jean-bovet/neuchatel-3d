// Shared finishes of the historical city. See docs/history-finishes.md.
// A finish shades the colour a surface already has. It never chooses a hue,
// loads no image and fades to its mean brightness before it can shimmer.
export const finishes = [
 'plain',
 'plaster',
 'limestone',
 'timber',
 'tile',
 'slate',
 'copper',
 'iron',
 'glass'
] as const;
export type Finish = (typeof finishes)[number];

// One byte per vertex: evidence level 0 to 3 below, finish above.
export const surface = (level: number, finish: Finish = 'plain') => level + 4 * finishes.indexOf(finish);
export const levelOf = (value: number) => value & 3;
export const finishOf = (value: number): Finish => finishes[value >> 2];

// What a vertex hands to the pixels is the cost across the surveyed city, so
// the finish adds as little as it can. Walls carry it in the value that
// already names their kind of windows. Roofs send one number. The place on
// the surface is worked out again in each pixel from the camera.
// A value past the named finishes is a slot for a finish that changes with the
// year: blockEra holds what each slot is now, so no vertex is written again.
export const finishVertex = (walls: boolean) => ({
 declare: 'uniform float blockEra[4];\n' + (walls ? '' : 'varying float blockKind;\n'),
 assign:
  `float blockRaw=floor(sourceLevel/4.+.01),blockFinish=blockRaw>${finishes.length - 0.5}?blockEra[int(blockRaw)-${finishes.length}]:blockRaw;` +
  (walls ? '' : 'blockKind=blockFinish;')
});

// Lay each pattern along the surface: across and up a wall, across and up the
// slope of a roof. Sizes are metres. Phones skip the grain between the joints.
// Explanations stay here so they are not sent to the graphics chip:
// finishCourse  a staggered course, cell index in xy and position within it in zw.
// 1 plaster     broad uneven washes only.
// 2 limestone   ashlar courses with staggered joints and a tint per block.
// 3 timber      upright boards with a shadow at each joint.
// 4, 5          clay tiles, or thinner and more even slates. Each course shades the next.
// 6 copper      scales with rounded lower edges.
// 7 iron        painted and smooth: no pattern.
// 8 glass       picks up the sky at a glancing angle. No pattern to fade.
// Last, every pattern integrates to its mean brightness in the distance.
export const finishFragment = (phone: boolean, walls: boolean) => ({
 declare: `${walls ? '#define blockFinish floor(blockGrid.z/4.+.01)' : 'varying float blockKind;\n#define blockFinish blockKind'}
uniform bool showEvidence;
float finishHash(vec2 p){
 vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));
 a+=dot(a,a.yzx+19.19);
 return fract((a.x+a.y)*a.z);
}
float finishGrain(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(finishHash(i),finishHash(i+vec2(1,0)),f.x),mix(finishHash(i+vec2(0,1)),finishHash(i+1.),f.x),f.y)-.5;
}
vec4 finishCourse(vec2 q,vec2 size){
 vec2 c=q/size;
 c.x+=.5*mod(floor(c.y),2.);
 return vec4(floor(c),fract(c));
}
float finishLine(float at,float width,float pixel){
 return 1.-smoothstep(width-pixel,width+pixel,at);
}
`,
 shade: `
 if(blockFinish>.5 && !showEvidence){
  vec3 seen=-vViewPosition;
  mat3 turn=transpose(mat3(viewMatrix));
  vec3 blockPoint=cameraPosition+turn*seen;
  vec3 dx=turn*dFdx(seen),dy=turn*dFdy(seen);
  vec3 n=normalize(cross(dx,dy));
  vec3 rise=vec3(0.,1.,0.)-n*n.y;
  float steep=length(rise);
  rise/=max(steep,.001);
  vec2 q=steep>.08?vec2(dot(blockPoint,cross(n,rise)),dot(blockPoint,rise)):blockPoint.xz;
  float px=max(length(dx),length(dy));
  int kind=int(blockFinish+.5);
  float shade=1.,mean=1.;
  vec2 size=vec2(1.);
  if(kind==1){
   size=vec2(.9);
   ${phone ? '' : 'shade=1.+.07*finishGrain(q*1.1)+.035*finishGrain(q*7.);'}
  }else if(kind==2){
   size=vec2(.95,.38);
   vec4 c=finishCourse(q,size);
   vec2 e=min(c.zw,1.-c.zw)*size;
   float joint=max(finishLine(e.x,.009,px),finishLine(e.y,.009,px));
   shade=(.955+.09*finishHash(c.xy))*(1.-.24*joint);
   mean=.985;
  }else if(kind==3){
   size=vec2(.16,1.);
   float board=floor(q.x/size.x),across=fract(q.x/size.x);
   float joint=finishLine(min(across,1.-across)*size.x,.006,px);
   shade=(.94+.12*finishHash(vec2(board,3.)))*(1.-.32*joint);
   ${phone ? '' : 'shade*=1.+.09*finishGrain(vec2(q.x*38.,q.y*2.3+board));'}
   mean=.985;
  }else if(kind==4||kind==5){
   size=kind==4?vec2(.2,.33):vec2(.3,.24);
   vec4 c=finishCourse(q,size);
   float lap=1.-smoothstep(0.,kind==4?.42:.16,1.-c.w);
   float gap=finishLine(min(c.z,1.-c.z)*size.x,.005,px);
   float tint=finishHash(c.xy)-.5;
   shade=(1.+(kind==4?.2:.1)*tint)*(1.-(kind==4?.2:.16)*lap)*(1.-.18*gap);
   mean=kind==4?.955:.975;
  }else if(kind==6){
   size=vec2(.3,.26);
   vec4 c=finishCourse(q,size);
   float rim=length(vec2(c.z-.5,1.-c.w)*vec2(1.,.9));
   float edge=1.-smoothstep(.0,.09+px/size.x,abs(rim-.56));
   shade=(.97+.07*finishHash(c.xy))*(1.-.26*edge)*(1.+.07*(1.-c.w));
   mean=.97;
  }else if(kind==8){
   vec3 facing=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
   float glance=1.-abs(dot(facing,normalize(vViewPosition)));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.75,.8),.08+.34*glance*glance*glance);
  }
  float near=1.-smoothstep(.22,.55,px/min(size.x,size.y));
  diffuseColor.rgb*=mix(mean,shade,near);
 }
`
});
