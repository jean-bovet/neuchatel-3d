"""Build the age map from the public FSO RegBL municipal ZIP. See docs/history-ages.md."""
import csv
from collections import Counter
import hashlib
import io
import json
from pathlib import Path
import sys
import zipfile

import numpy as np
import shapely as sh

DATA = Path("public/data")
ENDS = [1918, 1945, 1960, 1970, 1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015, 2023]


def period(row):
    # Never infer a precise date from GBAUP. Reject replacements newer than the survey.
    code = int(row["GBAUP"] or 0) - 8010
    year = int(row["GBAUJ"] or 0)
    if year:
        if not 1 <= year <= ENDS[-1]:
            return 0
        slot = next(i for i, end in enumerate(ENDS, 1) if year <= end)
        if row["GBAUP"] and slot != code:
            return 0
        return slot
    return code if 1 <= code <= len(ENDS) else 0


def project(building, vertices):
    mesh = building["meshes"]["roofs"]
    start, count = mesh["firstVertex"], mesh["vertexCount"]
    triangles = vertices[start:start + count].reshape(-1, 3, 3)[:, :, [0, 2]]
    assert triangles.size == count * 2 and np.isfinite(triangles).all()
    x, _, z, right, _, bottom = building["bounds"]
    assert (triangles >= [x - .01, z - .01]).all() and (triangles <= [right + .01, bottom + .01]).all()
    faces = sh.polygons(triangles)
    roof = sh.union_all(faces[sh.area(faces) > 0], grid_size=.001)
    assert roof.area > 0 and roof.is_valid, building["id"]
    return roof


def path(geometry):
    # Decimetres, relative steps after each absolute move. Preserve courtyard holes.
    parts = []
    for polygon in sh.get_parts(sh.set_precision(geometry, .1).simplify(.2)):
        for ring in sh.get_rings(polygon):
            points = np.rint(sh.get_coordinates(ring)[:-1] * 10).astype(int)
            steps = np.diff(points, axis=0)
            parts.append(f"M{points[0,0]} {points[0,1]}l" + " ".join(map(str, steps.flat)) + "Z")
    assert parts
    # SVG numbers need no separator before a minus sign.
    return "".join(parts).replace(" -", "-")


def build(archive, blocks=False):
    manifest = (DATA / "buildings-manifest.json").read_bytes()
    city = json.loads(manifest)
    assert city["origin"] == [2561200, 1204500, 429]
    buildings = [b for b in city["buildings"] if not b["id"].endswith("-posts")]
    assert len({b["id"] for b in buildings}) == len(buildings) == 3863
    layout = city["meshes"]["roofs"]["positions"]
    binary = (DATA / "buildings.bin").read_bytes()
    vertices = np.frombuffer(binary, "<f4", layout["count"], layout["offset"]).reshape(-1, 3)
    roofs = [project(b, vertices) for b in buildings]
    tree = sh.STRtree(roofs)
    candidates = [[] for _ in roofs]
    stats = Counter()
    with zipfile.ZipFile(archive) as source:
        table = source.read("gebaeude_batiment_edificio.csv")
    print("Building table SHA256", hashlib.sha256(table).hexdigest())
    dates = set()
    seen = set()
    for row in csv.DictReader(io.StringIO(table.decode("utf-8-sig")), delimiter="\t"):
        assert row["GGDENR"] == "6458"
        assert row["EGID"] and row["EGID"] not in seen
        seen.add(row["EGID"])
        dates.add(row["GEXPDAT"])
        stats[row["GSTAT"]] += 1
        if row["GSTAT"] != "1004" or row["GABBJ"] or not row["GKODE"] or not row["GKODN"]:
            continue
        point = sh.Point(float(row["GKODE"]) - 2561200, 1204500 - float(row["GKODN"]))
        hits = tree.query(point, predicate="intersects")
        stats[f"{len(hits)} roofs"] += 1
        for i in hits:
            ok = len(hits) == 1 and roofs[i].contains(point)
            candidates[i].append(row if ok else None)

    assert len(dates) == 1 and stats["1 roofs"] > 3000
    records = []
    timeline = []
    landmarks = {b["id"]: b["key"] for b in json.loads((DATA / "landmarks.json").read_text())["landmarks"]}
    for b, roof, matches in zip(buildings, roofs, candidates):
        code = 0
        if not matches:
            stats["empty"] += 1
        elif len(matches) != 1 or matches[0] is None:
            stats["ambiguous"] += 1
        else:
            row = matches[0]
            code = period(row)
            if code:
                stats["year" if row["GBAUJ"] else "period"] += 1
            else:
                stats["rejected" if row["GBAUJ"] or row["GBAUP"] else "undated"] += 1
        if b["id"] in landmarks:
            print(landmarks[b["id"]], len(matches), code)
        timeline.append(int(matches[0]["GBAUJ"]) if code and matches[0]["GBAUJ"] else code)
        if not blocks:
            records.append([code, path(roof)])
    if blocks:
        assert len(timeline) == len(buildings)
        return json.dumps(timeline, separators=(",", ":")) + "\n"
    print(stats, Counter(r[0] for r in records))
    geography = json.loads((DATA / "geography.json").read_text())
    lake = sh.Polygon(max(geography["water"], key=len)).buffer(0)
    shore = lake.intersection(sh.box(-5500, -4000, 5500, 4000)).simplify(1)
    result = dict(source="Office fédéral de la statistique · Registre fédéral des bâtiments et des logements · "
                         "https://public.madd.bfs.admin.ch/6458.zip · © swisstopo · © OpenStreetMap contributors",
                  date=dates.pop(), survey=hashlib.sha256(manifest + binary).hexdigest(),
                  lake=path(shore), roofs=records)
    return json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n"


if __name__ == "__main__":
    blocks = "--blocks" in sys.argv
    output = build(sys.argv[1], blocks)
    target = DATA / ("time-blocks.json" if blocks else "history-ages.json")
    if "--check" in sys.argv:
        assert target.read_text() == output
    else:
        target.write_text(output)
