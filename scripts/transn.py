"""Extract scheduled transN calls in the terrain core from Swiss GTFS Static."""
import argparse
import csv
import hashlib
import io
import json
from collections import defaultdict
from datetime import datetime, timedelta
from pathlib import Path
from zipfile import ZipFile

from pyproj import Transformer

DATA = Path(__file__).resolve().parents[1] / 'public/data'
SHA = '65a4dfc45cb14dbe3e2aeef99b71c26fb99d40f5371f433b1cf704e0760380b4'


def rows(feed, name):
    with feed.open(name + '.txt') as raw:
        yield from csv.DictReader(io.TextIOWrapper(raw, encoding='utf-8-sig', newline=''))


def date(value):
    return datetime.strptime(value, '%Y%m%d').date()


def seconds(value):
    h, m, s = map(int, value.split(':'))
    return h * 3600 + m * 60 + s


def calendars(feed, first, last, services):
    days = [first + timedelta(days=i) for i in range((last - first).days + 1)]
    flags = {key: ['0'] * len(days) for key in services}
    weekdays = 'monday tuesday wednesday thursday friday saturday sunday'.split()
    for row in rows(feed, 'calendar'):
        key = row['service_id']
        if key in flags:
            start, end = date(row['start_date']), date(row['end_date'])
            flags[key] = [row[weekdays[d.weekday()]] if start <= d <= end else '0' for d in days]
    for row in rows(feed, 'calendar_dates'):
        key = row['service_id']
        if key in flags:
            day = date(row['date'])
            if first <= day <= last:
                flags[key][(day - first).days] = {'1': '1', '2': '0'}[row['exception_type']]
    return {key: ''.join(flags[key]) for key in sorted(flags)}


def read_calls(feed, trips):
    # The nationwide table is over 1.7 GB. Filter on its quoted first field
    # before parsing the matching CSV records. Check the layout on refresh.
    ids = {f'"{key}"'.encode() for key in trips}
    calls = defaultdict(list)
    with feed.open('stop_times.txt') as stream:
        header = stream.readline().decode('utf-8-sig').strip().split(',')
        if header[:5] != ['trip_id', 'arrival_time', 'departure_time', 'stop_id', 'stop_sequence']:
            raise ValueError(header)
        selected = (line.decode() for line in stream if line.partition(b',')[0] in ids)
        for key, arr, dep, stop, seq, *_ in csv.reader(selected):
            calls[key].append((int(seq), stop, seconds(arr), seconds(dep)))
    if calls.keys() != trips.keys():
        raise ValueError('Missing transN calls')
    return calls


def extract(feed, digest):
    core = json.loads((DATA / 'terrain-core.json').read_text())
    east, north, _ = core['origin']
    t = core['terrain']
    x0, z0 = t['minX'], t['minZ']
    x1, z1 = x0 + t['width'], z0 + t['depth']
    info = next(rows(feed, 'feed_info'))
    first, last = date(info['feed_start_date']), date(info['feed_end_date'])
    agencies = {r['agency_id'] for r in rows(feed, 'agency')
                if 'transn.ch' in r['agency_url'] or 'TRN (' in r['agency_name']
                or 'Transports Publics Neuchâtelois' in r['agency_name']}
    routes = {r['route_id']: r['route_short_name'] for r in rows(feed, 'routes')
              if r['agency_id'] in agencies and int(r['route_type']) in (3, 11, *range(700, 801))}
    trips = {r['trip_id']: r for r in rows(feed, 'trips') if r['route_id'] in routes}
    if any(r['trip_id'] in trips for r in rows(feed, 'frequencies')):
        raise ValueError('Expand frequency service before importing this edition')
    calls = read_calls(feed, trips)
    used = {stop for trip in calls.values() for _, stop, _, _ in trip}
    project = Transformer.from_crs(4326, 2056, always_xy=True)
    stops = {}
    for r in rows(feed, 'stops'):
        key = r['stop_id']
        if key in used:
            e, n = project.transform(float(r['stop_lon']), float(r['stop_lat']))
            x, z = round(e - east, 2), round(north - n, 2)
            stops[key] = dict(name=r['stop_name'], platform=r['platform_code'], x=x, z=z,
                              inside=x0 <= x <= x1 and z0 <= z <= z1)

    patterns = defaultdict(list)
    services, keep = set(), set()
    for key, trip in trips.items():
        ordered = sorted(calls[key])
        if not any(stops[c[1]]['inside'] for c in ordered):
            continue
        # Keep one timing anchor beyond either edge, never bridge an excursion.
        for i, (_, stop, arr, _) in enumerate(ordered):
            if not stops[stop]['inside'] or (i and stops[ordered[i-1][1]]['inside']):
                continue
            j = i + 1
            while j < len(ordered) and stops[ordered[j][1]]['inside']:
                j += 1
            segment = ordered[max(0, i-1):j+1]
            base = segment[0][2]
            offsets = tuple((s, a-base, d-base) for _, s, a, d in segment)
            keep.update(s for s, _, _ in offsets)
            service = trip['service_id']
            services.add(service)
            identity = (routes[trip['route_id']], int(trip['direction_id']), trip['trip_headsign'], offsets)
            patterns[identity].append((base, service, key))
    masks = calendars(feed, first, last, services)
    return dict(source='https://opentransportdata.swiss', processedBy='Neuchâtel 3D',
                version=info['feed_version'], sha256=digest, first=str(first), last=str(last),
                bounds=[x0, z0, x1, z1], stops={k: stops[k] for k in sorted(keep)}, calendars=masks,
                patterns=[dict(line=line, direction=direction, destination=head, calls=offsets,
                               runs=sorted(patterns[line, direction, head, offsets]))
                          for line, direction, head, offsets in sorted(patterns)])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path)
    parser.add_argument('--sha256', default=SHA)
    parser.add_argument('--output', type=Path, default=DATA / 'transn.json')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with args.archive.open('rb') as src:
        digest = hashlib.file_digest(src, 'sha256').hexdigest()
    if digest != args.sha256:
        raise ValueError(f'Unexpected feed digest {digest}')
    with ZipFile(args.archive) as archive:
        data = extract(archive, digest)
    target = args.output
    body = json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n'
    if args.check:
        if target.read_bytes() != body.encode():
            raise ValueError('Regenerated timetable differs')
    else:
        target.write_bytes(body.encode())
    print(data['version'], len(data['patterns']), 'patterns,', len(body.encode()), 'bytes')
