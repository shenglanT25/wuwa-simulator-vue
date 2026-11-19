# -*- coding: utf-8 -*-
# _scripts/gen_set_recommend.py —— 生成 data\声骸-推荐.js（官方推荐配装 · 只读展示，v424 批 5-2 · D1）
#
# 数据来源：机制交流\38-官方推荐配装抓取.md 的「表 A」（推荐套装 + 与本地 appfeng 的核对）
#          与「表 B」（COST 分配 / 主词条 / 推荐副词条），逐字照录。
# 只读：这张表**不参与任何计算**，也不在引擎的 DATA_FILES 里（那会被「保存」JSON 化、冲掉注释）。
# 用法：python _scripts/gen_set_recommend.py   → 覆盖 data\声骸-推荐.js
import io
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "机制交流", "38-官方推荐配装抓取.md")
OUT = os.path.join(ROOT, "data", "声骸-推荐.js")


def cells(line):
    parts = line.strip().split("|")
    # 首尾是空串（行首/行尾的 |）
    return [p.strip() for p in parts[1:-1]]


def clean_set(txt):
    """'沉日劫明 2 沉日劫明 5' / '轻云出月 2轻云出月 5' → '沉日劫明'"""
    t = txt.replace("\u00a0", " ").strip()
    t = re.split(r"\s+\d|\d(?=[^\d\s])", t)[0] if re.search(r"\s*\d", t) else t
    # 上面的切分对「轻云出月 2轻云出月 5」有效；再兜一层：去掉残留的件数尾巴
    t = re.sub(r"\s*\d+.*$", "", t).strip()
    return t


def main():
    with io.open(SRC, encoding="utf-8") as f:
        md = f.read()

    def table_after(anchor):
        i = md.index(anchor)
        seg = md[i:].split("\n")
        rows = []
        started = False
        for ln in seg:
            if ln.strip().startswith("|"):
                started = True
                rows.append(ln)
            elif started:
                break            # 表格结束（遇到第一条非表格行就停，别把下一张表扫进来）
        out = []
        for ln in rows[2:]:          # 跳过表头与分隔行
            c = cells(ln)
            if not c or set(c[0]) <= set("-: "):
                continue
            out.append(c)
        return out

    tab_a = table_after("### 表 A")
    tab_b = table_after("### 表 B")

    recs = {}
    order = []
    for c in tab_a:
        if len(c) < 5:
            continue
        name, pagetype, sets_txt, appfeng_txt, verdict = c[0], c[1], c[2], c[3], c[4]
        if name == "角色":
            continue
        order.append(name)
        sets = []
        if sets_txt and sets_txt not in ("—", "-"):
            s = clean_set(sets_txt)
            if s:
                sets.append(s)
        appfeng = [] if appfeng_txt in ("—", "-") else [x.strip() for x in appfeng_txt.split("/") if x.strip()]
        if "✅" in verdict:
            match = "consistent"
        elif "❌" in verdict:
            match = "diverge"
        else:
            match = "none"
        recs[name] = {
            "pageType": "old" if "老" in pagetype else ("none" if "无" in pagetype else "new"),
            "sets": sets,
            "appfeng": appfeng,
            "match": match,
            "cost": None,
            "subs": "",
        }

    for c in tab_b:
        if len(c) < 6:
            continue
        name, alloc, c4, c3, c1, subs = c[0], c[1], c[2], c[3], c[4], c[5]
        if name == "角色":
            continue
        rec = recs.setdefault(name, {"pageType": "new", "sets": [], "appfeng": [], "match": "none",
                                     "cost": None, "subs": ""})
        rec["cost"] = {"alloc": alloc, "c4": c4, "c3": c3, "c1": c1}
        rec["subs"] = subs
        if name not in order:
            order.append(name)

    # 来源判定：
    #   official = 官方 WIKI「主流声骸」有推荐（38 号 §1 的抓取路径）
    #   manual   = WIKI 没有推荐模块（露西 / 丽贝卡）→ 用本地 appfeng 缓存兜底，标人工/兜底来源
    for name, rec in recs.items():
        if rec["sets"]:
            rec["source"] = "official"
        else:
            rec["source"] = "manual"
            rec["sets"] = rec["appfeng"][:] if rec["appfeng"] else []
            rec["manualWhy"] = ("官方 WIKI 该角色页没有「声骸套装推荐」模块（38 号 §1.1）→ 兜底用 appfeng 缓存的 "
                                "official.echo；这一条不是官方推荐，只作参考")
        # 展示顺序固定，方便 diff
        recs[name] = {
            "source": rec["source"],
            "sets": rec["sets"],
            "pageType": rec.get("pageType", "new"),
            "appfeng": rec.get("appfeng", []),
            "match": rec.get("match", "none"),
            "cost": rec.get("cost"),
            "subs": rec.get("subs", ""),
            **({"manualWhy": rec["manualWhy"]} if rec.get("manualWhy") else {}),
        }

    lines = []
    lines.append("// data\\声骸-推荐.js —— 【官方推荐配装】只读展示表（v424 批 5-2 · D1 · 97 号 §D1）")
    lines.append("// ---------------------------------------------------------------------------")
    lines.append("// 为什么要有它：项目里只有一张套装表（`data\\方案-配装.js` 的 `DATA_ECHO_CONFIG`），")
    lines.append("//   而引擎直接拿它算 2 件套 / 5 件套 —— 「官方推荐」和「你实际穿的」是同一个字段，官方推荐根本看不见。")
    lines.append("//   本表把**官方 WIKI 的当期推荐**单独存一份，只做展示：**不参与任何计算、不改配装、不动基线**。")
    lines.append("//   （97 号 §D1 已量化：若真按官方改配装，菲比会让赞菲光 −108,397；折枝那条是「假 0」——")
    lines.append("//    高天共奏之曲的 5 件套是「协同攻击 +80%」，引擎没有这个乘区，换了也不生效。所以本批只做只读展示。）")
    lines.append("//")
    lines.append("// 数据来源（逐字照录）：`机制交流\\38-官方推荐配装抓取.md`")
    lines.append("//   · 表 A（推荐套装 + 与本地 appfeng 缓存的核对）→ `sets` / `appfeng` / `match` / `pageType`")
    lines.append("//   · 表 B（COST 分配 / COST4 / COST3 / COST1 / 推荐副词条）→ `cost` / `subs`")
    lines.append("//   · 抓取口径：库街区鸣潮 WIKI 角色攻略页「声骸套装推荐」模块的**主流声骸**那一个 tab（38 号 §6.1）")
    lines.append("//   · 重新生成：`python _scripts\\gen_set_recommend.py`（只读源 md → 本文件）")
    lines.append("//")
    lines.append("// 字段：")
    lines.append("//   source   official = 官方 WIKI 推荐；manual = WIKI 没有推荐模块时的兜底（见 manualWhy）")
    lines.append("//   sets     推荐套装名（数组；官方「主流声骸」为主，备选在 38 号表 A 的括号里）")
    lines.append("//   pageType new = 独立攻略页 / old = 老格式（图鉴页「角色养成推荐→声骸推荐」）/ none = 完全没有推荐模块")
    lines.append("//   appfeng  本地 `_scripts\\_appfeng-cache` 的 official.echo（用来对照，不是推荐本身）")
    lines.append("//   match    与 appfeng 的核对结果：consistent / diverge / none")
    lines.append("//   cost     { alloc, c4, c3, c1 }（官方原文，可能带 \\\\ 、/ 、*2 等原样符号）")
    lines.append("//   subs     官方推荐副词条优先级原文")
    lines.append("//")
    lines.append("// ⚠ 本文件**刻意不进**引擎的 `DATA_FILES`：它是只读声明 + 注释密集，")
    lines.append("//   「保存源数据」会把它 JSON 化（注释全丢），schema-check S5 会拦「出现在 DATA_FILES 里」。")
    lines.append("window.DATA_SET_RECOMMEND = {")
    lines.append('  _meta: {')
    lines.append('    what: "官方推荐配装（只读展示）",')
    lines.append('    source: "机制交流\\\\38-官方推荐配装抓取.md（库街区鸣潮 WIKI 角色攻略页，2026-11-15 抓取）",')
    lines.append('    sourceEnum: ["official", "manual"],')
    lines.append('    readOnly: true,')
    lines.append('    note: "不参与计算；实际配装仍在 data\\\\方案-配装.js 的 DATA_ECHO_CONFIG（本表一个字都不改它）",')
    lines.append('    regeneratedBy: "_scripts\\\\gen_set_recommend.py",')
    lines.append('    count: %d,' % len(order))
    # ★ 官方 WIKI 收录了、但项目数据层还没有的角色（不静默放过，明写在数据里）：
    lines.append('    knownNew: {')
    lines.append('      "莉莉": "3.8 新角色（库街区攻略页 1568035825383555072），项目 CHAR_DB / 套装表还没有她与「茜染怀想之花」'
                 '→ schema-check 对它只登记、不报警告",')
    lines.append('    },')
    lines.append('  },')
    for name in order:
        rec = recs[name]
        js = json.dumps(rec, ensure_ascii=False, indent=None, separators=(", ", ": "))
        lines.append('  "%s": %s,' % (name, js))
    lines.append("};")
    lines.append("")

    with io.open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(lines))
    print("wrote %s：%d 个角色（official %d / manual %d）"
          % (OUT, len(order),
             sum(1 for n in order if recs[n]["source"] == "official"),
             sum(1 for n in order if recs[n]["source"] == "manual")))
    for n in order:
        if recs[n]["match"] == "diverge":
            print("  分歧：%s  推荐=%s  appfeng=%s" % (n, recs[n]["sets"], recs[n]["appfeng"]))


if __name__ == "__main__":
    main()
