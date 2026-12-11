# -*- coding: utf-8 -*-
"""mult 映射 v3：修「与」误拆 + 支持列举式；生成 BUFFS 记录
   注：技能库有 s{索引+1} 规则，BUFFS.onlySkills 用的就是该 id
"""
import io, json, re, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = ROOT
js = io.open(D + r"\data\角色-技能.js", encoding="utf-8").read()
m = re.search(r"window\.DATA_SKILLS_DB\s*=\s*\{", js)
i = m.end() - 1
dep = 0
for j in range(i, len(js)):
    if js[j] == "{":
        dep += 1
    elif js[j] == "}":
        dep -= 1
        if dep == 0:
            break
LIB = json.loads(js[i:j + 1])

SKILL_WORDS = ["普攻", "重击", "空中攻击", "闪避反击", "共鸣技能", "共鸣解放", "共鸣回路",
               "声骸技能", "变奏技能", "延奏技能", "变奏", "延奏"]
TYPE_MAP = {"普攻": "普攻", "重击": "重击", "空中攻击": "普攻", "闪避反击": "普攻",
            "共鸣技能": "共鸣技能", "共鸣解放": "共鸣解放", "声骸技能": "声骸",
            "变奏技能": "变奏", "延奏技能": "延奏", "变奏": "变奏", "延奏": "延奏",
            "共鸣回路": "共鸣技能"}
CHR_KEYS = {"漂泊者-导电": "漂泊者-导电", "漂泊者-气动": "漂泊者-气动",
            "漂泊者-衍射": "漂泊者-衍射", "漂泊者-湮灭": "漂泊者-湮灭"}
rows = json.load(io.open(D + r"\_scripts\_chain_parsed.json", encoding="utf-8"))
ms = [r for r in rows if r["zone"] == "mult"]


def norm(s):
    return re.sub(r"[\s·・]", "", s)


def find_skill(chr, snip):
    ck = chr if chr in LIB else CHR_KEYS.get(chr, chr)
    arr = LIB.get(ck) or []
    s = norm(snip)
    if len(s) < 2:
        return None
    def mk(x):
        return {"id": "s" + str(arr.index(x) + 1), "name": x.get("name", "")}
    def cnm(x):
        return re.sub(r"[\s·・]|伤害$|[0-9]", "", x.get("name", ""))
    for x in arr:
        if cnm(x) == s:
            return mk(x)
    for x in arr:
        nm = cnm(x)
        if len(s) >= 2 and (nm.startswith(s) or s.startswith(nm)):
            return mk(x)
    hits = [x for x in arr if len(s) >= 3 and s in norm(x.get("name", ""))]
    return mk(hits[0]) if len(hits) == 1 else None


def classify(chr, nm):
    nm = re.sub(r"^(以下技能|使|的|其|在|强化)", "", nm).strip()
    for w in SKILL_WORDS:
        if nm == w:
            return [], [TYPE_MAP[w]]
    hit = find_skill(chr, nm)
    if hit:
        return [hit["id"]], []
    for w in sorted(SKILL_WORDS, key=len, reverse=True):
        if nm.startswith(w) and len(nm) > len(w):
            rest = nm[len(w):]
            h2 = find_skill(chr, rest)
            if h2:
                return [h2["id"]], []
            return [], [TYPE_MAP[w]]
    return [], []


def split_names(raw):
    """拆多个技能名：只拆 、,，和（不拆「与」）"""
    raw = re.sub(r"^[^，。；：:]{0,8}[：:]", "", raw)
    parts = re.split(r"[、,，]|和(?=[\u4e00-\u9fa5])", raw)
    return [x.strip() for x in parts if x.strip()]


out, unmapped = [], []
seen = set()

# 先处理列举式（"以下技能的伤害倍率提升X%：·A、·B。"）
for r in ms:
    t = r["text"]
    lm = re.search(r"以下技能的伤害倍率(?:提升|增加)([0-9.]+)%[：:]([^。]+)", t)
    if lm:
        pct = round(float(lm.group(1)) / 100.0, 4)
        names = split_names(lm.group(2))
        ids = []
        for nm in names:
            h = find_skill(r["chr"], nm)
            if h:
                ids.append(h["id"])
            else:
                unmapped.append("%s %d链 列举未匹配：%s" % (r["chr"], r["chain"], nm))
        if ids:
            ids = sorted(set(ids))
            key = (r["chr"], r["chain"], pct, tuple(ids), ())
            if key not in seen:
                seen.add(key)
                out.append({"chr": r["chr"], "chain": r["chain"], "chName": r["chName"],
                            "value": pct, "onlySkills": ids, "skillTypes": [], "raw": "列举式"})

pat = re.compile(r"([\u4e00-\u9fa5A-Za-z0-9·「」]{2,50}?)(?:的)?伤害倍率(?:提升|增加)([0-9.]+)%")
for r in ms:
    chr_, t = r["chr"], r["text"]
    for sm in pat.finditer(t):
        raw, pct = sm.group(1), round(float(sm.group(2)) / 100.0, 4)
        if raw.startswith("以下技能"):
            continue
        allids, alltypes = [], []
        for nm in split_names(raw):
            ids, types = classify(chr_, nm)
            allids += ids
            alltypes += types
            if not ids and not types:
                unmapped.append("%s %d链 未匹配：%s" % (chr_, r["chain"], nm))
        allids, alltypes = sorted(set(allids)), sorted(set(alltypes))
        if not allids and not alltypes:
            continue
        key = (chr_, r["chain"], pct, tuple(allids), tuple(alltypes))
        if key in seen:
            continue
        seen.add(key)
        out.append({"chr": chr_, "chain": r["chain"], "chName": r["chName"], "value": pct,
                    "onlySkills": allids, "skillTypes": alltypes, "raw": raw})

io.open(D + r"\_scripts\_mult_map.json", "w", encoding="utf-8").write(
    json.dumps(out, ensure_ascii=False, indent=1))

# 生成 BUFFS 片段
Z = "倍率提升"
lines = []
for k, x in enumerate(out, 1):
    if x["onlySkills"]:
        sk = json.dumps(x["onlySkills"], ensure_ascii=False)
        lines.append('  { id:"mu_%d", chr:"%s", chain:%d, dur:999, zone:"mult", value:%s, onlySkills:%s, name:"%s%d链·倍率+%.0f%%(%s)", who:"%s" },' % (
            k, x["chr"], x["chain"], x["value"], sk, x["chr"], x["chain"], x["value"] * 100,
            ",".join(x["onlySkills"]), x["chr"]))
    elif x["skillTypes"]:
        lines.append('  { id:"mu_%d", chr:"%s", chain:%d, dur:999, zone:"multType", value:%s, skillTypes:%s, name:"%s%d链·%s倍率+%.0f%%", who:"%s" },' % (
            k, x["chr"], x["chain"], x["value"], json.dumps(x["skillTypes"], ensure_ascii=False),
            x["chr"], x["chain"], "/".join(x["skillTypes"]), x["value"] * 100, x["chr"]))
io.open(D + r"\_scripts\_chain_mult.js", "w", encoding="utf-8").write("\n".join(lines))
print("映射 %d 条 -> 生成 %d 条 BUFFS" % (len(out), len(lines)))
print("未匹配 %d 处：%s\n" % (len(unmapped), " | ".join(unmapped[:6])))
for l in lines:
    print(l)
