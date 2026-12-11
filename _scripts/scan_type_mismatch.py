# -*- coding: utf-8 -*-
"""升级 scan_type_mismatch：官方明文优先 + 分级风险
   ① 先建官方明文映射（"此次伤害为XX"）
   ② 对每处「名称前缀 vs type」不符，分三类：
      A 官方明文与 type 冲突  -> 真错（高优先）
      B 官方明文与 type 一致  -> 名实不符（正常，不动）
      C 无官方明文            -> 仅命名推断（低置信，需人工）
"""
import io, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_EXT = os.environ.get("WW_EXT_ROOT")


def _ext_root():
    p = _EXT or os.environ.get("WW_EXT_ROOT")
    if not p:
        raise SystemExit("需设置 WW_EXT_ROOT 指向外部数据根（其下应有 鸣潮Wiki数据 / 鸣潮wiki目录 / 数据-新）")
    return p


D = ROOT
W = os.path.join(_ext_root(), "鸣潮Wiki数据")


def clean(h):
    h = h.replace("&middot;", "·").replace("&nbsp;", " ").replace("&amp;", "&")
    h = re.sub(r"</t[dh]>", " | ", h); h = re.sub(r"</tr>", "\n", h)
    h = re.sub(r"<[^>]+>", "", h)
    return re.sub(r"[ \t]+", " ", h).strip()


# ① 官方明文映射（角色 -> 文本）
d = json.load(io.open(W + r"\角色_Characters.json", encoding="utf-8"))
OFF = {}
for k, v in d.items():
    nm = (v.get("name") or "").strip()
    t = ""
    for mod in (v.get("content") or {}).get("modules") or []:
        for c in mod.get("components") or []:
            if (c.get("title") or "") in ("技能介绍", "技能说明"):
                t += clean(c.get("content") or "") + "\n"
    if t:
        OFF[nm] = t


def official_type_of(chr_, skname):
    """从官方文本里找该技能的「为XX伤害」明文"""
    txt = OFF.get(chr_) or ""
    if not txt or not skname:
        return None
    # 取技能名末段做关键字（如 共鸣技能·不败恒阳·落袭 -> 不败恒阳·落袭 / 落袭）
    key = skname.replace("伤害", "")
    cands = [key]
    if "·" in key:
        cands.append(key.split("·")[-1])
    for cd in cands:
        if len(cd) < 2 or cd not in txt:
            continue
        # 在该关键字之后 200 字内找「为XX伤害」
        i = txt.index(cd)
        seg = txt[i:i + 260]
        m = re.search(r"为([\u4e00-\u9fa5]{2,8}?)伤害", seg)
        if m:
            ty = m.group(1)
            if ty.endswith("技能"):
                ty = ty[:-2]
            return ty
    return None


# ② 技能库
js = io.open(D + r"\data\角色-技能.js", encoding="utf-8").read()
m = re.search(r"window\.DATA_SKILLS_DB\s*=\s*\{", js)
i = m.end() - 1
dep = 0
for j in range(i, len(js)):
    if js[j] == "{":
        dep += 1
    elif js[j] == "}":
        dep -= 1
        if dep == 0:
            break
LIB = json.loads(js[i:j + 1])

PREFIX = [("普攻", "普攻"), ("重击", "重击"), ("空中攻击", "普攻"),
          ("闪避反击", "普攻"), ("共鸣技能", "共鸣技能"), ("共鸣解放", "共鸣解放"),
          ("变奏技能", "变奏"), ("延奏技能", "协奏"), ("声骸技能", "声骸")]

A, B, C = [], [], []
for cn, arr in LIB.items():
    for x in arr:
        nm = (x.get("name") or "")
        t = x.get("type") or ""
        exp = None
        for pre, e in PREFIX:
            if nm.startswith(pre):
                exp = e
                break
        if not exp or t == exp:
            continue
        off = official_type_of(cn, nm)
        if off and off != t:
            A.append((cn, x.get("code"), nm, t, off, exp))
        elif off and off == t:
            B.append((cn, x.get("code"), nm, t, exp))
        else:
            C.append((cn, x.get("code"), nm, t, exp))

print("A 官方明文与 type 冲突（真错！）：%d 处" % len(A))
for x in A[:30]:
    print("   %-8s [%-6s] %-28s type=%-6s 官方=%s" % (x[0], x[1], x[2][:26], x[3], x[4]))
print("\nB 官方明文与 type 一致（名实不符，正常）：%d 处" % len(B))
for x in B[:10]:
    print("   %-8s [%-6s] %-28s type=%s" % (x[0], x[1], x[2][:26], x[3]))
print("\nC 无官方明文（只能按命名，低置信）：%d 处" % len(C))
from collections import Counter
print("   分布：", dict(Counter((x[4], x[3]) for x in C)))

io.open(D + r"\_scripts\_type_audit.json", "w", encoding="utf-8").write(
    json.dumps({"A": A, "B": B, "C": C}, ensure_ascii=False, indent=1))
