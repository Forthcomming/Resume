# -*- coding: utf-8 -*-
import json, io, os

base = os.path.dirname(os.path.abspath(__file__))
data = json.load(io.open(os.path.join(base, "data.json"), encoding="utf-8"))

# detect actual extension per id
exts = {}
for f in os.listdir(os.path.join(base, "img")):
    stem, ext = os.path.splitext(f)
    exts[stem] = ext

items = []
for it in data["items"]:
    ext = exts.get(it["id"], ".png")
    it["local"] = "img/" + it["id"] + ext
    items.append(it)

groups = data["groups"]
order = ["R", "E", "D", "P"]

group_desc = {
    "R": "同类产品在怎么做 —— 注意哪些看起来「模板感」，哪些有记忆点",
    "E": "方向 A 候选：衬线标题、细线、大留白、纸张感",
    "D": "方向 B 候选：深色底、单色高光、等宽字体细节",
    "P": "真实上线产品的气质参照",
}

html_items = ""
for g in order:
    gitems = [i for i in items if i["group"] == g]
    if not gitems:
        continue
    html_items += f'<section id="g{g}"><h2><span class="gnum">{g}</span>{groups[g]}<small>{group_desc.get(g,"")}</small></h2><div class="grid">'
    for it in gitems:
        html_items += f'''<figure class="card" data-id="{it['id']}">
  <div class="imgwrap"><img loading="lazy" src="{it['local']}" alt="{it['title']}" onclick="openLB(this)"></div>
  <figcaption>
    <button class="fav" onclick="toggleFav('{it['id']}',this)" title="收藏">&#9825;</button>
    <span class="t">{it['title']}</span>
    <a href="{it['url']}" target="_blank" rel="noopener">来源&#8599;</a>
  </figcaption>
</figure>'''
    html_items += "</div></section>"

items_json = json.dumps([{"id": i["id"], "title": i["title"]} for i in items], ensure_ascii=False)

page = f'''<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ResumeKit 视觉灵感板</title>
<style>
  :root {{ --ink:#181610; --paper:#faf8f4; --line:#e5e0d6; --accent:#c8391f; }}
  * {{ margin:0; padding:0; box-sizing:border-box; }}
  body {{ background:var(--paper); color:var(--ink); font-family:"Georgia","Songti SC","SimSun",serif; padding:0 32px 120px; }}
  header {{ padding:56px 0 24px; border-bottom:1px solid var(--ink); margin-bottom:8px; }}
  header h1 {{ font-size:34px; font-weight:400; letter-spacing:.02em; }}
  header p {{ margin-top:10px; font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif; font-size:13px; color:#6b6558; line-height:1.8; }}
  nav {{ position:sticky; top:0; z-index:10; background:var(--paper); padding:14px 0; border-bottom:1px solid var(--line); display:flex; gap:8px; align-items:center; flex-wrap:wrap; font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif; }}
  nav a, nav button {{ font-size:12px; letter-spacing:.08em; padding:6px 14px; border:1px solid var(--line); border-radius:999px; text-decoration:none; color:var(--ink); background:#fff; cursor:pointer; }}
  nav a:hover, nav button:hover {{ border-color:var(--ink); }}
  nav .favcount {{ margin-left:auto; font-size:12px; color:var(--accent); }}
  section {{ margin-top:48px; }}
  h2 {{ font-size:20px; font-weight:400; margin-bottom:20px; display:flex; align-items:baseline; gap:12px; flex-wrap:wrap; }}
  h2 .gnum {{ font-family:-apple-system,sans-serif; font-size:11px; letter-spacing:.15em; border:1px solid var(--ink); padding:2px 8px; border-radius:999px; }}
  h2 small {{ font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif; font-size:12px; color:#8a8375; font-weight:400; }}
  .grid {{ display:grid; grid-template-columns:repeat(auto-fill,minmax(300px,1fr)); gap:24px; }}
  .card {{ background:#fff; border:1px solid var(--line); border-radius:4px; overflow:hidden; transition:transform .18s ease, box-shadow .18s ease, opacity .3s; }}
  .card:hover {{ transform:translateY(-3px); box-shadow:0 12px 32px rgba(24,22,16,.10); }}
  .imgwrap {{ aspect-ratio:4/3; overflow:hidden; background:#eee; cursor:zoom-in; }}
  .imgwrap img {{ width:100%; height:100%; object-fit:cover; display:block; transition:transform .3s ease; }}
  .imgwrap:hover img {{ transform:scale(1.03); }}
  figcaption {{ display:flex; align-items:center; gap:10px; padding:10px 14px; font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif; }}
  .t {{ font-size:13px; flex:1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }}
  figcaption a {{ font-size:11px; color:#8a8375; text-decoration:none; }}
  figcaption a:hover {{ color:var(--accent); }}
  .fav {{ border:none; background:none; font-size:18px; cursor:pointer; color:#c9c2b4; line-height:1; padding:2px; }}
  .fav.on {{ color:var(--accent); }}
  .card.isfav {{ outline:2px solid var(--accent); outline-offset:-2px; }}
  body.onlyfav .card:not(.isfav) {{ display:none; }}
  #lb {{ position:fixed; inset:0; background:rgba(24,22,16,.92); z-index:100; display:none; align-items:center; justify-content:center; cursor:zoom-out; }}
  #lb img {{ max-width:92vw; max-height:92vh; box-shadow:0 24px 80px rgba(0,0,0,.5); }}
  #lb.open {{ display:flex; }}
  #compare {{ position:fixed; bottom:20px; left:50%; transform:translateX(-50%); z-index:50; background:var(--ink); color:var(--paper); padding:10px 20px; border-radius:999px; font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif; font-size:12px; display:none; gap:14px; align-items:center; }}
  #compare.show {{ display:flex; }}
  #compare button {{ background:var(--accent); border:none; color:#fff; padding:5px 14px; border-radius:999px; cursor:pointer; font-size:12px; }}
  #cmp {{ position:fixed; inset:0; background:var(--paper); z-index:90; display:none; overflow:auto; padding:32px; }}
  #cmp.open {{ display:block; }}
  #cmp .row {{ display:flex; gap:16px; flex-wrap:wrap; }}
  #cmp .row img {{ flex:1 1 300px; max-width:48%; border:1px solid var(--line); }}
  #cmp .close {{ position:fixed; top:20px; right:24px; z-index:95; background:var(--ink); color:#fff; border:none; padding:8px 18px; border-radius:999px; cursor:pointer; }}
</style>
</head>
<body>
<header>
  <h1>ResumeKit 视觉灵感板</h1>
  <p>用法：点 ♡ 收藏你喜欢的（可多个，存在本地浏览器）→ 点「只看收藏」集中对比 → 点图片放大。看完告诉我你收藏了哪几张、喜欢它们什么，我们以此为方向打磨。</p>
</header>
<nav>
  <a href="#gR">竞品</a><a href="#gE">Editorial 编辑风</a><a href="#gD">Dark 暗色风</a>
  <button onclick="document.body.classList.toggle('onlyfav');this.textContent=document.body.classList.contains('onlyfav')?'查看全部':'只看收藏'">只看收藏</button>
  <button onclick="openCompare()">对比收藏</button>
  <span class="favcount" id="favcount"></span>
</nav>
{html_items}
<div id="lb" onclick="this.classList.remove('open')"><img id="lbimg"></div>
<div id="cmp"><button class="close" onclick="document.getElementById('cmp').classList.remove('open')">关闭对比</button><div class="row" id="cmprow"></div></div>
<script>
var ITEMS = {items_json};
var KEY='inspiration-favs-v1';
function favs(){{ try{{return JSON.parse(localStorage.getItem(KEY))||[]}}catch(e){{return[]}} }}
function save(f){{ localStorage.setItem(KEY,JSON.stringify(f)); }}
function toggleFav(id,btn){{
  var f=favs(); var i=f.indexOf(id);
  if(i>=0)f.splice(i,1); else f.push(id);
  save(f); render();
}}
function render(){{
  var f=favs();
  document.querySelectorAll('.card').forEach(function(c){{
    var on=f.indexOf(c.dataset.id)>=0;
    c.classList.toggle('isfav',on);
    var b=c.querySelector('.fav');
    b.classList.toggle('on',on);
    b.innerHTML=on?'&#9829;':'&#9825;';
  }});
  document.getElementById('favcount').textContent = f.length?('已收藏 '+f.length+' 张'):'';
}}
function openLB(img){{ var lb=document.getElementById('lb'); document.getElementById('lbimg').src=img.src; lb.classList.add('open'); }}
function openCompare(){{
  var f=favs(); if(!f.length){{alert('先收藏几张再来对比');return;}}
  var row=document.getElementById('cmprow'); row.innerHTML='';
  f.forEach(function(id){{
    var card=document.querySelector('.card[data-id="'+id+'"] img');
    if(card){{ var im=document.createElement('img'); im.src=card.src; row.appendChild(im); }}
  }});
  document.getElementById('cmp').classList.add('open');
}}
document.addEventListener('keydown',function(e){{ if(e.key==='Escape'){{document.getElementById('lb').classList.remove('open');document.getElementById('cmp').classList.remove('open');}} }});
render();
</script>
</body>
</html>'''

io.open(os.path.join(base, "index.html"), "w", encoding="utf-8").write(page)
print("written", len(page))
