# -*- coding: utf-8 -*-
import urllib.request, re

url = 'https://www.awwwards.com/sites/dayos'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
page = urllib.request.urlopen(req, timeout=25).read().decode('utf-8', 'ignore')
mp4s = sorted(set(re.findall(r'https://assets\.awwwards\.com/awards/[^"\'\s>]+\.mp4', page)))
for m in mp4s:
    print(m)
