# -*- coding: utf-8 -*-
import urllib.request, re, json, html as htmlmod

url = 'https://www.awwwards.com/sites/viewz'
req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
page = urllib.request.urlopen(req, timeout=25).read().decode('utf-8', 'ignore')

# all mp4-ish strings in page
mp4s = sorted(set(re.findall(r'[^"\'\s>]+\.mp4[^"\'\s>]*', page)))
print('raw mp4 mentions:', len(mp4s))
for m in mp4s[:12]:
    print(m[:160])

# inspect one collectable entry fully
m = re.search(r'data-collectable-model-value="([^"]+)"', page)
if m:
    data = json.loads(htmlmod.unescape(m.group(1)))
    print('--- one collectable item keys:')
    print(json.dumps(data, indent=1)[:800])
