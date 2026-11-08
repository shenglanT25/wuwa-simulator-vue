# -*- coding: utf-8 -*-
import io, sys, re
sys.path.insert(0, r"C:\Users\MYW\Doubao\chats\2026-09-26\new-chat-2\鸣潮伤害模拟器\_scripts")
import parse_skills as P
import emit_table as E
db = P.load_db()
names = sorted({(v.get("name") or "").strip() for v in db.values() if (v.get("name") or "").strip()})
cur = E.cur_of("丹瑾")
curmap = {}
for x in cur:
    curmap.setdefault(E.base_of(x.get("name", "")), x.get("code", ""))
o = []
for nm in names:
    try:
        ents = E.build(nm) or []
    except Exception:
        ents = []
    # 判定是否"已按新规则审过"：看是否有 code 形如 前缀+两位（多分支补零）
    multi = 0
    old = 0
    for it in ents:
        c = it["code"]
        m = re.match(r"^([a-zA-Z]+)(\d+)$", c)
        if m and len(m.group(2)) >= 2:
            multi += 1
    o.append("%-18s %3d 条  两位编号 %3d" % (nm, len(ents), multi))
io.open(r"C:\Users\MYW\AppData\Local\Temp\allchars.txt","w",encoding="utf-8",newline="\n").write("\n".join(o))
print("共", len(names), "个")
