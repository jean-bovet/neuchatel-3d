// OSM way IDs in geography.json, checked against the bundled SWISSIMAGE
// mosaic. The extract omits travel direction. These paired axes flank a
// median or traffic island, so avoid a second divider and kerbs in the island.
const paired = [
 // Route des Falaises, including the Nid-du-Crô interchange.
 43145607, 46698763, 40189254, 866753919, 706206931, 40189256, 1314249108, 706206930, 706206946, 866753932, 866753933,
 40027610, 46698762,
 // Falaises to Monruz, Rue de Monruz and Route des Gouttes d'Or.
 43145599, 43145598, 43145596, 43145597, 37300253, 1236043586, 866753929, 866753930, 866753931, 26094610, 46698767,
 1315025734, 1315025735, 866753923, 866753924, 866753926, 866753921, 866753922,
 // Pierre-à-Bot and the Fenin approach.
 1314965756, 1314965757, 743135844, 1314965755, 1314965765, 1314965766, 1314965767, 1318436541, 33142159, 72475519
];

const parking = [29247663, 948727029, 948727030, 948727031];

// Sample the crown as well as both edges where the ground breaks across
// an undivided carriageway. These ways already have no pavement or paint.
export const littoral = new Set([
 // Covered parking
 ...parking,
 // Route des Falaises, including the east arm of the western circle
 37299711,
 147519419,
 866753919,
 // The motorway link that joins the lanes before the Nid-du-Crô underpass
 32520979,
 // Pierre-à-Bot and Puits-Godet
 37300808,
 694340507,
 694341694
]);

// Keep the asphalt connections at the edges of the painted junction and
// the church block. Their wider custom surfaces supply the visible kerbs.
const inset = [
 234866478,
 240451944,
 948710416,
 1166227658,
 1166227659,
 1166227662,
 1166227663,
 1166227665,
 1166227666,
 1245038652,
 ...parking,
 32538647
];

// First mapped node clear of the east edge of the junction sheet.
export function onMazelSheet(id: number, x: number) {
 return id === 203326959 && x < 1371.68;
}

// Centre, rotation and span in the junction's four-units-per-metre frame.
// Keep the painted bars and the dropped kerbs on the same axes.
export const mazelCrossings = [
 [110, 324, 0.68, 34],
 [91, 416, -0.37, 21],
 [430, 379, 1.15, 31],
 [468, 364, 1.15, 30],
 [480, 239, -0.55, 37]
];

// A circular centreline does not separate two opposing traffic lanes.
const circles = [
 30692002, 35479272, 35683188, 37299711, 37300808, 37549719, 40027608, 147519419, 240451386, 240451945, 694340507,
 694341694, 866753925, 1160822019
];

export const undividedEast = new Set<number>([
 ...paired,
 ...circles,
 ...inset,
 // Narrow or branching stretches of Acacias, Mulets and Chaumont.
 33143317,
 35780312,
 32479115,
 32479119,
 55684558
]);

export const noWalkEast = new Set<number>([
 ...paired,
 ...circles,
 ...inset,
 // Wooded sections of Chaumont, Fenin and the route to Valangin.
 55684558,
 144833466,
 33163758,
 375524289,
 33163759
]);
