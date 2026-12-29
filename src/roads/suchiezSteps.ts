// The survey and the aerial image show no pavement on the uphill side of Rue du
// Suchiez, only a landing at the foot of the steps 1594701503. West of them the
// drawn one ends: distance along 1333517363 and width there. It narrows to its kerbstone.
export const landing = [
 [1.5, 1.12],
 [1.8, 0.25],
 [3.3, 0.25],
 [5.8, 1.12]
];
export function landingWalk(d: number) {
 const i = landing.findIndex(([at]) => d < at);
 if (i < 1) return 1.12;
 const [a, u] = landing[i - 1],
  [b, v] = landing[i];
 return u + ((d - a) / (b - a)) * (v - u);
}
