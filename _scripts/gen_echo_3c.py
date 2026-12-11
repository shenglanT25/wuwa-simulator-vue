# -*- coding: utf-8 -*-
"""生成 3C 声骸数据：DATA_ECHO_3C_DB（53 条）+ DATA_SET_3C（套装 → 3C 声骸）。
   解析规则与 4C 完全相同（复用 gen_echo_4c 里的函数）。
   输出到 data/声骸-首位.js（追加两个 window 变量）。
"""
import io, json, os, re, collections, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_echo_4c import strip, parse_skill_5star, first_bonus, q_of, ELEMS

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def _ext_root():
    p = os.environ.get("WW_EXT_ROOT")
    if not p:
        raise SystemExit("需设置 WW_EXT_ROOT 指向外部数据根（其下应有 鸣潮Wiki数据 / 鸣潮wiki目录 / 数据-新）")
    return p


_EXT = _ext_root()
W = os.path.join(_EXT, "鸣潮Wiki数据")
D = os.path.join(ROOT, "data")


def norm(s):
    return re.sub(r"[（(]声骸[)）]", "", (s or "")).strip()


# ---------- 合鸣 id → 拼音 id（与 ECHOES[].id 一致，供 SET_3C 做 key）----------
import gen_echo_set as GS          # 复用 OLD_ID / new_id
res = json.load(io.open(W + r"\合鸣效果_Resonance.json", encoding="utf-8"))
id2fid = {}
name2fid = {}
for k, v in res.items():
    nm = norm(v.get("name")).replace("（合鸣）", "")
    fid = GS.OLD_ID.get(nm) or GS.new_id(nm)
    id2fid[k] = fid
    name2fid[nm] = fid
# 补录的 3 个（不在官方 JSON 里，用其拼音 id）
name2fid.update({"命理崩毁之弦": "mlhy", "衔梦照世之心": "xmzs", "镜影流电之瞬": "jyld"})
for fid in ("mlhy", "xmzs", "jyld"):
    id2fid[fid] = fid


def build(fn, cost):
    d = json.load(io.open(W + fn, encoding="utf-8"))
    rows, setmap = [], collections.defaultdict(list)
    for k, v in d.items():
        nm = norm(v.get("name"))
        txt, info = "", ""
        for mod in (v.get("content") or {}).get("modules") or []:
            for c in mod.get("components") or []:
                t = c.get("title") or ""
                if "声骸技能" in t:
                    txt = strip(c.get("content"))
                if "声骸信息" in t:
                    info = c.get("content") or ""
        d5 = parse_skill_5star(txt)
        fb = first_bonus(d5)
        elem = ""
        for e in ELEMS:
            if e in d5[:60]:
                elem = e
                break
        qk = "hp" if "生命上限" in d5 else ("def" if "防御" in d5 else "atk")
        rows.append({"name": nm, "elem": elem, "first": fb,
                     "desc": d5[:400], "q": q_of(d5), "qKind": qk, "cost": cost})
        for i in re.findall(r"/mc/item/(\d+)", info):
            fid = id2fid.get(i)
            if fid:
                setmap[fid].append(nm)
    rows.sort(key=lambda x: x["name"])
    return rows, setmap


rows3, set3 = build(r"\声骸3c_Echoes_COST3.json", 3)

# ---------- 写回 声骸-首位.js ----------
p = D + r"\声骸-首位.js"
s = io.open(p, encoding="utf-8").read()

# 1) 追加 DATA_ECHO_3C_DB
js3 = json.dumps(rows3, ensure_ascii=False, separators=(",", ":"))
if "window.DATA_ECHO_3C_DB" in s:
    s = re.sub(r"window\.DATA_ECHO_3C_DB\s*=\s*\[.*?\];",
               "window.DATA_ECHO_3C_DB = " + js3 + ";", s, flags=re.S)
else:
    s = s.rstrip() + "\n\n// 3C 首位声骸（含首位效果的按官方原文解析）\n" + \
        "window.DATA_ECHO_3C_DB = " + js3 + ";\n"

# 2) 追加/更新 DATA_SET_3C
js_set3 = json.dumps({k: sorted(set(v)) for k, v in set3.items()}, ensure_ascii=False, separators=(",", ":"))
if "window.DATA_SET_3C" in s:
    s = re.sub(r"window\.DATA_SET_3C\s*=\s*\{.*?\};",
               "window.DATA_SET_3C = " + js_set3 + ";", s, flags=re.S)
else:
    s = s.rstrip() + "\n// 套装 → 可用 3C（按合鸣归属）\n" + \
        "window.DATA_SET_3C = " + js_set3 + ";\n"

io.open(p, "w", encoding="utf-8", newline="\n").write(s)

print("DATA_ECHO_3C_DB：%d 条" % len(rows3))
print("其中含首位效果的：%d" % len([r for r in rows3 if r["first"]]))
for r in rows3:
    if r["first"]:
        print("   %-16s %s" % (r["name"], json.dumps(r["first"], ensure_ascii=False)))
print()
print("DATA_SET_3C：%d 个合鸣有 3C" % len(set3))
for k in list(set3)[:8]:
    print("   %-12s %s" % (k, set3[k]))
