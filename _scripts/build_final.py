# -*- coding: utf-8 -*-
"""技能简写归纳表 · v4（自包含）
   A. 自动推导：HTML 实体解码 → 通用 tab 切分 → 硬规则 > 段落匹配 > tab 兜底
   B. 人工覆盖：仅用于自动推导仍失败的特例
   C. 输出归纳表（标注非技能行）+ 回写 HTML 的 SKILLS_DB.code

   规则要点（与 _docs/任务移交-技能简写归纳表.md 一致）：
   - code = 动作类别，与伤害类型无关
   - 强化 = 前缀大写；客观依据只有「替换为」指定的技能
     （「解锁」可能是条件解锁，如清宵「【琴心】【剑韵】充满时，解锁 重击·弦剑」→ 不算强化）
   - 变奏/延奏/声骸/治疗 固定 变/延/q/治，不分强化

   用法：python build_final.py [--dry-run]
"""
import io, sys, os, json, re, html as _html, shutil

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
DRY = "--dry-run" in sys.argv

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def _ext_root():
    p = os.environ.get("WW_EXT_ROOT")
    if not p:
        raise SystemExit("需设置 WW_EXT_ROOT 指向外部数据根（其下应有 鸣潮Wiki数据 / 鸣潮wiki目录 / 数据-新）")
    return p


_EXT = _ext_root()
W = os.path.join(_EXT, "鸣潮Wiki数据")
HTML = os.path.join(ROOT, "鸣潮伤害模拟器.html")
JSONF = os.path.join(W, "角色_Characters.json")
MDF = os.path.join(_EXT, "鸣潮wiki目录", "鸣潮", "鸣潮角色")
OUTDIR = os.path.join(ROOT, "_docs")
os.makedirs(OUTDIR, exist_ok=True)

# ================= A. 自动推导 =================
ACT = {"普攻":"a","重击":"z","空中攻击":"空","空中下落":"空","下落攻击":"空",
       "闪避反击":"s","极限闪避":"s","战术闪避":"s","共鸣技能":"e","共鸣解放":"r"}
ACT_L = sorted(ACT, key=len, reverse=True)
# 解析时丢弃的行（非技能数据行）
NODMG = ("耐力消耗","冷却时间","回复协奏","消耗共鸣能量","消耗耐力","持续时间","上限",
         "回复协奏值","协奏值","谐度破坏增幅","能量","增加倍率","倍率提升","回复生命")
# 段落匹配失败时的 tab 兜底
TABFALL = {"常态攻击":"普攻","共鸣技能":"共鸣技能","共鸣解放":"共鸣解放",
           "变奏技能":"变奏","延奏技能":"延奏","声骸技能":"声骸","共鸣回路":None}
SUFFIX = r"(伤害|治疗量|护盾量|护盾|减免)$"
# 归纳表里标注为「非技能」的行（按你的决定：仍保留在 SKILLS_DB 中）
NONSKILL = ("耐力消耗","冷却时间","回复协奏","消耗共鸣能量","消耗耐力","持续时间","上限",
            "增加倍率","倍率提升","回复生命","移动速度提升","谐度破坏增幅",
            "治疗量","盾量","护盾")

def hard_prefix(core):
    """硬规则：技能名自带动作词 → 直接判定（最客观的依据）"""
    if any(x in core for x in ("闪避反击","极限闪避","战术闪避")):
        return "s"
    if "空中攻击" in core or "下落攻击" in core or "下落" in core or core.startswith("空中"):
        return "空"
    if "重击" in core or "重斩" in core:
        return "z"
    if "普攻" in core or "常态攻击" in core:
        return "a"
    return None

def strip_suffix(x):
    return re.sub(SUFFIX, "", x).strip("· ")

def is_nonskill(name):
    return any(x in name for x in NONSKILL)

def split_tab(raw):
    """通用切分 → (body, rows)；两种 tab 文本格式都支持"""
    txt = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", _html.unescape(raw))).strip()
    if "技能数据" in txt:                  # 格式 A：新角色，有"技能数据"标记
        body, tail = txt.split("技能数据", 1)
    else:                                  # 格式 B：旧角色，描述后直接接"等级 Lv 1"
        m = re.search(r"等级\s*Lv\s*1\b", txt)
        if not m: return None
        body, tail = txt[:m.start()], txt[m.start():]
    tail = re.sub(r"^.*?Lv 10\s*", "", tail)
    rows = []
    for r in re.findall(r"([\u4e00-\u9fa5A-Za-z0-9【】·！!「」]+?)\s+[\d.]+%", tail):
        r = r.strip()
        if not r or any(x in r for x in NODMG) or r in rows: continue
        rows.append(r)
    return body, rows

LEAD = 15   # 技能名须出现在段落开头附近，才算属于该动作段

def seg_act(body, core, key, row):
    """段落匹配：优先完整技能名，其次主干名；且技能名须靠近段首"""
    hits = []
    for a in ACT_L:
        for mm in re.finditer(re.escape(a), body):
            hits.append((mm.start(), a))
    hits.sort()
    ded = []
    for p, a in hits:
        if ded and p < ded[-1][0] + len(ded[-1][1]): continue
        ded.append((p, a))
    segs = []
    for idx, (p, a) in enumerate(ded):
        end = ded[idx+1][0] if idx+1 < len(ded) else len(body)
        segs.append((a, body[p:end]))
    for probe in (row, core, key):
        if not probe or len(probe) < 2: continue
        for a, seg in segs:
            at = seg.find(probe)
            if 0 <= at <= LEAD:
                return a
    return None

def build_info():
    d = json.load(open(JSONF, encoding="utf-8"))
    INFO = {}
    for k, v in d.items():
        if not isinstance(v, dict): continue
        nm = str(v.get("name","")).strip()
        if not nm: continue
        per = {}
        for mo in v.get("content",{}).get("modules", []):
            if mo.get("title") != "角色养成": continue
            for comp in (mo.get("components") or []):
                for t in (comp.get("tabs") or []):
                    tab = (t.get("title") or "").strip()
                    sp = split_tab(str(t.get("content") or ""))
                    if not sp: continue
                    body, rows = sp
                    # 「替换为」：既是「强化」的唯一客观依据，
                    # 也携带被替换者的动作类别：
                    #   ①"重击 替换为普攻 蔓舞" → 紧邻动作词(普攻)优先
                    #   ②"共鸣技能 替换为 浮声一刹·凌霄" → 退到最近的前置动作词
                    repl_names = {}
                    for mm in re.finditer(r"替换为", body):
                        toks = re.findall(r"[^\s，。；、]{1,40}", body[mm.end():])[:3]
                        name = None; lead_act = None
                        for ti, tk in enumerate(toks):
                            if tk in ACT:
                                if ti == 0: lead_act = tk
                                continue
                            name = tk; break
                        if not name: continue
                        pre = body[max(0, mm.start() - 25):mm.start()]
                        pre_act = None; best = -1
                        for a in ACT_L:
                            p = pre.rfind(a)
                            if p > best: best = p; pre_act = a
                        key_act = lead_act or pre_act
                        repl_names[name] = ACT.get(key_act) if key_act else None
                    for row in rows:
                        core = strip_suffix(row)
                        key = re.split(r"[·！!（(]", core)[0].strip()
                        pfx = hard_prefix(core)
                        hits = [sn for sn in sorted(repl_names, key=len, reverse=True)
                                if len(sn) >= 2 and (core == sn or core.startswith(sn))]
                        if pfx is None:                  # 替换为的前置动作词
                            for sn in hits:
                                if repl_names[sn]:
                                    pfx = repl_names[sn]; break
                        if pfx is None:
                            # 只用完整技能名做段落匹配，避免短主干名误命中
                            act = seg_act(body, core, None, row)
                            if act is not None:
                                pfx = ACT.get(act)
                            else:
                                fb = TABFALL.get(tab)
                                if fb:
                                    pfx = ACT.get(fb)
                                else:
                                    act = seg_act(body, None, key, row)
                                    pfx = ACT.get(act) if act else None
                        is_s = bool(hits) and not is_nonskill(row)
                        per[(row, tab)] = (pfx, is_s)
        if per: INFO[nm] = per
    return INFO

# ================= B. 人工覆盖 =================
MANUAL = {
  # —— v3 遗留 ——
  ("今汐","凌霄·普攻第一段伤害"): ("a", True), ("今汐","凌霄·普攻第二段伤害"): ("a", True),
  ("今汐","凌霄·普攻第三段伤害"): ("a", True), ("今汐","凌霄·普攻第四段伤害"): ("a", True),
  ("今汐","凌霄·重击伤害"): ("z", True),       ("今汐","凌霄·闪避反击伤害"): ("s", True),
  ("赞妮","重斩·破晓伤害"): ("z", True),       ("赞妮","重斩·将明伤害"): ("z", True),
  ("赞妮","重斩·终夜伤害"): ("z", True),       ("赞妮","重斩·闪裂伤害"): ("z", True),
  ("赞妮","终绝将至之刻伤害"): ("r", True),
  ("清宵","天钧荡煞·昙体仙身伤害"): ("z", False),
  ("清宵","空中下落攻击伤害"): ("空", False),
  # —— v4 首批逐角色核对（依据见每条注释，均出自 tab 描述原文）——
  ("丹瑾","满能缭乱伤害"): ("z", False),      # 描述写作「重击·缭乱」「重击·纷落」
  ("丹瑾","满能纷落伤害"): ("z", False),
  ("卜灵","五雷荡煞阵持续伤害"): ("r", False), # 由共鸣解放·飞雷诀·归一生成
  ("尤诺","越限的弦引强化伤害"): ("e", True),  # 「共鸣技能替换为 越限的弦引」
  ("守岸人","耀星·蝶伤害"): ("a", False),      # 坍缩核由常态攻击命中目标生成、演化
  ("守岸人","演绎伤害"): ("z", False),         # 「施放 重击 将消耗所有【实论数据】」
  ("守岸人","衍变伤害"): ("空", False),        # 「施放 空中攻击 将消耗所有【实论数据】」
  ("散华","冰川爆炸伤害"): ("e", False),       # 冰绽引爆冰棘/冰棱/冰川，冰绽为共鸣技能伤害
  ("散华","冰棱爆炸伤害"): ("e", False),
  ("散华","冰棘爆炸伤害"): ("e", False),
  ("桃祈","御反之隙第一段伤害"): ("a", False), # 「短按 普攻，可施放 御反之隙」「此次伤害为普攻伤害」
  ("桃祈","御反之隙第二段伤害"): ("a", False),
  ("桃祈","御反之隙第三段伤害"): ("a", False),
  ("桃祈","后发制人伤害"): ("z", False),       # 固有技能写作「重击 后发制人」
  ("渊武","蹑风追雷伤害"): ("a", False),       # 「短按 普攻，将会施放 蹑风追雷」
  ("灯灯","强化前扑伤害"): ("e", True),        # 「共鸣技能替换为 强化·前扑」
  ("灯灯","强化后撤伤害"): ("e", True),        # 「共鸣技能替换为 强化·后撤」
  ("爱弥斯","光翼共奏追加伤害（每次）"): ("e", False),  # 共鸣技能 光翼共奏 额外造成的伤害
  ("达妮娅","蚀域每次伤害"): ("r", False),     # 蚀域由共鸣解放 帷幕终景·幻灭之形 生成
  ("西格莉卡","符语爆破伤害"): ("z", False),    # 重击·符语本源的追加效果
  ("西格莉卡","符语链刃伤害"): ("z", False),
  ("西格莉卡","符语日灵伤害"): ("z", False),
  ("西格莉卡","共鸣回路·我即语义伤害"): ("e", False),  # 「长按共鸣技能 可施放」
  # —— 谐度破坏类（用户决定：新建 `谐` 前缀）——
  ("莫宁","震谐响应·粒子射流伤害"): ("谐", False),
  ("爱弥斯","震谐响应·星爆伤害"): ("谐", False),
  ("琳奈","震谐响应·光谱解析伤害"): ("谐", False),
  ("露西","骇破响应·数据崩解伤害"): ("谐", False),
  # —— 鉴心：运气状态的衍生攻击（用户决定：归重击）——
  ("鉴心","冲拳伤害"): ("z", False),
  ("鉴心","运气持续伤害"): ("z", False),
  ("鉴心","小周天震气伤害"): ("z", False),
  ("鉴心","大周天·内震气伤害"): ("z", False),
  ("鉴心","大周天·外震气伤害"): ("z", False),
  ("鉴心","推手伤害"): ("z", False),
  # —— 釉瑚（用户决定：归重击）——
  ("釉瑚","诗中物技能伤害"): ("z", False),
  # —— 洛可可：共鸣回路「普攻·幻想照进现实」，描述写「短按 普攻 … 施放普攻 幻想照进现实」
  #    注意：「第一段伤害」在常态攻击里也有同名条目，故必须限定 tab ——
  ("洛可可","第一段伤害","共鸣回路"): ("a", False),
  ("洛可可","第二段伤害","共鸣回路"): ("a", False),
  ("洛可可","第三段伤害","共鸣回路"): ("a", False),
}

INFO = build_info()

def lookup(c, n, tab=None):
    """按 (角色, 技能名[, tab]) 查；tab 用于消解同名条目（如多个「技能伤害」）"""
    if tab and (c, n, tab) in MANUAL: return MANUAL[(c, n, tab)], "人工"
    if (c, n) in MANUAL: return MANUAL[(c, n)], "人工"
    inf = INFO.get(c, {})
    if tab and (n, tab) in inf:
        v = inf[(n, tab)]
        return (v[0], v[1]), "自动"
    cands = [v for (r, _t), v in inf.items() if r == n]     # 同名、其它 tab
    if cands: return (cands[0][0], cands[0][1]), "自动"
    for (r, _t), v2 in inf.items():                        # 后缀匹配（库内名带前缀而 JSON 行名不带，或反之）
        if len(r) >= 3 and (n == r or strip_suffix(n).endswith(strip_suffix(r))):
            return (v2[0], v2[1]), "自动~"
    return (None, False), "自动"

# ================= C. 生成 =================
s = open(HTML, encoding="utf-8").read()
i = s.index("const SKILLS_DB = "); j = s.index("\n", i)
db = json.loads(s[i+len("const SKILLS_DB = "):j].rstrip(";"))

FALLBACK = {"普攻":"a","重击":"z","共鸣技能":"e","共鸣解放":"r","变奏":"变","协奏":"延",
            "延奏":"延","声骸":"q","治疗":"治"}

def code_of(name, typ, cnt, c, tab=None):
    def nxt(k):
        cnt[k] = cnt.get(k, 0) + 1; return cnt[k]
    if typ == "变奏":  return "变" if nxt("变") == 1 else "变" + str(cnt["变"])
    if typ in ("协奏","延奏"): return "延" if nxt("延") == 1 else "延" + str(cnt["延"])
    if typ == "声骸":  return "q" if nxt("q") == 1 else "q" + str(cnt["q"])
    if typ == "治疗":  return "治" if nxt("治") == 1 else "治" + str(cnt["治"])
    if "突破性进展" in name: return "tp"
    (pfx, strong), _ = lookup(c, name, tab)
    if not pfx: pfx = FALLBACK.get(typ, "x")
    if pfx in ("变","延","q","治","谐"):
        n = nxt(pfx)
        return pfx if n == 1 else pfx + str(n)
    k = pfx.upper() if (strong and pfx in ("a","z","s","e","r","空")) else pfx
    return k + str(nxt(k))

old_codes = {}
for c in db:
    for idx, it in enumerate(db[c]):
        old_codes[(c, idx)] = it["code"]
    cnt = {}
    for it in db[c]:
        it["code"] = code_of(it["name"], it["type"], cnt, c, it.get("tab"))

# ---- 统计 / 自检 ----
tot = unres = noncnt = strongc = 0
diff, nonskills, unres_list = [], [], []
for c in sorted(db):
    seen = {}
    for idx, it in enumerate(db[c]):
        tot += 1
        g, src = lookup(c, it["name"], it.get("tab"))
        if g[1]: strongc += 1
        if not g[0]: unres += 1; unres_list.append((c, it["name"], it["type"]))
        if is_nonskill(it["name"]): noncnt += 1; nonskills.append((c, it["code"], it["name"]))
        if it["code"] in seen:
            print("!! code 重复：%s %s (%s / %s)" % (c, it["code"], seen[it["code"]], it["name"]))
        seen[it["code"]] = it["name"]
        if old_codes[(c, idx)] != it["code"]:
            diff.append((c, it["name"], it["type"], old_codes[(c, idx)], it["code"],
                         g[0], "✅" if g[1] else "", src))

print("条目 %d，无法判定前缀 %d (%.1f%%)，其中标注非技能 %d 条" % (tot, unres, 100.0*unres/tot, noncnt))
print("强化（大写）条目 %d 条；code 变化 %d 条" % (strongc, len(diff)))
open(os.path.join(os.environ["TEMP"], "diff_last.txt"), "w", encoding="utf-8").write("\n".join(
    "%-10s %-30s %-6s %-6s -> %-6s pfx=%-4s %s %s" % r for r in diff))

if DRY:
    out = os.path.join(os.environ["TEMP"], "diff_v4.txt")
    open(out, "w", encoding="utf-8").write("\n".join(
        "%-10s %-30s %-6s %-6s -> %-6s pfx=%-4s %s %s" % r for r in diff))
    print("差异清单：%s" % out)
    WATCH = tuple(a for a in sys.argv[1:] if not a.startswith("-"))
    for c in WATCH:
        print("\n=== %s ===" % c)
        for it in db[c]:
            g, src = lookup(c, it["name"], it.get("tab"))
            print("  %-5s %-28s type=%-6s tab=%-8s pfx=%-4s %s %s %s" % (
                it["code"], it["name"], it["type"], it.get("tab"), g[0], "✅" if g[1] else "", src,
                "非技能" if is_nonskill(it["name"]) else ""))
    sys.exit(0)

if not DRY:
    os.makedirs(os.path.join(os.path.dirname(HTML), "_backup"), exist_ok=True)
    shutil.copyfile(HTML, os.path.join(os.path.dirname(HTML), "_backup", "_auto_before_build.html"))

# ---- 归纳表 ----
L = ["# 鸣潮技能简写归纳表", "",
     "> 生成源：`角色_Characters.json` tab 描述（主）+ `鸣潮角色/*.md` + 人工覆盖表",
     "> 生成器：`_scripts/build_final.py`（自包含，可直接重跑）", "",
     "## 一、判定规则", "",
     "| 维度 | 来源 | 说明 |", "|---|---|---|",
     "| **动作类别**（决定前缀） | ①技能名自带动作词（空中/下落/闪避反击/重击/重斩/普攻）②描述中该技能所在**段落**的动作词 ③tab 名兜底 | `普攻→a` `重击→z` `空中→空` `闪避反击→s` `共鸣技能→e` `共鸣解放→r` |",
     "| **是否强化**（决定大小写） | 描述中「**替换为**」指定的技能 | 被指定者 = 强化 → 前缀**大写**。「解锁」不算（可能是条件解锁） |",
     "| **伤害类型** | 描述中「视为/为 XX 伤害」 | 只决定吃哪个乘区，**与 code 无关** |",
     "| **变奏/延奏/声骸/治疗/谐度破坏** | — | **不分强化**，固定 `变`/`延`/`q`/`治`/`谐` |",
     "| **非技能行** | 参数行/治疗量/盾量（`耐力消耗`、`增加倍率`、`倍率提升`…） | 来源列标注「非技能」，**仍保留在 SKILLS_DB 中** |", "",
     "**关键点**：code 表示「这是什么动作」，不等于伤害类型。",
     "例：今汐「凌霄·普攻」→ `A1`（动作是普攻的替换形态=强化），而它的 type 是**共鸣技能**。", "",
     "---", "", "## 二、逐角色明细", ""]
total = 0
for c in sorted(db):
    lst = db[c]
    if not lst: continue
    ttl = ""
    md = os.path.join(MDF, c + ".md")
    if os.path.exists(md):
        m = re.search(r"^#\s*([^\n]+)", open(md, encoding="utf-8", errors="replace").read())
        if m: ttl = m.group(1)[:66]
    L.append("### %s%s" % (c, ("　—　" + ttl) if ttl else ""))
    L.append("")
    L.append("| code | 技能名 | 伤害类型 | 动作 | 强化 | 来源 | Lv10 |")
    L.append("|---|---|---|---|---|---|---|")
    for it in lst:
        (pfx, strong), src = lookup(c, it["name"], it.get("tab"))
        if it["type"] in ("变奏","协奏","延奏","声骸","治疗"):
            act_disp = {"变奏":"变","协奏":"延","延奏":"延","声骸":"q","治疗":"治"}[it["type"]]
        else:
            act_disp = pfx or "—"
        L.append("| `%s` | %s | %s | %s | %s | %s | %s |"
                 % (it["code"], it["name"], it["type"], act_disp,
                    "✅" if strong else "", "非技能" if is_nonskill(it["name"]) else src,
                    it.get("mult")))
        total += 1
    L.append("")
L += ["---", "", "## 三、统计", "",
      "- 角色数：%d" % len(db), "- 技能条目：%d" % total,
      "- 人工覆盖：%d 条" % len(MANUAL),
      "- 无法判定前缀：%d 条" % unres,
      "- 标注「非技能」：%d 条（保留在 SKILLS_DB 中）" % noncnt, "",
      "### 非技能行清单", "", "| 角色 | code | 技能名 |", "|---|---|---|"]
for c, cd, n in nonskills:
    L.append("| %s | `%s` | %s |" % (c, cd, n))
L += ["", "### 无法判定前缀的条目（待人工核对）", "", "| 角色 | 技能名 | 伤害类型 |", "|---|---|---|"]
for c, n, t in unres_list:
    L.append("| %s | %s | %s |" % (c, n, t))
open(os.path.join(OUTDIR, "技能简写归纳表.md"), "w", encoding="utf-8").write("\n".join(L))

s = s[:i] + "const SKILLS_DB = " + json.dumps(db, ensure_ascii=False, separators=(",",":")) + s[j:]
open(HTML, "w", encoding="utf-8", newline="").write(s)
print("完成：%d 角色 / %d 条（人工覆盖 %d，非技能标注 %d）" % (len(db), total, len(MANUAL), noncnt))
print("含强化的角色：%d 个" % sum(1 for c in db if any(lookup(c, x["name"])[0][1] for x in db[c])))
