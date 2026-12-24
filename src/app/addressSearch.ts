export const normalize = (value: string) =>
 value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/['’.,-]+/g, ' ')
  .trim()
  .replace(/\s+/g, ' ');

// Use named views when available. The two fallback centres are median
// eastings along Rue des Parcs and Chemin des Valangines in the index.
export const neighbourhoods = [
 {name: 'Les Parcs', id: 'lesparcs', x: -656, z: -213},
 {name: 'Les Valangines', id: 'lesvalangines', x: -1330, z: -182},
 {name: 'Centre-ville', id: 'roofs'},
 {name: 'La Coudre', id: 'coudre'},
 {name: 'La Maladière', id: 'stade'},
 {name: 'Serrières', id: 'serrieres'},
 {name: 'Vauseyon', id: 'vauseyon'}
];

type Entry = [number: string, x: number, z: number];
export function indexStreets(data: Record<string, Entry[]>) {
 const order = new Intl.Collator('fr', {numeric: true});
 return Object.entries(data)
  .map(([name, entries]) => ({
   name,
   terms: normalize(name),
   entries: entries.sort((a, b) => order.compare(a[0], b[0]))
  }))
  .sort((a, b) => order.compare(a.name, b.name));
}
export type Streets = ReturnType<typeof indexStreets>;

export function addresses(streets: Streets, query: string) {
 const words = query.split(' ');
 const number = words.find(w => /^\d+[a-z]?$/.test(w));
 const terms = words.filter(w => w !== number);
 const matches = streets.filter(s => terms.every(w => s.terms.includes(w)));
 const results: {name: string; x: number; z: number; wide: boolean}[] = [];
 if (!number)
  for (const {name, entries} of matches) {
   const [, x, z] = entries[Math.floor(entries.length / 2)];
   results.push({name, x, z, wide: true});
  }
 if (number || matches.length <= 5)
  for (const {name, entries} of matches) {
   for (const [n, x, z] of entries) {
    if (!number || n.toLowerCase() === number) results.push({name: name + ' ' + n, x, z, wide: false});
   }
  }
 return results;
}

export function frameLocation(x: number, z: number, wide: boolean, height: (x: number, z: number) => number) {
 const y = height(x, z) + 10;
 const distance = wide ? 360 : 85;
 const south = z + distance * (wide ? 0.65 : 0.24);
 return {target: [x, y, z], position: [x, Math.max(y + distance, height(x, south) + 25), south], fov: 45};
}
