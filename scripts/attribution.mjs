import {readFileSync, writeFileSync, readdirSync} from 'node:fs';

const read = path => readFileSync(path, 'utf8');
const notices = [
 'LICENSE',
 'LICENSES.md',
 'public/data/REGIONAL_CREDITS.txt',
 'node_modules/three/LICENSE',
 'node_modules/suncalc/LICENSE'
];
writeFileSync(
 'public/NOTICES.txt',
 notices.map(path => path + '\n\n' + read(path).trim()).join('\n\n--------------------\n\n') + '\n'
);

// Offer the uncompressed map inputs independently of the WebGL client.
// Include the source of mapped coordinates embedded in geometry definitions.
const inputs = {};
for (const [root, pattern] of [
 ['public/data', /^[\w-]+\.(json|bin|png)$/],
 ['src', /^([\w-]+\/)*[\w-]+\.ts$/],
 ['scripts', /^(download\/)?[\w-]+\.py$/]
]) {
 for (const entry of readdirSync(root, {recursive: true}).sort()) {
  const name = entry.replaceAll('\\', '/');
  if (!pattern.test(name)) continue;
  const path = root + '/' + name;
  // The diagnostics panel, its timing controls, the welcome note and the
  // feedback form, visibility and sun controls and settings tabs contain no map inputs.
  if (
   root === 'src' &&
   /^app\/(performance|firstDraw|switches|hideControls|sunToggle|settingsTabs|welcome|feedback)\.ts$/.test(name)
  )
   continue;
  // Generic procedural surface shader, independent of map data.
  if (root === 'src' && name === 'rendering/patina.ts') continue;
  // Rig angles and GPU instancing contain no mapped coordinates.
  if (root === 'src' && /^moving\/(residentPoses|residentRig|crowdBatch)\.ts$/.test(name)) continue;
  if (/\.(png|bin)$/.test(name)) {
   if (/^(courtyards|district-courts|shore-distance|hill-heights|distant-water-mask|hill-paving)\./.test(name))
    inputs[path] = {base64: readFileSync(path, 'base64')};
  } else if (name.endsWith('.json')) {
   inputs[path] = JSON.parse(read(path));
  } else inputs[path] = read(path);
 }
}
inputs['scripts/prepare-details.mjs'] = read('scripts/prepare-details.mjs');
inputs['scripts/pack-data.mjs'] = read('scripts/pack-data.mjs');
inputs['scripts/map-encoding.mjs'] = read('scripts/map-encoding.mjs');
inputs['scripts/transn-routes.mjs'] = read('scripts/transn-routes.mjs');
inputs['scripts/transn-platforms.mjs'] = read('scripts/transn-platforms.mjs');
writeFileSync(
 'public/map-source.json',
 JSON.stringify({
  attribution:
   'traffic-network.json and derived street paths · © OpenStreetMap contributors · https://opendatacommons.org/licenses/odbl/1-0/\n' +
   'transn.json · Bus timetable processed by Neuchâtel 3D · https://opentransportdata.swiss · https://opentransportdata.swiss/de/terms-of-use/\n' +
   '© OpenStreetMap contributors, ODbL 1.0. © swisstopo, including swissTLM3D 2026-02 for covered road heights, SWISSIMAGE 2023 for roof colours, SWISSIMAGE HIST 1946 and LUBIS 1935/1946 for historical features, swissBATHY3D 2020 for the lake bed and swissSURFACE3D 2025 for city trees and the Chaumont funicular. Source: FOEN / BAFU, Forest mix rate NFI. Construction periods from the Federal Statistical Office, Federal Register of Buildings and Dwellings, https://www.housing-stat.ch/fr/data/supply/public.html. See notices for scope.',
  notices: read('public/NOTICES.txt'),
  files: inputs
 })
);
