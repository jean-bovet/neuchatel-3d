"""Synthetic meshes in local millimetres. Run with python3 -m unittest discover -s tests."""
from collections import Counter
from contextlib import redirect_stdout
from io import StringIO
import json
import unittest

from scripts.roof_audit import audit, inspect_roof, triangles


A, B, C, D = (0, 0, 0), (0, 0, 4000), (4000, 0, 4000), (4000, 0, 0)
SQUARE = [(A, B, C), (A, C, D)]
INNER = [(1000, 0, 1000), (1000, 0, 3000), (3000, 0, 3000), (3000, 0, 1000)]
RING = []
WALLS = []
for i, p in enumerate(INNER):
    q = INNER[i-1]
    u, v = [A, B, C, D][i-1], [A, B, C, D][i]
    RING.extend([(u, v, p), (u, p, q)])
    WALLS.append((p, q, (p[0], -3000, p[2])))


def check(roofs, walls=()):
    counts = Counter()
    findings = []

    def report(level, kind, points, **details):
        findings.append((level, kind))

    inspect_roof(roofs, walls, counts, report)
    return counts, findings


class RoofTests(unittest.TestCase):
    def test_open_shelter_and_overhang(self):
        counts, findings = check(SQUARE)
        self.assertEqual(findings, [])
        self.assertEqual((counts['paired'], counts['shelter_rims']), (1, 1))
        counts, findings = check(SQUARE, WALLS)
        self.assertEqual(findings, [])
        self.assertEqual(counts['eaves'], 1)

    def test_courtyard_and_missing_patch(self):
        counts, findings = check(RING, WALLS)
        self.assertEqual(findings, [])
        self.assertEqual(counts['courtyard_rims'], 1)
        for walls in ([], WALLS[:-1]):
            self.assertEqual(check(RING, walls)[1], [('review', 'possible_hole')])

    def test_separate_roof_inside_outline(self):
        raised = tuple((x, 500, z) for x, _, z in INNER[:3])
        self.assertEqual(check(SQUARE + [raised])[1], [])

    def test_near_vertical_and_reversed(self):
        counts, findings = check([(A, B, (-10, 4000, 4000))])
        self.assertEqual(findings, [])
        self.assertEqual(counts['steep'], 1)
        self.assertEqual(check([(A, B, C), (A, D, C)])[1],
                         [('review', 'downward'), ('review', 'same_direction')])

    def test_area_and_coincident_faces(self):
        self.assertEqual(check([(A, B, A)])[1], [('confirmed', 'zero_area')])
        self.assertEqual(check([(A, (0, 0, 10), (19, 0, 0))])[1], [('review', 'tiny')])
        self.assertEqual(check([(A, (0, 0, 10), (20, 0, 0))])[1], [])
        self.assertEqual(check(SQUARE + [(B, C, A), (C, B, A)])[1],
                         [('confirmed', 'duplicate'), ('review', 'opposite_copy')])

    def test_crack_and_multiface_edge(self):
        for gap in (10, 11):
            findings = check([(A, B, C), ((0, gap, 0), (4000, gap, 4000), D)])[1]
            self.assertEqual(findings, [('review', 'near_seam')] if gap == 10 else [])
        findings = check(SQUARE + [(A, C, (0, 2000, 0))])[1]
        self.assertIn(('review', 'shared_by_many'), findings)
        self.assertIn(('review', 'branched_or_open'), findings)

    def test_packaged_offsets_and_millimetres(self):
        data = [0] * 9 + [-2239.9001, 2, 0, 0, 0, 4, 4, 0, 4]
        self.assertEqual(list(triangles(data, dict(firstVertex=3, vertexCount=3))),
                         [((-2239900, 2000, 0), B, C)])

    def test_report_location_and_building_isolation(self):
        buildings = [dict(id=name, meshes=dict(roofs=dict(firstVertex=start, vertexCount=size),
                                               walls=dict(firstVertex=0, vertexCount=0)))
                     for name, start, size in [('one', 0, 3), ('two', 3, 6), ('two-posts', 9, 0)]]
        output = StringIO()
        with redirect_stdout(output):
            audit(dict(origin=[2561200, 1204500, 429], buildings=buildings),
                  dict(roofs=[1, 2, 3, 1, 2, 4, 4, 2, 4] * 3, walls=[]))
        row, = [json.loads(line) for line in output.getvalue().splitlines() if line.startswith('{')]
        self.assertEqual((row['id'], row['original'], row['face']), ('two', 0, 1))
        self.assertEqual(row['ENH'], [2561201, 1204497, 431])
