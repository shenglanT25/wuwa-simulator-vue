# -*- coding: utf-8 -*-
"""全量校验 DATA_CHAR_DB vs 官方 Wiki JSON（取 90 级 tab）。"""
import io, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from check_panel_wiki import get_stats, pct_of, num_of, load_js

_EXT = os.environ.get("WW_EXT_ROOT")


def _ext_root():
    p = _EXT or os.environ.get("WW_EXT_ROOT")
    if not p:
        raise SystemExit("需设置 WW_EXT_ROOT 指向外部数据根（其下应有 鸣潮Wiki数据 / 鸣潮wiki目录 / 数据-新）")
    return p


JP = os.path.join(_ext_root(), "鸣潮Wiki数据", "角色_Characters.json")
data = json.load(io.open(JP, encoding="utf-8"))
byname = {}
for k, v in data.items():
    if isinstance(v, dict) and v.get("name"):
        byname[v["name"].strip()] = v
js = load_js()

rows = []
nojson = []
for nm, d in js.items():
    node = byname.get(nm)
    if node is None:
        nojson.append(nm)
        continue
    st = get_stats(node)
    if not st:
        nojson.append(nm + "(无表)")
        continue
    exp = {
        "atk": num_of(st.get("基础攻击")),
        "life": num_of(st.get("基础生命")),
        "def": num_of(st.get("基础防御")),
        "crit": 0.05,
        "cdm": 1.5,
        "bCrit": (pct_of(st.get("暴击率")) or 0.05) - 0.05,
    }
    for k, v in st.items():
        if k.endswith("伤害提升"):
            exp["bEl"] = pct_of(v)
    diffs = []
    for k in ("atk", "life", "def", "crit", "cdm", "bCrit", "bEl"):
        e = exp.get(k)
        c = d.get(k)
        if e is None:
            continue
        if c is None or abs(float(c) - float(e)) > 0.005:
            diffs.append("%s: js=%s json=%s" % (k, c, e))
    rows.append((nm, diffs))

print("== 有差异（%d 个角色）==" % len([r for r in rows if r[1]]))
for nm, diffs in rows:
    if diffs:
        print("  %-16s %s" % (nm, " | ".join(diffs)))
print()
print("== 一致（%d 个）==" % len([r for r in rows if not r[1]]))
print("   " + ", ".join(r[0] for r in rows if not r[1]))
print()
print("== JSON 里没有 / 无表（%d）==" % len(nojson))
print("   " + ", ".join(nojson))
