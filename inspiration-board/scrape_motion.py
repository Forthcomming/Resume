"""Scrape Awwwards element videos (mp4) with their technique titles per site."""
import urllib.request, re, json, html as htmlmod, sys

def scrape(site_url):
    req = urllib.request.Request(site_url, headers={"User-Agent": "Mozilla/5.0"})
    page = urllib.request.urlopen(req, timeout=25).read().decode("utf-8", "ignore")
    # pairs: collectableImage (mp4) + collectableTitle inside data-collectable-model-value
    items = []
    for m in re.finditer(r'data-collectable-model-value="([^"]+)"', page):
        try:
            data = json.loads(htmlmod.unescape(m.group(1)))
        except Exception:
            continue
        img = data.get("collectableImage", "")
        title = data.get("collectableTitle", "")
        if img.endswith(".mp4") and "blank" not in img:
            items.append({"title": title, "path": img})
    # resolve to full urls, dedupe
    out, seen = [], set()
    for it in items:
        url = "https://assets.awwwards.com/awards/" + it["path"] if not it["path"].startswith("http") else it["path"]
        if url not in seen:
            seen.add(url)
            out.append({"title": it["title"], "url": url})
    # site title
    mt = re.search(r"<title>(.*?)</title>", page, re.S)
    return (mt.group(1).strip() if mt else site_url), out

if __name__ == "__main__":
    for u in sys.argv[1:]:
        try:
            title, items = scrape(u)
            print(u)
            print("  site:", title, "| clips:", len(items))
            for it in items:
                print("   -", it["title"], "|", it["url"].rsplit("/", 1)[-1])
        except Exception as e:
            print(u, "ERROR", e)
