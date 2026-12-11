# -*- coding: utf-8 -*-
"""武器谐振解析 v3：head 只取「上一个值组结尾 → 本值组开头」之间的文字（再截到最后一个句读）"""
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

ELEMS = ["衍射", "气动", "热熔", "湮灭", "导电", "冷凝"]
SKILLS = ["普攻", "重击", "共鸣技能", "共鸣解放", "声骸技能", "变奏技能", "延奏技能"]
EFFECTS = ["光噪效应", "虚湮效应", "聚爆效应", "霜渐效应", "电磁效应", "风蚀效应", "异常效应"]

RULES = []
for e in EFFECTS:
    RULES += [(e + "伤害加深", "effectdeep", e), (e + "伤害加成提升", "effect", e),
              (e + "伤害加成提高", "effect", e),
              (e + "伤害提升", "effect", e), (e + "伤害提高", "effect", e)]
for s_ in SKILLS:
    RULES += [(s_ + "伤害加成提升", "skill", s_), (s_ + "伤害加成提高", "skill", s_),
              (s_ + "伤害提升", "skill", s_), (s_ + "伤害提高", "skill", s_),
              (s_ + "伤害加深", "skilldeep", s_)]
for e in ELEMS:
    RULES += [(e + "伤害加成提升", "elem", e), (e + "伤害加成提高", "elem", e),
              (e + "伤害提升", "elem", e), (e + "伤害提高", "elem", e),
              (e + "伤害加深", "elemdeep", e)]
RULES += [
    ("全属性伤害加成提升", "elem", "ALL"), ("全属性伤害提升", "elem", "ALL"),
    ("全属性伤害加成提高", "elem", "ALL"), ("全属性伤害加成", "elem", "ALL"),
    ("全属性伤害", "elem", "ALL"),
    # 「抗性」必须在「无视/降低」之前判定
    ("抗性", "res", None),
    ("降低对方", "res", None),
    ("无视目标", "defIgnore", None), ("无视", "defIgnore", None),
    ("暴击伤害提升", "cdm", None), ("暴击伤害提高", "cdm", None), ("暴击伤害", "cdm", None),
    ("暴击提升", "crit", None), ("暴击率提升", "crit", None),
    ("暴击提高", "crit", None), ("暴击", "crit", None),
    ("防御提升", "def", None), ("防御提高", "def", None),
    ("生命提升", "hp", None), ("生命提高", "hp", None), ("生命", "hp", None),
    ("共鸣效率提升", "er", None), ("共鸣效率提高", "er", None), ("共鸣效率", "er", None),
    ("攻击提升", "atk", None), ("攻击提高", "atk", None), ("攻击", "atk", None),
    ("全伤害提高", "deep", None), ("全伤害提升", "deep", None),
    ("造成伤害加深", "deep", None), ("伤害加深", "deep", None),
    ("伤害提高", "deep", None),
]
# 这些是"上限/非伤害"描述，直接丢弃
SKIP_HEADS = ["最多提升", "最多无视", "回复自身", "每消耗1层"]
RULES.sort(key=lambda x: -len(x[0]))
GROUP = re.compile(r"[（(]([0-9.]+%?/[0-9.]+%?/[0-9.]+%?/[0-9.]+%?/[0-9.]+%?)[）)]")


def clean(h):
    h = h.replace("&middot;", "·").replace("&nbsp;", " ").replace("&amp;", "&")
    h = re.sub(r"</t[dh]>", " | ", h); h = re.sub(r"</tr>", "\n", h)
    h = re.sub(r"<[^>]+>", "", h)
    return re.sub(r"[ \t]+", " ", h).strip()


def num(s):
    try:
        return float(s.replace("%", "")) / 100.0
    except Exception:
        return None


def parse_body(body):
    body = re.split(r"获取途径", body, maxsplit=1)[0]
    body = body.replace("\n", " ")
    # 去掉【】、·，让「【光噪效应】伤害加深」能匹配「光噪效应伤害加深」
    body = re.sub(r"[【】\[\]]", "", body)
    body = body.replace("・", "·")
    body = re.sub(r"\s*\|\s*", " ", body)
    body = re.sub(r"\s+", " ", body).strip()
    out = []
    prev_end = 0
    for m in GROUP.finditer(body):
        vals = [num(x) for x in m.group(1).split("/")]
        prev_end2 = prev_end
        prev_end = m.end()
        if any(v is None for v in vals):
            continue
        # head：上一个值组结尾 → 本值组开头；再截到最后一个句读
        head = body[prev_end2:m.start()]
        head = re.split(r"[。；;，,]", head)[-1].strip()
        if not head:                       # 空则再放宽一档
            head = body[max(0, m.start() - 40):m.start()]
            head = re.split(r"[。；;]", head)[-1].strip()
        # tail：本值组结尾 → 下一个值组开头（防止串到下一项）
        nxt = GROUP.search(body, m.end())
        tail = body[m.end(): nxt.start() if nxt else min(len(body), m.end() + 80)]
        zone, key = None, None
        if not any(sk in head for sk in SKIP_HEADS):
            for pat, z, kk in RULES:
                if pat in head:
                    zone, key = z, kk
                    break
        # 「抗性」常出现在值组之后（如「无视目标(12%)湮灭属性抗性」）→ 改判 res
        if zone == "defIgnore" and "抗性" in tail:
            zone = "res"
        if any(sk in head for sk in SKIP_HEADS):
            zone = None            # 上限/非伤害描述，丢弃
        trig = ""
        wide = body[prev_end2:m.start()]          # 严格限定在本项之前
        wide = re.split(r"[。；;]", wide)[-1]
        mt = re.search(r"施放([^，,。;]{1,14}?)(?:时|后)", wide)
        if mt:
            trig = mt.group(1)
        elif re.search(r"附加[^，,。;]{0,12}后", wide):
            trig = "附加效应"
        elif "造成治疗时" in wide:
            trig = "治疗"
        elif "对处于" in wide:
            trig = "目标状态"
        tail2 = body[m.end(): nxt.start() if nxt else min(len(body), m.end() + 70)]
        md = re.search(r"持续\s*(\d+)\s*秒", tail2)
        dur = int(md.group(1)) if md else None
        ml = re.search(r"(?:叠加|最多可?叠加|最多)\s*(\d+)\s*层", tail2)
        layers = int(ml.group(1)) if ml else None
        # 作用域：自身 vs 队伍
        scope = "self"
        if re.search(r"(队伍中|附近队伍|队伍中的角色|全队)", head):
            scope = "team"
        if zone is None:
            continue               # 未识别 / 已丢弃
        out.append({"zone": zone, "key": key, "raw": m.group(1), "vals": vals,
                    "trig": trig, "dur": dur, "layers": layers, "scope": scope,
                    "cond": bool(trig) or bool(layers and layers > 1), "head": head})
    return out


d = json.load(io.open(W + r"\武器_Weapons.json", encoding="utf-8"))
result = []
for k, v in d.items():
    nm = re.sub(r"[（(]武器[)）]", "", v.get("name") or "").strip()
    info = panel = desc = ""
    for m in (v.get("content") or {}).get("modules") or []:
        for c in m.get("components") or []:
            t = c.get("title") or ""
            if t == "基础信息":
                info = clean(c.get("content") or "")
            elif t == "详细面板":
                panel = clean(c.get("content") or "")
            elif t == "武器描述":
                desc = clean(c.get("content") or "")
    mw = re.search(r"攻击力[：:]\s*([\d.]+)", panel)
    mt = re.search(r"武器类型\s*\|\s*([^\n|]+)", info)
    if not mw or not mt:
        continue
    white = float(mw.group(1))
    if white < 400:
        continue
    mv = re.search(r"(暴击率|暴击伤害|攻击力|攻击|共鸣效率|生命值|生命|防御力|防御)[：:]\s*([\d.]+)%", panel)
    body = re.sub(r"^[^\n]*\n", "", desc, count=1)
    body = re.sub(r"谐振[\s\S]{0,30}?阶", "", body, count=1).strip()
    result.append({"name": nm, "type": mt.group(1).strip(),
                   "star": 5 if white >= 500 else 4, "white": white,
                   "sub": {"k": mv.group(1), "v": float(mv.group(2)) / 100.0} if mv else None,
                   "reso": parse_body(body)})

result.sort(key=lambda x: (-x["star"], -x["white"]))
io.open(D + r"\_scripts\_weapon_reso.json", "w", encoding="utf-8").write(
    json.dumps(result, ensure_ascii=False, indent=1))

bad = sum(1 for r in result for e in r["reso"] if not e["zone"])
print("=== %d 把（5★%d/4★%d）｜未识别 %d 处 ===\n" % (
    len(result), sum(1 for x in result if x["star"] == 5),
    sum(1 for x in result if x["star"] == 4), bad))
for r in result:
    print("### %d★ %-16s %-5s 白%-6s %s" % (r["star"], r["name"], r["type"], r["white"],
                                            (r["sub"]["k"] + "%.0f%%" % (r["sub"]["v"] * 100)) if r["sub"] else "-"))
    for e in r["reso"]:
        print("    %-11s %-6s %-22s 触发=%-16s 持续=%-4s 层=%-3s %s" % (
            e["zone"] or "??", e["key"] or "", e["raw"], e["trig"] or "-",
            e["dur"] or "-", e["layers"] or "-", "【条件】" if e["cond"] else ""))
    print()
