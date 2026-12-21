// Local LV95 metres, heading clockwise from east. Pier 3 in harbour.ts,
// with the original 10.57 m quay inset and paddle-box offset.
const {sin,cos,PI}=Math;
const a=Math.atan2(41.6,27.5),south=PI/2;
const berth={x:365.7+34.57*cos(a)+8.1*sin(a),z:-73.2+34.57*sin(a)-8.1*cos(a),a};
type Pose=typeof berth;

function leg(p:Pose,d:number,r=0){
 if(!r)return {x:p.x+d*cos(p.a),z:p.z+d*sin(p.a),a:p.a};
 const a=p.a+d/r;
 return {x:p.x+r*(sin(a)-sin(p.a)),z:p.z+r*(cos(p.a)-cos(a)),a};
}

const bend=leg(berth,60),radius=(445-bend.x)/(1-sin(a));
const arc=radius*(south-a),gate=leg(bend,arc,radius);
const channel=60+arc+146-gate.z;
function approach(d:number){
 if(d<=60)return leg(berth,d);
 if(d<=60+arc)return leg(bend,d-60,radius);
 return leg(gate,d-60-arc);
}

// Symmetric bulb turn. The three tangent arcs rejoin the outbound
// track on the reciprocal heading, with space to stop beyond the lights.
const start=approach(channel+100),unit=60*PI/3;
const first=leg(start,unit,60),second=leg(first,5*unit,-60);
function lake(d:number){
 if(d<unit)return leg(start,d,60);
 if(d<6*unit)return leg(first,d-unit,-60);
 return leg(second,d-6*unit,60);
}

// Integrate constant acceleration over each run, including braking to
// zero before swinging the bow and before making fast alongside.
const harbourTime=(channel+24)/2,backTime=(channel+15)/1.5;
const turnTime=7*unit/5;
export const period=6+harbourTime+100/3.5+turnTime+40+54+backTime;
function run(t:number,total:number,ramp:number,speed:number){
 const end=total-t;
 if(t<ramp)return speed*t*t/(2*ramp);
 if(end<ramp)return speed*(total-ramp-end*end/(2*ramp));
 return speed*(t-ramp/2);
}
export function voyage(time:number){
 let t=time%period;
 if(t<6)return {...berth,speed:0,tied:t<5};
 t-=6;
 const pose=(p:Pose,speed:number)=>({...p,speed,tied:false});
 if(t<harbourTime)return pose(approach(t<24?t*t/24:2*t-24),Math.min(2,t/12));
 t-=harbourTime;
 const accel=100/3.5;
 if(t<accel)return pose(approach(channel+2*t+1.5*t*t/accel),2+3*t/accel);
 t-=accel;
 if(t<turnTime)return pose(lake(5*t),5);
 t-=turnTime;
 if(t<40)return pose({...approach(channel+(40-t)**2/16),a:-south},5-t/8);
 t-=40;
 if(t<54)return pose({...approach(channel),a:-south+PI*(.5-.5*cos(PI*t/54))},0);
 t-=54;
 return pose(approach(channel-run(t,backTime,10,1.5)),-1.5*Math.min(1,t/10,(backTime-t)/10));
}
