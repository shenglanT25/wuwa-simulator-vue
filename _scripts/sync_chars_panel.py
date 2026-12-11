# -*- coding: utf-8 -*-
"""把 DATA_CHARS（10 个手写角色）的 atk/life/def/crit/cdm 同步为官方 WIKI 90 级值。"""
import io, os, re, json, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, "data")
src = io.open(D + r"\角色-面板.js", encoding="utf-8").read()
off = None
m = re.search(r"window\.OFFICIAL_CHAR_PANEL\s*=\s*(\{.*?\});", io.open(D + r"\角色-官方面板.js", encoding="utf-8").read(), flags=re.S) if False else None
# 从 官方面板.js 读
offjs = io.open(D + r"\角色-官方面板.js", encoding="utf-8").read()
m2 = re.search(r"window\.OFFICIAL_CHAR_PANEL\s*=\s*(\{.*?\})\s*;", offjs, flags=re.S)
_js = m2.group(1)
_js = re.sub(r",(\s*\})", r"\1", _js)          # 去尾逗号（JS 允许，JSON 不允许）
off = json.loads(_js)

# 找 DATA_CHARS 块
m = re.search(r"window\.DATA_CHARS\s*=\s*\{.*?\n\};", src, flags=re.S)
assert m, "DATA_CHARS 未找到"
block = m.group(0)

changed = []
def fix(mm):
    body = mm.group(0)
    nm_m = re.search(r'name\s*:\s*"([^"]+)"', body)
    if not nm_m:
        return body
    nm = nm_m.group(1)
    o = off.get(nm)
    if not o:
        return body
    for k in ("atk", "crit", "cdm"):
        val = o[k]
        s = ("%g" % val)
        newbody, n = re.subn(r'(?<![\w.])' + k + r'\s*:\s*[-\d.]+', "%s:%s" % (k, s), body)
        if n:
            body = newbody
    for k in ("life", "def"):
        val = int(o[k])
        newbody, n = re.subn(r'"' + k + r'"\s*:\s*[-\d.]+', '"%s":%d' % (k, val), body)
        if n == 0:
            newbody, n = re.subn(r'(?<![\w.-])' + k + r'\s*:\s*[-\d.]+', "%s:%d" % (k, val), body)
        if n:
            body = newbody
        else:
            # 没有该字段则补在 "def" 前或末尾
            body = body.rstrip().rstrip(",") + ',"%s":%d' % (k, val)
    changed.append(nm)
    return body

newblock = re.sub(r"^  \w+:\s*\{.*?\},?\s*$", fix, block, flags=re.M)
src = src[:m.start()] + newblock + src[m.end():]
io.open(D + r"\角色-面板.js", "w", encoding="utf-8", newline="\n").write(src)
print("同步 DATA_CHARS：", changed)
print()
print(newblock[:1200])
