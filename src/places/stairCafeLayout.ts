export const cafeFloor = 38.76;
export const cafeShelters = [
 [-124.72, -153.04, 1.38, 0xc4b193, -0.12],
 [-125.12, -150.44, 1.21, 0x913b37, 0.24]
];

export function cafePeople() {
 const patrons = cafeShelters.flatMap(([x, z, radius, , yaw], index) =>
  [-1, 1].map(side => {
   const across = radius * 0.475 * (index ? 1 : -1);
   // The sitting pose shifts the pelvis back from the planted feet.
   const along = side * 0.39;
   return [
    x + across * Math.cos(yaw) + along * Math.sin(yaw),
    z - across * Math.sin(yaw) + along * Math.cos(yaw),
    yaw + (side > 0 ? Math.PI : 0),
    cafeFloor + 0.51
   ];
  })
 );
 return [...patrons, [-126.24, -149.31, 1.9, 0], [-126.14, -152.07, 1.17, 0]];
}
