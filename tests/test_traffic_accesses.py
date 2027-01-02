"""A street 100 m long with accesses on it. Run with python3 -m unittest discover -s tests."""
from contextlib import redirect_stdout
from importlib.util import module_from_spec, spec_from_file_location
from io import StringIO
from pathlib import Path
import unittest

from pyproj import Transformer

SPEC = spec_from_file_location('traffic_accesses', Path(__file__).parents[1] / 'scripts/traffic-accesses.py')
accesses = module_from_spec(SPEC)
SPEC.loader.exec_module(accesses)
CARS, BICYCLES, OUT, IN = accesses.CARS, accesses.BICYCLES, accesses.OUT, accesses.IN

UNPROJECT = Transformer.from_crs(2056, 4326, always_xy=True)
# Local centimetres: the street runs east from A to B through M.
PLACES = {1: (0, 0), 2: (5000, 0), 3: (10000, 0), 4: (5000, -800), 5: (5000, 900), 6: (5000, 200), 7: (2000, 0),
          8: (2000, 700), 9: (8000, 0), 10: (8000, 600)}
GRAPH = {'nodes': [[0, 0, ''], [10000, 0, '']],
         'ways': [[1, 'residential', 7, 1, 0, 0, 7, 1, 0, 0, 0, '', '', 0, [[0, 1, 7, 5000, 0]]]]}


def node(key, tags=None):
    x, z = PLACES[key]
    lon, lat = UNPROJECT.transform(2561200 + x / 100, 1204500 - z / 100)
    return {'type': 'node', 'id': key, 'lon': lon, 'lat': lat, 'tags': tags or {}}


def compiled(*ways):
    """Rows for service ways given as (id, nodes, extra tags)."""
    elements = [node(key) for key in PLACES]
    elements.append({'type': 'way', 'id': 1, 'nodes': [1, 7, 2, 9, 3], 'tags': {'highway': 'residential'}})
    for key, nodes, tags in ways:
        elements.append({'type': 'way', 'id': key, 'nodes': nodes,
                         'tags': {'highway': 'service', 'service': 'driveway', **tags}})
    out = StringIO()
    with redirect_stdout(out):
        rows = accesses.compile_accesses(GRAPH, {'elements': elements})
    return rows, out.getvalue()


class Accesses(unittest.TestCase):
    def test_an_access_is_open_both_ways_to_all_unless_tagged(self):
        rows, _ = compiled((20, [7, 8], {}))
        self.assertEqual(rows, [[1, accesses.DRIVE, 1, CARS | BICYCLES | OUT | IN, 2000, 0, 0, 700]])

    def test_every_spelling_of_one_way_is_read(self):
        # Node 7 is on the street: the points run from the street inwards.
        for value, flow in (('yes', IN), ('true', IN), ('1', IN), ('-1', OUT), ('no', IN | OUT), ('0', IN | OUT)):
            rows, _ = compiled((20, [7, 8], {'oneway': value}))
            self.assertEqual(rows[0][3] & (IN | OUT), flow, value)
        # The other way round, towards the street.
        rows, _ = compiled((20, [8, 7], {'oneway': 'yes'}))
        self.assertEqual(rows[0][3] & (IN | OUT), OUT)

    def test_an_access_across_the_street_has_an_arm_on_each_side(self):
        rows, _ = compiled((20, [4, 2, 5], {'oneway': 'yes'}))
        self.assertEqual(rows, [[1, 0, 1, CARS | BICYCLES | OUT, 5000, 0, 0, -800],
                                [1, 0, 1, CARS | BICYCLES | IN, 5000, 0, 0, 900]])
        # One arm too short to drive: the other still counts, and nothing is skipped.
        rows, report = compiled((20, [4, 2, 6], {}))
        self.assertEqual([row[4:] for row in rows], [[5000, 0, 0, -800]])
        self.assertIn('skipped {}', report)

    def test_who_may_use_it(self):
        for tags, users in (({'motor_vehicle': 'no'}, BICYCLES), ({'bicycle': 'no'}, CARS),
                            ({'vehicle': 'no', 'bicycle': 'yes'}, BICYCLES), ({'access': 'private'}, CARS | BICYCLES),
                            ({'motor_vehicle': 'no', 'motorcar': 'yes'}, CARS | BICYCLES)):
            rows, _ = compiled((20, [7, 8], tags))
            self.assertEqual(rows[0][3] & (CARS | BICYCLES), users, tags)

    def test_each_access_left_out_counts_once(self):
        _, report = compiled((20, [7, 8], {'vehicle': 'no'}), (21, [9, 10], {'access': 'no'}),
                             (22, [2, 6], {}), (23, [8, 10], {}))
        self.assertIn("0 accesses {} skipped {'closed': 2, 'shorter than 4 m': 1, 'not on a kept street': 1}", report)


if __name__ == '__main__':
    unittest.main()
