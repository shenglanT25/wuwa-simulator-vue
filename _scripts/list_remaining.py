# -*- coding: utf-8 -*-
import io, sys, re, os
sys.path.insert(0, r"C:\Users\MYW\Doubao\chats\2026-09-26\new-chat-2\鸣潮伤害模拟器\_scripts")
import parse_skills as P
import emit_table as E
db = P.load_db()
names = sorted({(v.get("name") or "").strip() for v in db.values() if (v.get("name") or "").strip()})
cur = E.cur_of("丹瑾")   # 读的是已写回的 角色-技能.js
have = {E.base_of(x.get("name","")) for x in cur}
o = []
nodata, empty = [], []
for nm in names:
    try:
        n = len(E.build(nm) or [])
    except Exception:
        nodata.append(nm); continue
    if n == 0:
        empty.append(nm)
o.append("JSON 里共 %d 个角色" % len(names))
o.append("无素材/无法解析（%d）：%s" % (len(nodata), ", ".join(nodata)))
o.append("解析出 0 条（%d）：%s" % (len(empty), ", ".join(empty)))
io.open(r"C:\Users\MYW\AppData\Local\Temp\remaining.txt","w",encoding="utf-8",newline="\n").write("\n".join(o))
print("\n".join(o))
