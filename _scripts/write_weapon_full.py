# -*- coding: utf-8 -*-
"""把 35 把（5★/4★）带 reso 的武器写入 data/武器-数据.js
   · DATA_WEAPON_DB2 = 35 条（含 reso）
   · DATA_WEAPON_DB  = 按类型分组（含 reso）
   · 10 把手写专武（DATA_WEAPONS）保留不动
"""
import io, json, os, re, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = ROOT
out = json.load(io.open(D + r"\_scripts\_weapon_full.json", encoding="utf-8"))

# DB2：扁平（n/t/s/w/k/v/reso）
db2 = [{"n": x["n"], "t": x["t"], "s": x["s"], "w": x["w"], "k": x["k"], "v": x["v"],
        "reso": x["reso"]} for x in out]

# DB：按类型分组
grouped = collections.OrderedDict()
for t in ["臂铠", "迅刀", "长刃", "音感仪", "佩枪"]:
    items = [{"n": x["n"], "s": x["s"], "w": x["w"], "k": x["k"], "v": x["v"],
              "reso": x["reso"]} for x in out if x["t"] == t]
    if items:
        grouped[t] = items

p = D + r"\data\武器-数据.js"
s = io.open(p, encoding="utf-8").read()


def replace_var(src, name, newval):
    m = re.search(r"window\." + name + r"\s*=\s*([\[{])", src)
    if not m:
        print("  !! %s 未找到" % name)
        return src
    i = m.start(1)
    dep = 0
    for j in range(i, len(src)):
        if src[j] in "[{":
            dep += 1
        elif src[j] in "]}":
            dep -= 1
            if dep == 0:
                break
    k = src.index(";", j)
    return src[:i] + json.dumps(newval, ensure_ascii=False, separators=(",", ":")) + src[k:]


s = replace_var(s, "DATA_WEAPON_DB", grouped)
s = replace_var(s, "DATA_WEAPON_DB2", db2)
io.open(p, "w", encoding="utf-8", newline="\n").write(s)

print("已写入 data/武器-数据.js")
print("  DB2 = %d 条（5★%d / 4★%d）" % (
    len(db2), sum(1 for x in db2 if x["s"] == 5), sum(1 for x in db2 if x["s"] == 4)))
print("  DB  = %d 类型 %s" % (len(grouped), {k: len(v) for k, v in grouped.items()}))
print("  含 reso 的条数 = %d" % sum(1 for x in db2 if x.get("reso")))
