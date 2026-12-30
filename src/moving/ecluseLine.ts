// Written by scripts/ecluse-plan-line.py. Distances in plan from the buffer
// at Écluse. © OpenStreetMap contributors (plan), © swisstopo (heights).
export const start = [-98.75, -340.08];
/** East and south for each metre along the line. */
export const heading = [0.00316, -1.0];
export const length = 385.5;
/** The head of the rail in centimetres, then its rise over each next four metres, to one step past the end. */
export const rise = [
 1186, 24, 52, 119, 112, 123, 126, 130, 134, 137, 140, 141, 144, 144, 146, 146, 146, 145, 145, 143, 142, 139, 137, 134,
 130, 127, 122, 117, 112, 107, 93, 104, 111, 106, 104, 107, 101, 108, 99, 101, 93, 96, 88, 74, 81, 85, 88, 89, 93, 94,
 96, 97, 99, 100, 102, 101, 103, 103, 103, 102, 103, 102, 101, 101, 90, 104, 113, 114, 114, 115, 115, 116, 116, 116,
 119, 118, 122, 123, 123, 125, 126, 130, 129, 129, 130, 134, 135, 135, 136, 136, 138, 137, 142, 144, 118, 133, 133
];
/** Each cutting: where it starts, then the top of its west and east bank every four metres, in decimetres. */
export const banks = [
 [5.92, 120, 124, 130, 137, 171, 158],
 [
  117.92, 552, 539, 564, 539, 564, 534, 547, 542, 570, 538, 583, 559, 598, 559, 598, 603, 610, 632, 649, 636, 638, 637,
  655, 631, 663, 643, 666, 660
 ],
 [
  253.92, 877, 847, 894, 855, 867, 856, 910, 868, 916, 896, 929, 899, 931, 906, 940, 913, 946, 924, 955, 933, 962, 944,
  978, 964, 978, 967, 986, 974, 997, 984, 1026, 994, 1032, 1027, 1038, 1034, 1060, 1039, 1097, 1087, 1088, 1072, 1101,
  1089, 1110, 1080, 1117, 1080, 1129, 1083, 1143, 1085, 1169, 1140, 1175, 1154, 1177, 1169, 1189, 1180, 1199, 1190
 ]
];
