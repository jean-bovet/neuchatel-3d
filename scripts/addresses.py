"""Print the local index from swisstopo's official LV95 building address ZIP."""
import csv
import io
import json
import sys
import zipfile
from collections import defaultdict

with open('public/data/buildings-manifest.json') as source:
    boxes = [b['bounds'] for b in json.load(source)['buildings']
             if b['meshes']['walls']['vertexCount']]

streets = defaultdict(list)
with zipfile.ZipFile(sys.argv[1]) as archive:
    stream = archive.open('amtliches-gebaeudeadressverzeichnis_ch_2056.csv')
    for row in csv.DictReader(io.TextIOWrapper(stream, encoding='utf-8-sig'), delimiter=';'):
        if (row['ZIP_LABEL'] != '2000 Neuchâtel' or row['ADR_STATUS'] != 'real'
                or row['ADR_OFFICIAL'] != 'true' or not row['ADR_NUMBER']):
            continue
        x = round(float(row['ADR_EASTING']) - 2561200)
        z = round(1204500 - float(row['ADR_NORTHING']))
        if any(w-3 <= x <= e+3 and n-3 <= z <= s+3 for w, _, n, e, _, s in boxes):
            streets[row['STN_LABEL']].append([row['ADR_NUMBER'], x, z])

for entries in streets.values():
    entries.sort()
print(json.dumps(streets, ensure_ascii=False, sort_keys=True, separators=(',', ':')))
