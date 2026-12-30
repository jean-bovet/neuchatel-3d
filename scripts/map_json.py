"""Write the map data one road, part of a terrain row or a few trees per line.

Two people can then change different streets and let Git merge the files.
Run python3 scripts/map_json.py after editing one by other means.
"""
import json
from pathlib import Path

FILES = ('geography.json', 'terrain-core.json', 'vegetation.json')


def compact(value):
    return json.dumps(value, separators=(',', ':'))


def dumps(data):
    def member(key, value, columns=None):
        if key == 'terrain':
            body = ',\n'.join(member(k, v, value['columns']) for k, v in value.items())
            return f'{compact(key)}:{{\n{body}}}'
        if key in ('heights', 'waterMask'):
            # Restart at each northing. The centre has 501 heights across.
            step = 51 if key == 'heights' and 'roads' not in data else columns
            rows = [compact(value[j:min(j + step, i + columns)])[1:-1]
                    for i in range(0, len(value), columns)
                    for j in range(i, i + columns, step)]
        elif key == 'survey':
            # A line ends after a radius that divides by 0.4 m. With a fixed
            # count, one added tree would shift every line below it.
            rows = ['']
            for tree in value:
                rows[-1] += compact(tree)+','
                if round(tree[-1]*10) % 4 == 0:
                    rows.append('')
            rows = [row[:-1] for row in rows if row]
        elif isinstance(value, list) and value and isinstance(value[0], (dict, list)):
            rows = [compact(v) for v in value]
        else:
            return f'{compact(key)}:{compact(value)}'
        return f'{compact(key)}:[\n' + ',\n'.join(rows) + ']'
    return '{' + ',\n'.join(member(k, v) for k, v in data.items()) + '}\n'


if __name__ == '__main__':
    folder = Path(__file__).resolve().parents[1] / 'public/data'
    for name in FILES:
        path = folder / name
        text = path.read_text()
        data = json.loads(text)
        result = dumps(data)
        assert json.loads(result) == data
        if result != text:
            path.write_text(result)
            print('Reformatted', name)
