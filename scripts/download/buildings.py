"""Download the exact measured CityGML source used by the first scene."""
from raw_cache import cache_dir
import urllib.request

URL = 'https://data.geo.admin.ch/ch.swisstopo.swissbuildings3d_3_0/swissbuildings3d_3_0_2023_1164-21/swissbuildings3d_3_0_2023_1164-21_2056_5728.citygml.zip'
destination = cache_dir()/'buildings-1164-21.citygml.zip'
destination.parent.mkdir(parents=True, exist_ok=True)
if destination.exists():
    print('Already downloaded:', destination)
else:
    temporary = destination.with_suffix('.zip.part')
    urllib.request.urlretrieve(URL, temporary)
    temporary.replace(destination)
    print('Downloaded:', destination)
