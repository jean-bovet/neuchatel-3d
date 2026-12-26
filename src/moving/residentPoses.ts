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
