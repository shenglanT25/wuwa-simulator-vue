# -*- coding: utf-8 -*-
"""把 _chain_parsed.json 落库进 BUFFS（先只做非 mult 类）
   · elem/skill 类带 type 字段（按属性/技能类型匹配）
   · 队伍类加 team
   · id 唯一（chr + chain + zone + 序号）
"""
import io, json, re, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = ROOT
rows = json.load(io.open(D + r"\_scripts\_chain_parsed.json", encoding="utf-8"))

ZONE_N = {"atk":"攻击", "elem":"属性增伤", "skill":"技能增伤", "crit":"暴击", "cdm":"爆伤",
          "deep":"全伤加深", "elemdeep":"属性加深", "skilldeep":"技能加深", "effect":"效应加成",
          "effectdeep":"效应加深", "res":"减抗", "defIgnore":"破防", "vuln":"易伤",
          "er":"共鸣效率", "def":"防御", "hp":"生命"}

out = []
seen = set()
i = 0
for r in rows:
    if r["zone"] == "mult":
        continue                      # mult 类另批（需技能名->id）
    key = (r["chr"], r["chain"], r["zone"], r["key"], r["value"])
    if key in seen:
        continue
    seen.add(key)
    i += 1
    typ = ""
    if r["zone"] in ("elem", "elemdeep") and r["key"] and r["key"] != "ALL":
        typ = ', type:"%s"' % r["key"]
    elif r["zone"] in ("skill", "skilldeep") and r["key"]:
        typ = ', type:"%s"' % r["key"]
    nm = "%s%d链·%s%s+%.1f%%" % (
        r["chr"], r["chain"],
        (r["key"] + " ") if (r["key"] and r["key"] != "ALL") else "",
        ZONE_N.get(r["zone"], r["zone"]), r["value"] * 100)
    team = ", team:1" if r.get("team") else ""
    dur = r["dur"] if r.get("dur") else 999
    out.append('  { id:"ch_%s_%d_%s_%d", chr:"%s", chain:%d, dur:%d, zone:"%s", value:%s%s%s, name:"%s", who:"%s" },' % (
        re.sub(r"[^A-Za-z0-9]", "", r["chr"])[:8], r["chain"], r["zone"], i,
        r["chr"], r["chain"], dur, r["zone"], r["value"], typ, team, nm, r["chr"]))

io.open(D + r"\_scripts\_chain_buffs_ok.js", "w", encoding="utf-8").write("\n".join(out))
print("生成 %d 条 BUFFS 记录（非 mult 类）" % len(out))
print()
for l in out[:14]:
    print(l)
