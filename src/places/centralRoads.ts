// OSM ways that still use ordinary strips underneath or beside custom
// details. Keep the strip for continuity, without new kerbs or lane paint.
// The dedicated street sheets and hill register their own surfaceAreaIds.
export const protectedCentre=new Set<number>([
 // Premier-Mars roundabout, split approaches and Université stop (avenue.ts).
 706206933,1315025728,625279388,625279389,625279391,1315025726,1315025725,321474664,
 // Littoral carriageways and parking alongside the junction in giratoires.ts.
 // The connecting Pierre-à-Mazel lanes are already listed in eastRoads.ts.
 29247663,948727029,948727030,948727031,1166227666,
 // Three residential axes and crossing surrounding the Église Rouge.
 32538643,132076362,32538647,
 // Place Pury bus platforms, forecourt and access lanes (pury.ts).
 266377644,1314965775,886346845,57691602,741258292,1469217997,1126010588,
 // These two are already cut at the edge of the Godet junction in terrain.ts.
 35431604,32795527
]);

// Only the portions inside the hand-built surfaces need protection.
// Limits include room for the apron at the end of each street.
export function partialCentre(id:number,x:number,z:number){
 return (id===26700102&&x<357)       // faubourgs.ts, Faubourg de l’Hôpital
  ||(id===37299398&&z< -236)         // avenue.ts, Pourtalès
  ||(id===203326959&&x<1372);        // giratoires.ts, Pierre-à-Mazel
}

// The local extract has no travel directions. Avoid drawing an opposing
// lane where the mapped axes form pairs, a loop or a historic forecourt.
export const centreGaps=new Set<number>([
 // Halles, Promenade-Noire and Pury connections.
 26202609,886346844,1158128714,1314965769,1314965771,1314965772,
 27654323,1314965751,1314965774,
 // The two sides of the Écluse fork.
 35678224,43873956,48050657,48050661,865754586,865754587,
 // Roundabout and short divided approaches at the Rocher.
 35567914,31799297,151411835,151411837,151411838,151411839,35567916,151411827,
 // Louis-Perrier and Max-Petitpierre separated lakefront carriageways.
 1150168676,1528264911,1528264912,46698760,1312955396,1312955397,
 1312955398,1312955399,389763310,1150168677,31799905,1150175695,
 1150175694,1150175690,389763309,37323359,706206935,169487319
]);
