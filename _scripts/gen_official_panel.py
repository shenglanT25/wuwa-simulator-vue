# -*- coding: utf-8 -*-
"""生成 data/角色-官方面板.js（权威源，取自库街区官方 WIKI JSON 的 90 级 tab），
   并把官方值同步进 data/角色-面板.js 的 DATA_CHAR_DB（保留 k/elem/wt/role）。
   只依赖中文官方数据，不引入任何外文站点数值。导入本模块不会读写数据。
"""
import io, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from check_panel_wiki import get_stats, pct_of, num_of

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE_DIR = os.path.join(ROOT, "_scripts", "_appfeng-cache")
BASE_CDM = 1.5


def _ext_root():
    p = os.environ.get("WW_EXT_ROOT")
    if not p:
        raise SystemExit("需设置 WW_EXT_ROOT 指向外部数据根（其下应有 鸣潮Wiki数据 / 鸣潮wiki目录 / 数据-新）")
    return p


def load_cached_cdm(cache_dir=CACHE_DIR):
    """按 _list.json 的角色名读取 appfeng skillprop；只接受有明确加和证据的结构。"""
    with io.open(os.path.join(cache_dir, "_list.json"), encoding="utf-8") as f:
        listing = json.load(f)
    names = {}
    for row in listing:
        names.setdefault(row["name"], set()).add(row["id"])
    out = {}
    for nm, ids in names.items():
        if len(ids) != 1:
            continue
        with io.open(os.path.join(cache_dir, "%s.json" % next(iter(ids))), encoding="utf-8") as f:
            node = json.load(f)
        values = [pct_of(str(p.get("value", ""))) for p in node.get("skillprop", [])
                  if p.get("name") == "暴击伤害提升"]
        if any(v is None for v in values):
            continue
        # 真实九人缓存每条固定为 2.40%×2 + 5.60%×2（两个突破节点重复登记）。
        # 仅这一“成对且同值”结构可加；单条直用；其它多条一律不猜、不静默求和。
        paired_breakthrough = (len(values) == 4 and len(set(values)) == 2
                               and all(values.count(value) == 2 for value in set(values)))
        if len(values) == 1:
            out[nm] = round(values[0], 4)
        elif paired_breakthrough:
            out[nm] = round(sum(values), 4)
    return out


def build_official_panel(data, cached_cdm=None):
    """纯函数：从官方属性表推导面板；官方缺爆伤时用唯一 id 的官方缓存补齐。"""
    cached_cdm = cached_cdm or {}
    off = {}
    for v in data.values():
        if not (isinstance(v, dict) and v.get("name")):
            continue
        nm = v["name"].strip()
        st = get_stats(v)
        if not st:
            continue
        life, atk, def_ = num_of(st.get("基础生命")), num_of(st.get("基础攻击")), num_of(st.get("基础防御"))
        if life is None or life < 1000 or atk is None or atk < 100:
            continue          # 异常条目跳过，保留原值
        brk = {}
        bel = 0.0
        for kk, vv in st.items():
            if kk.endswith("伤害提升"):
                bel = pct_of(vv) or 0.0
            elif kk in ("攻击提升", "生命提升", "防御提升"):
                brk[kk] = pct_of(vv) or 0.0
        row = {
            "atk": int(atk), "life": int(life), "def": int(def_ if def_ is not None else 0),
            "crit": 0.05, "cdm": BASE_CDM,
            "bCrit": round((pct_of(st.get("暴击率")) or 0.05) - 0.05, 4),
            "bEl": bel,
            "bAtk": brk.get("攻击提升", 0.0),
            "bLife": brk.get("生命提升", 0.0),
            "bDef": brk.get("防御提升", 0.0),
        }
        # 官方 90 级 tab 给的是总爆伤（如 150%（166%））；突破加成 = 总值 - 基础 150%。
        total_cdm = pct_of(st.get("暴击伤害"))
        if total_cdm is not None:
            row["bCdm"] = round(total_cdm - BASE_CDM, 4)
        elif nm in cached_cdm:
            row["bCdm"] = cached_cdm[nm]
        # 两源都没有时省略 bCdm：同步函数保留 DB 原值，绝不把缺失当成 0。
        off[nm] = row
    return off


def render_official_panel(off):
    lines = ["// data/角色-官方面板.js",
             "// 权威数据源：库街区官方 WIKI（wiki.kurobbs.com）角色属性表的 90 级 tab",
             "// 由 _scripts/gen_official_panel.py 生成，勿手改",
             "window.OFFICIAL_CHAR_PANEL = {"]
    for i, nm in enumerate(sorted(off)):
        tail = "," if i < len(off) - 1 else ""
        lines.append('  "%s": %s%s' % (nm, json.dumps(off[nm], ensure_ascii=False), tail))
    lines.append("};")
    return "\n".join(lines) + "\n"


def sync_panel_source(src, off):
    """纯函数：同步官方已知字段；官方未提供的字段保留 DB 原值。"""
    m = re.search(r"window\.DATA_CHAR_DB\s*=\s*(\[.*?\]);", src, flags=re.S)
    if not m:
        raise ValueError("DATA_CHAR_DB 未找到")
    db = json.loads(m.group(1))
    changed = []
    for x in db:
        nm = x["k"]
        o = off.get(nm)
        if not o:
            continue
        for k in ("atk", "life", "def", "crit", "cdm", "bAtk", "bEl", "bCrit", "bCdm"):
            if k in o and x.get(k) != o[k]:
                x[k] = o[k]
        if o.get("bLife"):
            x["bLife"] = o["bLife"]
        if o.get("bDef"):
            x["bDef"] = o["bDef"]
        changed.append(nm)
    newjs = "window.DATA_CHAR_DB = " + json.dumps(db, ensure_ascii=False, separators=(",", ":")) + ";"
    return src[:m.start()] + newjs + src[m.end():], changed


def main():
    ext = _ext_root()
    data = json.load(io.open(os.path.join(ext, "鸣潮Wiki数据", "角色_Characters.json"), encoding="utf-8"))
    off = build_official_panel(data, load_cached_cdm())
    io.open(os.path.join(ROOT, "data", "角色-官方面板.js"), "w", encoding="utf-8", newline="\n").write(
        render_official_panel(off))
    print("写出 角色-官方面板.js：%d 个角色" % len(off))
    path = os.path.join(ROOT, "data", "角色-面板.js")
    src = io.open(path, encoding="utf-8").read()
    new_src, changed = sync_panel_source(src, off)
    io.open(path, "w", encoding="utf-8", newline="\n").write(new_src)
    print("同步 DATA_CHAR_DB：%d 个角色" % len(changed))


if __name__ == "__main__":
    main()
