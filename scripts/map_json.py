"""Write the map data one road and one terrain row per line.

Two people can then change different streets and let Git merge the files.
Run python3 scripts/map_json.py after editing either file by other means.
"""
import json
from pathlib import Path

FILES = ('geography.json', 'terrain-core.json')


def compact(value):
    return json.dumps(value, separators=(',', ':'))


def dumps(data):
    def member(key, value, columns=None):
        if key == 'terrain':
            body = ',\n'.join(member(k, v, value['columns']) for k, v in value.items())
            return f'{compact(key)}:{{\n{body}}}'
        if key == 'heights':
            rows = [compact(value[i:i + columns])[1:-1] for i in range(0, len(value), columns)]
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
