# -*- coding: utf-8 -*-
"""从官方 Wiki JSON 提取 90 级（满突破）面板 + 突破加成，校验 DATA_CHAR_DB。
   属性表位置: content.modules[0].components[N] 里 title=="角色统计" 的 tabs-component
"""
import io, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_EXT = os.environ.get("WW_EXT_ROOT")


def _ext_root():
    p = _EXT or os.environ.get("WW_EXT_ROOT")
    if not p:
        raise SystemExit("需设置 WW_EXT_ROOT 指向外部数据根（其下应有 鸣潮Wiki数据 / 鸣潮wiki目录 / 数据-新）")
    return p


def _ext_path(*parts):
    return os.path.join(_ext_root(), *parts)


JS = os.path.join(ROOT, "data", "角色-面板.js")


def strip(h):
    """去标签去空白（不引入分隔符，避免键名带 |）"""
    return re.sub(r"\s+", "", re.sub(r"<[^>]+>", "", h or ""))


def parse_tab_table(html):
    """把属性表解析成 {项目: 值}（无突破列；突破tab取'突破后'）"""
    rows = re.findall(r"<tr.*?</tr>", html, flags=re.S)
    vals = {}
    for tr in rows:
        tds = [strip(x) for x in re.findall(r"<td.*?</td>", tr, flags=re.S)]
        if len(tds) < 2:
            continue
        # 形如 [键, 值, 键, 值] 或 [键, 突破前, 突破后, 键, 值]
        i = 0
        while i < len(tds) - 1:
            k = tds[i]
            if not k:
                i += 1
                continue
            if i + 2 < len(tds) and tds[i + 1] in ("突破前", "突破后") or (i + 1 < len(tds) and tds[i + 1] in ("突破前", "突破后")):
                # 突破 tab: 键, 突破前, 突破后
                if i + 2 < len(tds):
                    vals[k] = tds[i + 2]
                    i += 3
                    continue
            vals[k] = tds[i + 1]
            i += 2
    return vals


def get_stats(node):
    mods = (node.get("content") or {}).get("modules") or []
    for m in mods:
        for c in m.get("components") or []:
            if c.get("type") != "tabs-component" or (c.get("title") or "") != "角色统计":
                continue
            tabs = c.get("tabs") or []
            if not tabs:
                continue
            return parse_tab_table(tabs[-1].get("content") or "")
    return None


def pct_of(s):
    """『0%（12%）』-> 0.12（取括号内）；『5%（13%）』-> 0.13；『150%』-> 1.5"""
    if not s:
        return None
    s = str(s).replace("％", "%")  # 官方部分角色用全角百分号（如卡卡罗 166％）
    m = re.search(r"[（(]([\d.]+)%[）)]", s)
    if m:
        return float(m.group(1)) / 100.0
    m = re.search(r"([\d.]+)%", s)
    return float(m.group(1)) / 100.0 if m else None


def num_of(s):
    """取数值（先去千分位逗号，如 '10,025' -> 10025）"""
    t = (s or "").replace(",", "")
    m = re.search(r"([\d.]+)", t)
    return float(m.group(1)) if m else None


def load_js():
    src = io.open(JS, encoding="utf-8").read()
    m = re.search(r"window\.DATA_CHAR_DB\s*=\s*(\[.*?\]);", src, flags=re.S)
    return {x["k"]: x for x in json.loads(m.group(1))}


def main(names):
    data = json.load(io.open(_ext_path("鸣潮Wiki数据", "角色_Characters.json"), encoding="utf-8"))
    byname = {}
    for k, v in data.items():
        if isinstance(v, dict) and v.get("name"):
            byname[v["name"].strip()] = v
    js = load_js()
    for nm in names:
        node = byname.get(nm)
        if node is None:
            print("### %s  ❌ JSON 里没有" % nm)
            continue
        st = get_stats(node)
        if not st:
            print("### %s  ❌ 没找到属性表" % nm)
            continue
        print("### %s" % nm)
        print("    JSON 键:", sorted(st.keys()))
        exp = {
            "atk": num_of(st.get("基础攻击")),
            "life": num_of(st.get("基础生命")),
            "def": num_of(st.get("基础防御")),
            "crit": 0.05,
            "cdm": 1.5,
            "bCrit": (pct_of(st.get("暴击率")) or 0.05) - 0.05,
        }
        for mk in ("攻击提升", "生命提升", "防御提升"):
            if mk in st:
                exp["_brk_" + mk] = pct_of(st.get(mk))
        for k, v in st.items():
            if k.endswith("伤害提升"):
                exp["bEl"] = pct_of(v)
        d = js.get(nm)
        if not d:
            print("    ❌ 不在 DATA_CHAR_DB")
            continue
        for k in ("atk", "life", "def", "crit", "cdm", "bCrit", "bEl"):
            e = exp.get(k)
            c = d.get(k)
            if e is None:
                continue
            ok = c is not None and abs(float(c) - float(e)) < 0.005
            print("    %s %-6s js=%-9s json=%s" % ("✅" if ok else "❌", k, c, e))
        for k in ("_brk_攻击提升", "_brk_生命提升", "_brk_防御提升"):
            if k in exp:
                print("    (JSON 突破加成 %s = %s)" % (k[5:], exp[k]))


if __name__ == "__main__":
    main(sys.argv[1:] or ["丹瑾", "丽贝卡", "仇远", "今汐", "凌阳"])
