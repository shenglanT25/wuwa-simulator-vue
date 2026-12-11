# -*- coding: utf-8 -*-
"""
对某个角色生成「审查输出」：code | name | group | sname | type | elem | mult | desc状态

用法：
    python review_char.py 景燃              # 打印审查表
    python review_char.py 景燃 --raw        # 附带原始（未过滤）行
"""
import io, re, sys, json, os, tempfile
import parse_skills as P

OUT = os.path.join(tempfile.gettempdir(), "review_out.txt")

# 需要删除的非伤害行（规则：只保留可造成攻击伤害的倍率）
DROP_RE = re.compile(
    r"(治疗量|护盾量|回复|免伤|减伤|冷却时间|耐力消耗|持续时间|上限|"
    r"共鸣能量|协奏能量|协奏值|回复量|生命值回复|抗性|防御|耐久)")
# 明确是"回复/资源"类的数值行（含治疗量、回复协奏值等）
KEEP_MULT_ZERO_RE = re.compile(r"(延奏|buff)", re.I)

# 大 tab -> 默认技能类型
TAB2TYPE = {
    "常态攻击": "普攻",
    "共鸣技能": "共鸣技能",
    "共鸣回路": "共鸣技能",
    "共鸣解放": "共鸣解放",
    "变奏技能": "变奏",
    "延奏技能": "协奏",
    "谐度破坏": "普攻",
}
ELEMS = ["衍射", "热熔", "冷凝", "导电", "湮灭", "气动", "物理"]

# 前缀（按规则：a=普攻 z=重击 空=空中攻击 s=闪避反击 e=共鸣技能 r=共鸣解放 变=变奏 延=延奏）
SNAME_PREFIX = [
    ("空中攻击", "空"), ("闪避反击", "s"),
    ("重击", "z"), ("普攻", "a"),
    ("共鸣解放", "r"), ("共鸣技能", "e"),
    ("变奏", "变"), ("延奏", "延"),
]


def elem_of(desc, char_elem):
    """elem：优先 desc 里第一个「造成 XX 伤害」"""
    for e in ELEMS:
        if re.search(r"造成[^。\n]{0,12}?%s伤害" % e, desc or ""):
            return e
    return char_elem


def type_of(desc, sname, tab, name):
    """type：desc 里「视为/为 XX 伤害」优先 > sname 前缀 > tab"""
    d = desc or ""
    m = re.search(r"(?:视为|为|是)([^，。\n]{0,8}?)伤害", d)
    if m:
        t = m.group(1)
        t = re.sub(r"^该技能|^此次|^本次", "", t)
        for cand in ["普攻", "重击", "共鸣技能", "共鸣解放", "变奏", "协奏", "声骸"]:
            if cand in t:
                return cand
    return None


def prefix_of(sname, type_):
    for k, p in SNAME_PREFIX:
        if sname.startswith(k):
            return p
    # 无前缀 -> 按 type 定
    return {"普攻": "a", "重击": "z", "共鸣技能": "e", "共鸣解放": "r",
            "变奏": "变", "协奏": "延", "声骸": "q"}.get(type_, "a")


def review(name, show_raw=False):
    r = P.parse_char(name)
    lines = []
    add = lines.append
    if r is None:
        return "未找到角色: %s" % name
    add("角色：%s" % name)
    add("tabs：%s" % (r["tabs"]))
    add("")
    for blk in r["items"]:
        tab = blk["tab"]
        if tab == "谐度破坏":
            continue
        add("=" * 96)
        add("【%s】" % tab)
        add("=" * 96)
        if blk["descs"]:
            add("-- 小标题 --")
            for g, s, d in blk["descs"]:
                add("   group=%s | sname=%s | desc=%s" % (g, s, ("✓(%d字)" % len(d))))
        add("-- 数据表 --")
        add("  %-4s %-26s %-22s %-12s %s" % ("#", "行名", "Lv10原文", "展开", "判定"))
        for i, (rn, rv) in enumerate(blk["rows"], 1):
            val = P.expand_mult(rv)
            drop = "删除" if (val is None or DROP_RE.search(rn) or val == 0) else ""
            add("  %-4d %-26s %-22s %-12s %s" % (i, rn, rv, str(val), drop))
        add("")
    return "\n".join(lines)


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        print(__doc__)
    else:
        txt = review(args[0])
        p = OUT
        io.open(p, "w", encoding="utf-8", newline="\n").write(txt)
        print("written", p, len(txt))
