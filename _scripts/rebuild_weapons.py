# -*- coding: utf-8 -*-
"""按「已补全的官方 JSON」重建 data/武器-数据.js
   ① 遍历 118 把 -> 取 5★/4★（自带星级）
   ② 解析谐振（静态 + eff 动态），复用已定规则
   ③ 写 DATA_WEAPON_DB2（扁平）+ DATA_WEAPON_DB（按类型分组）
   DATA_WEAPONS（手写专武）保持不动
"""
import io, json, os, re, collections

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

RULES = []
for e in EFFECTS:
    RULES += [(e + "伤害加深", "effectdeep", e), (e + "伤害加成提升", "effect", e),
              (e + "伤害加成提高", "effect", e)]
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
    ("抗性", "res", None), ("降低对方", "res", None),
    ("无视目标", "defIgnore", None), ("无视", "defIgnore", None),
    ("暴击伤害提升", "cdm", None), ("暴击伤害提高", "cdm", None), ("暴击伤害", "cdm", None),
    ("暴击率提升", "crit", None), ("暴击率提高", "crit", None), ("暴击提升", "crit", None),
    ("防御提升", "def", None), ("生命提升", "hp", None), ("生命", "hp", None),
    ("共鸣效率提升", "er", None), ("共鸣效率提高", "er", None), ("共鸣效率", "er", None),
    ("攻击提升", "atk", None), ("攻击提高", "atk", None), ("攻击", "atk", None),
    ("全伤害提高", "deep", None), ("全伤害提升", "deep", None),
    ("造成伤害加深", "deep", None), ("伤害加深", "deep", None), ("伤害提高", "deep", None),
]
RULES.sort(key=lambda x: -len(x[0]))
SKIP_HEADS = ["最多提升", "最多无视", "回复自身", "每消耗1层"]
GROUP = re.compile(r"[（(]([0-9.]+%?/[0-9.]+%?/[0-9.]+%?/[0-9.]+%?/[0-9.]+%?)[）)]")


def num(s):
    try:
        return float(s.replace("%", "")) / 100.0
    except Exception:
        return None


def parse_reso(body):
    body = re.split(r"获取途径", body, maxsplit=1)[0]
    body = body.replace("\n", " ")
    body = re.sub(r"[【】\[\]]", "", body)
    body = re.sub(r"\s*\|\s*", " ", body)
    body = re.sub(r"\s+", " ", body).strip()
    out = []
    prev_end = 0
    for m in GROUP.finditer(body):
        vals = [num(x) for x in m.group(1).split("/")]
        prev_end2, prev_end = prev_end, m.end()
        if any(v is None for v in vals):
            continue
        head = body[prev_end2:m.start()]
        head = re.split(r"[。；;，,]", head)[-1].strip()
        if not head:
            head = re.split(r"[。；;]", body[max(0, m.start() - 40):m.start()])[-1].strip()
        nxt = GROUP.search(body, m.end())
        tail = body[m.end(): nxt.start() if nxt else min(len(body), m.end() + 80)]
        zone, key = None, None
        if not any(sk in head for sk in SKIP_HEADS):
            for pat, z, kk in RULES:
                if pat in head:
                    zone, key = z, kk
                    break
        if zone == "defIgnore" and "抗性" in tail:
            zone = "res"
        if any(sk in head for sk in SKIP_HEADS) or zone is None:
            continue
        trig = ""
        wide = re.split(r"[。；;]", body[prev_end2:m.start()])[-1]
        mt2 = re.search(r"施放([^，,。;]{1,14}?)(?:时|后)", wide)
        if mt2:
            trig = mt2.group(1)
        elif re.search(r"附加[^，,。;]{0,12}后", wide):
            trig = "附加效应"
        elif "造成治疗时" in wide:
            trig = "治疗"
        elif "对处于" in wide:
            trig = "目标状态"
        md = re.search(r"持续\s*(\d+)\s*秒", tail)
        ml = re.search(r"(?:叠加|最多可?叠加|最多)\s*(\d+)\s*层", tail)
        scope = "team" if re.search(r"(队伍中|附近队伍|队伍中的角色|全队)", head) else "self"
        out.append({"zone": zone, "key": key, "vals": vals, "trig": trig,
                    "dur": int(md.group(1)) if md else None,
                    "ly": int(ml.group(1)) if ml else None, "scope": scope})
    return out


NUM_ZONE = {"atk", "crit", "cdm", "defIgnore", "er", "hp", "def", "deep", "res"}
MAP_ZONE = {"elem", "skill"}


def build_reso(effs):
    reso = collections.OrderedDict()
    for n in range(5):
        st, dyn = {}, []
        for s in effs:
            v = s["vals"][n] if n < len(s["vals"]) else None
            if v is None:
                continue
            is_dyn = bool(s["trig"]) or bool(s["ly"] and s["ly"] > 1)
            is_team = (s["scope"] == "team")
            z, k = s["zone"], s["key"]
            if is_dyn or is_team:
                d2 = {"z": z, "v": round(v, 4)}
                if k:
                    d2["k"] = k
                if s["trig"]:
                    d2["trig"] = s["trig"]
                if s["dur"]:
                    d2["dur"] = s["dur"]
                if s["ly"] and s["ly"] > 1:
                    d2["ly"] = s["ly"]
                if is_team:
                    d2["team"] = 1
                dyn.append(d2)
            elif z in NUM_ZONE:
                st[z] = round(st.get(z, 0) + v, 4)
            elif z in MAP_ZONE and k:
                mp = st.setdefault(z, {})
                mp[k] = round(mp.get(k, 0) + v, 4)
        st = collections.OrderedDict(sorted(st.items()))
        if dyn:
            st["eff"] = dyn
        reso[str(n + 1)] = st
    return reso


d = json.load(io.open(W + r"\武器_Weapons.json", encoding="utf-8"))
out = []
for k, v in d.items():
    nm = re.sub(r"[（(]武器[)）]", "", (v.get("name") or "").strip())
    info = panel = desc = ""
    for mod in (v.get("content") or {}).get("modules") or []:
        for c in mod.get("components") or []:
            t = c.get("title") or ""
            if t == "基础信息":
                info = clean(c.get("content") or "")
            elif t == "详细面板":
                panel = clean(c.get("content") or "")
            elif t == "武器描述":
                desc = clean(c.get("content") or "")
    mt = re.search(r"武器类型\s*\|\s*([^\n|]+)", info)
    ms = re.search(r"稀有度\s*\|\s*([★]+)", info)
    mw = re.search(r"攻击力[：:]\s*([\d.]+)", panel)
    if not mt:
        continue
    if not ms:
        continue
    star = len(ms.group(1))
    if star < 4:
        continue
    wtype = mt.group(1).strip()
    if wtype not in ("臂铠", "迅刀", "长刃", "音感仪", "佩枪"):
        continue
    white = float(mw.group(1)) if mw else 0.0
    mv = re.search(r"(暴击率|暴击伤害|攻击力|攻击|共鸣效率|生命值|生命|防御力|防御)[：:]\s*([\d.]+)%", panel)
    body = re.sub(r"^[^\n]*\n", "", desc, count=1)
    body = re.sub(r"谐振\s*\([^)]*\)\s*阶\s*", "", body, count=1).strip()
    effs = parse_reso(body)
    out.append({"n": nm, "t": wtype, "s": star, "w": white,
                "k": (mv.group(1) if mv else ""), "v": (float(mv.group(2)) / 100.0 if mv else 0),
                "reso": build_reso(effs)})

out.sort(key=lambda x: (x["t"], -x["s"], -x["w"]))
db2 = [{"n": x["n"], "t": x["t"], "s": x["s"], "w": x["w"], "k": x["k"], "v": x["v"], "reso": x["reso"]} for x in out]
grouped = collections.OrderedDict()
for t in ["臂铠", "迅刀", "长刃", "音感仪", "佩枪"]:
    items = [{"n": x["n"], "s": x["s"], "w": x["w"], "k": x["k"], "v": x["v"], "reso": x["reso"]}
             for x in out if x["t"] == t]
    if items:
        grouped[t] = items

io.open(D + r"\_scripts\_weapon_rebuilt.json", "w", encoding="utf-8").write(
    json.dumps({"db2": db2, "db": grouped}, ensure_ascii=False, indent=1))

from collections import Counter
print("重建：%d 把（%s）" % (len(db2), dict(Counter(x["s"] for x in db2))))
print("分组：", {k: len(v) for k, v in grouped.items()})
print("含 reso：", sum(1 for x in db2 if x["reso"]))
