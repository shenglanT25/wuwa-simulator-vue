# -*- coding: utf-8 -*-
"""技能简写归纳表 · 最终版（自包含）
   A. 自动推导：从 JSON tab 描述提取【动作类别】+【强化(替换为/解锁)】
   B. 人工覆盖：仅用于自动推导失败的特例
   C. 输出表格 + 回写 html code
"""
import io, sys, os, json, re, shutil
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

HTML = r"C:\Users\MYW\Doubao\chats\2026-09-26\new-chat-2\鸣潮伤害模拟器\鸣潮伤害模拟器.html"
JSONF = r"C:\001-game-ww\鸣潮Wiki数据\角色_Characters.json"
MDF = r"C:\001-game-ww\鸣潮wiki目录\鸣潮\鸣潮角色"
OUTDIR = r"C:\Users\MYW\Doubao\chats\2026-09-26\new-chat-2\鸣潮伤害模拟器\_docs"
os.makedirs(OUTDIR, exist_ok=True)
shutil.copyfile(HTML, HTML + ".bak")

# ================= A. 自动推导 =================
ACT = {"普攻":"a","重击":"z","空中攻击":"空","空中下落":"空","下落攻击":"空",
       "闪避反击":"s","极限闪避":"s","战术闪避":"s","共鸣技能":"e","共鸣解放":"r"}
ACT_L = sorted(ACT, key=len, reverse=True)
NODMG = ("耐力消耗","冷却时间","回复协奏","消耗共鸣能量","消耗耐力","持续时间","上限",
         "回复协奏值","协奏值","谐度破坏增幅","能量")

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
                txt = re.sub(r"\s+"," ", re.sub(r"<[^>]+>"," ", str(t.get("content") or ""))).strip()
                if "技能数据" not in txt: continue
                body, tail = txt.split("技能数据", 1)
                # 强化名单
                strong = set()
                for m in re.finditer(r"(?:替换为|解锁)\s*([\u4e00-\u9fa5·！!A-Za-z0-9【】]{2,26}?)"
                                     r"(?=\s|，|。|、|；|的|并|造成|$)", body):
                    strong.add(m.group(1).strip())
                strong_names = set()
                for sm in re.finditer(r"(?:替换为|解锁)\s*([^\s，。；]{1,40})", body):
                    strong_names.add(sm.group(1).strip())
                # 行名
                tail2 = re.sub(r"^.*?Lv 10\s*", "", tail)
                rows = re.findall(r"([\u4e00-\u9fa5A-Za-z0-9【】·！!]+?)\s+[\d.]+%", tail2)
                for r in rows:
                    r = r.strip()
                    if not r or any(x in r for x in NODMG) or r in per: continue
                    core = re.sub(r"(伤害|治疗量|护盾量|护盾)$","", r).strip("·")
                    key = re.split(r"[·！!（(]", core)[0].strip()
                    # 找所在段落（段落 = 动作词开头，到下一个动作词）
                    act = None
                    hits = []
                    for a in ACT_L:
                        for mm in re.finditer(re.escape(a), body):
                            hits.append((mm.start(), a))
                    hits.sort()
                    ded = []
                    for p, a in hits:
                        if ded and p < ded[-1][0] + len(ded[-1][1]): continue
                        ded.append((p, a))
                    for idx, (p, a) in enumerate(ded):
                        end = ded[idx+1][0] if idx+1 < len(ded) else len(body)
                        seg = body[p:end]
                        if (key and key in seg) or (r in seg):
                            act = a; break
                    if act is None:
                        act = {"常态攻击":"普攻","共鸣技能":"共鸣技能","共鸣解放":"共鸣解放",
                               "变奏技能":"普攻","延奏技能":"普攻","共鸣回路":"共鸣技能"}.get(tab)
                    # 强化：段名或行名命中「替换为/解锁」名单
                    is_s = False
                    for sname in strong_names:
                        if key and (key in sname or sname.startswith(key)) and len(key) >= 2:
                            is_s = True; break
                    per[r] = (ACT.get(act) if act else None, is_s)
    if per: INFO[nm] = per

# ================= B. 人工覆盖 =================
MANUAL = {
  ("今汐","凌霄·普攻第一段伤害"): ("a", True), ("今汐","凌霄·普攻第二段伤害"): ("a", True),
  ("今汐","凌霄·普攻第三段伤害"): ("a", True), ("今汐","凌霄·普攻第四段伤害"): ("a", True),
  ("今汐","凌霄·重击伤害"): ("z", True),       ("今汐","凌霄·闪避反击伤害"): ("s", True),
  ("赞妮","重斩·破晓伤害"): ("z", True),       ("赞妮","重斩·将明伤害"): ("z", True),
  ("赞妮","重斩·终夜伤害"): ("z", True),       ("赞妮","重斩·闪裂伤害"): ("z", True),
  ("赞妮","终绝将至之刻伤害"): ("r", True),
  ("清宵","天钧荡煞·昙体仙身伤害"): ("z", False),
  ("清宵","空中下落攻击伤害"): ("空", False),
}

# ================= C. 生成 =================
s = open(HTML, encoding="utf-8").read()
i = s.index("const SKILLS_DB = "); j = s.index("\n", i)
db = json.loads(s[i+len("const SKILLS_DB = "):j].rstrip(";"))

def lookup(c, n):
    if (c, n) in MANUAL: return MANUAL[(c, n)], "人工"
    return INFO.get(c, {}).get(n, (None, False)), "自动"

FALLBACK = {"普攻":"a","重击":"z","共鸣技能":"e","共鸣解放":"r","变奏":"变","协奏":"延",
            "延奏":"延","声骸":"q","治疗":"治"}

def code_of(name, typ, cnt, c):
    def nxt(k):
        cnt[k] = cnt.get(k, 0) + 1; return cnt[k]
    if typ == "变奏":  return "变" if nxt("变") == 1 else "变" + str(cnt["变"])
    if typ in ("协奏","延奏"): return "延" if nxt("延") == 1 else "延" + str(cnt["延"])
    if typ == "声骸":  return "q" if nxt("q") == 1 else "q" + str(cnt["q"])
    if typ == "治疗":  return "治" if nxt("治") == 1 else "治" + str(cnt["治"])
    if "突破性进展" in name: return "tp"
    (pfx, strong), _ = lookup(c, name)
    if not pfx: pfx = FALLBACK.get(typ, "x")
    if pfx in ("变","延","q","治","谐"): return pfx + str(nxt(pfx))
    k = pfx.upper() if (strong and pfx in ("a","z","s","e","r","空")) else pfx
    return k + str(nxt(k))

for c in db:
    cnt = {}
    for it in db[c]:
        it["code"] = code_of(it["name"], it["type"], cnt, c)

# 表格
L = ["# 鸣潮技能简写归纳表", "",
     "> 生成源：`角色_Characters.json` tab 描述（主）+ `鸣潮角色/*.md` + 人工覆盖表", "",
     "## 一、判定规则", "",
     "| 维度 | 来源 | 说明 |", "|---|---|---|",
     "| **动作类别**（决定前缀） | 描述中该技能所在**段落**的动作词 | `普攻→a` `重击→z` `空中→空` `闪避反击→s` `共鸣技能→e` `共鸣解放→r` |",
     "| **是否强化**（决定大小写） | 描述中「**替换为**/**解锁**」指定的技能 | 被指定者 = 强化 → 前缀**大写** |",
     "| **伤害类型** | 描述中「视为/为 XX 伤害」 | 只决定吃哪个乘区，**与 code 无关** |",
     "| **变奏/延奏/声骸/治疗** | — | **不分强化**，固定 `变`/`延`/`q`/`治` |", "",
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
        (pfx, strong), src = lookup(c, it["name"])
        L.append("| `%s` | %s | %s | %s | %s | %s | %s |"
                 % (it["code"], it["name"], it["type"], pfx or "—",
                    "✅" if strong else "", src, it.get("mult")))
        total += 1
    L.append("")
L += ["---", "", "## 三、统计", "",
      "- 角色数：%d" % len(db), "- 技能条目：%d" % total, "- 人工覆盖：%d 条" % len(MANUAL)]
open(os.path.join(OUTDIR, "技能简写归纳表.md"), "w", encoding="utf-8").write("\n".join(L))

s = s[:i] + "const SKILLS_DB = " + json.dumps(db, ensure_ascii=False, separators=(",",":")) + s[j:]
open(HTML, "w", encoding="utf-8", newline="").write(s)
print("完成：%d 角色 / %d 条（人工覆盖 %d）" % (len(db), total, len(MANUAL)))
print("含强化的角色：%d 个" % sum(1 for c in db if any(lookup(c, x["name"])[0][1] for x in db[c])))
