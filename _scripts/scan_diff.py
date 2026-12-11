# -*- coding: utf-8 -*-
"""改进版差异扫描：过滤非技能行，聚焦「官方有、库里没有的真正技能」。

非技能行特征（排除）：
  · 含「属性加成 / 分支强化 / 技能数据 / 技能倍率」
  · 含「耐力消耗 / 冷却时间 / 治疗量 / 护盾量 / 回复 / 持续时间 / 上限 / 能量 / 协奏值」
  · 纯数字开头、含 %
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

NON_SKILL = re.compile(
    r"属性加成|分支强化|技能数据|技能倍率|耐力消耗|冷却时间|治疗量|护盾量|回复|持续时间|"
    r"上限|能量|协奏|消耗|间隔|获取途径|秒$|层数|移速|抗性|减免|回复量|次数")


def clean(h):
    h = h.replace("&middot;", "·").replace("&nbsp;", " ").replace("&amp;", "&")
    h = re.sub(r"</t[dh]>", " | ", h)
    h = re.sub(r"</tr>", "\n", h)
    h = re.sub(r"<[^>]+>", "", h)
    return re.sub(r"[ \t]+", " ", h).strip()


def norm(x):
    return re.sub(r"(每段)?(第[一二三四五六七八九十\d]+段)?(伤害|治疗量)$", "", x).strip()


db = json.load(io.open(W + r"\角色_Characters.json", encoding="utf-8"))
js = io.open(D + r"\data\角色-技能.js", encoding="utf-8").read()
m = re.search(r"window\.DATA_SKILLS_DB\s*=\s*(\{.*?\});\s*\n", js, flags=re.S)
lib = json.loads(m.group(1))

out = []
for k, v in db.items():
    nm = (v.get("name") or "").strip()
    comps = {}
    for mod in (v.get("content") or {}).get("modules") or []:
        for c in mod.get("components") or []:
            comps[c.get("title") or ""] = c.get("content") or ""
    intro, chain = comps.get("技能介绍", ""), comps.get("共鸣链", "")

    # 官方技能行名（过滤非技能）
    onames = []
    for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", intro, flags=re.S):
        tds = re.findall(r"<td[^>]*>(.*?)</td>", tr, flags=re.S)
        if not tds:
            continue
        t0 = clean(tds[0])
        if not t0 or len(t0) >= 44 or t0 == "等级":
            continue
        if NON_SKILL.search(t0):
            continue
        onames.append(t0)

    loc = lib.get(nm, [])
    pool = set()
    for x in loc:
        for f in ("name", "group", "sname"):
            if x.get(f):
                pool.add(norm(x[f]))
                pool.add(x[f])
    miss = [o for o in onames if norm(o) not in pool and o not in pool]

    # 共鸣链里提到的「XX·YY」型技能名，是否在库里
    cskills = set()
    for mm in re.finditer(r"[\u4e00-\u9fa5]{2,8}·[\u4e00-\u9fa5]{2,10}", chain or ""):
        cskills.add(mm.group(0))
    cmiss = [s for s in cskills if not any(
        s in (x.get("name") or "") or s in (x.get("group") or "") or (x.get("name") or "") in s
        for x in loc)]

    out.append((nm, len(loc), len(onames), miss, sorted(cmiss)[:6],
                sum(1 for x in loc if x.get("chain"))))

lines = ["# 技能库差异清单（聚焦真技能）", "", "> 生成器：`_scripts/scan_diff.py`", "",
         "| 角色 | 库条数 | 官方行名 | chain | 官方有/库缺（行名） | 共鸣链提到但库无 |",
         "|---|---|---|---|---|---|"]
print("=== 有真差异的角色 ===")
nbad = 0
for nm, nloc, non, miss, cmiss, nch in sorted(out, key=lambda x: -(len(x[3]) + len(x[4]))):
    lines.append("| %s | %d | %d | %d | %s | %s |" % (
        nm, nloc, non, nch, "、".join(miss[:4]) or "—", "、".join(cmiss) or "—"))
    if miss or cmiss:
        nbad += 1
        if nbad <= 22:
            print("  %-14s 行名缺%d 链提及缺%d | %s | %s" % (
                nm, len(miss), len(cmiss), "、".join(miss[:3])[:46], "、".join(cmiss)[:52]))
io.open(D + r"\_docs\技能库差异清单.md", "w", encoding="utf-8", newline="\n").write("\n".join(lines))
print("\n总角色 %d | 有差异 %d" % (len(out), nbad))
print("已写出 _docs\\技能库差异清单.md")
