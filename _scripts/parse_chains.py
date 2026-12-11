# -*- coding: utf-8 -*-
"""共鸣链解析 v3：加负面模式黑名单 + 去重 + 置信度
   黑名单：数值前文若含这些词，说明不是「加成」，丢弃
   白名单：只保留高置信度的「加成类」表述
"""
import io, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_EXT = os.environ.get("WW_EXT_ROOT")


def _ext_root():
    p = _EXT or os.environ.get("WW_EXT_ROOT")
    if not p:
        raise SystemExit("需设置 WW_EXT_ROOT 指向外部数据根（其下应有 鸣潮Wiki数据 / 鸣潮wiki目录 / 数据-新）")
    return p


W = os.path.join(_ext_root(), "鸣潮Wiki数据")
D = ROOT


def clean(h):
    h = h.replace("&middot;", "·").replace("&nbsp;", " ").replace("&amp;", "&")
    h = re.sub(r"</t[dh]>", " | ", h); h = re.sub(r"</tr>", "\n", h)
    h = re.sub(r"<[^>]+>", "", h)
    return re.sub(r"[ \t]+", " ", h).strip()


ELEMS = ["衍射", "气动", "热熔", "湮灭", "导电", "冷凝"]
SKILLS = ["普攻", "重击", "共鸣技能", "共鸣解放", "声骸技能", "变奏技能", "延奏技能"]
EFFECTS = ["光噪效应", "虚湮效应", "聚爆效应", "霜渐效应", "电磁效应", "风蚀效应", "异常效应"]

# 数值前文出现这些词 -> 不是"加成"，丢弃
NEG = ["降低", "扣除", "减少", "消耗", "回复", "免疫", "抵抗", "缩短", "提前结束",
       "不会", "无法", "去除", "清除", "移除不", "失去"]

# 高置信度规则（明确是"提升/提高/加成/加深"）
RULES = []
for s_ in SKILLS:
    RULES += [(s_ + "伤害倍率提升", "mult", s_)]
for e in EFFECTS:
    RULES += [(e + "伤害加深", "effectdeep", e), (e + "伤害加成提升", "effect", e),
              (e + "伤害加成提高", "effect", e)]
for s_ in SKILLS:
    RULES += [(s_ + "伤害加成提升", "skill", s_), (s_ + "伤害加成提高", "skill", s_),
              (s_ + "伤害提升", "skill", s_), (s_ + "伤害提高", "skill", s_),
              (s_ + "伤害加深", "skilldeep", s_)]
for e in ELEMS:
    RULES += [(e + "伤害加成提升", "elem", e), (e + "伤害加成提高", "elem", e),
              (e + "伤害提升", "elem", e), (e + "伤害加深", "elemdeep", e),
              (e + "伤害抗性", "res", None)]
RULES += [
    ("伤害倍率提升", "mult", None),
    ("全属性伤害加成提升", "elem", "ALL"), ("全属性伤害加成提高", "elem", "ALL"),
    ("全属性伤害加成", "elem", "ALL"), ("全属性伤害提升", "elem", "ALL"),
    ("无视目标", "defIgnore", None),
    ("受到.*伤害提升", "vuln", None),
    ("暴击伤害提升", "cdm", None), ("暴击伤害提高", "cdm", None),
    ("暴击率提升", "crit", None), ("暴击率提高", "crit", None),
    ("攻击提升", "atk", None), ("攻击提高", "atk", None), ("攻击力提升", "atk", None),
    ("共鸣效率提升", "er", None), ("共鸣效率提高", "er", None),
    ("全伤害加深", "deep", None), ("全伤害提升", "deep", None), ("全伤害提高", "deep", None),
    ("造成的伤害提升", "deep", None), ("造成的伤害提高", "deep", None),
    ("伤害加深", "deep", None),
]
RULES.sort(key=lambda x: -len(x[0]))

NUM = re.compile(r"([0-9]+(?:\.[0-9]+)?)\s*%")
LAY = re.compile(r"(?:可叠加|最多叠加|叠加至|叠加)\s*([0-9]+)\s*层")
DUR = re.compile(r"(?:持续|效果持续|持续时间为)\s*([0-9]+)\s*秒")

DONE = {"赞妮","菲比","守岸人","椿","洛可可","今汐","折枝","清宵","达妮娅","莫宁","景燃","绯雪",
        "穗穗","秧秧·玄翎","洛瑟菈","露西","丽贝卡","西格莉卡","珂莱塔","陆·赫斯","爱弥斯"}
CHR_KEYS = {
    "漂泊者-女-导电":"漂泊者-导电","漂泊者-男-导电":"漂泊者-导电",
    "漂泊者-女-气动":"漂泊者-气动","漂泊者-男-气动":"漂泊者-气动",
    "漂泊者-女-衍射":"漂泊者-衍射","漂泊者-男-衍射":"漂泊者-衍射",
    "漂泊者-女-湮灭":"漂泊者-湮灭","漂泊者-男-湮灭":"漂泊者-湮灭",
}

d = json.load(io.open(W + r"\角色_Characters.json", encoding="utf-8"))
buffs, stat, skipped = {}, {}, {}

for k, v in d.items():
    nm = (v.get("name") or "").strip()
    if nm in DONE:
        continue
    txt = ""
    for mod in (v.get("content") or {}).get("modules") or []:
        for c in mod.get("components") or []:
            if (c.get("title") or "") == "共鸣链":
                txt = clean(c.get("content") or "")
    if not txt:
        continue
    parts = [x.strip() for x in re.split(r"\s*\|\s*", txt)]
    parts = [x for x in parts if x and x not in ("名称", "效果")]
    chains, i = [], 0
    while i < len(parts):
        name = parts[i]
        eff = parts[i + 1] if i + 1 < len(parts) else ""
        if len(name) > 24 or "。" in name:
            i += 1
            continue
        chains.append({"no": len(chains) + 1, "name": name, "text": eff})
        i += 2
    if len(chains) < 6:
        continue
    cn = CHR_KEYS.get(nm, nm)
    for c in chains[:6]:
        t = c["text"]
        lm, dm = LAY.search(t), DUR.search(t)
        for m in NUM.finditer(t):
            head = t[max(0, m.start() - 46):m.start()]
            # 黑名单：丢弃
            if any(neg in head for neg in NEG):
                skipped.setdefault("负数模式", []).append(cn + str(c["no"]) + "链:" + head[-20:])
                continue
            zone, key = None, None
            for pat, z, kk in RULES:
                if re.search(pat, head):
                    zone, key = z, kk
                    break
            if not zone:
                skipped.setdefault("未识别", []).append(cn + "%d链:%s" % (c["no"], head[-22:]))
                continue
            val = float(m.group(1)) / 100.0
            ly = int(lm.group(1)) if lm else 1
            dur = int(dm.group(1)) if dm else None
            team = bool(re.search(r"(队伍中|附近队伍|全队)", head))
            # 去重键：角色+链+zone+key+值
            dk = (cn, c["no"], zone, key, round(val, 4))
            if dk in buffs:
                continue
            buffs[dk] = {"chr": cn, "chain": c["no"], "chName": c["name"], "zone": zone, "key": key,
                         "value": round(val * ly, 4), "ly": ly, "dur": dur, "team": team,
                         "raw": head[-40:].strip(), "text": t[:200]}
            stat[zone] = stat.get(zone, 0) + 1

print("去重后 buff = %d 条" % len(buffs))
print("按 zone：", stat)
print("\n丢弃统计：")
for kk, vv in skipped.items():
    print("  %s: %d 处" % (kk, len(vv)))
io.open(D + r"\_scripts\_chain_parsed.json", "w", encoding="utf-8").write(
    json.dumps([v for v in buffs.values()], ensure_ascii=False, indent=1))
print("\n已写 _scripts/_chain_parsed.json")
