# -*- coding: utf-8 -*-
"""
输出「逐行对照表」：与用户给的格式一致
    # | 当前 code | 应改为 | name | group | sname | type | elem | mult | desc

用法：
    python emit_table.py 坎特蕾拉
结果写到系统临时目录 table_out.txt（Markdown 表）
"""
import io, os, re, sys, json, tempfile
import parse_skills as P
import type_override as TO

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_EXT = os.environ.get("WW_EXT_ROOT")


def _ext_root():
    p = _EXT or os.environ.get("WW_EXT_ROOT")
    if not p:
        raise SystemExit("需设置 WW_EXT_ROOT 指向外部数据根（其下应有 鸣潮Wiki数据 / 鸣潮wiki目录 / 数据-新）")
    return p


def _ext_path(*parts):
    return os.path.join(_ext_root(), *parts)


OUT = os.path.join(tempfile.gettempdir(), "table_out.txt")
CUR_DB2 = os.path.join(ROOT, "data", "角色-面板.js")

ELEMS = ["衍射", "热熔", "冷凝", "导电", "湮灭", "气动", "物理"]
TYPES = ["普攻", "重击", "共鸣技能", "共鸣解放", "变奏", "协奏", "声骸"]
# 前缀按「输入方式」——由技能模板名(sname)的头部决定
HEAD2PRE = [("普攻", "a"), ("重击", "z"), ("空中攻击", "空"), ("闪避反击", "s"),
            ("战术闪避", "s"), ("潜影", "s"), ("共鸣技能", "e"), ("共鸣解放", "r"),
            ("变奏", "变"), ("延奏", "延"), ("协奏", "延"), ("声骸", "q")]

# tab（第 N 个）-> 分支序号的标准名。没有 group/sname 前缀时用它兜底描述。
TAB_BRANCH = {"常态攻击": 1, "共鸣技能": 2, "共鸣回路": 3,
              "共鸣解放": 4, "变奏技能": 5, "延奏技能": 6, "谐度破坏": 7}
BRANCH_NAME = {1: "常态攻击", 2: "共鸣技能", 3: "共鸣回路",
               4: "共鸣解放", 5: "变奏技能", 6: "延奏技能", 7: "谐度破坏"}


def _pre(sname, t):
    """code 前缀。【按输入方式】定，不看 type。

    例：普攻·摄召第三段 的 type 是「重击」（desc 明说），但输入方式是普攻 -> 仍是 a03
    """
    if not sname:
        return dict(HEAD2PRE).get(t, "a")
    # 先看开头（最准），再放宽到整串（如「绮彩巡游·闪避反击」这种带形态前缀的）
    for k, v in HEAD2PRE:
        if sname.startswith(k):
            return v
    head = sname.split("·")[0] if "·" in sname else sname
    for k, v in HEAD2PRE:
        if head.startswith(k):
            return v
    for k, v in HEAD2PRE:
        if k in sname:
            return v
    return dict(HEAD2PRE).get(t, "a")


TAB2SNAME = {"常态攻击": "普攻", "共鸣技能": "共鸣技能", "共鸣回路": "共鸣回路",
             "共鸣解放": "共鸣解放", "变奏技能": "变奏", "延奏技能": "延奏"}
TAB2TYPE = {"常态攻击": "普攻", "共鸣技能": "共鸣技能", "共鸣回路": "共鸣技能",
            "共鸣解放": "共鸣解放", "变奏技能": "变奏", "延奏技能": "协奏"}
DROP_RE = re.compile(r"(治疗量|护盾量|回复|免伤|减伤|冷却时间|耐力消耗|持续时间|上限|"
                     r"共鸣能量|协奏能量|协奏值|持续时长|获取途径|消耗【|间隔|持续时间|秒$|次数|倍率提升|冷却|消耗耐力|盾量|"
                     r"生命值|移动速度|攻击提升|防御提升|暴击提升|伤害加成|减免|护盾)")
# 行名前缀 -> type（desc 没明说时用）
NAME_PREFIX = [("空中", "普攻"), ("闪避反击", "普攻"), ("战术闪避", "普攻"),
               ("重击", "重击"), ("普攻", "普攻"),
               ("共鸣解放", "共鸣解放"), ("共鸣技能", "共鸣技能")]
SFX = re.compile(r"(伤害|治疗量|护盾量|冷却时间|耐力消耗|回复协奏能量|回复协奏值|"
                 r"消耗共鸣能量|持续时长|持续时长|上限|回复量)$")

# group 缩写前缀（原始数据里 group 常写成 "常态攻击: 虚像陷落"）
GRP_PRE = re.compile(r"^[^:：]{2,10}[:：]\s*")
# 行名里的类型关键词 -> 规范 sname（匹配不到小标题时按这个回退）
# 回退时按行名推技能名。变奏/延奏/声骸不在此列 —— 那几类要用 tab 名（= 技能名本身）。
SN_FALLBACK = [("空中", "空中攻击"), ("闪避反击", "闪避反击"),
               ("战术闪避", "战术闪避"),
               ("重击", "重击"), ("普攻", "普攻"),
               ("共鸣解放", "共鸣解放"), ("共鸣技能", "共鸣技能")]


def sname_fallback(rn, tab):
    for k, v in SN_FALLBACK:
        if k in rn:
            return v
    return ""            # 推不出就交给调用方用 tab 名（变奏/延奏 tab 名就是技能名）


_ELEM_CACHE = {}


def char_elem_of(name):
    """elem 兜底：先查 角色-面板.js，再回退到原始 JSON 的「基础资料 → 属性：X」"""
    if name in _ELEM_CACHE:
        return _ELEM_CACHE[name]
    val = ""
    try:
        s = io.open(CUR_DB2, encoding="utf-8").read()
        m = re.search(r'"k"\s*:\s*"%s"[^}]*?"elem"\s*:\s*"([^"]*)"' % re.escape(name), s)
        if m and m.group(1):
            val = m.group(1)
    except Exception:
        pass
    if not val:
        try:
            import json as _json
            db = _json.load(io.open(_ext_path("鸣潮Wiki数据", "角色_Characters.json"), encoding="utf-8"))
            for v in db.values():
                if (v.get("name") or "").strip() == name.strip():
                    for mod in v["content"].get("modules") or []:
                        for c in (mod.get("components") or []):
                            for info in ((c.get("role") or {}).get("info") or []):
                                t = info.get("text") or ""
                                m2 = re.search(r"属性[：:]\s*([^\s]{1,3})", t)
                                if m2:
                                    val = m2.group(1)
                                    break
                            if val:
                                break
                        if val:
                            break
                    break
        except Exception:
            pass
    _ELEM_CACHE[name] = val
    return val


def cur_of(name):
    """从现有 角色-技能.js 读该角色（返回 {code: row}）"""
    try:
        s = io.open(_ext_path("数据-新", "角色-技能.js"), encoding="utf-8").read()
    except Exception:
        return []
    i = s.find('"%s"' % name)
    if i < 0:
        return []
    j = s.find("[", i)
    k = s.find("]", j)
    try:
        return json.loads(s[j:k+1])
    except Exception:
        return []


# 行名同义词 -> 统一写法（用于 sname 匹配）
BASE_SYNONYM = [("空中下落攻击", "空中攻击"), ("下落攻击", "空中攻击")]


def base_of(rn):
    """行名去掉后缀 -> 用于匹配 sname"""
    prev = None
    while prev != rn:
        prev = rn
        rn = SFX.sub("", rn)
    rn = rn.strip()
    for a, b in BASE_SYNONYM:
        if a in rn:
            rn = rn.replace(a, b)
            break
    return rn


CN2NUM = {"一": "1", "二": "2", "三": "3", "四": "4", "五": "5", "六": "6",
          "七": "7", "八": "8", "九": "9", "十": "10"}


def to_arabic(t):
    """把「第二段」转成「第2段」（desc 里两种写法都可能出现）"""
    return re.sub(r"第([一二三四五六七八九十])段", lambda m: "第" + CN2NUM.get(m.group(1), m.group(1)) + "段", t)


SEG_NUM = {"一": "1", "二": "2", "三": "3", "四": "4", "五": "5", "六": "6"}


def _pick_type(txt):
    for cand in TYPES:
        if cand in (txt or ""):
            return cand
    return None


def cut_at_next_head(d, sname):
    """desc 里 sname 的段可能和后面未识别成小标题的段连在一起，
       从 sname 往后遇到「疑似小标题行」就截断，避免类型判断被远处文字污染。"""
    if not d or not sname:
        return d
    # parse_desc_block 已把 sname 本身从正文里剥掉，第 0 行一定属于 sname 的正文。
    # （不能用 d.find(sname)：正文里可能出现同名文字，如「重击替换为谱曲终末」。）
    lines = d.split("\n")
    for k in range(1, len(lines)):
        t = lines[k].strip()
        if not t:
            continue
        if len(t) <= 20 and not re.search(r"[。，、：:；·・]", t):
            return "\n".join(lines[:k])
    return d


LAST_SRC = [""]


def _src(val, tag):
    LAST_SRC[0] = tag
    return val


def type_of_row(rn, desc, sname, tab, cut=True, rank=1, full=""):
    """type：desc 明说 > sname 前缀 > 行名前缀 > tab

    注意 desc 里的「第N段…此伤害为XX伤害」只对第 N 段生效，不能污染同组的其他段。
    """
    d = desc or ""          # [试点] 不截断
    # ①.2 sname 的末段恰好是类型词（红灯·重击 / 红灯聚光·重击）-> 直接用
    if sname and "·" in sname:
        last = sname.split("·")[-1]
        for key, t in NAME_PREFIX:
            if last == key:
                return _src(t, "1.2")
    # ⓪ 行名（完整核心名）出现在 desc 里 -> 取其后最近的「伤害为XX」
    rn_core = base_of(rn)
    rn_ar = to_arabic(rn_core)
    if d and rn_ar and rn_ar != rn_core and rn_ar in d:
        rn_core = rn_ar                     # 行名写「第二段」、desc 写「第2段」
    if d and rn_core and rn_core in d:
        pos = d.find(rn_core)
        m0 = re.search(r"(?:视为|此次伤害为|该技能伤害为|伤害为)([^，。\n、]{0,10}?)伤害", d[pos:pos + 100])
        if m0:
            t0 = _pick_type(m0.group(1))
            if t0:
                return _src(t0, "0")
    # ① 段落级：行名带「第N段」，且 desc 里针对该段有说明
    mseg = re.search(r"第([一二三四五六七八九十1-9]|10)段", rn)
    if mseg and d:
        n = SEG_NUM.get(mseg.group(1), mseg.group(1))
        # 必须找「第N段」与行名段落号一致的那一条，否则会拿第3段的说明套到第1段上
        for m2 in re.finditer(r"第([一二三四五六七八九十1-9]|10)段[^。\n]{0,70}?(?:此|该)?(?:次)?伤害为([^，。\n]{0,10}?)伤害", d):
            if SEG_NUM.get(m2.group(1), m2.group(1)) == n:
                t = _pick_type(m2.group(2))
                if t:
                    return _src(t, "1")
    # ①.5 sname 是借来的（rank>=5）但自带类型前缀 -> 以它为准，避免被借用段落污染
    # ② 整体级：先剔除「第N段…」那些段落级说明，再在剩余文本里找
    d2 = re.sub(r"第[一二三四五六1-6]段[^。\n]{0,70}?(?:此|该)?(?:次)?伤害为[^，。\n]{0,10}?伤害", "", d)
    m = re.search(r"(?:视为|此次伤害为|该技能伤害为|且此伤害为|此伤害为)([^，。\n、]{0,10}?)伤害", d2)
    if m:
        t = _pick_type(m.group(1))
        if t:
            return _src(t, "2")
    # ②.5 desc/全文里写着「<类型词><行名核心>」-> 直接用该类型词
    #   （「凌阳的普攻替换为普攻狂态·摇光金狮舞」；d 已被截断，需看全文）
    src2 = (d or "") + "\n" + (full or "")
    if src2.strip():
        rn_core2 = re.sub(r"第[一二三四五六七八九十1-9]段$", "", base_of(rn))
        mb = re.search(r"(普攻|重击|空中攻击|闪避反击|共鸣技能|共鸣解放|变奏|延奏|声骸)"
                       + re.escape(rn_core2), src2) if rn_core2 else None
        if mb:
            for key, t in NAME_PREFIX:
                if mb.group(1).startswith(key):
                    return _src(t, "2.5")
    # ③ 行名前缀 / sname 前缀 / tab
    # 行名更精确（有 tab 把「重击/空中攻击/闪避反击」塞进同一个小标题的描述里，
    # 此时 sname 只会给出「普攻」，必须让行名前缀优先）
    def _hit(x):
        # 支持带模式前缀的写法：红灯·重击 / 红灯聚光·重击 -> 重击
        parts = x.split("·") if "·" in x else [x]
        for k, tv in NAME_PREFIX:
            if x.startswith(k) or parts[-1].startswith(k):
                return tv
        return None

    tv = _hit(rn)
    if tv:
        return _src(tv, "3")
    tv = _hit(sname)
    if tv:
        return _src(tv, "3")
    return _src(TAB2TYPE.get(tab, "普攻"), "T")


def elem_of_row(desc, char_elem):
    for e in ELEMS:
        if re.search(r"造成[^。\n]{0,14}?%s伤害" % e, desc or ""):
            return e
    return char_elem


# 「获取途径 / 获取规则」这类是机制说明小标题，不是技能，不能当 sname
SKIP_DESC_RE = re.compile(r"(获取途径|获取规则|规则)$")

# 这些词是「技能类型」而非某个技能名，不能拿去做 desc 正文匹配
TYPE_WORDS = ("空中攻击", "闪避反击", "重击", "普攻", "共鸣解放", "共鸣技能",
              "变奏", "延奏", "声骸", "重击·")


HEAD_PRE = ["空中攻击", "强化重击", "闪避反击", "上挑攻击", "瞄准攻击", "共鸣技能",
            "共鸣解放", "共鸣回路", "普攻", "重击", "变奏", "延奏", "声骸"]


def head_of(x):
    """取技能名最前面的类型词（空中攻击·芙露德莉斯 -> 空中攻击）"""
    for h in HEAD_PRE:
        if x == h or x.startswith(h + "·") or x.startswith(h + "・") or x.startswith(h + "第"):
            return h
    return ""


def sname_of_row(rn, descs):
    """行名 -> 最匹配的 sname（按精确度打分，见 docstring 顶部注释）"""
    base = base_of(rn)
    base_core = re.sub(r"第[一二三四五六1-6]段$", "", base)   # desc 正文里通常不带段号
    # 再去掉类型前缀（闪避反击·湮象风华 -> 湮象风华），desc 正文里常只写核心名
    core2 = re.sub(r"^(普攻|重击|空中攻击|闪避反击|共鸣技能|共鸣解放|变奏|延奏|声骸)[·・]", "", base_core)
    cands = []          # (rank, -match_len, (g,s,d))
    for g, s, d in descs:
        key = re.sub(r"^(共鸣回路|固有技能)[·:：]\s*", "", s)
        if not key or SKIP_DESC_RE.search(key):
            continue
        alias = key.split("·", 1)[1] if "·" in key else ""
        mlen = 0
        if base == key:
            rank, mlen = 1, len(key)
        elif alias and base == alias:
            rank, mlen = 2, len(alias)
        elif base.startswith(key):
            rank, mlen = 3, len(key)
        elif key.startswith(base):
            rank, mlen = 4, len(key)
        elif key in base:
            rank, mlen = 5, len(key)
        elif base_core and re.search(
                r"(普攻|重击|空中攻击|闪避反击|共鸣技能|共鸣解放|变奏|延奏|声骸)"
                + re.escape(base_core), d or ""):
            # 「凌阳的普攻替换为普攻狂态·摇光金狮舞」-> 行名紧跟在类型词后
            rank, mlen = 5, len(base_core)
        elif alias and base_core == alias:
            # 行名「猎犬剑技·狂噬影狱第一段」-> 小标题「普攻·猎犬剑技·狂噬影狱」
            rank, mlen = 5, len(alias)
        elif alias and (base.startswith(alias) or alias.startswith(base) or alias in base):
            rank, mlen = 6, len(alias)
        elif core2 and core2 not in TYPE_WORDS and core2 in (d or ""):
            # 位置越靠前 -> mlen 越大（10万基准），使其在同 rank 中胜出
            cands.append((7, d.find(core2), (g, s, d)))   # 位置靠前者胜
            continue
        elif base_core and base_core not in TYPE_WORDS and base_core in (d or ""):
            rank, mlen = 7, d.find(base_core)
        else:
            continue
        cands.append((rank, -mlen, (g, s, d)))
    if not cands:
        # 类型前缀匹配：行名「空中攻击第一段」-> 小标题「空中攻击·芙露德莉斯」
        rn_head = head_of(base_core)
        if rn_head:
            pool = [x for x in descs
                    if head_of(re.sub(r"^(共鸣回路|固有技能)[·:：]\s*", "", x[1] or "")) == rn_head]
            if len(pool) == 1:
                g, s_, d = pool[0]
                return (g, s_, d, 6)
        return None
    cands.sort(key=lambda x: (x[0], x[1]))
    r = cands[0]
    return r[2] + (r[0],)


def prefix_of(sname, t, seq):
    if sname.startswith("空中"):
        return "空%d" % seq
    if sname.startswith("闪避反击"):
        return "s%d" % seq
    head = sname.split("·")[0] if "·" in sname else sname
    if head.startswith("重击"):
        return "z%d" % seq
    return {"普攻": "a%d", "重击": "z%d", "共鸣技能": "e%d", "共鸣解放": "r%d",
            "变奏": "变%d", "协奏": "延%d", "声骸": "q%d"}.get(t, "a%d") % seq


# 判断一行是否是「子标题行」：短、无标点、不像正文
SUBHEAD_RE = re.compile(r"^[^。，；,;：:]{1,14}$")


def split_subdesc(rn, desc):
    """在 desc 里找与行名对应的子标题，返回 (该子标题 or "", 那一段正文)。

    子标题非空时，调用方应把它当 sname（覆盖 tab 级小标题）。
    """
    if not desc or "\n" not in desc:
        return "", desc
    lines = desc.split("\n")
    core = base_of(rn)
    core2 = re.sub(r"^(普攻|重击|空中攻击|闪避反击|共鸣技能|共鸣解放|变奏|延奏|声骸)[·・]", "", core)
    heads = [i for i, ln in enumerate(lines) if SUBHEAD_RE.match(ln.strip()) and ln.strip()]
    if not heads:
        return "", desc
    # 找与行名最贴合的标题行：先精确相等，再退到包含（避免「重击」被「重击·浮潜幻海」抢走）
    def norm(x):
        return re.sub(r"^(普攻|重击|空中攻击|闪避反击|共鸣技能|共鸣解放|变奏|延奏|声骸)[·・]", "", x.strip())

    best = None
    # 先比完整名（避免「空中攻击·追忆」和「闪避反击·追忆」去掉前缀后同名而抢跑）
    for i in heads:
        if lines[i].strip() == core:
            best = i
            break
    if best is None:
        for i in heads:
            if norm(lines[i].strip()) == core2:
                best = i
                break
    if best is None:
        def plen(a, b):
            n = 0
            for x, y in zip(a, b):
                if x != y:
                    break
                n += 1
            return n

        for i in heads:
            t = lines[i].strip()
            h = norm(t)
            if h and (core.startswith(t) or core2.startswith(h) or h in core2):
                if best is None or plen(t, core) > plen(lines[best].strip(), core):
                    best = i
    if best is None:
        # 行名没对上任何子标题 -> 取第一个子标题之前的正文
        return "", "\n".join(lines[:heads[0]]).strip()
    # 取该子标题之后、下一个子标题之前的正文
    nxt = [i for i in heads if i > best]
    end = nxt[0] if nxt else len(lines)
    body = [ln for ln in lines[best + 1:end] if not SUBHEAD_RE.match(ln.strip())]
    return lines[best].strip(), "\n".join(body).strip()


def tab_group(html_part):
    """从描述区取大标题(24px 纯金)。变奏/延奏 tab 常只有大标题+正文，没有小标题。"""
    for p in re.findall(r"<p\b[^>]*>(.*?)</p>", html_part, flags=re.S | re.I):
        m_br = re.search(r"<br\s*/?>", p, flags=re.I)
        head = p[:m_br.start()] if m_br else p
        txt = P.strip_tags(head)
        if not txt:
            continue
        colors = set(re.findall(r"rgb\((\d+),\s*(\d+),\s*(\d+)\)", head))
        if [c for c in colors if c != ("187", "159", "94")]:
            continue
        sizes = [float(x) for x in re.findall(r"font-size:\s*([\d.]+)px", head)]
        if sizes and max(sizes) >= 22:
            return re.sub(r"^[^:：]{2,10}[:：]\s*", "", txt)
    return ""


def tab_fulltext(html_part):
    """描述区全文（含被丢弃的无主正文），用于延奏这类纯 buff 的 desc。"""
    got = []
    for p in re.findall(r"<p\b[^>]*>(.*?)</p>", html_part, flags=re.S | re.I):
        txt = P.strip_tags(p)
        if not txt:
            continue
        colors = set(re.findall(r"rgb\((\d+),\s*(\d+),\s*(\d+)\)", p))
        sizes = [float(x) for x in re.findall(r"font-size:\s*([\d.]+)px", p)]
        if not [c for c in colors if c != ("187", "159", "94")] and sizes and max(sizes) >= 22:
            continue                      # 大标题行本身不算正文
        got.append(txt)
    return "\n".join(got)


# 延奏这类无倍率表的条目，倍率可能写在描述里：「造成XX 800%攻击 的气动伤害」
BUFF_MULT_RE = re.compile(r"造成[^，。]{0,12}?(\d+(?:\.\d+)?)%\s*(?:攻击|生命|防御)")


# desc 里出现这句 = 游戏内「不受伤害加成影响」-> 标 noBuff
NOBUFF_RE = re.compile(r"不受(?:伤害|最终伤害)?加成影响")


def build(name):
    """产出该角色的规范条目列表（可直接写入 DATA_SKILLS_DB）。

    返回 [{"code","name","group","sname","type","elem","mult","desc"[,"noBuff"]}, ...]

    规则见 _审查规则.md 的《实现细则》《修正》两节。
    """
    r = P.parse_char(name)
    if r is None:
        return None
    cur = cur_of(name)

    lines = []
    entries = []
    # ---- 第一趟：算出每行的 (tab, 前缀, type)，并统计前缀出现在哪些分支 ----
    rows = []
    n = 0
    for blk in r["items"]:
        tab = blk["tab"]
        if tab == "谐度破坏":
            continue
        tab_grp = blk["descs"][0][0] if blk["descs"] else ""
        if not tab_grp:
            tab_grp = blk.get("group") or ""
        if not tab_grp:
            tab_grp = TAB2SNAME.get(tab, tab)          # 变奏/延奏 tab 常没有大标题
        # 变奏/延奏：sname 就是技能名本身（规则：变奏/延奏的 group=技能名本身）
        if tab in ("变奏技能", "延奏技能") and tab_grp:
            tab_sname = tab_grp
        else:
            tab_sname = TAB2SNAME.get(tab, tab)
        # 延奏(协奏)：纯 buff，没有倍率表，规则要求保留 mult=0 的条目
        if tab == "延奏技能" and not blk["rows"]:
            txt = blk.get("text") or ""
            m = BUFF_MULT_RE.search(txt)
            yan_mult = float(m.group(1)) if m else 0
            entries.append({"code": "延1", "name": tab_grp or "延奏",
                            "group": tab_grp, "sname": tab_grp or "延奏",
                            "type": "协奏", "elem": char_elem_of(name),
                            "mult": yan_mult, "desc": txt})
            continue
        for rn, rv in blk["rows"]:
            val = P.expand_mult(rv)
            if DROP_RE.search(rn) or val is None or val == 0:
                continue
            hit = sname_of_row(rn, blk["descs"])
            hit_rank = hit[3] if hit and len(hit) > 3 else 99
            if hit:
                g, s, d = hit[:3]
            else:
                # 回退时先用行名推技能名（重击伤害 -> 重击），推不出才用 tab 名
                g, s = tab_grp, (sname_fallback(rn, tab) or tab_sname)
                # 没匹配到小标题时：优先用该 tab 首个小标题的段落（就是本行所属技能），
                #   只有 descs 为空时才退回全文（全文会混入后面技能的「伤害为X」）
                d = (blk["descs"][0][2] if blk["descs"] else "") or (blk.get("text") or "")
            # desc 里若含子标题（重击/空中攻击…），用子标题覆盖 sname —— 影响 branch 与 code 前缀
            sub_sname, sub_desc = split_subdesc(rn, d or "")
            if sub_sname and hit_rank > 2:      # 精确命中的 sname 不被切分改写
                s = sub_sname
            # 判 type 要用最终的 sname（切分可能把它换成真正的技能名）
            t = type_of_row(rn, d, s or rn, tab, rank=hit_rank, full=blk.get("text") or "")
            n += 1
            rows.append({"tsrc": LAST_SRC[0], "n": n, "rn": rn, "val": val, "rv": rv, "g": g, "s": s,
                         "d": d, "sub_desc": sub_desc,
                         "t": t, "tab": tab, "branch": TAB_BRANCH.get(tab, 1)})

    # 分支 = 「技能模板」序号：同一个 tab 内每换一个 sname 就 +1（不是 tab 序号）
    tpl_order = {}
    for x in rows:
        tpl_order.setdefault(x["s"], len(tpl_order) + 1)
        x["branch"] = tpl_order[x["s"]]

    # 前缀只出现在 1 个分支 -> 不补零；出现在多个分支 -> 首位=该前缀第几次出现(0起)
    pre_branches = {}
    for x in rows:
        pre_branches.setdefault(_pre(x["s"] or x["rn"], x["t"]), set()).add(x["branch"])
    order_in_pre = {}          # (前缀, 分支) -> 0/1/2...
    for pre, brs in pre_branches.items():
        if len(brs) > 1:
            for idx, b in enumerate(sorted(brs)):
                order_in_pre[(pre, b)] = idx

    ce = char_elem_of(name)
    seq = {}
    for x in rows:
        pre = _pre(x["s"] or x["rn"], x["t"])
        b = x["branch"]
        seq[(pre, b)] = seq.get((pre, b), 0) + 1
        if (pre, b) in order_in_pre:
            code = "%s%d%d" % (pre, order_in_pre[(pre, b)], seq[(pre, b)])
        else:
            code = "%s%d" % (pre, seq[(pre, b)])
        it = {"code": code, "name": x["rn"], "group": x["g"], "sname": x["s"],
              "type": x["t"], "tsrc": x.get("tsrc", ""), "elem": elem_of_row(x["d"], ce),
              "mult": x["val"], "desc": x.get("sub_desc") or x.get("d") or ""}
        if NOBUFF_RE.search(x["d"] or ""):
            it["noBuff"] = True
        sc = P.mult_scale(x.get("rv") or "")
        if sc and sc != "atk":
            it["scale"] = sc          # life / def：倍率基准不是攻击
        entries.append(it)
    return TO.apply(entries, name)      # 特例表：按 (角色, 行名) 精确覆盖 type


def emit(name):
    """渲染成 markdown 对照表（多一列「当前 code」供人工核对）"""
    entries = build(name)
    if entries is None:
        return "未找到角色: %s" % name
    curmap = {}
    for it in cur_of(name):
        curmap.setdefault(base_of(it.get("name", "")), it.get("code"))
    lines = ["| # | 当前 code | 应改为 | name | group | sname | type | 来源 | elem | mult | desc |",
             "|---|---|---|---|---|---|---|---|---|---|---|"]
    for n, x in enumerate(entries, 1):
        mark = "✓" if x["desc"].strip() else "空"
        if x.get("noBuff"):
            mark += " **不吃增伤**"
        lines.append("| %d | %s | %s | %s | %s | %s | %s | %s | %s | %s | %s |" % (
            n, curmap.get(base_of(x["name"]), "") or "—", x["code"], x["name"], x["group"],
            x["sname"], x["type"], x.get("tsrc", ""), x["elem"], x["mult"], mark))
    return "\n".join(lines)


if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    if a:
        txt = emit(a[0])
        io.open(OUT, "w", encoding="utf-8", newline="\n").write(txt)
        print("written", OUT, len(txt))
