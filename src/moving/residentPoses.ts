import type {person} from './residentRig';
import * as T from 'three';

// Degrees from the neutral rig. Arms are shoulder flexion, outward lift,
// elbow flexion and inward reach. Each key is blended with the gait.
type Arm = [number, number, number, number];
const loose: Arm = [6, 2, 14, 0],
 hip: Arm = [-9, 16, 42, 29],
 chin: Arm = [40, 5, 109, 32],
 chest: Arm = [26, 1, 88, 47],
 out: Arm = [62, 9, 24, 12],
 pocket: Arm = [7, 1, 28, 20],
 high: Arm = [148, 10, 16, 4],
 lap: Arm = [23, 2, 51, 31],
 ear: Arm = [34, 20, 120, 12];
type Key = [number, number, number, number, Arm, Arm, number?, number?];
// Torso pitch, head pitch, head yaw, knee bend, arms, lean and twist.
export const actions: Key[] = [
 // Inspect paving
 [49, 17, 6, 23, [12, 3, 6, 4], hip],
 // Reach for a dropped key
 [56, 18, 14, 74, [10, 2, 4, 5], [-6, 18, 17, 5], 5],
 // Brush a trouser cuff
 [45, 28, -12, 51, hip, [16, 2, 9, 15], -7],
 // Check a shoelace
 [58, 15, 4, 83, [22, 1, 9, 14], [15, 1, 12, 15]],
 // Rest hands on knees
 [32, 10, 1, 36, [13, 2, 5, 7], [13, 2, 5, 7]],
 // Squat to look closer
 [32, -12, 22, 87, out, lap, 3],
 // Straighten a sleeve
 [7, 31, 18, 3, out, [35, 0, 54, 58]],
 // Dust off a shoulder
 [2, 17, -25, 0, [42, 0, 95, 65], loose],
 // Adjust a collar
 [-4, 18, 5, 0, [38, 6, 104, 33], [38, 6, 104, 33]],
 // Smooth the front of a shirt
 [9, 27, 0, 4, lap, lap],
 // Hands in pockets
 [-3, -6, 12, 0, pocket, pocket, -4],
 // Hands on hips
 [-5, -9, -14, 0, hip, hip, 4],
 // Fold arms
 [1, 8, 13, 0, [25, 2, 78, 65], [33, 1, 85, 63]],
 // Rub hands together
 [5, 18, -3, 3, chest, chest],
 // Rest chin on hand
 [6, 3, -13, 0, chin, chest, 4],
 // Scratch cheek
 [-3, 9, -18, 0, loose, [35, 12, 119, 23]],
 // Tuck hair behind ear
 [0, 5, 19, 2, ear, pocket, 5],
 // Brush hair back
 [-7, -9, 5, 0, [77, 19, 93, 26], loose],
 // Shield eyes from sun
 [-5, -15, 9, 0, [75, 6, 79, 27], hip],
 // Look behind
 [0, 1, 54, 4, pocket, loose, 1, 32],
 // Peer around a corner
 [12, -8, -25, 6, loose, hip, -11, -15],
 // Listen closely
 [9, -4, 26, 5, ear, loose, 7],
 // Double take
 [-7, 1, 37, 4, lap, loose, -3, 12],
 // Study a shop sign
 [-6, -23, -28, 0, chest, pocket, -4, -19],
 // Point down the street
 [3, -4, 22, 3, [82, 18, 8, 4], hip, 0, 13],
 // Point to a rooftop
 [-9, -26, -22, 0, loose, [116, 13, 10, 2]],
 // Indicate something on the ground
 [15, 18, 8, 9, [45, 18, 4, 6], pocket],
 // Measure a width
 [4, 8, 0, 0, [61, 26, 31, 6], [61, 26, 31, 6]],
 // Frame a photograph
 [0, -2, 5, 0, [67, 4, 62, 26], [67, 4, 62, 26]],
 // Read a folded map
 [5, 20, 0, 3, [39, 5, 53, 16], [39, 5, 53, 16]],
 // Check a phone
 [7, 23, -15, 0, pocket, [33, 3, 76, 22]],
 // Take a call
 [0, 4, -8, 0, ear, hip, -4],
 // Take a selfie
 [-6, -7, 8, 0, [104, 4, 5, 15], hip],
 // Yawn
 [-7, -11, 0, 0, chin, [104, 31, 31, 6]],
 // Cover a sneeze
 [17, 18, 13, 10, [57, 11, 80, 50], loose],
 // Warm hands with breath
 [9, 12, 0, 5, chin, chin],
 // Stretch overhead
 [-7, -14, 0, 0, high, high],
 // Stretch one side
 [-4, 0, -10, 0, high, hip, -12],
 // Loosen a shoulder
 [2, 3, 18, 4, [70, 0, 19, 59], chest],
 // Roll shoulders back
 [-8, -5, 0, 0, [-18, 10, 34, 0], [-18, 10, 34, 0]],
 // Stretch lower back
 [-13, -8, 2, 4, [-20, 8, 39, 21], [-20, 8, 39, 21]],
 // Balance on one foot
 [4, 18, 9, 6, [20, 45, 9, 5], [18, 48, 15, 0], 6],
 // Cradle a parcel
 [-3, 14, 0, 3, lap, [35, 4, 55, 24]],
 // Look inside a tote
 [18, 27, 24, 7, [12, 9, 48, 6], [31, 1, 49, 56], 6],
 // Reach across for a strap
 [3, 13, -19, 2, [31, 1, 91, 64], pocket],
 // Settle a backpack
 [8, -4, 1, 8, [21, 12, 92, 19], [21, 12, 92, 19]],
 // Shake out wrists
 [3, 13, 2, 2, [26, 10, 26, 4], [26, 10, 26, 4]],
 // Check a pocket
 [9, 25, -23, 4, hip, [7, 3, 28, 15], -5],
 // Offer a postcard
 [17, -4, 0, 8, [84, 0, 6, 16], loose],
 // Accept a postcard
 [17, -3, 0, 6, loose, [84, 0, 6, 16]]
];
const rad = Math.PI / 180;
export function perform(b: T.Object3D[], id: number, w: number, t: number) {
 const [pitch, nod, yaw, knee, left, right, lean = 0, twist = 0] = actions[id];
 const beat = Math.sin(t * (id === 46 ? 10 : 3.5)),
  reach = w * rad;
 b[0].rotation.x += pitch * reach;
 b[0].rotation.z += lean * reach;
 b[0].rotation.y += twist * reach;
 b[1].rotation.x += (nod + 2 * Math.sin(t * 2)) * reach;
 b[1].rotation.y += (yaw + (id === 22 ? 24 : 4) * Math.sin(t * 2.8)) * reach;
 for (const side of [0, 1]) {
  const j = 2 + side * 5,
   s = side ? -1 : 1;
  const [forward, lift, elbow, cross] = side ? right : left;
  const bend = knee + (id === 41 && !side ? 53 : 0);
  b[j].rotation.x -= reach * (pitch + bend * 0.51);
  b[j].rotation.y -= twist * reach;
  b[j].rotation.z -= lean * reach;
  b[j + 1].rotation.x += bend * reach;
  b[j + 2].rotation.x -= bend * 0.49 * reach;
  const flutter = id === 46 ? 13 : id === 13 || id === 7 || id === 43 ? 6 : 2;
  const arm = b[j + 3].rotation,
   forearm = b[j + 4].rotation;
  arm.x = T.MathUtils.lerp(arm.x, -(forward + pitch + beat * 2) * rad, w);
  arm.z = T.MathUtils.lerp(arm.z, s * lift * rad, w);
  forearm.x = T.MathUtils.lerp(forearm.x, -(elbow + beat * flutter) * rad, w);
  forearm.z = T.MathUtils.lerp(forearm.z, -s * cross * rad, w);
 }
}

export function stride(
 actor: ReturnType<typeof person>,
 distance: number,
 speed: number,
 i: number,
 blend = 0,
 gesture = 1,
 rest = 0,
 look = 0,
 talk = 0,
 pace = 1,
 clock = rest
) {
 const {joints: b, height} = actor;
 const phase = (distance / ((1.24 + (0.1 * (i % 7)) / 6) * height)) * Math.PI * 2,
  walk = pace * (gesture === 3 ? 1 : 1 - blend),
  step = Math.sin(phase) * walk;
 const sway = Math.cos(phase) * walk,
  idle = 1 - walk,
  breath = Math.sin(clock * 1.47 + i * 2.1),
  weightShift = Math.sin(clock * (0.63 + 0.03 * (i % 5)) + i * 17) * idle;
 const search = gesture === 0 ? blend : 0,
  wave = gesture === 3 ? blend : 0;
 const wrist = gesture === 4 ? blend : 0,
  stretch = gesture === 5 ? blend : 0;
 const glance = gesture === 2 ? blend : 0,
  sky = gesture === 1 ? blend : 0;
 b[0].rotation.set(
  0.042 + idle * 0.014 * breath + 0.13 * search + 0.009 * Math.sin(phase * 2) * walk,
  0.085 * step + 0.23 * glance + 0.043 * weightShift,
  0.031 * sway + 0.041 * weightShift + 0.018 * talk
 );
 b[1].rotation.set(
  -0.025 + 0.54 * search - 0.49 * sky + 0.4 * wrist + 0.065 * talk,
  0.17 * Math.sin(distance * 0.49 + i) * walk -
   0.06 * step +
   look +
   0.64 * glance +
   0.23 * search +
   0.17 * wave +
   0.18 * sky * Math.sin(rest),
  -0.08 * sky - 0.016 * sway - 0.03 * weightShift
 );
 for (const side of [0, 1]) {
  const hip = 2 + side * 5,
   sign = side ? -1 : 1;
  const swing = sign * (step + 0.055 * Math.sin(phase * 2) * walk),
   knee = (0.085 + 0.74 * Math.max(0, sign * Math.cos(phase)) ** 2) * walk;
  const angle = 0.305 * speed * swing;
  b[hip].rotation.set(-angle - knee * 0.52 - 0.13 * search - 0.017, 0, -0.022 * sway - 0.032 * weightShift);
  b[hip + 1].rotation.x = knee;
  b[hip + 2].rotation.x = angle - knee * 0.3 + 0.12 * Math.min(0, swing) * walk;
  // Keep the weight-bearing leg long. Let the other knee yield and
  // roll its heel up while the toe stays near the ground.
  const soft = idle * (0.078 + 0.22 * Math.max(0, sign * weightShift));
  b[hip].rotation.x -= soft * 0.5;
  b[hip + 1].rotation.x += soft;
  b[hip + 2].rotation.x -= soft * 0.27;
  const accent = side ? talk : 0;
  const reach = side ? 0 : search,
   raise = side ? wave : 0;
  b[hip + 3].rotation.set(
   0.08 +
    0.035 * breath * idle +
    0.21 * speed * sign * Math.sin(phase - 0.29) * walk +
    0.04 * sign * sway -
    0.23 * reach -
    0.68 * raise -
    0.46 * wrist -
    0.21 * accent -
    0.32 * stretch,
   0,
   -sign * (0.068 + 0.025 * breath * idle) +
    0.24 * reach -
    0.94 * raise +
    sign * (0.74 * stretch + 0.23 * accent + 0.025 * Math.abs(swing)) +
    (actor.bag?.name === 'Tote' && !side ? 0.22 : 0)
  );
  b[hip + 4].rotation.set(
   -0.095 -
    0.04 * breath * idle -
    0.13 * Math.max(0, -swing) -
    0.027 * (i % 4) -
    (0.46 + 0.14 * Math.sin(rest * 5)) * reach -
    1.73 * raise -
    1.02 * wrist -
    0.72 * accent -
    0.45 * stretch,
   0,
   -0.62 * reach - 0.67 * sign * wrist + 0.32 * raise * Math.sin(rest * 5)
  );
 }
}

// Insert one stop on short walks and several on longer ones. Route time
// stays continuous across each stop and the hidden interval at the door.
export function itinerary(duration: number, i: number, returnTrip = false) {
 const stops = Math.max(1, Math.floor(duration / 30)),
  hold = 3.2 + (i % 5) * 0.34;
 const segment = duration / stops,
  period = segment + hold,
  total = period * stops;
 const start = segment * (0.32 + (0.36 * ((i * 17) % 29)) / 28);
 return (time: number) => {
  const cycle = Math.floor(time / (total + 5 + (i % 9)));
  const t = time - cycle * (total + 5 + (i % 9));
  if (t >= total) {
   if (!returnTrip) return;
   return {
    u: 1,
    blend: 1,
    gesture: -1,
    rest: 0,
    cycle,
    pivot: T.MathUtils.smoothstep(t - total, 0.35, 2.1),
    action: -1
   };
  }
  const n = Math.floor(t / period),
   local = t - n * period - start;
  const rest = T.MathUtils.clamp(local, 0, hold);
  const blend = T.MathUtils.smoothstep(Math.min(rest, hold - rest), 0, 0.84);
  const gesture = (i % 6 === 0 || i % 6 === 4) && (n + cycle) % 2 === 0 ? 0 : [1, 2, 4, 5][(i + n + cycle) % 4];
  // Ease into each stop without changing the route length or schedule.
  const ease = 0.61;
  const before = Math.max(0, ease + Math.min(local, 0));
  const after = Math.max(0, ease - Math.max(0, local - hold));
  const correction = local < 0 ? (-before * before) / (2 * ease) : local > hold ? (after * after) / (2 * ease) : 0;
  const d = t - n * hold - rest + correction;
  // Familiar habits alternate with occasional incidental gestures.
  const habits = [29, 45, 23, 43, 44, 31, 18, 32, 19, 42, 30, 24];
  const action =
   (i + n + cycle) % 5 === 0 ? -1 : (n + cycle) % 3 === 1 ? habits[i % 12] : (i * 13 + n * 7 + cycle * 11) % 48;
  return {u: d / duration, blend, gesture, rest, cycle, pivot: 0, action};
 };
}

// A seated landing, a brief balance check and a two-stage rise. The pelvis
// pitches independently of the thighs so the knees fold under the body.
export function stumble(actor: ReturnType<typeof person>, t: number) {
 const b = actor.joints,
  s = T.MathUtils.smoothstep;
 const seat = s(t, 0.12, 0.86) - s(t, 2.35, 3.8);
 const brace = s(t, -0.09, 0.28) - s(t, 0.52, 1.26);
 const push = s(t, 1.74, 2.65) - s(t, 2.7, 3.93);
 const shock = s(t, -0.12, 0.02) - s(t, 0.02, 0.24);
 const lean = 0.16 * shock - 0.57 * seat + 0.81 * push - 0.18 * brace;
 b[0].rotation.x += lean;
 // The leading toe meets the planter first, then recoils.
 const toe = s(t, -0.12, 0) - s(t, 0, 0.23);
 b[2].rotation.x -= 0.365 * toe;
 b[4].rotation.x += 0.31 * toe;
 b[1].rotation.x += 0.28 * seat + 0.24 * push - 0.16 * shock;
 for (const j of [2, 7]) {
  const sign = j === 2 ? 1 : -1;
  b[j].rotation.x += -lean - 1.81 * seat - 0.09 * push;
  b[j + 1].rotation.x += (0.53 + 0.11 * sign) * seat + 1.23 * push;
  b[j + 2].rotation.x += 0.67 * seat - 0.53 * push;
  b[j + 3].rotation.set(-lean - 0.95 * brace + 0.65 * seat - 0.97 * push, 0, sign * (0.79 * brace + 0.23 * seat));
  b[j + 4].rotation.x = -0.24 - 0.35 * push;
 }
}

// Pitch forward during weight transfer. Counter-rotate the hips so
// the shins stay upright and the feet remain planted in front of the seat.
export function sit(actor: ReturnType<typeof person>, w: number) {
 const b = actor.joints,
  lean = 0.12 * w + 0.54 * Math.sin(Math.PI * w),
  bend = 1.37 * w;
 b[0].rotation.x = lean;
 for (const j of [2, 7]) {
  b[j].rotation.x = -lean - bend;
  b[j + 1].rotation.x = bend;
  b[j + 3].rotation.x = -lean - 0.25 * w;
  b[j + 4].rotation.x = -0.97 * w;
 }
 actor.mesh.translateZ(-0.4 * Math.sin(bend));
}
