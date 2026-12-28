"""Check the released flags against the FOEN grid or a local LV95 subset."""
import json
import sys
from collections import Counter
from forest_mix import DATA, conifer, sample

data = json.loads(DATA.read_text())
flags = data.pop('conifers')
shares = sample(data, *sys.argv[1:])
assert flags == data['conifers']
assert len(flags) == len(data['survey'])
assert not conifer(-128, 0, 0) and conifer(25, 0, 0) and not conifer(76, 0, 0)
assert {conifer(50, i, 0) for i in range(100)} == {True, False}
classes = Counter(sum(s > threshold for threshold in (-1, 25, 50, 75)) for s in shares)
print('No value, ≤25%, ≤50%, ≤75%, >75%:', [classes[i] for i in range(5)])
print(flags.count('1'), 'inferred conifers')
assert classes == dict(enumerate([7934, 6428, 5869, 9394, 28498]))
