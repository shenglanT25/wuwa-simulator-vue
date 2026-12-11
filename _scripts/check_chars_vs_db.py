# -*- coding: utf-8 -*-
"""校验 DATA_CHARS（10 个手写）与 DATA_CHAR_DB 的面板是否一致。"""
import io, re, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, "data")
src = io.open(D + r"\角色-面板.js", encoding="utf-8").read()
m = re.search(r"window\.DATA_CHAR_DB\s*=\s*(\[.*?\]);", src, flags=re.S)
db = {x["k"]: x for x in json.loads(m.group(1))}

m2 = re.search(r"window\.DATA_CHARS\s*=\s*\{(.*?)\n\};", src, flags=re.S)
block = m2.group(1)
bad = 0
for key, line in re.findall(r"(\w+)\s*:\s*(\{.*?\}),?\s*$", block, flags=re.M):
    nm = re.search(r'name\s*:\s*"([^"]+)"', line).group(1)
    d = db.get(nm)
    if not d:
        print("%-8s ❌ 不在 DATA_CHAR_DB" % nm)
        continue
    diffs = []
    for k in ("atk", "life", "def", "crit", "cdm"):
        c = re.search(r'"?%s"?\s*:\s*([\d.]+)' % k, line)
        if not c:
            continue
        cv = float(c.group(1))
        dv = float(d[k])
        if abs(cv - dv) > 0.005:
            diffs.append("%s: chars=%s db=%s" % (k, c.group(1), d[k]))
    if diffs:
        bad += 1
        print("%-8s ❌ %s" % (nm, " | ".join(diffs)))
    else:
        print("%-8s ✅" % nm)
print()
print("不一致：%d 个" % bad)
