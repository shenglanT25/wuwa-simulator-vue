# -*- coding: utf-8 -*-
"""生成 data/角色-官方面板.js（权威源，取自库街区官方 WIKI JSON 的 90 级 tab），
   并把官方值同步进 data/角色-面板.js 的 DATA_CHAR_DB（保留 k/elem/wt/role）。
   只依赖中文官方数据，不引入任何外文站点数值。
"""
import io, json, re, sys
sys.path.insert(0, r"C:\Users\MYW\Doubao\chats\2026-09-26\new-chat-2\鸣潮伤害模拟器\_scripts")
from check_panel_wiki import get_stats, pct_of, num_of

JP = r"C:\001-game-ww\鸣潮Wiki数据\角色_Characters.json"
D = r"C:\Users\MYW\Doubao\chats\2026-09-26\new-chat-2\鸣潮伤害模拟器\data"

data = json.load(io.open(JP, encoding="utf-8"))
off = {}
for k, v in data.items():
    if not (isinstance(v, dict) and v.get("name")):
        continue
    nm = v["name"].strip()
    st = get_stats(v)
    if not st:
        continue
    life, atk, def_ = num_of(st.get("基础生命")), num_of(st.get("基础攻击")), num_of(st.get("基础防御"))
    if life is None or life < 1000 or atk is None or atk < 100:
        continue          # 异常条目跳过，保留原值
    brk = {}
    bel = 0.0
    for kk, vv in st.items():
        if kk.endswith("伤害提升"):
            bel = pct_of(vv) or 0.0
        elif kk in ("攻击提升", "生命提升", "防御提升"):
            brk[kk] = pct_of(vv) or 0.0
    off[nm] = {
        "atk": int(atk), "life": int(life), "def": int(def_ if def_ is not None else 0),
        "crit": 0.05, "cdm": 1.5,
        "bCrit": round((pct_of(st.get("暴击率")) or 0.05) - 0.05, 4),
        "bCdm": 0.0, "bEl": bel,
        "bAtk": brk.get("攻击提升", 0.0),
        "bLife": brk.get("生命提升", 0.0),
        "bDef": brk.get("防御提升", 0.0),
    }

# 1) 写权威源
lines = ["// data/角色-官方面板.js",
         "// 权威数据源：库街区官方 WIKI（wiki.kurobbs.com）角色属性表的 90 级 tab",
         "// 由 _scripts/gen_official_panel.py 生成，勿手改",
         "window.OFFICIAL_CHAR_PANEL = {"]
for i, nm in enumerate(sorted(off)):
    d = off[nm]
    tail = "," if i < len(off) - 1 else ""
    lines.append('  "%s": %s%s' % (nm, json.dumps(d, ensure_ascii=False), tail))
lines.append("};")
io.open(D + r"\角色-官方面板.js", "w", encoding="utf-8", newline="\n").write("\n".join(lines) + "\n")
print("写出 角色-官方面板.js：%d 个角色" % len(off))

# 2) 同步进 DATA_CHAR_DB
src = io.open(D + r"\角色-面板.js", encoding="utf-8").read()
m = re.search(r"window\.DATA_CHAR_DB\s*=\s*(\[.*?\]);", src, flags=re.S)
db = json.loads(m.group(1))
changed = []
for x in db:
    nm = x["k"]
    o = off.get(nm)
    if not o:
        continue
    for k in ("atk", "life", "def", "crit", "cdm", "bAtk", "bEl", "bCrit", "bCdm"):
        if k in o and x.get(k) != o[k]:
            x[k] = o[k]
    if o.get("bLife"):
        x["bLife"] = o["bLife"]
    if o.get("bDef"):
        x["bDef"] = o["bDef"]
    changed.append(nm)
newjs = "window.DATA_CHAR_DB = " + json.dumps(db, ensure_ascii=False, separators=(",", ":")) + ";"
src = src[:m.start()] + newjs + src[m.end():]
io.open(D + r"\角色-面板.js", "w", encoding="utf-8", newline="\n").write(src)
print("同步 DATA_CHAR_DB：%d 个角色" % len(changed))
