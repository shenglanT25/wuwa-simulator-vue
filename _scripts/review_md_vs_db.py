# -*- coding: utf-8 -*-
"""审核表 v2：排除通用名，只列可唯一定位的差异；并对每条给出 md 证据片段"""
import io, sys, os, re, json
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_EXT = os.environ.get("WW_EXT_ROOT")


def _ext_root():
    p = _EXT or os.environ.get("WW_EXT_ROOT")
    if not p:
        raise SystemExit("需设置 WW_EXT_ROOT 指向外部数据根（其下应有 鸣潮Wiki数据 / 鸣潮wiki目录 / 数据-新）")
    return p


D = os.path.join(_ext_root(), "鸣潮wiki目录", "鸣潮", "鸣潮角色")
HTML = os.path.join(ROOT, "鸣潮伤害模拟器.html")
s = open(HTML, encoding="utf-8").read()
i = s.index("const SKILLS_DB = "); j = s.index("\n", i)
db = json.loads(s[i+len("const SKILLS_DB = "):j].rstrip(";"))

NORMMAP = {"普攻":"普攻","重击":"重击","共鸣技能":"共鸣技能","共鸣解放":"共鸣解放",
           "变奏":"变奏","延奏":"协奏","声骸技能":"声骸","声骸":"声骸"}
# 通用名：无法定位，跳过
GENERIC = {"技能伤害","技能治疗量","治疗量","护盾","技能"}

secs_of = {}   # 角色 → [(小节名, 类型集合, 包含技能名)]
for f in sorted(os.listdir(D)):
    if not f.endswith(".md"): continue
    nm = f.replace(".md", "")
    txt = open(os.path.join(D, f), encoding="utf-8", errors="replace").read()
    secs = []
    for m in re.finditer(r"\n###\s*4\.(\d+)\s*([^\n]*)\n(.*?)(?=\n###\s*4\.|\n##\s*五|\Z)", txt, re.S):
        head, body = m.group(2).strip(), m.group(3)
        kinds = set()
        for mm in re.finditer(r"倍率区[（(]([^）)]+)[）)]", body):
            k = NORMMAP.get(mm.group(1).strip())
            if k: kinds.add(k)
        if not kinds: continue
        tab = re.split(r"[：:]", head)[0].strip()
        secs.append((tab, kinds, body))
    secs_of[nm] = secs

lines = []
diff_n = 0
for nm in sorted(db):
    secs = secs_of.get(nm) or []
    if not secs: continue
    rows = []
    for it in db[nm]:
        short = re.sub(r"(伤害|治疗量|护盾|护盾量|减伤|回复生命值)$", "", it["name"]).strip("· ")
        key = re.split(r"[·！!（(]", short)[0].strip()
        if len(key) < 2 or key in GENERIC or it["name"] in GENERIC: continue
        cand = [(tab, kinds) for tab, kinds, body in secs if (key in body or it["name"] in body)]
        if not cand: continue
        minlen = min(len(k) for _, k in cand)
        cand = [(t, k) for t, k in cand if len(k) == minlen]
        if len(cand) != 1: continue                    # 歧义 → 跳过
        tab, kinds = cand[0]
        if it["type"] in kinds: continue
        # 取证：小节里包含该技能名的那句话
        body = next(b for t, k, b in secs if t == tab and k == kinds)
        ev = ""
        m = re.search(r"[^\n。；|]{0,70}" + re.escape(key) + r"[^\n。；|]{0,70}", body)
        if m: ev = m.group(0).replace("\n", " ").strip()[:130]
        rows.append((it, tab, sorted(kinds), ev))
    if rows:
        diff_n += 1
        lines.append("=" * 80)
        lines.append("### %s  （md 小节数 %d）" % (nm, len(secs)))
        for it, tab, kinds, ev in rows:
            lines.append("   [%s] %s" % (it.get("code"), it["name"]))
            lines.append("        库内=%-6s   md小节=%s → %s   mult=%s" % (it["type"], tab, "/".join(kinds), it.get("mult")))
            if ev: lines.append("        证据: %s" % ev)

open(os.path.join(os.environ["TEMP"], "review2.txt"), "w", encoding="utf-8").write("\n".join(lines))
print("可定位的差异角色数: %d" % diff_n)
