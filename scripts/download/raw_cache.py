"""Keep regional source tiles outside the site and checkout."""
import os
from pathlib import Path


def cache_dir(name=''):
    root = Path(__file__).resolve().parents[2]
    base = Path(os.environ.get('NEUCHATEL_CACHE', Path.home() / '.cache' / 'neuchatel-3d'))
    target = (base.expanduser() / name).resolve()
    if target.is_relative_to(root) or any((p / '.git').exists() for p in (target, *target.parents)):
        raise ValueError('Choose NEUCHATEL_CACHE outside any checkout')
    return target
