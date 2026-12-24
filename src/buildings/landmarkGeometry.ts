import * as THREE from 'three';
import {packColors,packNormals} from '../rendering/vertexStorage';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export interface FacadeChart {
  normal: number[];
  tangent: number[];
  p0: number[];
  minU: number;
  maxU: number;
  minY: number;
  maxY: number;
  triangles: number[][][];
}
type DetailMaterial = 'stone' | 'glass' | 'metal' | 'wood' | 'recess';
interface WindowOptions {pointed?: boolean; mullions?: number; border?: number}

function world(face: FacadeChart, u: number, y: number, depth = 0) {
  return new THREE.Vector3(...face.p0 as [number,number,number])
    .addScaledVector(new THREE.Vector3(...face.tangent as [number,number,number]), u)
    .add(new THREE.Vector3(0, y-face.minY, 0))
    .addScaledVector(new THREE.Vector3(...face.normal as [number,number,number]), depth);
}

/** Point inclusion in the actual measured wall triangles, not only its rectangle. */
export function containsFacet(face: FacadeChart, u: number, y: number): boolean {
  const point = world(face,u,y);
  return face.triangles.some(vertices => {
    const [a,b,c] = vertices.map(p=>new THREE.Vector3(...p as [number,number,number]));
    const bary = THREE.Triangle.getBarycoord(point,a,b,c,new THREE.Vector3());
    return bary !== null && bary.x>=-.0001 && bary.y>=-.0001 && bary.z>=-.0001;
  });
}

export function fitsFacet(face: FacadeChart,u:number,bottom:number,width:number,height:number): boolean {
  // Sample corners, edges and interior: a wall can be concave or have a stepped top.
  for(const dx of [-.5,-.25,0,.25,.5]) for(const dy of [0,.25,.5,.75,1]) {
    if(!containsFacet(face,u+dx*width,bottom+dy*height))return false;
  }
  return true;
}

function arch(width:number,height:number,pointed:boolean): THREE.Shape {
  const s=new THREE.Shape(),r=width/2,shoulder=height-(pointed?width*.7:r);
  s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,shoulder);
  if(pointed){s.quadraticCurveTo(r*.75,height*.88,0,height);s.quadraticCurveTo(-r*.75,height*.88,-r,shoulder);}
  else{s.absarc(0,shoulder,r,0,Math.PI,false);}
  s.lineTo(-r,0);return s;
}

/** Batches additive architectural details; the measured landmark shell stays intact. */
export class LandmarkDetails {
  public counters={windows:0,roses:0,boxes:0,crosses:0,geometries:0,belfries:0,portals:0,shutters:0};
  private parts:Record<DetailMaterial,THREE.BufferGeometry[]>={stone:[],glass:[],metal:[],wood:[],recess:[]};

  private add(geometry:THREE.BufferGeometry,face:FacadeChart,u:number,y:number,depth:number,kind:DetailMaterial){
    const tangent=new THREE.Vector3(...face.tangent as [number,number,number]).negate();
    const normal=new THREE.Vector3(...face.normal as [number,number,number]);
    const matrix=new THREE.Matrix4().makeBasis(tangent,new THREE.Vector3(0,1,0),normal);
    matrix.setPosition(world(face,u,y,depth));geometry.applyMatrix4(matrix);
    this.parts[kind].push(geometry.index?geometry.toNonIndexed():geometry);this.counters.geometries++;
  }

  box(face:FacadeChart,u:number,y:number,width:number,height:number,depth:number,material:DetailMaterial,offset=.01){
    this.add(new THREE.BoxGeometry(width,height,depth),face,u,y,depth/2+offset,material);this.counters.boxes++;
  }

  beam(a:THREE.Vector3,b:THREE.Vector3,r:number,kind:DetailMaterial){
    const axis=b.clone().sub(a);
    const g=new THREE.CylinderGeometry(r,r,axis.length(),8);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize()));
    g.translate(...a.clone().lerp(b,.5).toArray());
    this.parts[kind].push(g.toNonIndexed());this.counters.geometries++;
  }

  chimney(x:number,y:number,z:number,height:number){
    for(const [dy,w,h,d,kind] of [
      [height/2-.4,1.07,height+.8,.77,'stone'],
      [height-.21,1.2,.12,.92,'wood'],
      [height,1.32,.17,1.03,'stone'],
      [height+.13,1.17,.09,.91,'metal']
    ] as const){
      const box=new THREE.BoxGeometry(w,h,d);
      box.rotateY(.47);box.translate(x,y+dy,z);
      this.parts[kind].push(box.toNonIndexed());this.counters.geometries++;
    }
  }

  portal(face:FacadeChart,u:number,y:number,width:number,height:number,pointed:boolean){
    this.counters.portals++;
    for(let i=3;i>=0;i--){
      const extra=i*.26;
      this.add(new THREE.ExtrudeGeometry(arch(width+extra,height+extra*.65,pointed),
        {depth:.08,bevelEnabled:false,curveSegments:12}),face,u,y,.04+(3-i)*.09,
        i===0?'wood':i===2?'recess':'stone');
    }
    for(let k=-5;k<=5;k++){
      const h=height-width*.7*Math.pow(Math.abs(k)/5,1.65);
      this.box(face,u+k*width/11,y+h/2,k===0?.055:.014,h,.022,'recess',.39);
    }
    for(const sign of [-1,1]){
      for(const level of [.16,.58])this.box(face,u+sign*width*.28,y+height*level,width*.38,.078,.04,'metal',.415);
      this.box(face,u+sign*.12,y+1.2,.075,.26,.09,'metal',.41);
      const jamb=u+sign*(width*.5+.33),h=height-width*.64;
      this.box(face,jamb,y+h/2,.34,h,.55,'stone');
      for(const level of [.22,h])this.box(face,jamb,y+level,.53,.28,.64,'stone');
    }
  }

  belfry(face:FacadeChart){
    this.counters.belfries++;
    for(const s of [-1,1]){
      for(const y of [60.2,63.08,67.8]){
        this.box(face,2.76*s,y,.53,.21,.42,'stone');
        this.box(face,2.76*s,y-.18,.44,.15,.32,'stone');
      }
    }
    for(let j=-5;j<=5;j++){
      this.box(face,j*.49,67.64,.23,.33,.36,'stone');
      this.box(face,j*.49,67.44,.16,.14,.26,'stone');
    }
    this.add(new THREE.ShapeGeometry(arch(4.1,4.9,true)),face,0,60.5,.045,'recess');
    for(const i of [-1,0,1]){
      const h=i===0?3.28:2.85;
      this.add(new THREE.ShapeGeometry(arch(.94,h,false)),face,i*1.13,60.54,.08,'glass');
      for(let j=0;j<7;j++)this.box(face,i*1.13,60.8+j*.29,.91,.075,.12,'metal',.09);
    }
    for(const sign of [-1,1]){
      for(const x of [.565,1.71]){
        this.box(face,sign*x,61.73,.17,2.54,.29,'stone');
        this.box(face,sign*x,62.95,.29,.18,.36,'stone');
      }
      this.box(face,sign*2.76,64.35,.34,7.74,.25,'stone');
      this.box(face,sign*2.74,68.97,.36,1.48,.38,'stone');
      this.box(face,sign*2.74,69.76,.24,.28,.25,'stone');
    }
    for(const y of [60.4,67.96,68.24,69.14])this.box(face,0,y,6.28,.18,.37,'stone');
    for(let k=-5;k<=5;k++)this.box(face,k*.48,68.69,.14,.81,.2,'stone');
    for(let i=-3;i<=3;i++)this.add(new THREE.ShapeGeometry(arch(.51,.48,false)),face,i*.68,66.61,.045,'recess');
    const curve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(-2.13,2.3,0),new THREE.Vector3(-2.1,3.8,0),new THREE.Vector3(0,5.02,0));
    for(const side of [-1,1]){
      const g=new THREE.TubeGeometry(curve,12,.125,6);
      g.scale(side,1,1);
      this.add(g,face,0,60.5,.19,'stone');
    }
  }

  courtyardFlowers(face:FacadeChart,u:number,y:number,width:number){
    this.box(face,u,y-.07,width,.17,.26,'wood',.22);
    const bloom=(x:number,dy:number,r:number,color:number)=>{
      const geo=new THREE.IcosahedronGeometry(r);
      const values=new Float32Array(geo.attributes.position.count*3),tone=new THREE.Color(color);
      for(let j=0;j<values.length;j+=3)tone.toArray(values,j);
      geo.setAttribute('color',new THREE.BufferAttribute(values,3));
      this.add(geo,face,u+x,y+dy,.48,'stone');
    };
    for(let i=0;i<22;i++){
      const x=width*((i+.5)/22-.5),dy=.065+.054*Math.sin(1.94*i+u);
      bloom(x,dy,.107,i%2?0x4e6929:0x294723);
      bloom(x,dy+.09,.058,i%3?0xb52224:0xe25331);
    }
  }

  courtyardGate(face:FacadeChart,u:number,y:number){
    this.portal(face,u,y,2.02,3.17,false);
    // Radial stone joints around the round-headed timber door.
    const spring=y+2.16;
    for(let i=0;i<17;i++){
      const angle=Math.PI/17;
      const block=new THREE.RingGeometry(1.045,i===8?1.49:1.38,4,1,i*angle+.006,angle-.012);
      this.add(block,face,u,spring,.413,'stone');
    }
    for(const side of [-1,1]){
      for(let j=0;j<6;j++)this.box(face,u+side*1.25,y+.18+j*.36,.345,.346,.565,'stone');
      for(const h of [.53,1.84]){
        this.box(face,u+side*.62,y+h,.72,.062,.06,'metal',.422);
        for(const dx of [.38,.67,.88])this.box(face,u+side*dx,y+h,.056,.097,.046,'metal',.48);
      }
      this.add(new THREE.TorusGeometry(.081,.016,6,16),face,u+side*.15,y+1.16,.522,'metal');
    }
    this.box(face,u,y+.023,2.82,.12,.68,'stone');
  }

  casement(face:FacadeChart,u:number,y:number,w:number,h:number,shutters:boolean,cross=false){
    this.counters.windows++;
    this.box(face,u,y+h/2,w+.16,h+.18,.045,'recess');
    this.box(face,u,y+h/2,w,h,.03,'glass',.06);
    for(const sign of [-1,1]){
      // Step the stone out from the glass, leaving a narrow shadow line.
      this.box(face,u+sign*(w/2+.125),y+h/2,.16,h+.16,.265,'stone');
      this.box(face,u+sign*(w/2+.035),y+h/2,.066,h,.19,'stone');
      this.box(face,u+sign*(w/2-.024),y+h/2,.046,h,.052,'wood',.091);
      if(cross)this.box(face,u+sign*w*.25,y+h/2,.026,h,.029,'metal',.093);
      if(shutters)this.shutter(face,u+sign*(w*.75+.21),y+h/2,w*.49,h);
    }
    this.box(face,u,y+h/2,cross?.143:.085,h,.15,'stone',.09);
    if(cross){
      this.box(face,u,y+h*.67,w,.135,.163,'stone',.09);
      for(const t of [.22,.44,.83])this.box(face,u,y+h*t,w,.025,.025,'wood',.094);
    }else for(let i=1;i<=4;i++)this.box(face,u,y+h*i/5,w,i===3?.075:.035,.04,'stone',.091);
    this.box(face,u,y+h+.085,w+.45,.18,.29,'stone');
    this.box(face,u,y+h+.207,w+.55,.064,.365,'stone');
    this.box(face,u,y+h-.025,w,.042,.057,'wood',.091);
    this.box(face,u,y-.055,w+.61,.10,.395,'stone');
    this.box(face,u,y-.147,w+.51,.084,.30,'stone');
    this.box(face,u,y-.245,w+.41,.1,.21,'stone');
  }

  archedWindow(face:FacadeChart,u:number,bottom:number,width:number,height:number,options:WindowOptions={}){
    const border=options.border??.18;
    const outer=arch(width+border*2,height+border*2,!!options.pointed);
    const inner=arch(width,height,!!options.pointed);
    const hole=new THREE.Path(inner.getPoints(24).map(p=>new THREE.Vector2(p.x,p.y+border)).reverse());
    outer.holes.push(hole);
    this.add(new THREE.ExtrudeGeometry(outer,{depth:.235,bevelEnabled:false,curveSegments:12}),face,u,bottom-border,.046,'stone');
    if(height>1.25&&width>.65){
      const lip=Math.min(.085,border*.5);
      const reveal=arch(width+.02,height+.02,!!options.pointed);
      const inset=arch(width-2*lip,height-2*lip,!!options.pointed);
      reveal.holes.push(new THREE.Path(inset.getPoints(8).map(p=>new THREE.Vector2(p.x,p.y+lip+.01)).reverse()));
      this.add(new THREE.ExtrudeGeometry(reveal,{depth:.098,curveSegments:8,bevelEnabled:false}),face,u,bottom-.01,.052,'stone');
    }
    this.add(new THREE.ShapeGeometry(inner,18),face,u,bottom,.028,'glass');
    this.box(face,u,bottom-.09,width+border*2+.2,.14,.35,'stone');
    const count=options.mullions??1;
    for(let i=1;i<=count;i++)this.box(face,u-width/2+width*i/(count+1),bottom+height*.4,.07,height*.8,.075,'stone');
    if(height>2.5){
      for(let dy=.53;dy<height-width*.56;dy+=.58)this.box(face,u,bottom+dy,width,.04,.055,'metal');
      for(const sign of [-1,1])this.box(face,u+sign*(width/2+.08),bottom+.17,.31,.32,.33,'stone');
    }
    this.counters.windows++;
  }

  private shutter(face:FacadeChart,u:number,y:number,width:number,height:number){
    this.counters.shutters++;
    this.box(face,u,y,width,height,.105,'wood');
    const geo=new THREE.PlaneGeometry(width,height,2,9).toNonIndexed();
    const positions=geo.attributes.position,colors:number[]=[];
    for(let i=0;i<positions.count;i++){
      const v=positions.getY(i);
      if(Math.abs(v)<height*.49)positions.setY(i,v+(Math.abs(positions.getX(i))<.01?-.105:.105));
      const c=new THREE.Color(Math.floor(i/12)%2===0?0xb22219:0xfff7df);
      colors.push(c.r,c.g,c.b);
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    this.add(geo,face,u,y,.13,'wood');
    for(const sign of [-1,1]){
      this.box(face,u+sign*(width/2-.016),y,.032,height,.025,'wood',.107);
      this.box(face,u,y+sign*height*.37,width,.045,.035,'metal',.135);
      for(const dx of [-.36,.36])this.box(face,u+dx*width,y+sign*height*.37,.028,.028,.014,'metal',.171);
    }
  }

  blindArch(face:FacadeChart,u:number,y:number,w:number,h:number){
    this.add(new THREE.ShapeGeometry(arch(w,h,false)),face,u,y,.12,'stone');
    const rim=arch(w+.13,h+.065,false);
    rim.holes.push(new THREE.Path(arch(w,h-.018,false).getPoints(12).map(p=>new THREE.Vector2(p.x,p.y+.018)).reverse()));
    this.add(new THREE.ExtrudeGeometry(rim,{depth:.14,bevelEnabled:false,curveSegments:8}),face,u,y,.11,'stone');
  }

  private roseSurround(face:FacadeChart,u:number,y:number,r:number,count:number){
    // Radial ashlar blocks, with a continuous recessed bed behind the joints.
    const pitch=2*Math.PI/count;
    this.add(new THREE.RingGeometry(r-.03,r+.30,count*4),face,u,y,.045,'recess');
    for(let i=0;i<count;i++){
      const a=i*pitch,b=a+pitch-.007;
      const block=new THREE.Shape();
      block.absarc(0,0,r+.30,a,b,false);
      block.absarc(0,0,r+.01,b,a,true);
      block.closePath();
      this.add(new THREE.ExtrudeGeometry(block,{depth:.183+.009*Math.sin(i*17),curveSegments:2,bevelEnabled:false}),face,u,y,.052,'stone');
    }
    this.add(new THREE.TorusGeometry(r+.29,.043,6,96),face,u,y,.234,'stone');
    this.add(new THREE.TorusGeometry(r+.092,.066,8,96),face,u,y,.257,'stone');
  }

  westRose(face:FacadeChart,u:number,y:number,r:number){
    this.counters.roses++;
    this.add(new THREE.CircleGeometry(r,96),face,u,y,.035,'glass');
    for(const [radius,bead,depth] of [[r,.095,.13],[r-.15,.049,.11],[.42,.062,.13]]){
      this.add(new THREE.TorusGeometry(radius,bead,8,72),face,u,y,depth,'stone');
    }
    this.roseSurround(face,u,y,r,32);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      const profile=new THREE.Shape();
      profile.moveTo(.42,0);
      profile.bezierCurveTo(.77,-.23,1.17,-.52,1.45,-.52);
      profile.bezierCurveTo(2.09,-.52,2.09,.52,1.45,.52);
      profile.bezierCurveTo(1.17,.52,.77,.23,.42,0);
      const line=new THREE.CatmullRomCurve3(profile.getPoints(10).slice(1).map(p=>new THREE.Vector3(p.x,p.y,0)),true);
      this.add(new THREE.TubeGeometry(line,36,.047,6).rotateZ(a),face,u,y,.125,'stone');
      const joint=new THREE.SphereGeometry(.084,8,6).translate(.42,0,0).rotateZ(a);
      this.add(joint,face,u,y,.15,'stone');
    }
  }

  westPortal(face:FacadeChart,u:number,y:number){
    this.counters.portals++;
    this.add(new THREE.ShapeGeometry(arch(3.67,5.12,true)),face,u,y,.042,'recess');
    this.add(new THREE.ShapeGeometry(arch(2.72,4.47,true)),face,u,y,.06,'wood');
    for(let i=-5;i<=5;i++){
      const h=4.39-1.55*Math.pow(Math.abs(i)/5,1.5);
      this.box(face,u+i*.24,y+h/2,i===0?.049:.013,h,.018,'recess',.069);
    }
    for(const side of [-1,1]){
      for(const level of [.61,2.22]){
        this.box(face,u+side*.89,y+level,.82,.067,.048,'metal',.08);
        for(const dx of [.56,.79,1.08])this.box(face,u+side*dx,y+level,.064,.125,.04,'metal',.13);
      }
      this.add(new THREE.TorusGeometry(.092,.019,6,16),face,u+side*.17,y+1.16,.143,'metal');
    }
    for(let i=0;i<4;i++){
      const w=2.92+i*.31,h=4.61+i*.23;
      const points=arch(w,h,true).getPoints(22).slice(1).map(p=>new THREE.Vector3(p.x,p.y,0));
      const moulding=new THREE.CatmullRomCurve3(points);
      this.add(new THREE.TubeGeometry(moulding,72,.078,8),face,u,y,.117+i*.09,'stone');
      for(const side of [-1,1]){
        const x=u+side*w/2;
        for(const dy of [.22,h-w*.7])this.box(face,x,y+dy,.21,.21,.26+i*.09,'stone');
      }
    }
  }

  // South-west porch. Layered arch profiles keep the surveyed shell intact.
  sidePorch(face:FacadeChart,u:number,y:number){
    this.counters.portals++;
    for(const [w,h,z,kind] of [[2.51,4.54,.09,'stone'],[2.23,4.36,.15,'recess'],[1.98,4.18,.19,'stone'],[1.82,4.04,.23,'recess']] as const){
      this.add(new THREE.ExtrudeGeometry(arch(w,h,true),{depth:.036,bevelEnabled:false}),face,u,y,z,kind);
    }
    for(const s of [-1,1]){
      this.box(face,u+1.04*s,y+1.3,.17,2.6,.33,'stone');
      this.box(face,u+1.04*s,y+2.62,.27,.15,.38,'stone');
    }
    for(let i=0;i<3;i++)this.box(face,u,y-.09-i*.14,2.45+i*.14,.17,.57+i*.3,'stone');
    this.archedWindow(face,u,54.12,.86,2.24,{mullions:0,border:.12});
  }

  stairTurret(face:FacadeChart,u:number){
    // Half-round shaft with stepped string courses and an octagonal lantern.
    const drum=(y:number,h:number,r:number,segments=24)=>{
      this.add(new THREE.CylinderGeometry(r,r,h,segments),face,u,y,0,'stone');
    };
    for(const y of [43.32,46.4,49.55,52.7,55.85,57.16])drum(y,.093,1.18);
    for(let j=0;j<4;j++){
      this.box(face,u,45.09+j*3.13,.135,.89,.057,'recess',1.12);
    }
    drum(57.27,.24,1.26,24);
    for(let i=-2;i<=2;i++){
      const a=i*Math.PI/6;
      const slot=new THREE.ShapeGeometry(arch(.25,2.42,false));
      slot.translate(0,0,1.16).rotateY(a);
      this.add(slot,face,u,57.77,0,'recess');
    }
    drum(60.71,.19,1.23,24);
  }

  // The small opening above the west rose is a quatrefoil, without spokes.
  quatrefoil(face:FacadeChart,u:number,y:number){
    const outline=new THREE.Shape();
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2;
      outline.absarc(.21*Math.cos(a),.21*Math.sin(a),.21,a-Math.PI/2,a+Math.PI/2,false);
    }
    this.add(new THREE.ShapeGeometry(outline,10),face,u,y,.042,'glass');
    const edge=outline.getPoints(10).slice(0,-1).map(p=>new THREE.Vector3(p.x,p.y,0));
    this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge,true),80,.046,6,true),face,u,y,.126,'stone');
  }

  roseWindow(face:FacadeChart,u:number,centerY:number,radius:number){
    if(radius>1){
      // Retain the six-lobed outline. Recessed coloured segments leave
      // narrow gaps over a continuous dark lead backing.
      this.add(new THREE.CircleGeometry(radius,72),face,u,centerY,.03,'metal');
      const palette=[0x304e72,0x743540,0x26626a,0x3f3960,0x925930,0x274668];
      const pane=(geometry:THREE.BufferGeometry,rgb:number)=>{
        const count=geometry.attributes.position.count,values=new Float32Array(3*count);
        const color=new THREE.Color(rgb);
        for(let i=0;i<count;i++)color.toArray(values,i*3);
        geometry.setAttribute('color',new THREE.BufferAttribute(values,3));
        geometry.setAttribute('aRoom',new THREE.BufferAttribute(new Float32Array(count).fill(-1),1));
        this.add(geometry,face,u,centerY,.055,'glass');
      };
      pane(new THREE.CircleGeometry(.12,20),0xb28142);
      for(const [inner,outer,n,shift] of [[.134,.36,12,0],[.39,.78,18,1],[.799,1.2,24,0],[1.22,1.64,36,1],[1.66,1.9,48,0]]){
        const arc=2*Math.PI/n;
        for(let i=0;i<n;i++){
          const gap=.019/outer;
          const hue=(i%(n/6)+shift*2)%palette.length;
          pane(new THREE.RingGeometry(inner,outer,4,1,(i+.5*shift)*arc,arc-gap),palette[hue]);
        }
      }
      for(const [r,bead] of [[radius,.094],[radius*.865,.067],[radius*.2,.061]]){
        this.add(new THREE.TorusGeometry(r,bead,7,72),face,u,centerY,.154,'stone');
      }
      this.roseSurround(face,u,centerY,radius,36);
    }else this.add(new THREE.CircleGeometry(radius,48),face,u,centerY,.035,'glass');
    for(const r of [radius,radius*.87,radius*.2]){
      this.add(new THREE.RingGeometry(r-.075,r+.075,48),face,u,centerY,.1,'stone');
    }
    for(let i=0;i<6;i++){
      const angle=i*Math.PI/3;
      const center=new THREE.Vector2(Math.cos(angle),Math.sin(angle)).multiplyScalar(radius*.48);
      const curve=new THREE.EllipseCurve(center.x,center.y,radius*.32,radius*.16,0,Math.PI*2,false,angle);
      const path=new THREE.CatmullRomCurve3(curve.getPoints(28).map(p=>new THREE.Vector3(p.x,p.y,0)),true);
      this.add(new THREE.TubeGeometry(path,28,.045,5,true),face,u,centerY,.12,'stone');
      const spoke=new THREE.BoxGeometry(radius*.67,.065,.08);
      spoke.rotateZ(angle);spoke.translate(Math.cos(angle)*radius*.51,Math.sin(angle)*radius*.51,0);
      this.add(spoke,face,u,centerY,.13,'stone');
    }
    this.counters.roses++;
  }

  cross(x:number,y:number,z:number,height:number){
    const vertical=new THREE.BoxGeometry(height*.055,height,height*.055);vertical.translate(x,y+height*.5,z);
    const horizontal=new THREE.BoxGeometry(height*.48,height*.055,height*.055);horizontal.translate(x,y+height*.72,z);
    this.parts.metal.push(vertical.toNonIndexed(),horizontal.toNonIndexed());this.counters.crosses++;
  }

  build():THREE.Group {
    const group=new THREE.Group();
    const colors:Record<DetailMaterial,number>={stone:0xc7a569,glass:0x233441,wood:0x59321c,metal:0x454342,recess:0x37291e};
    for(const kind of Object.keys(this.parts) as DetailMaterial[]){
      const parts=this.parts[kind];if(!parts.length)continue;
      // Every batch must have identical attributes, including colored shutters.
      const tint=new THREE.Color(colors[kind]);
      for(const geometry of parts){
        if(kind==='glass'&&!geometry.hasAttribute('aRoom')){
          geometry.computeBoundingSphere();
          const {x,y,z}=geometry.boundingSphere!.center;
          const seed=Math.abs(Math.sin(x*17.7+y*34.2+z*55.3)*4832)%1;
          geometry.setAttribute('aRoom',new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(seed),1));
        }
        if(!geometry.hasAttribute('color')){
          const c=[];for(let i=0;i<geometry.attributes.position.count;i++)c.push(tint.r,tint.g,tint.b);
          geometry.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
        }
        geometry.deleteAttribute('uv');
      }
      const merged=mergeGeometries(parts,false);
      if(!merged)throw new Error(`Cannot batch ${kind} landmark details`);
      const {normal,color}=merged.attributes;
      if(normal.array instanceof Float32Array)merged.setAttribute('normal',new THREE.BufferAttribute(packNormals(normal.array),3,true));
      if(color.array instanceof Float32Array){
        const tint=packColors(color.array);
        merged.setAttribute('color',new THREE.BufferAttribute(tint,3,tint instanceof Uint16Array));
      }
      for(const value of merged.attributes.position.array)if(!Number.isFinite(value))throw new Error('Nonfinite landmark detail');
      merged.computeBoundingBox();merged.computeBoundingSphere();
      const material=new THREE.MeshStandardMaterial({vertexColors:true,color:0xffffff,roughness:kind==='glass'?.36:.88,metalness:kind==='metal'?.5:0,side:THREE.DoubleSide});
      if(kind==='glass'){material.roughness=.19;material.envMapIntensity=1.75;}
      const mesh=new THREE.Mesh(merged,material);mesh.castShadow=kind!=='glass';mesh.receiveShadow=true;mesh.name=`landmark-${kind}`;group.add(mesh);
    }
    group.userData.counters={...this.counters};return group;
  }
}
