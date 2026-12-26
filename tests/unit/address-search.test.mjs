// Run with node --experimental-strip-types --test tests/unit/address-search.test.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {addresses, indexStreets, normalize} from '../../src/app/addressSearch.ts';

const streets = indexStreets({
 'Rue de l’Écluse': [
  ['10', 5, 6],
  ['7a', 1, 2],
  ['2', 7, 8],
  ['7', 3, 4]
 ],
 'Avenue Jean-Jacques-Rousseau': [['1', 9, 9]],
 'Rue du 1er-Mars': [['4', 20, 21]]
});
// What the search field does: the typed text is normalised first.
const find = text => addresses(streets, normalize(text));
const names = rows => rows.map(r => r.name);

test('typed text loses accents, case, apostrophes, hyphens and extra spaces', () => {
 assert.equal(normalize('Rue de l’Écluse'), 'rue de l ecluse');
 assert.equal(normalize("  rue de l'ecluse "), 'rue de l ecluse');
 assert.equal(normalize('Jean-Jacques   Rousseau, 1.'), 'jean jacques rousseau 1');
 assert.equal(normalize('Faubourg de l’Hôpital'), 'faubourg de l hopital');
});

test('streets and their numbers are sorted as a person would', () => {
 assert.deepEqual(names(streets), ['Avenue Jean-Jacques-Rousseau', 'Rue de l’Écluse', 'Rue du 1er-Mars']);
 assert.deepEqual(
  streets[1].entries.map(e => e[0]),
  ['2', '7', '7a', '10']
 );
});

test('a street name alone gives the street, then its numbers', () => {
 const rows = find('écluse');
 assert.deepEqual(names(rows), [
  'Rue de l’Écluse',
  'Rue de l’Écluse 2',
  'Rue de l’Écluse 7',
  'Rue de l’Écluse 7a',
  'Rue de l’Écluse 10'
 ]);
 // The street itself is framed wide, on its middle number.
 assert.deepEqual(rows[0], {name: 'Rue de l’Écluse', x: 1, z: 2, wide: true});
 assert.ok(rows.slice(1).every(r => !r.wide));
});

test('a number before or after the street gives that address only', () => {
 for (const text of ['Écluse 7', '7 ecluse', "rue de l'Ecluse 7", '7, Rue de l’Écluse'])
  assert.deepEqual(find(text), [{name: 'Rue de l’Écluse 7', x: 3, z: 4, wide: false}], text);
 for (const text of ['ecluse 7a', 'Écluse 7A', '7a écluse'])
  assert.deepEqual(names(find(text)), ['Rue de l’Écluse 7a'], text);
 assert.deepEqual(names(find('jean-jacques rousseau 1')), ['Avenue Jean-Jacques-Rousseau 1']);
 // "1er" belongs to the name, it is not a house number.
 assert.deepEqual(names(find('1er mars 4')), ['Rue du 1er-Mars 4']);
});

test('nothing is found for an unknown street or number', () => {
 assert.deepEqual(find('rue du lac'), []);
 assert.deepEqual(find('ecluse 99'), []);
 assert.deepEqual(find('ecluse 7b'), []);
});

test('more than five streets are listed without their numbers', () => {
 const many = indexStreets(
  Object.fromEntries(Array.from({length: 6}, (_, i) => ['Chemin ' + 'ABCDEF'[i], [[String(i + 1), i, i]]]))
 );
 const rows = addresses(many, 'chemin');
 assert.equal(rows.length, 6);
 assert.ok(rows.every(r => r.wide));
 assert.deepEqual(names(addresses(many, 'chemin 3')), ['Chemin C 3']);
});

test('every address of the city is found by its full name', () => {
 const city = indexStreets(JSON.parse(readFileSync(new URL('../../public/data/addresses.json', import.meta.url))));
 let count = 0;
 for (const {name, entries} of city)
  for (const [number, x, z] of entries) {
   const full = name + ' ' + number;
   assert.ok(
    addresses(city, normalize(full)).some(r => r.name === full && r.x === x && r.z === z && !r.wide),
    full + ' is not found'
   );
   count++;
  }
 assert.ok(count > 1000, 'only ' + count + ' addresses');
});
