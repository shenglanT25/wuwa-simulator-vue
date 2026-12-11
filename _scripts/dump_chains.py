# -*- coding: utf-8 -*-
"""按 <tr> 解析「共鸣链」表格（每行 = 1 链：td[0]=链名, td[1]=效果）。"""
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
    h = re.sub(r"<[^>]+>", "", h)
    return re.sub(r"\s+", " ", h).strip()


def parse_chain(html):
    rows = re.findall(r"<tr[^>]*>(.*?)</tr>", html, flags=re.S)
    out = []
    for r in rows:
        tds = re.findall(r"<td[^>]*>(.*?)</td>", r, flags=re.S)
        if len(tds) < 2:
            continue
        name = clean(tds[0])
        body = tds[1]
        # 效果按 <p> 拆句
        ps = re.findall(r"<p[^>]*>(.*?)</p>", body, flags=re.S)
        if not ps:
            ps = [body]
        effs = [clean(p) for p in ps]
        effs = [e for e in effs if e and e not in ("效果",)]
        if name == "名称" and not effs:
            continue
        out.append((name, effs))
    return out


db = json.load(io.open(W + r"\角色_Characters.json", encoding="utf-8"))
lines = ["# 官方共鸣链原文汇总（64 角色）", "",
         "> 源：`角色_Characters.json` → `modules[角色养成].components[共鸣链]`",
         "> 生成器：`_scripts/dump_chains.py`", "",
         "**乘区预判**：伤害提升/加成→增伤 · 伤害加深→加深 · 目标受到→易伤 · 倍率提升→倍率 · "
         "暴击/暴伤→双爆 · 无视防御→防御 · 抗性降低→抗性 · 谐度破坏增幅→忽略(非伤害)",
         "", "---", ""]

allrows = []
nchr = 0
bad = []
for k, v in db.items():
    nm = (v.get("name") or "").strip()
    html = ""
    for m in (v.get("content") or {}).get("modules") or []:
        for c in m.get("components") or []:
            if (c.get("title") or "") == "共鸣链":
                html = c.get("content") or ""
    if not html:
        bad.append(nm)
        continue
    chains = parse_chain(html)
    nchr += 1
    lines.append("## %s（%d 链）" % (nm, len(chains)))
    lines.append("")
    for idx, (cname, effs) in enumerate(chains, 1):
        lines.append("**%d链 · %s**" % (idx, cname))
        for e in effs:
            lines.append("- %s" % e)
            allrows.append((nm, idx, e))
        lines.append("")
    lines.append("")

io.open(D + r"\_docs\共鸣链原文汇总.md", "w", encoding="utf-8", newline="\n").write("\n".join(lines))

print("有共鸣链数据角色:", nchr, "| 无:", bad)
print("总效果条目:", len(allrows))
print("链数分布:", dict(collections.Counter(len(parse_chain("")) for _ in [])))
# 抽查
print("\n--- 清宵前 12 条 ---")
for nm, idx, e in allrows:
    if nm == "清宵" and idx <= 2:
        print("  %d链: %s" % (idx, e[:110]))
