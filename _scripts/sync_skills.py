# -*- coding: utf-8 -*-
"""同步手写 SKILLS 的 code 到新规则（动作前缀 + 强化大写 + 类内编号）。

   用法：python sync_skills.py            # 只出计划，不写文件
         python sync_skills.py --apply   # 写回 HTML

   与 build_final.py 对 SKILLS_DB 的规则一致：
   - code = 动作类别（a/z/空/s/e/r/变/延/q/治），与 type 无关
   - 强化 → 大写；STRONG 清单取自人工核对（与 SKILLS_DB 的结论对照过）
   - 同前缀在角色内连续编号；变/延/q/治 单例时不带数字
"""
import io, sys, os, re

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
APPLY = "--apply" in sys.argv
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HTML = os.path.join(ROOT, "鸣潮伤害模拟器.html")

# 强化条目（与 SKILLS_DB 的推导结果一一对照）
STRONG = {
  "zan":  ("zpx","zjm","zzy","zsl","r2"),                    # 重斩×4 + 终绝将至之刻
  "chun": ("m1","m2","m3","m4","ax","xw","cs","yr"),          # 蔓舞×4 + 黯蕊猎心 + 旋舞 + 偿赎 + 一日花
  "jin":  ("l1","l2","l3","l4","lz","ls"),                    # 凌霄·普攻×4 + 凌霄·重击 + 凌霄·闪避反击
  "shou": ("yy1",),                                           # 重击·演绎
}
KEEP = {("zan", "dodge")}    # 占位条目「闪避(无伤害)」，非标准类别，保持原样
# 名字里不含动作词、需人工指认的条目 → (前缀, 是否强化)
OVERRIDE = {
  ("chun", "mj"): ("a", False),    # 烬华蔓舞：普攻段5「长按普攻，将会施放普攻 烬华蔓舞」
  ("chun", "yr"): ("e", True),     # 共鸣回路·一日花：SKILLS_DB 判为 E2
  ("jin",  "jlp"): ("e", False),   # 惊龙破空·喷（合并条目，对应 SKILLS_DB 的惊龙破空·熠日 e4）
  ("qing", "s12"): ("e", True),    # 浮声一刹·凌霄：「共鸣技能替换为 浮声一刹·凌霄」
  ("mo",   "s20"): ("谐", False),  # 震谐响应·粒子射流（谐度破坏类，用户定的新前缀）
}

def skill_pfx(name, typ):
    """判定顺序必须与 build_final.py 的 hard_prefix 一致；
       先剥离括号里的补充说明（如「重斩·闪裂(闪避反击·强化)」）"""
    name = re.sub(r"[（(][^）)]*[）)]", "", name).strip()
    if typ == "变奏" or "变奏" in name: return "变"
    if typ in ("协奏", "延奏") or "延奏" in name: return "延"
    if typ == "声骸" or "声骸" in name: return "q"
    if typ == "治疗": return "治"
    if any(x in name for x in ("闪避反击", "极限闪避", "战术闪避")): return "s"
    if "空中攻击" in name or "下落攻击" in name or "下落" in name or name.startswith("空中"): return "空"
    if "重击" in name or "重斩" in name: return "z"
    if "普攻" in name or "常态攻击" in name: return "a"
    if "共鸣解放" in name: return "r"
    if "共鸣技能" in name: return "e"
    if typ == "共鸣解放": return "r"
    if typ == "共鸣技能": return "e"
    if typ == "重击": return "z"
    if typ == "普攻": return "a"
    return None

s = open(HTML, encoding="utf-8").read()
i = s.index("const SKILLS = {"); j = s.index("\n};", i) + 3
block = s[i:j]
ENTRY = re.compile(r'\{\s*id:"([^"]+)",\s*code:"([^"]*)",\s*name:"([^"]+)",\s*type:"([^"]+)"', re.S)

spans = [(m.group(1), m.start()) for m in re.finditer(r'\n  (\w+): \[', block)]
spans.append((None, len(block)))

plan = []
def make_repl(char, cnt):
    def repl(mo):
        id_, code, name, typ = mo.group(1), mo.group(2), mo.group(3), mo.group(4)
        if (char, id_) in KEEP:
            plan.append((char, id_, typ, code, code, name, "")); return mo.group(0)
        ov = OVERRIDE.get((char, id_))
        pfx = ov[0] if ov else skill_pfx(name, typ)
        if not pfx:
            plan.append((char, id_, typ, code, code, name, "  （无法推断，保持）")); return mo.group(0)
        strong = (id_ in STRONG.get(char, ())) or (ov[1] if ov else False)
        if pfx in ("变", "延", "q", "治"):
            cnt[pfx] = cnt.get(pfx, 0) + 1
            new = pfx if cnt[pfx] == 1 else pfx + str(cnt[pfx])
        elif pfx == "谐":
            cnt[pfx] = cnt.get(pfx, 0) + 1
            new = pfx if cnt[pfx] == 1 else pfx + str(cnt[pfx])
        else:
            k = pfx.upper() if (strong and pfx in ("a","z","s","e","r","空")) else pfx
            cnt[k] = cnt.get(k, 0) + 1
            new = k + str(cnt[k])
        plan.append((char, id_, typ, code, new, name, "" if new == code else "   ← 改"))
        if new != code:
            return mo.group(0).replace('code:"%s"' % code, 'code:"%s"' % new, 1)
        return mo.group(0)
    return repl

parts, prev = [], 0
for ci in range(len(spans) - 1):
    char, st = spans[ci]
    en = spans[ci + 1][1]
    parts.append(block[prev:st])
    parts.append(re.sub(ENTRY, make_repl(char, {}), block[st:en]))
    prev = en
parts.append(block[prev:])
new_block = "".join(parts)

print("角色  id     类型      旧code → 新code   技能名")
lastc = None
for char, id_, typ, old, new, name, mark in plan:
    if char != lastc:
        print("-" * 78); lastc = char
    print("%-6s %-7s %-8s %-6s → %-6s %s%s" % (char, id_, typ, old, new, name, mark))
chg = sum(1 for p in plan if p[3] != p[4])
print("\n共 %d 条，其中变化 %d 条" % (len(plan), chg))

from collections import Counter
bychar = {}
for p in plan:
    bychar.setdefault(p[0], []).append(p[4])
dups = [(c, k, v) for c, lst in bychar.items() for k, v in Counter(lst).items() if v > 1]
print("同角色内重复 code：%s" % (dups if dups else "无"))

if APPLY:
    open(HTML, "w", encoding="utf-8", newline="").write(s[:i] + new_block + s[j:])
    print("已写回 HTML")
else:
    print("（未写文件；加 --apply 才写）")
