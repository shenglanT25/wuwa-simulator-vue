# -*- coding: utf-8 -*-
"""把共鸣链候选中「可识别且非 mult」的项，生成 BUFFS 记录（供人工复核后落库）
   · 跳过 mult（需技能名->id 映射，另批处理）
   · 跳过 zone=? 的
   · 连携技能名（如"共鸣技能·阴蚀骨"）暂不绑定 -> 用 skill:"任意"（备注保留原文）
   输出 _scripts/_chain_buffs.js 片段
"""
import io, json, re, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = ROOT
cand = json.load(io.open(D + r"\_scripts\_chain_candidates.json", encoding="utf-8"))
DONE = {"赞妮","菲比","守岸人","椿","洛可可","今汐","折枝","清宵","达妮娅","莫宁","景燃","绯雪",
        "穗穗","秧秧·玄翎","洛瑟菈","露西","丽贝卡","西格莉卡","珂莱塔","陆·赫斯","爱弥斯"}

# 已完成的角色名 -> key 映射（避免重复添加）
CHR_KEYS = {
    "漂泊者-女-导电":"漂泊者-导电","漂泊者-男-导电":"漂泊者-导电",
    "漂泊者-女-气动":"漂泊者-气动","漂泊者-男-气动":"漂泊者-气动",
    "漂泊者-女-衍射":"漂泊者-衍射","漂泊者-男-衍射":"漂泊者-衍射",
    "漂泊者-女-湮灭":"漂泊者-湮灭","漂泊者-男-湮灭":"漂泊者-湮灭",
}
SKIP_ZONE = {"mult", None}

lines = []
stat = {}
for nm, chains in cand.items():
    if nm in DONE:
        continue
    cn = CHR_KEYS.get(nm, nm)
    for c in chains:
        added = []
        for x in c["cand"]:
            z = x["zone"]
            if z in SKIP_ZONE:
                continue
            v = x["value"] * (x["ly"] or 1)      # 满层
            seg = {
                "zone": z, "value": round(v, 4),
                "name": "%s%d链·%s%s+%.1f%%" % (
                    cn, c["no"], (x["key"] + " ") if x["key"] else "",
                    {"atk":"攻击", "elem":"属性增伤", "skill":"技能增伤", "crit":"暴击",
                     "cdm":"爆伤", "deep":"全伤加深", "elemdeep":"属性加深", "skilldeep":"技能加深",
                     "res":"减抗", "defIgnore":"破防", "vuln":"易伤", "effect":"效应加成",
                     "effectdeep":"效应加深", "er":"共鸣效率", "def":"防御", "hp":"生命"}.get(z, z),
                    v * 100),
                "who": cn,
            }
            stat[z] = stat.get(z, 0) + 1
            added.append(seg)
        if added:
            lines.append("  // ===== %s · %d链「%s」 =====" % (nm, c["no"], c["name"]))
            lines.append("  // 原文：%s" % c["text"][:160])
            for a in added:
                extra = ""
                if a["zone"] == "elem" and a.get("key"):
                    extra = ', type:"%s"' % a["key"]
                lines.append('  { id:"c_%s_%d_%s", chr:"%s", chain:%d, dur:999, zone:"%s", value:%s%s, name:"%s", who:"%s" },' % (
                    abs(hash(nm)) % 100000, c["no"], a["zone"], cn, c["no"], a["zone"],
                    a["value"], extra, a["name"], a["who"]))
            lines.append("")

io.open(D + r"\_scripts\_chain_buffs.js", "w", encoding="utf-8").write("\n".join(lines))
print("生成 %d 行 buff 记录" % len([l for l in lines if l.strip().startswith("{")]))
print("按 zone 分布：", stat)
