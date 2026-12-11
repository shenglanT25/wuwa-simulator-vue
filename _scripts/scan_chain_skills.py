# -*- coding: utf-8 -*-
"""链解锁技能候选（收窄版）：
   · 只取「<动作>·<名>」且动作是已知技能前缀（普攻/重击/共鸣技能/共鸣解放/变奏/延奏/声骸/空中/闪避反击/战术闪避）
   · 且该名称在技能库的 name/group/sname 中**完全无匹配**（前缀+名都要对不上）
   · 链序号按 <tr> 顺序（跳过表头）重新编号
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

ACT = ["共鸣解放", "共鸣技能", "共鸣回路", "普攻", "重击", "变奏技能", "变奏", "延奏技能",
       "延奏", "声骸技能", "声骸", "空中攻击", "闪避反击", "战术闪避", "下落攻击", "谐度破坏"]
PAT = re.compile(r"(?:" + "|".join(ACT) + r")·[\u4e00-\u9fa5]{2,10}")


def clean(h):
    h = h.replace("&middot;", "·").replace("&nbsp;", " ").replace("&amp;", "&")
    h = re.sub(r"</t[dh]>", " | ", h)
    h = re.sub(r"</tr>", "\n", h)
    h = re.sub(r"<[^>]+>", "", h)
    return re.sub(r"[ \t]+", " ", h).strip()


db = json.load(io.open(W + r"\角色_Characters.json", encoding="utf-8"))
js = io.open(D + r"\data\角色-技能.js", encoding="utf-8").read()
m = re.search(r"window\.DATA_SKILLS_DB\s*=\s*(\{.*?\});\s*\n", js, flags=re.S)
lib = json.loads(m.group(1))

lines = ["# 链解锁技能候选（收窄版）", "",
         "> 生成器：`_scripts/scan_chain_skills.py`",
         "> 仅列「共鸣链提到、技能库无同名前缀」的候选，供人工确认是否为新解锁技能。", ""]

n = 0
for k, v in db.items():
    nm = (v.get("name") or "").strip()
    chain = ""
    for mod in (v.get("content") or {}).get("modules") or []:
        for c in mod.get("components") or []:
            if (c.get("title") or "") == "共鸣链":
                chain = c.get("content") or ""
    if not chain:
        continue
    loc = lib.get(nm, [])
    blob = " ".join((x.get("name") or "") + " " + (x.get("group") or "") + " " + (x.get("sname") or "")
                    for x in loc)

    rows = []
    for r in re.findall(r"<tr[^>]*>(.*?)</tr>", chain, flags=re.S):
        tds = re.findall(r"<td[^>]*>(.*?)</td>", r, flags=re.S)
        if len(tds) < 2:
            continue
        body = clean(tds[1])
        if body and body != "效果":
            rows.append(body)

    hits = []
    for idx, body in enumerate(rows, 1):
        cand = set()
        for mm in PAT.finditer(body):
            s = mm.group(0)
            # 前缀 + 名 都要在库里找不到
            act, _, tail = s.partition("·")
            if tail and tail not in blob:
                cand.add(s)
        if cand:
            hits.append((idx, sorted(cand)))

    if hits:
        n += 1
        lines.append("## %s（官方 %d 链）" % (nm, len(rows)))
        for idx, cs in hits:
            lines.append("- **%d链**: %s" % (idx, "、".join(cs)))
        lines.append("")

io.open(D + r"\_docs\链解锁技能候选.md", "w", encoding="utf-8", newline="\n").write("\n".join(lines))
print("有候选的角色: %d / %d" % (n, len(lib)))
print()
print("\n".join(lines[4:70]))
