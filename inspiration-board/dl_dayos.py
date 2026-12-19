# -*- coding: utf-8 -*-
import json, os, urllib.request
from concurrent.futures import ThreadPoolExecutor

base = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(base, 'motion_data.json'), encoding='utf-8'))
missing = [x for x in d if not os.path.exists(os.path.join(base, x['file']))]

def fetch(x):
    dst = os.path.join(base, x['file'])
    parts = x['url'].split('/')
    i = parts.index('element')
    url = '/'.join(parts[:i+1] + ['2025', '05', parts[-1]])
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    try:
        with urllib.request.urlopen(req, timeout=60) as r, open(dst, 'wb') as f:
            f.write(r.read())
        sz = os.path.getsize(dst)
        if sz < 20000:
            os.remove(dst)
            return (x['file'], 'too small, removed')
        x['url'] = url
        return (x['file'], sz)
    except Exception as e:
        return (x['file'], str(e))

with ThreadPoolExecutor(4) as ex:
    for file, res in ex.map(fetch, missing):
        print(file, res)

json.dump(d, open(os.path.join(base, 'motion_data.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('done')
