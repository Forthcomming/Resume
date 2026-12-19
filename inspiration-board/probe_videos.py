import urllib.request, re, sys

def probe(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    html = urllib.request.urlopen(req, timeout=20).read().decode("utf-8", "ignore")
    vids = re.findall(r'https?://[^"\'\s]+\.(?:mp4|webm|mov)[^"\'\s]*', html)
    print(url, "->", len(vids), "videos")
    seen = set()
    for v in vids:
        if v not in seen:
            seen.add(v)
            print(" ", v)
    print()

for u in sys.argv[1:]:
    try:
        probe(u)
    except Exception as e:
        print(u, "ERROR", e)
