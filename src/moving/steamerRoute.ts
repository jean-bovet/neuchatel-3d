// Local LV95 metres, heading clockwise from east. Pier 3 in harbour-place.ts,
// with the original 10.57 m quay inset and paddle-box offset.
const {sin, cos, PI} = Math;
const a = Math.atan2(41.6, 27.5),
 south = PI / 2;
const berth = {x: 365.7 + 34.57 * cos(a) + 8.1 * sin(a), z: -73.2 + 34.57 * sin(a) - 8.1 * cos(a), a};
type Pose = typeof berth;

function leg(p: Pose, d: number, r = 0) {
 if (!r) return {x: p.x + d * cos(p.a), z: p.z + d * sin(p.a), a: p.a};
 const a = p.a + d / r;
 return {x: p.x + r * (sin(a) - sin(p.a)), z: p.z + r * (cos(p.a) - cos(a)), a};
}

const bend = leg(berth, 60),
 radius = (445 - bend.x) / (1 - sin(a));
const arc = radius * (south - a),
 gate = leg(bend, arc, radius);
const channel = 60 + arc + 146 - gate.z;
function approach(d: number) {
 if (d <= 60) return leg(berth, d);
 if (d <= 60 + arc) return leg(bend, d - 60, radius);
 return leg(gate, d - 60 - arc);
}

// Symmetric bulb turn. The three tangent arcs rejoin the outbound
// track on the reciprocal heading, with space to stop beyond the lights.
const start = approach(channel + 100),
 unit = (60 * PI) / 3;
const first = leg(start, unit, 60),
 second = leg(first, 5 * unit, -60);
function lake(d: number) {
 if (d < unit) return leg(start, d, 60);
 if (d < 6 * unit) return leg(first, d - unit, -60);
 return leg(second, d - 6 * unit, 60);
}

// Ease the throttle at either end of a run. The integral of smoothstep
// over the first u of a ramp gives distance in units of speed * duration.
const ease = (u: number) => u * u * (3 - 2 * u),
 travel = (u: number) => u ** 3 * (1 - u / 2);
const castOff = 18,
 harbourTime = channel / 2 + 18,
 accel = 100 / 3,
 turnTime = (7 * unit) / 4;
const swing = 80,
 pivot = 5,
 reverse = channel - 2 * pivot,
 backTime = reverse / 1.25 + 30;
export const period = castOff + harbourTime + accel + turnTime + 50 + swing + backTime + 16;
export function voyage(time: number) {
 let t = time % period;
 // Secure lines first on arrival. Lift the gangway before casting off.
 if (t < castOff || t >= period - 16) {
  return {...berth, speed: 0, tied: t < castOff ? t < 15 : t >= period - 13};
 }
 t -= castOff;
 const pose = (p: Pose, speed: number) => ({...p, speed, tied: false});
 if (t < 36) return pose(approach(72 * travel(t / 36)), 2 * ease(t / 36));
 if (t < harbourTime) return pose(approach(2 * t - 36), 2);
 t -= harbourTime;
 if (t < accel) return pose(approach(channel + 2 * t + 2 * accel * travel(t / accel)), 2 + 2 * ease(t / accel));
 t -= accel;
 if (t < turnTime) return pose(lake(4 * t), 4);
 t -= turnTime;
 if (t < 50) return pose({...approach(channel + 200 * travel(1 - t / 50)), a: -south}, 4 * ease(1 - t / 50));
 t -= 50;
 // Swing about a point forward of the wheel axle, letting the stern sweep.
 if (t < swing) return pose(leg({...approach(channel - pivot), a: -south + PI * ease(t / swing)}, -pivot), 0);
 t -= swing;
 if (t < 20) return pose(approach(reverse - 25 * travel(t / 20)), -1.25 * ease(t / 20));
 const remaining = backTime - t;
 if (remaining < 40) return pose(approach(50 * travel(remaining / 40)), -1.25 * ease(remaining / 40));
 return pose(approach(reverse - 1.25 * (t - 10)), -1.25);
}

export function gangwayLift(time: number) {
 const t = time % period;
 return ease(Math.max(0, Math.min(1, (t - 6) / 7, (period - t - 2) / 8)));
}
