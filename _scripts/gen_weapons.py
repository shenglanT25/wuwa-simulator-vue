# -*- coding: utf-8 -*-
"""gen_weapons.py 规则修正版：
   Lv1 白值 47 -> Lv90 ≈587.5  (5★ 高白值档)
   Lv1 白值 40 -> Lv90 500     (5★ 低白值档)
   Lv1 白值 33 -> Lv90 412.5   (4★)
   Lv90 白值 >=500 -> 5★ ; 400~499 -> 4★ ; 其余 3★
   同时用「已联网核实的 15 把」做交叉校验
"""
import io, json, os, re

_EXT = os.environ.get("WW_EXT_ROOT")


def _ext_root():
    p = _EXT or os.environ.get("WW_EXT_ROOT")
    if not p:
        raise SystemExit("需设置 WW_EXT_ROOT 指向外部数据根（其下应有 鸣潮Wiki数据 / 鸣潮wiki目录 / 数据-新）")
    return p


W = os.path.join(_ext_root(), "鸣潮Wiki数据")


def clean(h):
    h = h.replace("&middot;", "·").replace("&nbsp;", " ").replace("&amp;", "&")
    h = re.sub(r"</t[dh]>", " | ", h); h = re.sub(r"</tr>", "\n", h)
    h = re.sub(r"<[^>]+>", "", h)
    return re.sub(r"[ \t]+", " ", h).strip()


# 已联网核实的 15 把（权威）
VERIFIED = {
    "千古洑流": (587, "暴击率", 0.243), "浩境粼光": (587, "攻击力", 0.364),
    "停驻之烟": (587, "暴击率", 0.243), "擎渊怒涛": (587, "攻击力", 0.364),
    "漪澜浮录": (500, "攻击力", 0.539), "赫奕流明": (587, "暴击伤害", 0.486),
    "诸方玄枢": (587, "暴击率", 0.243), "永远的启明星": (587, "暴击率", 0.243),
    "死与舞": (500, "暴击伤害", 0.72), "裁竹": (588, "暴击率", 0.243),
    "焰光裁定": (588, "暴击伤害", 0.486), "灼霜": (587, "暴击率", 0.243),
    "苍鳞千嶂": (587, "暴击伤害", 0.486), "云琅": (500, "暴击率", 0.36),
    "琼枝冰绡": (500, "暴击伤害", 0.72), "碎骨": (500, "暴击伤害", 0.72),
    "林间的咏叹调": (500, "暴击率", 0.36),
}

d = json.load(io.open(W + r"\武器_Weapons.json", encoding="utf-8"))
rows = []
for k, v in d.items():
    nm = re.sub(r"[（(]武器[)）]", "", (v.get("name") or "").strip())
    info = panel = ""
    for mod in (v.get("content") or {}).get("modules") or []:
        for c in mod.get("components") or []:
            t = c.get("title") or ""
            if t == "基础信息":
                info = clean(c.get("content") or "")
            elif t == "详细面板":
                panel = clean(c.get("content") or "")
    mt = re.search(r"武器类型\s*\|\s*([^\n|]+)", info)
    mw = re.search(r"攻击力[：:]\s*([\d.]+)", panel)
    if not mt or not mw:
        continue
    wt = mt.group(1).strip()
    if wt not in ("臂铠", "迅刀", "长刃", "音感仪", "佩枪"):
        continue
    w1 = float(mw.group(1))
    mv = re.search(r"(暴击率|暴击伤害|攻击力|攻击|共鸣效率|生命值|生命|防御力|防御)[：:]\s*([\d.]+)%", panel)
    kk = mv.group(1) if mv else ""
    v1 = float(mv.group(2)) / 100.0 if mv else 0.0

    if nm in VERIFIED:
        w, k, v = VERIFIED[nm]
        star = 5
        src = "已核实"
    elif w1 >= 500:
        w, k, v, star, src = w1, kk, v1, 5, "Lv90"
    elif w1 >= 400:
        w, k, v, star, src = w1, kk, v1, 4, "Lv90"
    elif abs(w1 - 47) < 0.1 or abs(w1 - 40) < 0.1:
        w, k, v, star, src = round(w1 * 12.5), kk, round(v1 * 4.5, 4), 5, "Lv1x12.5"
    elif abs(w1 - 33) < 0.1 or abs(w1 - 27) < 0.1:
        w, k, v, star, src = round(w1 * 12.5), kk, round(v1 * 4.5, 4), 4, "Lv1x12.5"
    else:
        w, k, v, star, src = w1, kk, v1, 3, "Lv90"
    rows.append({"n": nm, "t": wt, "s": star, "w": w, "k": k, "v": v, "src": src})

from collections import Counter
print("总 %d 把 | 星级 %s" % (len(rows), dict(Counter(r["s"] for r in rows))))
print("5★%d / 4★%d" % (sum(1 for r in rows if r["s"] == 5), sum(1 for r in rows if r["s"] == 4)))
print()
print("=== 5★ 全清单（%d 把）===" % sum(1 for r in rows if r["s"] == 5))
for r in sorted([x for x in rows if x["s"] == 5], key=lambda x: (x["t"], -x["w"])):
    print("  %-16s %-5s 白%-6s %-6s %-7s [%s]" % (r["n"], r["t"], r["w"], r["k"], "%.1f%%" % (r["v"] * 100), r["src"]))
print()
print("=== 4★ 全清单（%d 把）===" % sum(1 for r in rows if r["s"] == 4))
for r in sorted([x for x in rows if x["s"] == 4], key=lambda x: (x["t"], -x["w"])):
    print("  %-16s %-5s 白%-6s %-6s %-7s [%s]" % (r["n"], r["t"], r["w"], r["k"], "%.1f%%" % (r["v"] * 100), r["src"]))
