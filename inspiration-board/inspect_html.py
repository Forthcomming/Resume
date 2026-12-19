import urllib.request, re

url = "https://www.awwwards.com/sites/inkwell"
req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
html = urllib.request.urlopen(req, timeout=20).read().decode("utf-8", "ignore")
i = html.find("68126ff5683c0474536052.mp4")
print(html[max(0, i - 1200):i + 200])
