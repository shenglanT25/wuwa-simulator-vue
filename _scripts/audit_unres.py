# -*- coding: utf-8 -*-
"""核对助手：从归纳表读取「无法判定前缀」的条目，逐条打印它在 tab 描述中的上下文。

   用法：python audit_unres.py [角色名 ...]
        不带参数 = 全部
        也可用 --nonskill 一并列出被标注为「非技能」的条目

   输出每条的：所在 tab / 描述中的上下文 / 该 tab 的数据行
"""
import io, sys, os, json, re, html as _html

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_EXT = os.environ.get("WW_EXT_ROOT")


def _ext_root():
    p = _EXT or os.environ.get("WW_EXT_ROOT")
    if not p:
        raise SystemExit("需设置 WW_EXT_ROOT 指向外部数据根（其下应有 鸣潮Wiki数据 / 鸣潮wiki目录 / 数据-新）")
    return p


JSONF = os.path.join(_ext_root(), "鸣潮Wiki数据", "角色_Characters.json")
MD = os.path.join(ROOT, "_docs", "技能简写归纳表.md")
CTX = 110

def split_tab(raw):
    txt = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", _html.unescape(raw))).strip()
    if "技能数据" in txt:
        body, tail = txt.split("技能数据", 1)
    else:
        m = re.search(r"等级\s*Lv\s*1\b", txt)
        if not m: return None
        body, tail = txt[:m.start()], txt[m.start():]
    tail = re.sub(r"^.*?Lv 10\s*", "", tail)
    rows = []
    for r in re.findall(r"([\u4e00-\u9fa5A-Za-z0-9【】·！!「」]+?)\s+[\d.]+%", tail):
        r = r.strip()
        if not r or r in rows: continue
        rows.append(r)
    return body, rows

# ---- 读 md 的「无法判定前缀」清单 ----
md = open(MD, encoding="utf-8").read()
sec = md.split("### 无法判定前缀的条目", 1)
if len(sec) < 2:
    print("md 里找不到清单节"); sys.exit(1)
want = []
for line in sec[1].splitlines():
    m = re.match(r"\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|", line)
    if m and m.group(1) not in ("角色", "---"):
        want.append((m.group(1), m.group(2)))

ARG = [a for a in sys.argv[1:] if not a.startswith("-")]
if ARG:
    want = [w for w in want if w[0] in ARG]

d = json.load(open(JSONF, encoding="utf-8"))
NAME2TABS = {}
for k, v in d.items():
    if not isinstance(v, dict): continue
    nm = str(v.get("name","")).strip()
    tabs = []
    for mo in v.get("content",{}).get("modules", []):
        for comp in (mo.get("components") or []):
            for t in (comp.get("tabs") or []):
                sp = split_tab(str(t.get("content") or ""))
                if sp and sp[1]:
                    tabs.append(((t.get("title") or "").strip(), sp[0], sp[1]))
    NAME2TABS[nm] = tabs

out, miss = [], 0
for c, name in want:
    tabs = NAME2TABS.get(c, [])
    core = re.sub(r"(伤害|治疗量|护盾量|护盾|减免)$", "", name).strip("· ")
    core = core.replace("（每次）", "").strip()
    cand = [t for t in tabs if any(core in r or r in name for r in t[2])] or tabs
    out.append("─" * 88)
    out.append("【%s】%s" % (c, name))
    for tn, body, rows in cand:
        out.append("   [tab=%s] 数据行: %s" % (tn, " | ".join(rows)))
        at = body.find(core) if core else -1
        if at < 0:
            key = re.split(r"[·！!（(]", core)[0].strip()
            at = body.find(key) if len(key) >= 2 else -1
        if at >= 0:
            out.append("      上下文: …%s…" % body[max(0, at-CTX):at+CTX+len(core)])
        else:
            out.append("      上下文: （描述中未出现该名，需看数据行归属）")
    if not tabs:
        out.append("   !! JSON 里找不到该角色的 tab")

print("清单 %d 条（本次过滤后 %d 条）" % (len(want), len(want)))
print("\n".join(out))
