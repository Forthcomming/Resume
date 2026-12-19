# -*- coding: utf-8 -*-
import json, os, urllib.request
from concurrent.futures import ThreadPoolExecutor

base = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(base, 'motion_data.json'), encoding='utf-8'))
missing = [x for x in d if not os.path.exists(os.path.join(base, x['file']))]

def fetch(x):
    dst = os.path.join(base, x['file'])
    req = urllib.request.Request(x['url'], headers={'User-Agent': 'Mozilla/5.0'})
    try:
        with urllib.request.urlopen(req, timeout=60) as r, open(dst, 'wb') as f:
            f.write(r.read())
        return (x['file'], os.path.getsize(dst))
    except Exception as e:
        return (x['file'], str(e))

with ThreadPoolExecutor(5) as ex:
    for file, res in ex.map(fetch, missing):
        print(file, res)
print('done')
