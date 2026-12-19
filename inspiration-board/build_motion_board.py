"""Download curated Awwwards motion clips and build motion.html board."""
import urllib.request, os, json

BASE = "https://assets.awwwards.com/awards/element/"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "motion")
os.makedirs(OUT, exist_ok=True)

# (category, site, title, awwwards_path, site_url)
CLIPS = [
    # 滚动叙事
    ("scroll", "Inkwell", "Interactive Scrolling", "2025/04/68126f636ac6e808012276.mp4", "https://www.awwwards.com/sites/inkwell"),
    ("scroll", "Dayos", "Storytelling", "2025/04/681ba0b62a162354629500.mp4", "https://www.awwwards.com/sites/dayos"),
    ("scroll", "Dayos", "Scroll-scrubbed video", "2025/04/681ba04b4dc5b012767969.mp4", "https://www.awwwards.com/sites/dayos"),
    ("scroll", "Superpower", "Timeline", "2024/06/66622afaa859d578572569.mp4", "https://www.awwwards.com/sites/superpower"),
    ("scroll", "Bright Biotech", "Interactive Scrolling Story", "2025/06/68503253eee17730359234.mp4", "https://www.awwwards.com/sites/bright-biotech"),
    # 产品即演示
    ("demo", "Viewz", "Scroll-driven product scenes", "2025/06/6af40958762c0471087851.mp4", "https://www.awwwards.com/sites/viewz"),
    ("demo", "Viewz", "Role switcher: content swaps by persona", "2025/06/6af40e9fcd73d033594777.mp4", "https://www.awwwards.com/sites/viewz"),
    ("demo", "Viewz", "Product cards build up on scroll", "2025/06/6af40ecfb41b5345081056.mp4", "https://www.awwwards.com/sites/viewz"),
    ("demo", "Superpower", "iPad Product", "2024/06/6662276b22f7f989456559.mp4", "https://www.awwwards.com/sites/superpower"),
    # 变形与过渡
    ("transition", "Inkwell", "3D Transition", "2025/04/68126ff5683c0474536052.mp4", "https://www.awwwards.com/sites/inkwell"),
    ("transition", "Dayos", "Form Transition", "2025/04/681ba048d0f34530505166.mp4", "https://www.awwwards.com/sites/dayos"),
    ("transition", "Bright Biotech", "Story Transitions", "2025/05/682e0744216e8536153196.mp4", "https://www.awwwards.com/sites/bright-biotech"),
    # 微交互
    ("micro", "Inkwell", "Micro Interaction on Headline", "2025/04/6812707ce216b064363002.mp4", "https://www.awwwards.com/sites/inkwell"),
    ("micro", "Inkwell", "Hover Effect", "2025/04/68126f3214b5a934765582.mp4", "https://www.awwwards.com/sites/inkwell"),
    ("micro", "MindMarket", "Playful hover interaction", "2025/11/6926686395bc4350807217.mp4", "https://www.awwwards.com/sites/mindmarket"),
    ("micro", "Bright Biotech", "Animated Icons", "2025/06/684afd1ec61b6670237054.mp4", "https://www.awwwards.com/sites/bright-biotech"),
    ("micro", "Bright Biotech", "Menu Interaction", "2025/06/684afa3510d95703577691.mp4", "https://www.awwwards.com/sites/bright-biotech"),
    # 堆叠与钉住
    ("stack", "MindMarket", "Cards stack on scroll", "2025/11/692668ab4a2ff293512223.mp4", "https://www.awwwards.com/sites/mindmarket"),
    ("stack", "Viewz", "Three-step migration stepper", "2025/06/6af40ec9d20d1247482546.mp4", "https://www.awwwards.com/sites/viewz"),
    ("stack", "Viewz", "Cinematic pinned hero", "2025/06/6af40ed7ac88d300016756.mp4", "https://www.awwwards.com/sites/viewz"),
    # 入场
    ("entrance", "Dayos", "Header", "2025/04/681ba04662e1b746444490.mp4", "https://www.awwwards.com/sites/dayos"),
    ("entrance", "Inkwell", "Loading Animation", "2025/04/68126ed5ecd8e400501889.mp4", "https://www.awwwards.com/sites/inkwell"),
    ("entrance", "Bright Biotech", "Splash Mission Header", "2025/06/6850339de3ab0518168439.mp4", "https://www.awwwards.com/sites/bright-biotech"),
]

# fix superpower paths: they were 2024/06? actual path from scrape: element/2024/06? verify below
items = []
for cat, site, title, path, siteurl in CLIPS:
    fname = path.rsplit("/", 1)[-1]
    url = BASE + path
    local = os.path.join(OUT, fname)
    items.append({"cat": cat, "site": site, "title": title, "file": "motion/" + fname, "src": siteurl, "url": url})

# download
ok, fail = 0, []
for it in items:
    local = os.path.join(OUT, it["file"].rsplit("/", 1)[-1])
    if os.path.exists(local) and os.path.getsize(local) > 10000:
        ok += 1
        continue
    try:
        req = urllib.request.Request(it["url"], headers={"User-Agent": "Mozilla/5.0"})
        data = urllib.request.urlopen(req, timeout=60).read()
        with open(local, "wb") as f:
            f.write(data)
        ok += 1
        print("ok", it["file"], len(data) // 1024, "KB")
    except Exception as e:
        fail.append((it["file"], str(e)))
        print("FAIL", it["file"], e)

with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "motion_data.json"), "w", encoding="utf-8") as f:
    json.dump(items, f, ensure_ascii=False, indent=1)
print("done", ok, "ok,", len(fail), "failed")
