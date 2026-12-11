# -*- coding: utf-8 -*-
"""技能库 vs 官方数据 的比对工具。

官方结构：角色 -> 技能介绍(tab 段落) -> 小标题(sname) -> 行名(倍率表行)
技能库结构：DATA_SKILLS_DB[角色] = [{code, name, group, sname, type, elem, mult, chain}]

输出：该角色的「分支(tab/sname)」清单 + 「行名」清单，与技能库对照。
用法：python cmp_skills.py 清宵
"""
import io, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_EXT = os.environ.get("WW_EXT_ROOT")


def _ext_root():
    p = _EXT or os.environ.get("WW_EXT_ROOT")
    if not p:
        raise SystemExit("需设置 WW_EXT_ROOT 指向外部数据根（其下应有 鸣潮Wiki数据 / 鸣潮wiki目录 / 数据-新）")
    return p


W = os.path.join(_ext_root(), "鸣潮Wiki数据")
D = ROOT

TAB_BRANCH = {"常态攻击": 1, "共鸣技能": 2, "共鸣回路": 3,
              "共鸣解放": 4, "变奏技能": 5, "延奏技能": 6, "谐度破坏": 7}


def clean(h):
    h = h.replace("&middot;", "·").replace("&nbsp;", " ").replace("&amp;", "&")
    h = re.sub(r"<[^>]+>", "", h)
    return re.sub(r"[ \t]+", " ", h).strip()


def official(name):
    """返回 {tab: [(sname, [行名...]), ...]}"""
    db = json.load(io.open(W + r"\角色_Characters.json", encoding="utf-8"))
    for k, v in db.items():
        if (v.get("name") or "").strip() != name:
            continue
        for m in (v.get("content") or {}).get("modules") or []:
            for c in m.get("components") or []:
                if (c.get("title") or "") != "技能介绍":
                    continue
                return c.get("content") or ""
    return ""


def local(name):
    s = io.open(D + r"\data\角色-技能.js", encoding="utf-8").read()
    m = re.search(r"window\.DATA_SKILLS_DB\s*=\s*(\{.*?\});\s*\n", s, flags=re.S)
    db = json.loads(m.group(1))
    return db.get(name, [])


if __name__ == "__main__":
    nm = sys.argv[1] if len(sys.argv) > 1 else "清宵"
    html = official(nm)
    print("=" * 70)
    print("角色：%s" % nm)
    print("=" * 70)

    # 官方：段落 <p> 里的 tab 名 + sname
    txt = clean(html)
    print("\n--- 官方「技能介绍」里的段落/小标题（按顺序）---")
    for x in re.findall(r"<p[^>]*>(.*?)</p>", html, flags=re.S):
        t = clean(x)
        if t and len(t) <= 30:
            print("   ", t)

    print("\n--- 官方「技能数据」表首列行名 ---")
    rows = []
    for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", html, flags=re.S):
        tds = re.findall(r"<td[^>]*>(.*?)</td>", tr, flags=re.S)
        if tds:
            t0 = clean(tds[0])
            if t0 and len(t0) < 40 and t0 != "等级":
                rows.append(t0)
    for r in rows:
        print("   ", r)

    print("\n--- 技能库条目（%d 条）---" % len(local(nm)))
    for it in local(nm):
        print("   [%s] group=%-14s sname=%-12s name=%-22s type=%-5s mult=%-8s chain=%s" % (
            it.get("code"), (it.get("group") or "")[:12], (it.get("sname") or "")[:10],
            (it.get("name") or "")[:20], it.get("type"), it.get("mult"), it.get("chain", 0)))
