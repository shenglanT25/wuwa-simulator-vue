# -*- coding: utf-8 -*-
"""给 data\角色-技能.js 的条目注入 chain 字段（据 _scripts\chain_skills.py）。
   同时把官方有、但技能库里缺失的「链解锁技能」补进来。

机制：chain = 0/缺省 -> 角色自带；chain = N -> 需 N 链解锁。
     选 N 链时可用 chain <= N 的技能（低链用不了高链解锁的）。
"""
import io, json, os, re, sys

sys.path.insert(0, r"C:\Users\MYW\Doubao\chats\2026-09-26\new-chat-2\鸣潮伤害模拟器\_scripts")
from chain_skills import CHAIN_SKILLS

D = r"C:\Users\MYW\Doubao\chats\2026-09-26\new-chat-2\鸣潮伤害模拟器"

# ---------- 1) 补齐清宵缺失的链解锁技能（据官方原文）----------
# 清宵3链：重击·天钧荡煞·昙体仙身（倍率按 4★/5★? 官方给 695.9 已在 md 中，此处沿用）
# 清宵1链：巨阙灭迹（400% 气动，普攻伤害）
NEW_SKILLS = {
    "清宵": [
        {"code": "a9", "name": "巨阙灭迹", "group": "清邪剑诀", "sname": "巨阙灭迹",
         "type": "普攻", "elem": "气动", "mult": 400.0,
         "desc": "（1链解锁）普攻·弦剑/空中攻击·弦剑/普攻·昙体仙身造成伤害后，移除1层清邪剑诀并触发巨阙灭迹，造成清宵攻击400%的气动伤害，本次伤害为普攻伤害，每秒最多触发1次。",
         "chain": 1},
        {"code": "z11", "name": "天钧荡煞·昙体仙身伤害", "group": "重击·天钧荡煞", "sname": "天钧荡煞",
         "type": "重击", "elem": "气动", "mult": 695.9,
         "desc": "（3链解锁）昙体仙身状态下的重击·天钧荡煞。",
         "chain": 3},
    ]
}


def inject():
    p = D + r"\data\角色-技能.js"
    s = io.open(p, encoding="utf-8").read()
    m = re.search(r"window\.DATA_SKILLS_DB\s*=\s*(\{.*?\});\s*\n", s, flags=re.S)
    if not m:
        print("!! 未找到 DATA_SKILLS_DB")
        return
    db = json.loads(m.group(1))

    # a) 补技能
    added = 0
    for nm, items in NEW_SKILLS.items():
        arr = db.setdefault(nm, [])
        have = {x["name"] for x in arr}
        for it in items:
            if it["name"] not in have:
                arr.append(it); added += 1

    # b) 注入 chain
    tagged = 0
    for nm, arr in db.items():
        for it in arr:
            ch = 0
            for (c, kw), n in CHAIN_SKILLS.items():
                if c == nm and kw in it.get("name", ""):
                    ch = max(ch, n)
            if ch:
                it["chain"] = ch; tagged += 1
            elif "chain" in it:
                del it["chain"]

    payload = json.dumps(db, ensure_ascii=False, separators=(",", ":"))
    s = s[:m.start(1)] + payload + s[m.end(1):]
    io.open(p, "w", encoding="utf-8", newline="\n").write(s)
    print("新补技能 %d 条；标注 chain 的条目 %d 条" % (added, tagged))
    print("\n清宵技能（含 chain）：")
    for it in db["清宵"]:
        print("   %-22s code=%-5s type=%-5s chain=%s" % (
            it["name"][:20], it["code"], it["type"], it.get("chain", 0)))


if __name__ == "__main__":
    inject()
