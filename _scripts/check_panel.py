# -*- coding: utf-8 -*-
"""校验 data/角色-面板.js 的 DATA_CHAR_DB 与 .md 准确面板是否一致。
   用法: python check_panel.py 角色1 角色2 ...
"""
import io, os, re, sys, json

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_EXT = os.environ.get("WW_EXT_ROOT")


def _ext_root():
    p = _EXT or os.environ.get("WW_EXT_ROOT")
    if not p:
        raise SystemExit("需设置 WW_EXT_ROOT 指向外部数据根（其下应有 鸣潮Wiki数据 / 鸣潮wiki目录 / 数据-新）")
    return p


MD = os.path.join(_ext_root(), "鸣潮wiki目录", "鸣潮", "鸣潮角色")
JS = os.path.join(ROOT, "data", "角色-面板.js")


def load_db():
    src = io.open(JS, encoding="utf-8").read()
    m = re.search(r"window\.DATA_CHAR_DB\s*=\s*(\[.*?\]);", src, flags=re.S)
    if not m:
        raise SystemExit("DATA_CHAR_DB 未找到")
    return {x["k"]: x for x in json.loads(m.group(1))}


def parse_md(name):
    """从 .md 提取 基础面板 / 突破加成"""
    p = os.path.join(MD, name + ".md")
    if not os.path.exists(p):
        return None
    t = io.open(p, encoding="utf-8").read()
    out = {}
    # 基础面板
    base = {}
    m = re.search(r"##\s*一、基础面板.*?\n(.*?)(?=\n##\s|\Z)", t, flags=re.S)
    if m:
        for k, v in re.findall(r"\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|", m.group(1)):
            base[k] = v.strip()
    out["base"] = base
    # 突破加成
    br = {}
    m = re.search(r"##\s*二、突破加成.*?\n(.*?)(?=\n##\s|\Z)", t, flags=re.S)
    if m:
        for row in re.findall(r"\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|[^|]*\|", m.group(1)):
            br[row[0].strip()] = row[1].strip()
    out["break"] = br
    return out


def num(s):
    m = re.search(r"([\d.]+)", s or "")
    return float(m.group(1)) if m else None


def pct(s):
    m = re.search(r"([\d.]+)\s*%", s or "")
    return float(m.group(1)) / 100.0 if m else None


def check(name, db):
    md = parse_md(name)
    if md is None:
        return ["  %s: 无 .md 素材" % name]
    if name not in db:
        return ["  %s: 不在 DATA_CHAR_DB" % name]
    d = db[name]
    b, br = md["base"], md["break"]
    out = []
    pairs = [
        ("基础攻击", "atk", d.get("atk"), num),
        ("基础防御", "def", d.get("def"), num),
        ("基础生命", "life", d.get("life"), num),
        ("暴击率", "crit", d.get("crit"), pct),
        ("暴击伤害", "cdm", d.get("cdm"), pct),
    ]
    for mdkey, jskey, cur, fn in pairs:
        exp = fn(b.get(mdkey))
        if exp is None:
            out.append("  %-6s js=%-8s md=(缺)" % (jskey, cur))
            continue
        ok = cur is not None and abs(float(cur) - exp) < 0.005
        if not ok:
            out.append("  ❌ %-6s js=%-8s md=%-8s" % (jskey, cur, exp))
    # 突破加成
    bpairs = [("攻击力%", "bAtk"), ("暴击率", "bCrit"), ("暴击伤害", "bCdm")]
    for mdkey, jskey in bpairs:
        v = br.get(mdkey)
        if v is None:
            continue
        exp = pct(v) or 0.0
        cur = float(d.get(jskey) or 0)
        if abs(cur - exp) > 0.005:
            out.append("  ❌ %-6s js=%-8s md=%-8s" % (jskey, cur, exp))
    # 属性伤害（写法可能有多种）
    for k, v in br.items():
        if "属性伤害" in k or "伤害加成" in k:
            exp = pct(v) or 0.0
            cur = float(d.get("bEl") or 0)
            if abs(cur - exp) > 0.005:
                out.append("  ❌ %-6s js=%-8s md=%-8s (%s)" % ("bEl", cur, exp, k))
    return out if out else ["  ✅ %s 全部一致" % name]


if __name__ == "__main__":
    db = load_db()
    names = sys.argv[1:]
    if not names:
        names = list(db.keys())[:5]
    for n in names:
        res = check(n, db)
        print("### %s" % n)
        for line in res:
            print(line)
