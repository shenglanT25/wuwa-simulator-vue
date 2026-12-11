# -*- coding: utf-8 -*-
"""
从 角色_Characters.json 原始富文本解析角色技能数据。

结构（已在千咲 / 漂泊者-男-导电 上验证，覆盖两种 Wiki 写法）：
  content.modules[*].components[*]
    其中 title=="技能介绍" 且 type=="tabs-component" 的组件，它的 tabs：
      常态攻击 / 共鸣技能 / 共鸣回路 / 共鸣解放 / 变奏技能 / 延奏技能 / 谐度破坏

  每个 tab 的 content 是 HTML 字符串：
    <p><span style="color:rgb(187,159,94); font-size:24px">…<span…>俱寂</span></span></p>   ← group（大标题）
    <p><strong><span style="…font-size:18px">普攻</span><br></strong>进行最多2段…</p>        ← sname + desc
       （第 2 种写法小标题字号是 16px，且外层多包一层 <span style="font-size:16px">）
    …
    <details class="kr-collapse-details"><summary>…技能数据…</summary>
      <table>   ← 倍率表；第 1 行是表头（等级/Lv1…Lv10），此后每行 = 行名 + Lv1..Lv10
        （第 1 种写法表头用 <th class="center">，第 2 种用 <td class="et2">）

用法：
    python parse_skills.py 角色名           # 打印该角色的解析结果
    python parse_skills.py --tabs 角色名    # 附带每个 tab 的原始长度
"""
import io, json, os, re, sys, html as htmllib

_EXT = os.environ.get("WW_EXT_ROOT")


def _ext_root():
    p = _EXT or os.environ.get("WW_EXT_ROOT")
    if not p:
        raise SystemExit("需设置 WW_EXT_ROOT 指向外部数据根（其下应有 鸣潮Wiki数据 / 鸣潮wiki目录 / 数据-新）")
    return p


def _ext_path(*parts):
    return os.path.join(_ext_root(), *parts)
SKIP_TABS = {"谐度破坏"}


# ---------- 基础工具 ----------
def load_db():
    return json.load(io.open(_ext_path("鸣潮Wiki数据", "角色_Characters.json"), encoding="utf-8"))


def strip_tags(s):
    """去掉 HTML 标签，解码实体，规整空白。"""
    s = re.sub(r"<br\s*/?>", "\n", s, flags=re.I)
    s = re.sub(r"</p>", "\n", s, flags=re.I)
    s = re.sub(r"<[^>]+>", "", s)
    s = htmllib.unescape(s)
    s = s.replace("\u00a0", " ")
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r"\n\s*\n+", "\n", s)
    return s.strip()


def get_skill_tabs(char_obj):
    """返回 ['技能介绍' 组件的 tabs] 或 None"""
    for m in char_obj["content"].get("modules") or []:
        for c in (m.get("components") or []):
            if c.get("title") == "技能介绍" and c.get("tabs"):
                return c["tabs"]
    return None


# ---------- 描述区解析 ----------
GOLD = ("187, 159, 94", "187,159,94")   # 金色（标题色）
# 「分支强化：属性加成」「属性加成: 暴击提升」这类也是金色 16px，但不是技能小标题
SKIP_SNAME_RE = re.compile(r"^(属性加成|分支强化|基础属性|技能数据|技能倍率|属性|加成)")


def _is_gold(style):
    s = (style or "").replace(" ", "")
    return "187,159,94" in s


def _font_size(style):
    m = re.search(r"font-size:\s*([\d.]+)px", style or "")
    return float(m.group(1)) if m else 0.0


GOLD_RGB = ("187", "159", "94")       # 标题专用的暗金色


def parse_desc_block(html_part):
    """把描述区切成 [(group, sname, desc), ...]。

    判定标题行的唯一可靠依据是【颜色】：
      · 该 <p> 内出现的颜色**只有**标题金(187,159,94) -> 是标题行
        - 字号 >= 22px 的是大标题(group)
        - 否则是小标题(sname)
      · 一旦混入属性色/强调色(如 230,73,166 湮灭色、229,187,43)，就是正文而非标题
      · 正文可能散成多个独立 <p>，需要并入前面最近的标题
    """
    items = []
    group = ""
    cur = -1
    for p in re.findall(r"<p\b[^>]*>(.*?)</p>", html_part, flags=re.S | re.I):
        m_br = re.search(r"<br\s*/?>", p, flags=re.I)
        head = p[:m_br.start()] if m_br else p
        tail = p[m_br.end():] if m_br else ""
        head_txt = strip_tags(head)
        if not head_txt:
            continue
        colors = set(re.findall(r"rgb\((\d+),\s*(\d+),\s*(\d+)\)", head))
        non_gold = [c for c in colors if c != GOLD_RGB]
        sizes = [float(x) for x in re.findall(r"font-size:\s*([\d.]+)px", head)]
        sz = max(sizes) if sizes else 0.0

        if SKIP_SNAME_RE.match(head_txt):   # 属性加成 / 分支强化 区，直接跳过
            cur = -1
            continue
        # 整句金色（如「若菲比【祈愿】满时，可消耗所有【祈愿】，选择…施放：」）不是标题。
        # 注意：技能名本身可能含逗号（「卡提希娅·此剑，为潮水的过去」「呜呼，来发大的！」），
        #       所以不能用逗号判断，只看长度和「以冒号收尾」。
        looks_like_prose = head_txt.rstrip().endswith(("：", ":")) or len(head_txt) > 24
        is_title = (not non_gold) and (sz >= 15 or not colors) and not looks_like_prose
        if sz >= 22 and is_title:           # 大标题
            group = re.sub(r"^[^:：]{2,10}[:：]\s*", "", head_txt)
            cur = -1
            continue
        if is_title:
            items.append([group, head_txt, strip_tags(tail)])
            cur = len(items) - 1
        else:                               # 正文段落 -> 并入当前标题
            if cur >= 0:
                add = strip_tags(p)
                if add:
                    items[cur][2] = (items[cur][2] + "\n" + add) if items[cur][2] else add
    return [(g, s, d) for g, s, d in items if len(d) > 4 or d]


# ---------- 倍率表解析 ----------
def mult_scale(raw):
    """倍率的缩放基准：'' = 攻击，'life' = 生命上限，'def' = 防御"""
    t = raw or ""
    if "生命" in t:
        return "life"
    if "防御" in t:
        return "def"
    return ""


def parse_mult_table(table_html):
    """返回 [(行名, Lv10原文), ...]"""
    rows = []
    for tr in re.findall(r"<tr\b[^>]*>(.*?)</tr>", table_html, flags=re.S | re.I):
        cells = re.findall(r"<t[dh]\b[^>]*>(.*?)</t[dh]>", tr, flags=re.S | re.I)
        cells = [strip_tags(c) for c in cells]
        if not cells:
            continue
        rows.append(cells)
    if not rows:
        return []
    # 第一行是表头，跳过
    head = "".join(rows[0])
    out = []
    for cells in rows[1:]:
        name = cells[0]
        if not name:
            continue
        last = cells[-1] if len(cells) > 1 else ""
        out.append((name, last))
    return out


# ---------- mult 展开 ----------
def expand_mult(raw):
    """'8.40%*2' -> 16.8 ; '200.80%+267.74%*3' -> 1004.02 ; 非数值返回 None

    百分号可能出现在每个项里，先统一剔除再逐项求和。
    """
    if not raw:
        return None
    s = raw.replace("％", "%").replace(" ", "")
    # 去掉缩放基准后缀（「28.63%生命」「1045+5.70%生命」「145.92%防御」）
    s = re.sub(r"(生命上限|生命值|防御力|生命|防御|攻击力|攻击)", "", s)
    s = s.replace("%", "")
    if not re.search(r"\d", s):
        return None
    total, ok = 0.0, False
    for term in re.split(r"[+＋]", s):
        term = term.strip()
        if not term:
            continue
        m = re.match(r"^([\d.]+)(?:[*×xX]([\d.]+))?$", term)
        if not m:
            return None
        a = float(m.group(1))
        n = float(m.group(2)) if m.group(2) else 1.0
        total += a * n
        ok = True
    return round(total, 4) if ok else None


# ---------- 主解析 ----------
def tab_group(html_part):
    """描述区的大标题(24px 纯金)"""
    for p in re.findall(r"<p\b[^>]*>(.*?)</p>", html_part, flags=re.S | re.I):
        m_br = re.search(r"<br\s*/?>", p, flags=re.I)
        head = p[:m_br.start()] if m_br else p
        txt = strip_tags(head)
        if not txt:
            continue
        colors = set(re.findall(r"rgb\((\d+),\s*(\d+),\s*(\d+)\)", head))
        if [c for c in colors if c != GOLD_RGB]:
            continue
        sizes = [float(x) for x in re.findall(r"font-size:\s*([\d.]+)px", head)]
        if sizes and max(sizes) >= 22:
            return re.sub(r"^[^:：]{2,10}[:：]\s*", "", txt)
    return ""


def tab_fulltext(html_part):
    """描述区全文（供延奏这类纯 buff 用）"""
    got = []
    for p in re.findall(r"<p\b[^>]*>(.*?)</p>", html_part, flags=re.S | re.I):
        txt = strip_tags(p)
        if not txt:
            continue
        colors = set(re.findall(r"rgb\((\d+),\s*(\d+),\s*(\d+)\)", p))
        sizes = [float(x) for x in re.findall(r"font-size:\s*([\d.]+)px", p)]
        if not [c for c in colors if c != GOLD_RGB] and sizes and max(sizes) >= 22:
            continue
        got.append(txt)
    return "\n".join(got)


def parse_char(name, db=None):
    db = db or load_db()
    obj = None
    target = name.strip()
    for v in db.values():
        if (v.get("name") or "").strip() == target:
            obj = v
            break
    if obj is None:
        return None
    tabs = get_skill_tabs(obj)
    if not tabs:
        return {"name": name, "tabs": None, "items": []}

    result = []
    for t in tabs:
        tname = t.get("title")
        if tname in SKIP_TABS:
            continue
        content = t.get("content") or ""
        i = content.find("<details")
        if i > 0:
            desc_part = content[:i]
            table_part = content[i:]
        else:
            # 没有 <details>：找含「技能等级 / Lv 1」的那张表当数据表
            tbl = None
            for m in re.finditer(r"<table.*?</table>", content, flags=re.S):
                if "技能等级" in m.group(0) or "Lv 1" in m.group(0):
                    tbl = m
                    break
            if tbl:
                desc_part = content[:tbl.start()]
                table_part = tbl.group(0)
            else:                      # 确实没有数据表（如延奏）
                desc_part, table_part = content, ""
        descs = parse_desc_block(desc_part)
        rows = parse_mult_table(table_part)
        result.append({
            "tab": tname,
            "descs": descs,
            "rows": rows,
            "group": tab_group(desc_part),
            "text": tab_fulltext(desc_part),
        })
    return {"name": name, "tabs": [t.get("title") for t in tabs], "items": result}


def show(name):
    r = parse_char(name)
    if r is None:
        print("未找到角色:", name)
        return
    print("角色:", r["name"], " tabs:", r["tabs"])
    for blk in r["items"]:
        print("\n===== tab: %s =====" % blk["tab"])
        for g, s, d in blk["descs"]:
            print("  [小标题] group=%r sname=%r" % (g, s))
            print("           desc=%r" % (d[:160] + ("…" if len(d) > 160 else "")))
        print("  --- 数据表 %d 行 ---" % len(blk["rows"]))
        for n, v in blk["rows"]:
            print("    %-24s Lv10=%-18s -> %s" % (n, v, expand_mult(v)))


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        print(__doc__)
    else:
        show(args[0])
