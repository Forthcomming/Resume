# -*- coding: utf-8 -*-
"""Generate motion.html — browsable motion inspiration board with looping videos."""
import json, os

here = os.path.dirname(os.path.abspath(__file__))
items = json.load(open(os.path.join(here, "motion_data.json"), encoding="utf-8"))
# keep only clips that exist on disk
items = [it for it in items if os.path.exists(os.path.join(here, it["file"]))]

CATS = {
    "scroll": ("滚动叙事", "页面随滚动连续讲故事，元素被钉住、随进度演变"),
    "demo": ("产品即演示", "界面本身就是主角，滚动或交互驱动产品场景"),
    "transition": ("变形与过渡", "元素在状态间形变，而非生硬跳切"),
    "micro": ("微交互", "hover/光标级别的细腻反馈，质感来源"),
    "stack": ("堆叠与钉住", "卡片层叠、分步钉住，把长内容变成节奏"),
    "entrance": ("入场编排", "首屏/加载的出场戏，第一印象"),
}

def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")

cards = []
for i, it in enumerate(items):
    cat_label = CATS[it["cat"]][0]
    cards.append(
f'''<figure class="card" data-cat="{it['cat']}" data-id="{i}">
  <div class="vwrap">
    <video src="{it['file']}" autoplay muted loop playsinline></video>
    <button class="fav" data-id="{i}" title="收藏">&#9825;</button>
  </div>
  <figcaption>
    <span class="chip">{cat_label}</span>
    <strong>{esc(it['title'])}</strong>
    <a href="{it['src']}" target="_blank" rel="noopener">{esc(it['site'])} &#8599;</a>
  </figcaption>
</figure>''')

chips = "".join(f'<button class="filter" data-cat="{k}">{v[0]}</button>' for k, v in CATS.items())

sections = []
order = ["scroll", "demo", "transition", "micro", "stack", "entrance"]
for k in order:
    label, desc = CATS[k]
    group = "\n".join(c for c, it in zip(cards, items) if it["cat"] == k)
    if not group:
        continue
    sections.append(
f'<div class="catgroup" data-group="{k}"><div class="cathead"><b>{label}</b>{desc}</div><div class="grid">{group}</div></div>')

page = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>动效灵感板 · ResumeKit</title>
<style>
  * { margin: 0; box-sizing: border-box; }
  body { font-family: "PingFang SC", "Microsoft YaHei", system-ui, sans-serif; background: #F4F2FB; color: #1B1730; padding: 32px 24px 120px; }
  header { max-width: 1200px; margin: 0 auto 8px; }
  h1 { font-size: 26px; letter-spacing: -0.02em; }
  .sub { color: #6B6486; font-size: 14px; margin-top: 6px; line-height: 1.7; }
  .toolbar { max-width: 1200px; margin: 20px auto 28px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; position: sticky; top: 12px; z-index: 10; background: rgba(244,242,251,.9); backdrop-filter: blur(8px); padding: 8px 0; }
  .filter { border: 1px solid #DDD6F3; background: #fff; color: #4A4364; border-radius: 999px; padding: 7px 16px; font-size: 13px; cursor: pointer; transition: all .18s; }
  .filter:hover { border-color: #7C5CFC; color: #7C5CFC; }
  .filter.on { background: #7C5CFC; border-color: #7C5CFC; color: #fff; }
  .favtoggle { margin-left: auto; }
  .cathead { max-width: 1200px; margin: 34px auto 6px; font-size: 13px; color: #6B6486; }
  .cathead b { color: #1B1730; font-size: 15px; margin-right: 8px; }
  .grid { max-width: 1200px; margin: 14px auto 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 18px; }
  .card { background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 1px 3px rgba(42,29,94,.06); transition: transform .25s, box-shadow .25s; }
  .card:hover { transform: translateY(-4px); box-shadow: 0 16px 40px rgba(42,29,94,.14); }
  .vwrap { position: relative; background: #0e0b1c; aspect-ratio: 16/10; }
  video { width: 100%; height: 100%; object-fit: cover; display: block; cursor: pointer; }
  .fav { position: absolute; top: 10px; right: 10px; width: 32px; height: 32px; border-radius: 50%; border: none; background: rgba(255,255,255,.9); font-size: 16px; cursor: pointer; color: #7C5CFC; transition: transform .15s; line-height: 1; }
  .fav:hover { transform: scale(1.15); }
  .fav.on { background: #7C5CFC; color: #fff; }
  figcaption { padding: 12px 14px 14px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  figcaption strong { font-size: 13.5px; flex: 1; min-width: 120px; }
  figcaption a { font-size: 12px; color: #7C5CFC; text-decoration: none; }
  .chip { font-size: 11px; background: #EAE6F8; color: #5638c9; border-radius: 999px; padding: 3px 9px; white-space: nowrap; }
  .hidden { display: none !important; }
  .lightbox { position: fixed; inset: 0; background: rgba(20,14,40,.88); display: none; align-items: center; justify-content: center; z-index: 50; cursor: zoom-out; }
  .lightbox.open { display: flex; }
  .lightbox video { width: min(1060px, 92vw); height: auto; max-height: 86vh; border-radius: 12px; cursor: default; }
</style>
</head>
<body>
<header>
  <h1>动效灵感板</h1>
  <p class="sub">__COUNT__ 段真实动画片段，全部来自 Awwwards 获奖/提名站，已下载到本地循环播放。<br>
  点 &#9825; 收藏让你心动的手法 &rarr; 告诉我编号或截图，我照着落地。点视频可放大。来源链接可跳到原站页看完整效果。</p>
</header>
<div class="toolbar">
  <button class="filter on" data-cat="all">全部</button>
  __CHIPS__
  <button class="filter favtoggle" id="favonly">只看收藏</button>
</div>
__SECTIONS__
<div class="lightbox" id="lb"><video id="lbv" muted loop autoplay playsinline controls></video></div>
<script>
const favs = new Set(JSON.parse(localStorage.getItem('motionFavs') || '[]'));
let favOnly = false, cat = 'all';
function paint() {
  document.querySelectorAll('.card').forEach(c => {
    const id = c.dataset.id;
    const isFav = favs.has(id);
    c.querySelector('.fav').classList.toggle('on', isFav);
    c.querySelector('.fav').innerHTML = isFav ? '&#9829;' : '&#9825;';
    const show = (cat === 'all' || c.dataset.cat === cat) && (!favOnly || isFav);
    c.classList.toggle('hidden', !show);
  });
  document.querySelectorAll('.catgroup').forEach(g => {
    g.classList.toggle('hidden', ![...g.querySelectorAll('.card')].some(c => !c.classList.contains('hidden')));
  });
}
document.querySelectorAll('.fav').forEach(b => b.addEventListener('click', e => {
  e.stopPropagation();
  const id = b.dataset.id;
  favs.has(id) ? favs.delete(id) : favs.add(id);
  localStorage.setItem('motionFavs', JSON.stringify([...favs]));
  paint();
}));
document.querySelectorAll('.filter[data-cat]').forEach(b => b.addEventListener('click', () => {
  cat = b.dataset.cat; favOnly = false;
  document.querySelectorAll('.filter').forEach(x => x.classList.remove('on'));
  b.classList.add('on');
  paint();
}));
document.getElementById('favonly').addEventListener('click', function() {
  favOnly = !favOnly; this.classList.toggle('on', favOnly);
  if (favOnly) document.querySelectorAll('.filter[data-cat]').forEach(x => x.classList.remove('on'));
  paint();
});
const lb = document.getElementById('lb'), lbv = document.getElementById('lbv');
document.querySelectorAll('.vwrap video').forEach(v => v.addEventListener('click', () => {
  lbv.src = v.getAttribute('src'); lbv.play(); lb.classList.add('open');
}));
lb.addEventListener('click', () => { lb.classList.remove('open'); lbv.pause(); lbv.removeAttribute('src'); lbv.load(); });
paint();
</script>
</body>
</html>
"""

page = page.replace("__COUNT__", str(len(items))).replace("__CHIPS__", chips).replace("__SECTIONS__", "\n".join(sections))
with open(os.path.join(here, "motion.html"), "w", encoding="utf-8") as f:
    f.write(page)
print("motion.html written,", len(items), "clips")
